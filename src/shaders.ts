// The terrain baker stores zero elevation at byte 64, in steps of 0.00025.
const sampleHeight = /* glsl */ `
  float heightAt(vec2 p) {
    return (texture2D(heightMap, p * .5 + .5).r * 255. - 64.) * .00025;
  }
`

// The generated texture contains sunlight and terrain shadows in display RGB.
export const groundVertex = /* glsl */ `
  uniform sampler2D heightMap;
  varying vec3 world;
  ${sampleHeight}

  void main() {
    world = position;
    float h = heightAt(world.xz);
    #if RIM
      world.y = mix(-.054, h, position.y + .5);
    #else
      world.y = h;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.);
  }
`

export const groundFragment = /* glsl */ `
  varying vec3 world;
  uniform sampler2D surface;
  uniform sampler2D wind;

  void main() {
    vec2 p = world.xz;
    vec3 rock = texture2D(surface, p * .5 + .5).rgb;
    float light = dot(p, vec2(-.82, -.57));
    #if RIM
      float grain = texture2D(wind, p * 4. + world.y * 2.).r;
      float strata = world.y * 66. + .4 * texture2D(wind, p).r + grain * .06;
      float bands = .85 + .1 * sin(strata * 5.) + .05 * sin(strata * 16.);
      float stone = smoothstep(-.065, .015, world.y) * (.7 + .6 * grain) * bands;
      rock = vec3(.095,.038,.043) + vec3(.39,.119,.052) * stone * (.86 + .38 * light);
    #else
      float rim = smoothstep(.96, 1., length(p));
      rock *= .99 + light * .16;
      rock += vec3(.38, .15, .043) * rim * (.64 + .52 * light);
    #endif
    gl_FragColor = vec4(rock, 1.);
  }
`

export const airVertex = /* glsl */ `
  varying vec2 p;
  void main() {
    p = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

export const airFragment = /* glsl */ `
  varying vec2 p;
  uniform float layer;
  uniform float time;
  uniform sampler2D wind;
  uniform sampler2D heightMap;
  ${sampleHeight}

  void main() {
    float r = length(p);
    if (layer < .5) {
      float d = max(r - 1., 0.);
      float glow = .27 * exp(-26. * d) + .11 * exp(-7. * d);
      gl_FragColor = vec4(1., .32, .09, glow * (1.-smoothstep(1.3,1.48,r)));
      return;
    }
    if (r > 1.04) discard;
    vec2 q = vec2(p.x + .26 * p.y, p.y - .26 * p.x);
    q.y += .065 * sin(p.x * 6. + layer);
    vec2 uv = q * vec2(.43, .95) + layer * .37;
    float mass = texture2D(wind, uv - time * vec2(.011, .002)).r;
    float wisps = texture2D(wind, uv * 2.8 - time * vec2(.039, .006)).r;
    float cloud = smoothstep(.42, .94, mass * .78 + wisps * .34);
    float h = heightAt(p);
    float fade = (1. - smoothstep(.93,1.04,r)) * smoothstep(.13,.3,r);
    fade *= 1. - smoothstep(.033 * layer - .035, .033 * layer - .011, h);
    gl_FragColor = vec4(1., .65, .355, fade * (.018 + .41 * cloud));
  }
`

export const siteVertex = /* glsl */ `
  attribute float footprint;
  uniform float radiusPx;
  uniform float pixelRatio;
  uniform int selected;
  varying float activeSite;
  void main() {
    activeSite = gl_VertexID == selected ? 1. : 0.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_PointSize = max(31., radiusPx * footprint * 3.4) * pixelRatio;
  }
`

export const siteFragment = /* glsl */ `
  uniform bool upgrading;
  varying float activeSite;
  void main() {
    float r = length(gl_PointCoord - .5) * 2.;
    float aa = .6 * fwidth(r);
    float radius = upgrading ? mix(.69, .79, activeSite) : mix(.45, .71, activeSite);
    float ring = 1. - smoothstep(.052 - aa, .052 + aa, abs(r - radius));
    float glow = 1. - smoothstep(.04, .29, abs(r - radius));
    float opaque = upgrading ? 0. : 1. - activeSite;
    float core = opaque * (1. - smoothstep(.16 - aa, .16 + aa, r));
    vec3 tint = mix(vec3(1.,.72,.24), vec3(.24,1.,.73), activeSite);
    vec3 color = mix(tint, vec3(1.), ring * .62 + core);
    float fill = (1. - smoothstep(radius-aa, radius+aa, r)) * opaque;
    color = mix(color, vec3(.19,.064,.035), fill * (1. - ring) * (1. - core));
    gl_FragColor = vec4(color, max(.84 * fill, max(core, max(ring, .8*glow))));
  }
`
export const skyFragment = /* glsl */ `
  float hash(vec2 p) {
    vec3 v = fract(vec3(p.xyx) * .1031);
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
  }

  void main() {
    vec2 cell = floor(gl_FragCoord.xy / 42.);
    vec2 center = vec2(hash(cell),hash(cell+10.)) * 36. + 3.;
    float d = distance(mod(gl_FragCoord.xy, 42.), center);
    float intensity = pow(hash(cell + 71.), 3.);
    float star = intensity * (.55 * exp(-d*d*1.6) + .08 * exp(-d));
    gl_FragColor = vec4(vec3(.026, .027, .043) + star * vec3(1., .89, .78), 1.);
  }
`
