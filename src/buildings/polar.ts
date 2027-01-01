import { ExtrudeGeometry, Group, Shape } from 'three'
import { pole, type Game } from '../construction'
import { black, cyan, dark, orange, Parts, platform, steel, tau, white } from './parts'

const violet = 0x9742ff
const lilac = 0xe7beff
const blue = 0x1265b8
export const padRadius = .065

export function terminal() {
  const p = platform()
  p.drum(.9,.026,[0,.134,0],violet,.9,48)
  p.drum(.81,.026,[0,.15,0],dark,.81,48)
  p.hoop(.65,.018,[0,.165,0],lilac)
  for (let i=0; i<8; i++) {
    const a = i*tau/8
    p.box([.17,.054,.1],[0,.145,.924],black).rotateY(a)
    p.box([.13,.027,.055],[0,.182,.924],lilac).rotateY(a)
    for (const sign of [-1,1]) {
      p.bar([0,.17,.42],[.095*sign,.17,.53],.022,white).rotateY(a)
    }
  }
  return p.finish()
}

// The closest base can be on a different ring when the player expands sideways.
export function polarRoad(game: Game) {
  const bases = game.structures.filter(s => s.kind === 'base')
  const ring = Math.min(...bases.map(b => b.site.ring))
  const nearest = bases.filter(b => b.site.ring === ring)
  // Prefer a clear approach when several bases are equally close.
  const origin = (nearest.find(b => !game.structures.some(s =>
    s.site.sector === b.site.sector && s.site.ring < ring,
  )) ?? nearest[0]).site
  const p = new Parts()
  const distance = Math.hypot(origin.x,origin.z)
  const start = distance - (origin.ring === 0 ? .032 : .042)
  const end = padRadius * .94
  const length = start - end
  const count = Math.ceil(length / .029)
  const span = length / count
  const deck = pole.y + padRadius * .16
  function elevation(z: number) {
    const t = (start - z) / length
    // Clear the ice shelf and, on longer routes, the next ring of buildings.
    if (ring === 0) return .005 + (deck - .005)*t + .009*Math.sin(t*Math.PI)
    const rise = Math.min(1, (start - z) / .12)
    const descent = Math.min(1, (z - end) / (length - .18))
    return .105 - .1*(1 - rise)**2 - (.105 - deck)*(1 - descent)**2
  }

  for (let i=0; i<count; i++) {
    const a = start - span*i
    const b = a - span
    const z = (a+b)/2
    const y = (elevation(a)+elevation(b))/2
    const pitch = Math.atan2(elevation(b)-elevation(a),span)
    const size = span / Math.cos(pitch)
    function slab(x: number, offset: number, width: number, height: number, depth: number, paint: number) {
      p.box([width,height,depth],[x,offset,0],paint).rotateX(pitch).translate(0,y,z)
    }
    slab(0,-.004,.037,.007,size+.001,black)
    slab(0,0,.032,.002,size-.00045,dark)
    slab(0,.0013,.002,.0006,size*.52,white)
    for (const side of [-1,1]) {
      const x = side*.017
      slab(x,.001,.004,.005,size,violet)
      slab(side*.012,.0013,.001,.0006,size,white)
      slab(x,.004,.003,.0015,.008,i%2 ? lilac : orange)
      if (i%2 === 1 && (ring === 0 || Math.abs(z-(distance-.17)) > .055)) {
        p.drum(.0035,y+.005,[x*.74,(y-.011)/2,z],steel,.0025,8)
        p.bar([x*.74,y-.021,z],[x*.74,y-.005,z+span*.53],.0018,black)
      }
    }
  }
  const road = p.finish()
  road.rotation.y = Math.atan2(origin.x,origin.z)
  return road
}

// A central melt chamber, insulated storage tanks, and a rotating separator.
export function waterStation() {
  const station = new Group()
  const p = new Parts()
  p.drum(.81,.16,[0,.228,0],steel,.73,16)
  p.drum(.74,.08,[0,.317,0],white,.68,16)
  p.drum(.42,.28,[0,.482,0],dark,.345)
  p.drum(.37,.1,[0,.576,0],blue,.36)
  p.drum(.313,.55,[0,.86,0],0x18b6e4,.313,48)

  for (let i=0; i<4; i++) {
    const a = i*tau/4 + tau/8
    p.drum(.178,.46,[0,.553,.593],white).rotateY(a)
    p.oval([.179,.122,.179],[0,.781,.593],white,24).rotateY(a)
    p.drum(.186,.13,[0,.614,.593],blue).rotateY(a)
    p.drum(.105,.077,[0,.896,.593],steel).rotateY(a)
    p.drum(.082,.036,[0,.944,.593],cyan).rotateY(a)
    p.bar([0,.466,.59],[0,.466,.32],.057,cyan).rotateY(a)
    p.bar([0,.86,.59],[0,1.12,.315],.036,steel).rotateY(a)
    p.bar([0,.6,.34],[0,1.16,.34],.035,white).rotateY(a)
    const leg = i*tau/4
    p.bar([0,.405,.42],[0,.173,.831],.074,dark).rotateY(leg)
    p.box([.18,.075,.149],[0,.217,.825],blue).rotateY(leg)
    p.box([.12,.022,.09],[0,.264,.822],cyan).rotateY(leg)
  }

  p.drum(.355,.135,[0,1.165,0],white,.44)
  p.drum(.444,.065,[0,1.252,0],blue)
  p.drum(.435,.081,[0,1.315,0],white,.373)
  p.drum(.331,.018,[0,1.36,0],0x083362)
  // Raised drop on the roof, readable from orbit.
  const drop = new Shape()
  drop.moveTo(0,.242)
  drop.bezierCurveTo(.04,.146,.15,.051,.15,-.064)
  drop.bezierCurveTo(.15,-.264,-.15,-.264,-.15,-.064)
  drop.bezierCurveTo(-.15,.051,-.04,.146,0,.242)
  p.add(new ExtrudeGeometry(drop, { depth:.022, bevelEnabled:false })
    .rotateX(-Math.PI/2).translate(0,1.369,0),cyan)
  const rotor = new Parts()
  for (let i=0; i<3; i++) {
    rotor.hoop(.32,.021,[0,.71+i*.138,0],cyan)
    rotor.box([.085,.06,.035],[0,.71+i*.138,.321],white).rotateY(i*tau/3)
  }
  const separator = rotor.finish()
  station.add(p.finish(),separator)
  return {
    object: station,
    update(seconds: number) { separator.rotation.y = seconds*1.6 },
  }
}
