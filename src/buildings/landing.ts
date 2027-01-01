import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three'

// A short, irregular ring of sand. Each puff expands and rises as it loses speed.
export function landingDust() {
  const count = 54
  const seeds = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    seeds[i*3] = i * Math.PI * 2 / count
    seeds[i*3+1] = Math.random()
    seeds[i*3+2] = Math.random()
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(seeds, 3))
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { age: { value: 0 }, size: { value: 0 } },
    vertexShader: `
      uniform float age;
      uniform float size;
      varying float opacity;
      varying float tint;
      void main() {
        float t = clamp((age - .085 * position.y) / (.74 + position.z * .25), 0., 1.);
        float spread = 1. - pow(1. - t, 3.);
        vec2 dir = vec2(cos(position.x), sin(position.x));
        vec2 xz = dir * (.84 + spread * (.28 + position.y * .76));
        xz.x += .4 * t * t;
        float lift = .08 + (.35 + position.z) * t;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(xz.x, lift, xz.y, 1.);
        gl_PointSize = size * (.44 + .55 * position.z + .8 * t);
        tint = position.z;
        opacity = .48 * smoothstep(0., .08, t) * (1. - smoothstep(.08, 1., t));
      }
    `,
    fragmentShader: `
      varying float opacity;
      varying float tint;
      void main() {
        vec2 p = (gl_PointCoord - .5) * 2.;
        float falloff = 1. - smoothstep(.03, 1., length(p));
        vec3 sand = mix(vec3(.84,.37,.16), vec3(1.,.84,.58), tint);
        gl_FragColor = vec4(sand, opacity * falloff);
      }
    `,
  })
  const dust = new Points(geometry, material)
  dust.frustumCulled = false
  dust.renderOrder = 3
  return dust
}
