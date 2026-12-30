import {
  ExtrudeGeometry, Group, Mesh, ShaderMaterial, Shape, SphereGeometry, TorusGeometry,
} from 'three'
import { black, cyan, dark, orange, platform, steel, tau, white } from './parts'

export function habitat() {
  const p = platform()
  p.drum(.88,.22,[0,.23,0],white,.82,48)
  p.drum(.868,.085,[0,.24,0],dark,.846,48)
  p.hoop(.838,.018,[0,.31,0],cyan)
  p.add(new SphereGeometry(1,64,24,0,tau,0,tau/4)
    .scale(.82,.43,.82).translate(0,.34,0),white)

  // Narrow seams between curved photovoltaic cells follow the dome.
  for (let column = 0; column < 32; column++) {
    for (let row = 0; row < 6; row++) {
      const gap = column % 4 === 0 ? .032 : .006
      const endGap = column % 4 === 3 ? .032 : .006
      const panel = new SphereGeometry(1, 4, 3,
        column*tau/32 + gap, tau/32 - gap - endGap, .32 + row*.203, .19)
      p.add(panel.scale(.831,.44,.831).translate(0,.34,0),
        [0x193963,0x235285,0x234572,0x336796][(column + row%2) % 4])
    }
  }

  const profile = new Shape()
  profile.moveTo(.54,.125)
  profile.lineTo(.54,.66)
  profile.lineTo(.68,.58)
  profile.lineTo(.94,.27)
  profile.lineTo(.94,.125)
  profile.closePath()
  for (let i=0; i<8; i++) {
    const yaw = i*tau/8
    const pod = new ExtrudeGeometry(profile, {
      depth:.26, bevelSize:.032, bevelThickness:.042, bevelSegments:1,
    }).translate(0,0,-.13).rotateY(-Math.PI/2)
    p.add(pod,white).rotateY(yaw)
    p.box([.17,.175,.035],[0,.218,.977],dark).rotateY(yaw)
    p.box([.126,.133,.035],[0,.201,.982],steel).rotateY(yaw)
    p.box([.008,.124,.006],[0,.2,1.001],dark).rotateY(yaw)
    for (const x of [-.035,.035]) {
      p.box([.04,.024,.008],[x,.226,1.001],black).rotateY(yaw)
    }
    p.box([.12,.025,.02],[0,.301,.993],cyan).rotateY(yaw)
    p.box([.055,.028,.31],[0,.934,.206],i%2 ? steel : orange)
      .rotateX(.865).rotateY(yaw)
    const rib = new TorusGeometry(1,.018,6,16,tau/4)
      .scale(.84,.452,.84).translate(0,.34,0).rotateY(yaw)
    p.add(rib,white)
  }
  p.drum(.239,.064,[0,.775,0],white,.196)
  p.drum(.14,.02,[0,.815,0],orange)
  p.drum(.098,.023,[0,.835,0],white)
  return p.finish()
}

export function greenhouse() {
  const p = platform()
  p.drum(.94,.092,[0,.16,0],white,.93,48)
  p.drum(.88,.04,[0,.2,0],black,.88,48)
  p.hoop(.925,.025,[0,.223,0],steel)
  // Six beds with a central aisle. Different leaf shapes, fruit and grain heads.
  for (let row=0; row<6; row++) {
    const x = (row-2.5)*.242 + (row<3 ? -.045 : .045)
    const length = 2*Math.sqrt(.8**2 - x*x)
    p.box([.222,.074,length],[x,.244,0],0x936741)
    p.box([.192,.02,length-.04],[x,.286,0],0x3c271a)
    const count = Math.floor(length/.155)
    for (let i=0; i<count; i++) {
      const z = ((i+.5)/count-.5)*length
      const y = .33 + .028*Math.sin(i*18+row)
      if (row === 1 || row === 4) {
        for (const offset of [-.045,.045]) {
          p.bar([x+offset,.29,z],[x+offset,y+.13,z],.011,0xada52f)
          p.oval([.034,.09,.04],[x+offset,y+.13,z],0xfbc641,8)
        }
      } else {
        for (let k=0; k<5; k++) {
          const a = k*tau/5 + i
          const color = [0x8ac429,0x38853c,0x58ab1e,0x2e732d,0x91cf39][k]
          p.oval([.046,.102,.049],[0,0,0],color,8)
            .rotateX(.85).translate(0,.03,.055).rotateY(a).translate(x,y,z)
        }
        if (row === 2 || row === 3) {
          p.oval([.048,.052,.048],[x,y+.11,z],row === 2 ? 0xff4021 : 0xff931e,10)
        }
      }
    }
  }

  for (let i=0; i<6; i++) {
    const arch = new TorusGeometry(.915,.014,6,40,Math.PI)
      .scale(1,.94,1).rotateY(i*tau/12).translate(0,.226,0)
    p.add(arch,white)
  }
  for (const a of [.4,.82,1.22]) {
    p.hoop(.915*Math.cos(a),.011,[0,.226+.86*Math.sin(a),0],white)
  }
  p.drum(.12,.046,[0,1.083,0],white,.09)
  p.box([.24,.236,.21],[0,.26,.88],white)
  p.box([.158,.183,.022],[0,.236,.99],dark)
  p.box([.118,.025,.022],[0,.3,1.004],cyan)

  const farm = new Group()
  const glass = new Mesh(
    new SphereGeometry(.91,48,24,0,tau,0,tau/4).scale(1,.94,1),
    new ShaderMaterial({
      transparent:true, depthWrite:false,
      vertexShader: `
        varying vec3 n;
        void main() {
          n = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec3 n;
        void main() {
          vec3 normal = normalize(n);
          float rim = pow(1. - max(normal.z,0.), 2.);
          vec3 sun = normalize(mat3(viewMatrix) * vec3(-.8,1.,-.55));
          float glint = pow(max(dot(reflect(-sun,normal),vec3(0.,0.,1.)),0.),36.);
          gl_FragColor = vec4(mix(vec3(.39,.84,1.),vec3(1.),glint),.09+.59*rim+.82*glint);
        }
      `,
    }),
  )
  glass.position.y = .226
  glass.renderOrder = 0
  farm.add(p.finish(),glass)
  return farm
}
