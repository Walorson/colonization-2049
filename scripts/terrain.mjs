/** Bake the Mars relief and sunlit surface. Run with npm run terrain. */
import sharp from 'sharp'
import { buildSites } from '../src/buildSites.js'

const size = 3072
const radius = size / 2
const height = new Float32Array(size * size)
const dust = new Float32Array(height.length)
const ice = new Float32Array(height.length)
const clamp = t => Math.max(0, Math.min(1, t))
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const bell = x => Math.exp(-x * x)
let seed = 2049
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

const lattice = Float32Array.from({ length: 65536 }, () => random() * 2 - 1)
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  const k = i + j * 397
  const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j)
  return (1 - v) * ((1 - u) * lattice[k & 65535] + u * lattice[(k + 1) & 65535])
    + v * ((1 - u) * lattice[(k + 397) & 65535] + u * lattice[(k + 398) & 65535])
}

function terrainNoise(x, y, octaves, gain = 0.53, ridges = false) {
  let total = 0, amplitude = 1
  for (let i = 0; i < octaves; i++) {
    const n = noise(x, y)
    total += amplitude * (ridges ? 0.4 - Math.abs(n) : n)
    amplitude *= gain
    const next = 1.64 * x - 1.23 * y + 93
    y = 1.23 * x + 1.64 * y - 104
    x = next
  }
  return total
}

// A branching system of chasms. Taper each fault towards both ends.
const faults = [
  [-.52,.23, .19,.37, .055], [-.16,.313, .48,.54, .062],
  [.26,.459, .76,.405, .047], [.55,.442, .85,.31, .022],
  [.06,.38, .36,.27, .019], [-.44,.27, -.16,.22, .021],
  [-.36,.27, -.51,.12, .016], [.32,.48, .57,.71, .018],
  [.4,.51, .64,.52, .022], [.11,.43, -.35,.28, .021],
]
function canyon(x, y) {
  let depth = 0
  for (const [a,b,c,d,w] of faults) {
    const dx = c-a, dy = d-b
    const t = ((x-a)*dx + (y-b)*dy) / (dx*dx + dy*dy)
    if (t <= 0 || t >= 1) continue
    const taper = 4*t*(1-t)
    const dist = Math.abs((x-a)*dy - (y-b)*dx) / Math.sqrt(dx*dx+dy*dy)
    const f = dist / (w * Math.sqrt(taper))
    depth = Math.max(depth, (.45 + .55*taper) * (smooth(1,.27,f)*.8 + smooth(1.7,.1,f)*.2))
  }
  return depth
}

function volcano(x, y, r, h) {
  const d = Math.sqrt(x*x+y*y) / r
  if (d > 1.4) return 0
  const flutes = terrainNoise(x*32, y*32, 5, .46, true)
  const edge = d + .09 * flutes
  return h * smooth(1.4,1.05,d) * (.86 * bell(d * 1.72) + .13 * smooth(1, .9, edge)
    + .09 * flutes * smooth(1.25, .6, d) * smooth(.14,.4,d)
    - .32 * smooth(.24,.165,d + .03*flutes))
}

function sculpt(x, y, i) {
  const r = Math.sqrt(x*x+y*y)
  if (r > 1.015) return
  const u = x + .036 * terrainNoise(7*x,7*y,6)
  const v = y + .039 * terrainNoise(7*y+37,7*x,6)
  const hills = terrainNoise(4*u+18, 5*v, 5, .47)
  const ripple = terrainNoise(29*u, 33*v, 5, .52)
  const rock = terrainNoise(10*x + u*2, 12*y, 7, .455, true)
  const rough = smooth(.0, 1.18, hills + .1*ripple)
  const belt = bell((v + .36 + .23*Math.sin(u*6)) * 6)
  const peaks = clamp(.86 * rough + .7 * belt * smooth(-.72,.38,hills))
  const sand = terrainNoise(3*u-13, 4*v, 7, .61)
  let h = .007*hills + .0007*ripple + peaks*(.029 + .034*rock + .0014*ripple)
  let pigment = .555 + .156*sand + .036*ripple - .122*peaks + .06*rock

  if (y > .05 && y < .78) {
    const depth = canyon(u, v)
    h -= depth*(.048 + .004*ripple)
    pigment -= .16*depth
  }
  h *= .36 + .64*smooth(.068,.215,Math.hypot(x+.48,y+.27))
  h += volcano(x+.48, y+.27, .21, .113)
    + volcano(x+.22, y+.53, .119, .061)
    + volcano(x+.1, y+.699, .084, .048)

  if (r < .32) {
    const angle = Math.atan2(y,x)
    const shelf = r + .02*hills + .019*ripple + .017*Math.sin(5*angle + 22*r) + .013*rock
    const snow = smooth(.203,.182, shelf)
    const layer = Math.sin(shelf*144 + 3*angle + .4*ripple)
    h = h*(1-.64*snow) + .011*snow + .037*smooth(.2,0,shelf)
      + snow*(.012*rock + .001*layer)
    ice[i] = clamp(snow + smooth(.264, .18, shelf) * smooth(-.15, .55, rock-ripple*.5))
  }
  height[i] = h
  dust[i] = pigment
}

function crater(cx, cy, r, strength) {
  const px = (cx+1)*radius, py = (cy+1)*radius, scale = r*radius
  const reach = 1.7 * scale
  for (let y = Math.max(0, Math.floor(py-reach)); y < Math.min(size, py+reach); y++) {
    for (let x = Math.max(0, Math.floor(px-reach)); x < Math.min(size, px+reach); x++) {
      const i = y*size+x
      const d = Math.hypot(x-px,y-py) / scale
      if (d >= 1.7) continue
      const cracks = terrainNoise(6*x/scale,6*y/scale,4)
      const t = d + .021*cracks
      const rim = bell((t-1)*6)
      const bowl = smooth(1.01, .5, t)
      const ejecta = (1 + cracks) * smooth(1.62, 1, d)
      const mound = r > .049 ? .082*bell(t*6) : 0
      // Large impacts flatten pre-existing ridges inside the basin.
      if (r > .045) height[i] *= 1 - .84*bowl
      height[i] += strength*r*(.155*rim - .24*bowl + .023*ejecta + mound)
      dust[i] += strength*(.11*rim - .077*bowl + .029*ejecta)
    }
  }
}

for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) sculpt(x/radius-1,y/radius-1,y*size+x)
}
const basins = [[.545,-.265,.137],[-.57,.49,.096],[.12,.752,.071],
  [.726,.101,.078],[-.73,-.037,.051],[-.72,.35,.038],[.277,-.679,.06],[.333,.084,.044]]
for (const [x,y,r] of basins) crater(x,y,r,.93)
for (let n = 0; n < 3200; n++) {
  const x = 2*random()-1, y = 2*random()-1
  const r = .0016 + .041 * random()**14
  if (Math.hypot(x,y) > 1-r || Math.hypot(x,y) < .21+r || Math.hypot(x+.48,y+.27) < .19) continue
  if (basins.some(([a,b,s]) => Math.hypot(x-a,y-b)<s+r)) continue
  if (r > .012 && random() < .64) continue
  crater(x,y,r,.26 + .74*random())
}
// Feather the last few pixels into a continuous equator.
for (let i=0; i<height.length; i++) {
  const x = (i%size)/radius-1, y = Math.floor(i/size)/radius-1
  const r = Math.sqrt(x*x+y*y)
  const pole = smooth(.265, .18, r)
  height[i] *= (.095 + .54*pole) * smooth(1, .956, r)
  ice[i] *= smooth(.263, .236, r)
}
// Level each foundation, blending the edges back into the shallow relief.
for (const {x,z} of buildSites) {
  const cx = (x+1)*radius, cy = (z+1)*radius
  const reach = .067*radius
  for (let row = Math.max(0, Math.floor(cy-reach)); row < Math.min(size, cy+reach); row++) {
    for (let col = Math.max(0, Math.floor(cx-reach)); col < Math.min(size, cx+reach); col++) {
      const d = Math.hypot(col-cx,row-cy) / radius
      height[row*size+col] *= smooth(.03, .067, d)
    }
  }
}
console.log('Relief complete')

// Trace light from the upper left. The previous row carries the horizon
// so large mountains can shade distant plains in a single pass.
const rgb = Buffer.alloc(height.length*3)
const horizon = new Float32Array(height.length)
const elevation = Buffer.alloc(height.length, 64)
const colors = [[66,30,34],[125,50,35],[187,72,37],[223,103,49],[242,149,82],[255,196,129]]
const mix = (a,b,f) => a+(b-a)*f
function shade(x,y,i) {
  const h = height[i]
  elevation[i] = Math.round(255*clamp((h + .016)/.06375))
  const dx = (height[i+1] - height[i-1]) * radius*.5
  const dy = (height[i+size] - height[i-size]) * radius*.5
  const normal = 1/Math.sqrt(1+dx*dx+dy*dy)
  const incoming = .5*(horizon[i-size-1]+horizon[i-size-2]) - 1.15/radius
  horizon[i] = Math.max(h,incoming)
  const sun = smooth(-.002, .0003, h-incoming)
  const diffuse = clamp((.7*dx + .468*dy + .54)*normal)
  let cavity = 0
  for (const step of [3,9,27,81]) {
    const v = step*size
    const avg = (height[i-v]+height[i+v]+height[i+step]+height[i-step])*.25
    if (Number.isFinite(avg)) cavity += (avg-h)*radius/step
  }
  const ao = clamp(.88 - .45*cavity)
  const grain = (random()+random()-1)*10
  const value = clamp(dust[i] + .23*(normal-1) + .05*h*10) * 4.99
  const k = Math.floor(value)
  const snow = ice[i]
  for (let c = 0; c < 3; c++) {
    const albedo = mix(colors[k][c],colors[k+1][c],value-k)
    const ambient = [.46,.38,.42][c]*ao
    const ground = albedo*(ambient + sun*diffuse*[1.02,1.14,1.09][c]) + [8,5,12][c]
    const frost = [111,145,179][c]*ao + [238,195,146][c]*sun*diffuse
    const tone = mix(ground,frost,snow) + grain
    rgb[i*3+c] = Math.max(0, Math.min(255, tone > 232 ? 232 + 23*Math.tanh((tone-232)/26) : tone))
  }
}

for (let y=1; y<size-1; y++) {
  for (let x=2; x<size-1; x++) shade(x,y,y*size+x)
}
// Extend border texels at the four points where the circle touches the image.
for (let row=1; row<size-1; row++) {
  const start = row*size*3, end = start+size*3
  rgb.copy(rgb, start, start+6, start+12)
  rgb.copy(rgb, end-3, end-6, end-3)
}
rgb.copy(rgb, 0, size*3, size*6)
rgb.copy(rgb, rgb.length-size*3, rgb.length-size*6, rgb.length-size*3)
const surface = sharp(rgb, {raw: {width:size,height:size,channels:3}})
await surface.webp({quality: 90}).toFile('public/mars/surface.webp')
await sharp(elevation, {raw: {width:size,height:size,channels:1}})
  .resize(1024).greyscale().png().toFile('public/mars/height.png')

// Seamless dust field for the moving layers in the atmosphere.
const wind = Buffer.alloc(512 * 512)
function clouds(u,v) {
  return terrainNoise(u*5,v*5,7,.6)
}
for (let i=0; i<wind.length; i++) {
  const x = (i%512)/512, y = Math.floor(i/512)/512
  const a = smooth(0,1,x), b = smooth(0,1,y)
  const n = mix(mix(clouds(x,y),clouds(x-1,y),a),mix(clouds(x,y-1),clouds(x-1,y-1),a),b)
  wind[i] = 255 * clamp(.5 + .32*n)
}
await sharp(wind,{raw:{width:512,height:512,channels:1}}).greyscale().png().toFile('public/mars/wind.png')
