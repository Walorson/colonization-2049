import {
  BufferGeometry, Float32BufferAttribute, Group, Points, ShaderMaterial,
} from 'three'
import { black, cyan, dark, orange, Parts, platform, steel, tau, white } from './parts'

const stack = [.39, 1.49, -.29] as const

export function airPlant() {
  const p = platform()
  const plant = new Group()
  const blue = 0x1678ab
  p.box([.98,.49,.79],[-.17,.403,.025],white)
  p.box([1.055,.084,.846],[-.17,.672,.025],dark)
  p.box([1,.042,.82],[-.17,.73,.025],steel)
  p.box([.956,.135,.816],[-.17,.518,.025],blue)
  p.box([.91,.039,.84],[-.17,.54,.025],cyan)
  p.box([.3,.32,.27],[-.17,.29,.535],steel)
  p.box([.205,.274,.022],[-.17,.27,.68],black)
  p.box([.164,.036,.03],[-.17,.362,.693],cyan)

  for (let i=0; i<5; i++) {
    p.box([.177,.018,.02],[-.495,.216+.04*i,.425],dark)
  }
  // Two independently rotating roof fans.
  const fans = [-.395,.064].map(x => {
    const blades = new Parts()
    p.drum(.213,.065,[x,.774,.025],white)
    p.drum(.18,.023,[x,.81,.025],black)
    p.drum(.053,.046,[x,.836,.025],cyan)
    for (let i=0; i<8; i++) {
      blades.box([.047,.015,.122],[0,0,.098],steel)
        .rotateZ(.45).rotateY(i*tau/8)
    }
    const fan = blades.finish()
    fan.position.set(x,.839,.025)
    plant.add(fan)
    return fan
  })
  for (const x of [-.45,-.16,.13]) {
    p.drum(.122,.62,[x,.447,-.566],steel)
    p.oval([.122,.096,.122],[x,.751,-.566],white)
    p.drum(.126,.096,[x,.627,-.566],blue)
    p.bar([x,.744,-.566],[x,.691,-.31],.038,cyan)
  }
  for (const x of [.4,.665]) {
    p.drum(.125,.58,[x,.431,.402],white)
    p.oval([.125,.11,.125],[x,.717,.402],white)
    p.drum(.13,.097,[x,.548,.402],blue)
    p.drum(.13,.054,[x,.336,.402],steel)
    p.bar([x,.799,.402],[.45,.799,-.29],.034,steel)
  }

  const [x,y,z] = stack
  p.drum(.304,.54,[x,.393,z],dark,.26)
  p.drum(.264,.093,[x,.65,z],cyan)
  p.drum(.245,.73,[x,1.055,z],white,.161)
  p.drum(.225,.135,[x,.95,z],blue,.215)
  p.drum(.19,.084,[x,1.295,z],orange,.183)
  p.drum(.208,.089,[x,y-.046,z],steel)
  p.drum(.163,.012,[x,y,z],black)
  p.hoop(.149,.013,[x,y+.01,z],cyan)
  for (let i=0; i<8; i++) {
    p.box([.033,.32,.036],[0,0,.205],steel)
      .rotateX(-.11).rotateY(i*tau/8).translate(x,1.122,z)
  }

  const count = 18
  const puffs = new BufferGeometry()
  const positions = new Float32BufferAttribute(new Float32Array(count*3),3)
  puffs.setAttribute('position',positions)
  const steam = new Points(puffs,new ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms: { size: { value: 1 } },
    vertexShader: `
      uniform float size;
      varying float density;
      void main() {
        float age = position.y / 1.35;
        density = .133 * smoothstep(0.,.16,age) * (1.-smoothstep(.24,1.,age));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = size * (.3+.65*age);
      }
    `,
    fragmentShader: `
      varying float density;
      void main() {
        float d = length(gl_PointCoord-.5)*2.;
        gl_FragColor = vec4(.93,.98,1.,density*(1.-smoothstep(.08,1.,d)));
      }
    `,
  }))
  steam.position.set(x,y,z)
  steam.frustumCulled = false
  steam.renderOrder = 1
  plant.add(p.finish(),steam)

  function update(seconds: number, pixelsPerUnit: number) {
    fans[0].rotation.y = seconds*2.7
    fans[1].rotation.y = -seconds*2.9
    steam.material.uniforms.size.value = pixelsPerUnit
    for (let i=0; i<count; i++) {
      const t = (i/count + seconds*.415)%1
      positions.setXYZ(i,
        t*t*.69 + (.04+t*.105)*Math.sin(7*t+i*2.7),
        1.35*t,
        t*.2 + .09*Math.cos(i*2.1+t*5))
    }
    positions.needsUpdate = true
  }
  return { plant, update }
}
