// Sky, hills and water: small shaders of our own that hand their colours over
// in whole steps, as the ink shader does, so that they sit in the same picture.
import * as THREE from 'three';
import { S } from './place.js';

const NOISE = /* glsl */ `
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float f2(vec2 p) { return n2(p) * .55 + n2(p * 2.1 + 7.0) * .28 + n2(p * 4.3 + 3.0) * .17; }`;
const ours = (vertex, fragment, uniforms, o = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: Object.assign(uniforms, { inkTexels: { value: 0 } }), toneMapped: false, ...o }); m.isInk = true; return m; };

export function makeSky() {
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, under: { value: new THREE.Color() }, hill: { value: new THREE.Color() }, snow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, disc: { value: new THREE.Color() }, night: { value: 0 }, time: { value: 0 } };
  const m = ours(/* glsl */ `varying vec3 at; void main() { at = position; vec3 transformed = position; #include <project_vertex>
}`.replace('#include', '\n#include'), /* glsl */ `varying vec3 at; uniform vec3 top, low, cloud, under, hill, snow, sun, disc; uniform float night, time; ${NOISE}
void main() {
  vec3 d = normalize(at); float y = d.y, a = atan(d.x, d.z);
  float g = clamp(y * 2.1 + .02, 0.0, 1.0); g = floor(sqrt(g) * 9.0 + .5) / 9.0; vec3 c = mix(low, top, g);
  if (night > .5 && y > .06) { vec2 s = floor(d.xz / (y + .3) * 130.0); float k = h2(s + 3.0); if (k > .9955) c = mix(c, vec3(.9, .92, 1.0), k > .9985 ? .95 : .4); }
  float near = dot(d, sun); if (near > .9975) c = disc; else if (near > .985) c = mix(c, disc, .35); else if (near > .95) c = mix(c, disc, .14);
  if (y > .02) { vec2 p = d.xz / (y + .18) * 1.1 + vec2(time * .006, 0.0); p.y *= 1.5; float f = f2(p * 1.6 + 11.0); float lit = f2(p * 1.6 + 11.0 + sun.xz * .22);
    if (f > .56) { vec3 q = f - lit > .015 ? cloud : f > .66 ? under : mix(cloud, under, .45); c = mix(c, q, f > .60 ? .94 : .5); } }
  // hills behind hills: the far ones carry snow
  float r1 = .05 + .17 * f2(vec2(a * 3.0 + 40.0, 1.0)) * (.55 + .45 * cos(a - 3.14159)), r2 = .012 + .075 * f2(vec2(a * 5.0 + 9.0, 4.0)), ridge = n2(vec2(a * 26.0, y * 34.0));
  if (y < r1) { float up = y / r1; c = mix(hill, low, .52); if (up > .62 + ridge * .28) c = mix(snow, low, .3); else if (n2(vec2(a * 20.0 + y * 60.0, y * 20.0)) > .55) c = mix(hill, low, .4); }
  if (y < r2) c = mix(hill, low, ridge > .5 ? .2 : .1);
  vec3 outgoingLight = c; vec4 diffuseColor = vec4(1.0);
  #include <opaque_fragment>
  #include <colorspace_fragment>
}`, u, { side: THREE.BackSide, depthWrite: false });
  const s = new THREE.Mesh(new THREE.SphereGeometry(330, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return { mesh: s, u };
}

export function makeWater(town, height) {
  const pos = [], shore = [], ix = [], wet = height.wet, any = (x, z) => [0, 1, -1].some((i) => [0, 1, -1].some((j) => wet(x + i, z + j)));
  for (let z = -1; z <= town.d; z++) for (let x = -1; x <= town.w; x++) if (any(x, z)) { const n = pos.length / 3; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push((x + i) * S, -0.17, (z + j) * S); shore.push(-height.corner(x + i, z + j) / 0.62); } ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shore', new THREE.Float32BufferAttribute(shore, 1)); g.setIndex(ix); g.computeVertexNormals();
  const u = { deep: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, light: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, time: { value: 0 } };
  const m = ours(/* glsl */ `attribute float shore; varying float sh; varying vec3 at; void main() { sh = shore; at = (modelMatrix * vec4(position, 1.0)).xyz; vec3 transformed = position;
#include <project_vertex>
}`, /* glsl */ `varying float sh; varying vec3 at; uniform vec3 deep, mid, light, foam, sun; uniform float time; ${NOISE}
void main() { float t = floor(time * 6.0) / 6.0; vec2 p = floor(at.xz * 18.0) / 18.0;
  float a = n2(p * vec2(1.4, 3.4) + vec2(t * .5, t * .22)), b = n2(p * vec2(2.9, 6.0) - vec2(t * .4, -t * .3)), k = a * .62 + b * .38, e = sh + (n2(p * 5.0 + t * .4) - .5) * .12;
  vec3 c = k > .72 ? light : k > .5 ? mid : deep; vec3 v = normalize(cameraPosition - at); float gl = dot(normalize(vec3((a - .5) * .5, 1.0, (b - .5) * .5)), normalize(v + sun)); if (gl > .992) c = foam;
  c = mix(c, mid, .55 * smoothstep(.5, .2, sh)); if (e < .33) c = mix(c, foam, .75);
  vec3 outgoingLight = c; vec4 diffuseColor = vec4(1.0);
  #include <opaque_fragment>
  #include <colorspace_fragment>
}`, u); return { mesh: new THREE.Mesh(g, m), u };
}
