import { black, dark, orange, platform, steel, tau, white, type XYZ } from './parts'

const teal = 0x008580
const mint = 0x64ffcf
const glass = 0x16465b

export function laboratoryModel(upgraded: boolean) {
  const p = platform()
  // Octagonal clean room with a wraparound observation window and a front airlock.
  p.drum(.66,.13,[0,.19,0],steel,.57,8)
  p.drum(.59,.19,[0,.33,0],white,.59,8)
  p.drum(.58,.16,[0,.49,0],glass,.58,8)
  p.drum(.63,.06,[0,.585,0],teal,.63,8)
  p.drum(.64,.12,[0,.67,0],white,.53,8)
  for (let i=0; i<8; i++) {
    p.box([.058,.36,.076],[0,.417,.575],white).rotateY(i*tau/8)
    p.box([.28,.018,.02],[0,.535,.536],mint).rotateY((i+.5)*tau/8)
  }
  p.box([.38,.42,.3],[0,.335,.649],white)
  p.box([.28,.34,.032],[0,.296,.806],black)
  for (const x of [-.061,.061]) p.box([.11,.298,.03],[x,.28,.826],steel)
  p.box([.19,.035,.034],[0,.503,.806],mint)
  p.box([.36,.05,.11],[0,.15,.86],orange)
  p.drum(.39,.06,[0,.75,0],dark)
  p.hoop(.34,.025,[0,.79,0],mint)
  p.oval([.31,.11,.31],[0,.78,0],teal,24)
  p.bar([-.4,.18,-.49],[-.4,1.04,-.49],.022,steel)
  p.oval([.045,.045,.045],[-.4,1.04,-.49],orange)
  if (!upgraded) return p.finish()

  // Two new side modules and a rooftop double helix suspended between the rings.
  for (const side of [-1,1]) {
    const x = .718*side
    p.box([.26,.24,.22],[.56*side,.36,0],steel)
    p.drum(.235,.15,[x,.2,0],white,.21,12)
    p.drum(.19,.52,[x,.52,0],teal)
    for (const y of [.32,.64,.755]) p.hoop(.185,.021,[x,y,0],mint)
    p.drum(.228,.105,[x,.829,0],white,.173,12)
    p.drum(.118,.024,[x,.89,0],dark)
    p.drum(.081,.028,[x,.9,0],mint)
    p.bar([.32*side,.79,0],[.32*side,1.52,0],.035,steel)
  }
  function strand(i: number, sign: number): XYZ {
    const a = i*tau/18
    return [sign*.2*Math.cos(a),.83+i*.037,sign*.2*Math.sin(a)]
  }
  for (let i=0; i<18; i++) {
    p.bar(strand(i,1),strand(i+1,1),.039,mint)
    p.bar(strand(i,-1),strand(i+1,-1),.039,0x24b6ff)
    if (i%2 === 0) p.bar(strand(i,1),strand(i,-1),.014,white)
  }
  p.hoop(.325,.048,[0,1.53,0],white)
  p.hoop(.325,.026,[0,1.585,0],mint)
  return p.finish()
}
