import { Group, Vector3 } from 'three'
import { black, dark, orange, Parts, platform, steel, tau, white } from './parts'

const yellow = 0xffb120
const pivot = 1.12
const rear = .55
const crankHeight = .49
const crankRadius = .184
const linkLength = pivot - crankHeight
const headRadius = .825

export function pumpjack() {
  const rig = new Group()
  const frame = platform()
  for (const z of [-.245,.245]) {
    frame.box([1.62,.087,.09],[0,.168,z],steel)
    for (const x of [-.29,.29]) {
      frame.bar([x,.2,z],[0,pivot,.56*z],.052,yellow)
    }
    frame.box([.4,.065,.09],[0,.56,.84*z],orange)
    frame.box([.3,.19,.075],[-rear,.28,z*.57],dark)
  }
  frame.box([.4,.35,.29],[-rear,.365,0],white)
  for (const z of [-.245,.245]) {
    for (const x of [-.29,.29]) frame.box([.163,.044,.15],[x,.22,z],dark)
    frame.bar([0,pivot,z],[0,pivot,z*1.1],.031,steel)
  }
  for (let i=0; i<5; i++) frame.box([.03,.026,.29],[-.69+i*.07,.55,0],black)
  frame.bar([0,pivot,-.225],[0,pivot,.225],.092,dark)
  frame.drum(.12,.22,[headRadius,.235,0],steel,.09)
  frame.drum(.126,.055,[headRadius,.345,0],orange)
  frame.drum(.064,.12,[headRadius,.415,0],black)
  rig.add(frame.finish())

  const rocker = new Parts()
  rocker.box([1.295,.114,.146],[.052,0,0],yellow)
  for (const y of [-.062,.062]) rocker.box([1.295,.024,.195],[.052,y,0],dark)
  rocker.bar([-rear,0,-.27],[-rear,0,.27],.056,steel)
  rocker.bar([0,0,-.24],[0,0,.24],.064,orange)
  // The horsehead follows an arc centered at the walking beam pivot.
  const arc = .47
  rocker.box([.18,.38,.18],[.677,0,0],orange)
  const sections = 16
  for (let i=0; i<sections; i++) {
    const a = arc * ((i+.5)*2/sections-1)
    rocker.box([.139,.053,.224],[headRadius-.07,0,0],orange).rotateZ(a)
    rocker.box([.024,.053,.244],[headRadius-.15,0,0],dark).rotateZ(a)
  }
  const beam = rocker.finish()
  beam.position.y = pivot

  const rotating = new Parts()
  for (const z of [-.2,.2]) {
    rotating.box([.43,.075,.062],[-.012,0,z],black)
    rotating.bar([-.154,0,z-.045],[-.154,0,z+.045],.11,orange)
    rotating.bar([crankRadius,0,z-.06],[crankRadius,0,z+.06],.043,yellow)
  }
  rotating.bar([0,0,-.27],[0,0,.27],.057,steel)
  const crank = rotating.finish()
  crank.position.set(-rear,crankHeight,0)

  const links = new Parts()
  for (const z of [-.25,.25]) links.box([.044,linkLength,.044],[0,linkLength/2,z],steel)
  const pitman = links.finish()
  const wire = new Parts()
  for (const z of [-.074,.074]) wire.bar([0,0,z],[0,1,z],.011,black)
  const cables = wire.finish()
  const slider = new Parts()
  slider.box([.085,.06,.24],[0,0,0],yellow)
  slider.bar([0,-.72,0],[0,0,0],.025,steel)
  const rod = slider.finish()
  rig.add(beam,crank,pitman,cables,rod)

  const pin = new Vector3()
  function update(seconds: number) {
    const a = seconds*tau/4.8
    crank.rotation.z = a
    pin.set(-rear + crankRadius*Math.cos(a), crankHeight + crankRadius*Math.sin(a), 0)

    // Intersect circles about the pivot and crank pin. This keeps both links rigid.
    const dy = pin.y - pivot
    const d = Math.hypot(pin.x,dy)
    const offset = Math.acos((d*d + rear*rear - linkLength*linkLength) / (2*d*rear))
    const angle = Math.atan2(-dy,-pin.x) - offset
    beam.rotation.z = angle
    pitman.position.copy(pin)
    pitman.rotation.z = Math.atan2(pin.x + rear*Math.cos(angle), pivot - rear*Math.sin(angle) - pin.y)

    // The bridle unrolls along the curved face, keeping the polished rod vertical.
    const stroke = .795 + headRadius*angle
    rod.position.set(headRadius,stroke,0)
    cables.position.copy(rod.position)
    cables.scale.y = pivot - stroke
  }
  rig.rotation.y = -.48
  return { rig, update }
}
