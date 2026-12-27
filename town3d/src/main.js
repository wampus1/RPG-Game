// A town of Tessera's to walk about in. ArtSystem's 3D pixels draw it, its ink
// shader colours it; the hands go on a sheet of their own in front.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js';
import { Pixels } from '../vendor/artsystem-pixels.js';
import { ink } from '../vendor/artsystem-ink.js';
// What's solid, and what burns, comes with the models.
import { Solids } from '../vendor/artsystem-solid.js';
import { Fire } from '../vendor/artsystem-fire.js';
import { S, layout, makeHeight } from './place.js';
import { makeGround, noise } from './ground.js';
import { makeSky, makeWater } from './sky.js';
import { makeWays } from './walk.js';
import { Person } from './folk.js';
import { FOLK } from './people.js';
import { Hands } from './hands.js';
import { sound, wake } from './sound.js';

const $ = (id) => document.getElementById(id), ask = new URLSearchParams(location.search), ROWS = Number(ask.get('rows')) || 270;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.05, 900); camera.rotation.order = 'YXZ'; scene.fog = new THREE.Fog(0xffffff, 40, 170);
const loader = new GLTFLoader(), kept = new Map();
const TWOSIDED = /^b\d|grass|fern|reeds|wheat|flower/, LOW = /^(grass1|fern|flower\d|mushrooms|rug|runner)$/;
const model = (name) => { if (!kept.has(name)) kept.set(name, loader.loadAsync(`models/${name}.glb`).then((g) => ink(g, { follow: 0.7 })).then((g) => { g.scene.traverse((q) => { if (q.isMesh) { for (const m of [q.material].flat()) if (TWOSIDED.test(name)) m.side = THREE.DoubleSide; q.castShadow = !LOW.test(name); q.receiveShadow = true; } }); return g; })); return kept.get(name); };

const SMALL = { mug: 0.66, apple: 0.6, bread: 0.8, candle: 0.85 }; // drawn large, for the detail; set out at their size

// ---- the light of the day
const sun = new THREE.DirectionalLight(0xffffff, 3), sky = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target, sky);
const lamps = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffb060, 0, 10, 1.6); scene.add(l); return l; }), candle = new THREE.PointLight(0xffb860, 0, 7, 1.5); scene.add(candle);
const DAY = [
  { name: 'morning', dir: [0.55, 0.72, 0.5], sun: ['#fff0d0', 3.1], sky: ['#dce8ff', '#a89a80', 1.35], top: '#3f7fc8', low: '#c4dcec', cloud: '#fffaf0', under: '#a8bcd8', hill: '#5a7a90', snow: '#f4f8ff', disc: '#fff8d8', fog: '#b8d0e0', night: 0, hand: [1, 1, 1], lamps: 0, water: ['#24506c', '#3a7890', '#6cb0b4', '#e8f8f0'] },
  { name: 'evening', dir: [-0.78, 0.34, 0.42], sun: ['#ffa860', 3.0], sky: ['#b0a0d8', '#8a6058', 1.05], top: '#3c3c80', low: '#f4a878', cloud: '#ffc890', under: '#a8688c', hill: '#4c4470', snow: '#f8b8a0', disc: '#fff0b0', fog: '#c8909a', night: 0, hand: [1, 0.86, 0.8], lamps: 0.75, water: ['#30345c', '#6c5478', '#d88c78', '#ffe0b0'] },
  { name: 'night', dir: [0.42, 0.78, -0.4], sun: ['#7c98e0', 1.05], sky: ['#5a70b8', '#2c3050', 0.62], top: '#0c1230', low: '#2a3a68', cloud: '#4a5c90', under: '#28345c', hill: '#1a2448', snow: '#8094c8', disc: '#f0f4ff', fog: '#1c2850', night: 1, hand: [0.56, 0.62, 0.86], lamps: 1, water: ['#0e1838', '#1c2c58', '#4868a0', '#c0d0f8'] },
];
let day = DAY[Math.max(0, DAY.findIndex((d) => d.name === ask.get('time')))], heaven, water; const sunDir = new THREE.Vector3();
function setDay(d) {
  day = d; sunDir.set(...d.dir).normalize(); sun.color.set(d.sun[0]); sky.color.set(d.sky[0]); sky.groundColor.set(d.sky[1]); scene.fog.color.set(d.fog);
  for (const k of ['top', 'low', 'cloud', 'under', 'hill', 'snow', 'disc']) heaven.u[k].value.set(d[k]); heaven.u.sun.value.copy(sunDir); heaven.u.night.value = d.night; scene.background = new THREE.Color(d.low);
  ['deep', 'mid', 'light', 'foam'].forEach((k, i) => water.u[k].value.set(d.water[i])); water.u.sun.value.copy(sunDir);
}

// ---- what is said, and what's under the eye
let saying = 0; const say = (who, text) => { const b = $('say'); b.textContent = ''; const n = document.createElement('b'); n.textContent = who; b.append(n, text); b.style.display = 'block'; saying = 2.6 + text.length * 0.055; };
const me = { x: 34.6 * S, y: 0, z: 10.6 * S, vx: 0, vy: 0, vz: 0, yaw: 2.86, pitch: 0, eye: 1.62, step: 0, speed: 0, turn: [0, 0], fall: 0, air: false, sit: null, coins: 5, eyeY: 1.62, onto: 0 };
for (const k of ['x', 'z']) if (ask.has(k)) me[k] = Number(ask.get(k)) * S; for (const k of ['yaw', 'pitch']) if (ask.has(k)) me[k] = Number(ask.get(k));
const coins = () => { $('coins').textContent = `${me.coins} coin${me.coins === 1 ? '' : 's'}`; };

async function build() {
  const town = await (await fetch('town.json')).json(), height = makeHeight(town), plan = layout(town, height), names = new Set([...plan.models.map((m) => m.name), ...FOLK.map((f) => f.model), 'mug', 'apple', 'bread', 'candle', 'old_hound', 'war_eagle']);
  let done = 0; const hands = new Hands($('over'));
  await Promise.all([hands.load(), document.fonts.ready, ...[...names].map((n) => model(n).then(() => { $('go').textContent = `Loading… ${Math.round((++done / names.size) * 100)}%`; }))]);
  const got = Object.fromEntries(await Promise.all([...names].map(async (n) => [n, await kept.get(n)])));
  scene.add(makeGround(town, height)); water = makeWater(town, height); scene.add(water.mesh); heaven = makeSky(); scene.add(heaven.mesh);

  // Everything that stands still, gathered by kind and by neighbourhood: a call or two for each.
  const world = new Solids(), fire = new Fire(), heaps = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), moving = [];
  for (const m of plan.models) {
    if (m.moves) { m.obj = SkeletonUtils.clone(got[m.name].scene); m.obj.rotation.order = 'YXZ'; m.obj.position.set(m.x, m.y, m.z); m.obj.rotation.y = m.rot; m.obj.scale.setScalar(m.k); scene.add(m.obj); moving.push(m); m.solid = world.add(m.obj, { moves: true, name: m.name }); fire.add(m.obj); continue; }
    let rot = m.rot; if (m.along) rot = m.along[0] ? 0 : Math.PI / 2; const key = `${m.name}|${Math.floor(m.x / 18)}|${Math.floor(m.z / 18)}`; if (!heaps.has(key)) heaps.set(key, []); const put = new THREE.Matrix4().compose(new THREE.Vector3(m.x, m.y, m.z), Q.setFromAxisAngle(UP, rot).clone(), new THREE.Vector3(m.k, m.k, m.k)); heaps.get(key).push(put); world.add(got[m.name].scene, { at: put, name: m.name }); fire.add(got[m.name].scene, { at: put });
  }
  for (const [key, list] of heaps) { const g = got[key.split('|')[0]].scene; g.updateMatrixWorld(true); g.traverse((q) => { if (!q.isMesh) return; const i = new THREE.InstancedMesh(q.geometry, q.material, list.length); list.forEach((w, k) => i.setMatrixAt(k, M.multiplyMatrices(w, q.matrixWorld))); i.castShadow = q.castShadow; i.receiveShadow = true; i.computeBoundingSphere(); scene.add(i); }); }

  const ways = makeWays(town, plan.solids, height), folk = FOLK.map((o) => new Person(o, got[o.model], ways, height)); for (const p of folk) { scene.add(p.root); p.solid = world.add(p.root, { moves: true, name: p.name }); }
  const beast = (name, x, y, z, rot) => { const root = SkeletonUtils.clone(got[name].scene), mix = new THREE.AnimationMixer(root), c = got[name].animations.find((q) => q.name === 'idle'); root.position.set(x * S, y, z * S); root.rotation.y = rot; if (c) mix.clipAction(c).play(); scene.add(root); world.add(root, { moves: true, name }); return { root, mix }; };
  const beasts = [beast('old_hound', 31.7, 0, 32.6, 1.3), beast('war_eagle', 7.6, 1.62, 34.6, 2.2)]; plan.uses.push({ kind: 'pet', x: 31.6 * S, y: 0.75, z: 32.8 * S });
  const setOut = (u) => { const m = got[u.item].scene.clone(); m.position.set(u.x, u.y, u.z); m.rotation.y = u.x * 7; m.scale.setScalar(SMALL[u.item]); scene.add(m); for (const s of fire.add(m)) s.on = !u.snuffed; u.obj = m; };
  for (const u of plan.uses) if (u.kind === 'take') setOut(u);
  for (const b of plan.solids) if (b.seat) plan.uses.push({ kind: 'sit', x: (b.x0 + b.x1) / 2, y: 0.6, z: (b.z0 + b.z1) / 2, h: b.y1 });

  setDay(day); const px = new Pixels(renderer, scene, camera, { rows: ROWS, cell: 0.8, outline: 0.75, shadows: 2, far: 400 });
  px.fire = fire; 
  for (const m of moving) px.moving(m.obj); for (const p of folk) px.moving(p.root); for (const b of beasts) px.moving(b.root);
  return { town, height, plan, hands, moving, folk, beasts, px, setOut, ways, world, scene, fire };
}

// ---- moving about
const R = 0.27, STEP = 0.32;
function run(W) {
  const { town, height, plan, hands, moving, folk, beasts, px, setOut, world } = W, WHO = { r: R, tall: 1.65, step: STEP }, solids = plan.solids, keys = new Set(), down = [false, false]; let on = false, last = performance.now(), aim = null, clock = 0, indoors = 0, bird = 4;
  const inside = (x, z) => town.buildings.findIndex((b) => x > b.x * S && z > b.z * S && x < (b.x + b.w) * S && z < (b.z + b.d) * S);
  const lit = plan.lights.map((l) => ({ ...l, home: inside(l.x, l.z) }));
  const hits = (x, z, y) => !world.free(x, y, z, WHO);
  const under = (x, z, y) => world.ground(x, z, y, { r: R * 0.7, step: STEP, floor: height.at(x, z) });
  const footing = () => { if (me.onto > 0.05 && inside(me.x, me.z) < 0) return 'f'; if (inside(me.x, me.z) >= 0) return 'f'; if (height.at(me.x, me.z) < -0.12) return 'w'; return (town.rows[Math.floor(me.z / S)] || '')[Math.floor(me.x / S)] || 'g'; };
  me.y = under(me.x, me.z, 0.3);
  const fwd = new THREE.Vector3(), v = new THREE.Vector3(), grips = [null, null];

  // What a hand would find: the nearest thing to where the eye rests.
  const LABEL = { take: (u) => `${u.item === 'mug' ? 'Ale' : u.item === 'bread' ? 'Bread' : u.item === 'candle' ? 'Candle' : 'Apple'}${u.cost ? ' · a coin' : ''}`, door: (u) => (u.want ? 'Close' : 'Open'), chest: (u) => (u.want ? 'Close' : 'Open'), bell: () => 'Ring', read: (u) => u.who, sit: () => 'Sit', pet: () => 'Pat the hound', talk: (u) => u.who.name };
  const soon = []; const later = (f, ms) => soon.push([clock + ms / 1000, f]);
  function look() {
    camera.getWorldDirection(fwd); let best = null, score = 0.3; const home = inside(me.x, me.z), E = camera.position;
    const consider = (u, x, y, z, reach, wide = 1) => { v.set(x - E.x, y - E.y, z - E.z); const d = v.length(); if (d > reach) return; const a = Math.acos(Math.max(-1, Math.min(1, v.dot(fwd) / d))) / wide, s = a * (0.6 + d * 0.22); if (s < score) { score = s; best = u; } };
    for (const u of plan.uses) { if (u.gone || (u.kind === 'sit' && me.sit) || Math.abs(u.x - E.x) > 3.4 || Math.abs(u.z - E.z) > 3.4) continue; if (u.kind !== 'door' && inside(u.x, u.z) !== home) continue; if (u.kind === 'door') { const a = u.open * 1.75, l = 0.75; if (u.want) consider(u, u.hx - Math.cos(u.rot) * l + Math.cos(u.rot + a) * l, E.y - 0.3, u.hz + Math.sin(u.rot) * l - Math.sin(u.rot + a) * l, 2.2, 1.7); else consider(u, u.x, E.y - 0.25, u.z, 2.5, 2.1); } else consider(u, u.x, u.y, u.z, u.kind === 'sit' ? 2 : 2.4, u.kind === 'take' ? 1.25 : u.kind === 'sit' ? 0.8 : 1.4); }
    for (const p of folk) consider(p.use ??= { kind: 'talk', who: p }, p.x, p.root.position.y + 1.25, p.z, 2.9, 1.9);
    return best;
  }
  // The edge of something to hang on to: higher than a step, no higher than an arm.
  function ledge() {
    const c = Math.sin(me.yaw) * -1, d = -Math.cos(me.yaw); let best = null, near = 1.15;
    for (const b of solids) { if (!b.on || b.wall || b.floor || b.door || b.y1 < me.y + 0.45 || b.y1 > me.y + 2.35) continue; const x = Math.max(b.x0, Math.min(b.x1, me.x + c * 0.5)), z = Math.max(b.z0, Math.min(b.z1, me.z + d * 0.5)), l = Math.hypot(x - me.x, z - me.z); if (l < near && (x - me.x) * c + (z - me.z) * d > -0.05) { near = l; best = { x, y: b.y1, z }; } }
    if (best) { const y = world.ground(best.x, best.z, best.y, { r: 0.25, step: 0.3 }); if (y > best.y - 0.3) best.y = y; }
    return best;
  }
  function act(i) {
    const h = hands.two[i], u = aim;
    if (h.item && (!u || u.kind === 'sit')) { // to the mouth, or no use for it
      if (h.item === 'candle') { h.snuffed = !h.snuffed; sound('take'); return; }
      h.bite = 0.7; h.left = (h.left ?? 3) - 1; sound(h.item === 'mug' ? 'drink' : 'eat'); if (h.left <= 0) later(() => { if (h.item === 'mug') { say('You', 'Empty. Good ale, or you were thirsty; it’s hard to tell from inside.'); } h.item = null; h.left = undefined; }, 550); return;
    }
    if (!u) { const g = ledge(); if (g) { const side = i ? 1 : -1; grips[i] = { x: g.x + Math.cos(me.yaw) * side * 0.17, y: g.y, z: g.z - Math.sin(me.yaw) * side * 0.17 }; hands.put(i, 'grab', new THREE.Vector3(grips[i].x, grips[i].y, grips[i].z), 1e9); sound('grab'); return; } hands.put(i, 'open', null, 0.25); h.vy = -420; sound('miss'); return; }
    if (h.item && u.kind !== 'talk' && u.kind !== 'read') { say('You', 'That hand’s full.'); return; }
    const p = new THREE.Vector3(u.x, u.y, u.z);
    if (u.kind === 'door') { const y = me.y + 1.02, a = u.rot + u.open * 1.75, base = u.model.obj.position, l = 0.94; u.grip = i; p.set(base.x + Math.cos(a) * l, y, base.z - Math.sin(a) * l); hands.put(i, 'grab', p, 0.75); u.want = u.want ? 0 : 1; u.pull = { hand: i, p }; if (!u.want) u.body.on = false; later(() => sound('door', !!u.want), 130); }
    else if (u.kind === 'chest') { hands.put(i, 'grab', p, 0.6); u.want = u.want ? 0 : 1; sound('chest'); if (u.coins) { const n = u.coins; u.coins = 0; later(() => { me.coins += n; coins(); sound('coin'); say('The chest', n === 1 ? 'One coin, and a button. You leave the button.' : `${n} coins under a folded blanket. You put the blanket back.`); }, 550); } }
    else if (u.kind === 'take') {
      if (u.cost) { if (me.coins < u.cost) { say(u.item === 'mug' ? 'Oda’s Tomas' : 'Maren', 'That’s a coin, and you haven’t got one. I’m sorry, I can hear that you haven’t.'); return; } me.coins -= u.cost; coins(); sound('coin'); } else sound('take');
      hands.put(i, 'open', p, 0.22); later(() => { h.item = u.item; h.left = 3; h.snuffed = !!u.snuffed; }, 200); if (!u.many) { u.gone = true; later(() => { u.obj.visible = false; px.touch(); }, 200); }
    }
    else if (u.kind === 'bell') { hands.put(i, 'grab', p, 0.7); u.swing = 1; sound('bell'); const g = folk.find((f) => f.bell); if (Math.hypot(g.x - me.x, g.z - me.z) < 16) later(() => { g.busy = 4; say(g.name, g.bell); }, 1100); }
    else if (u.kind === 'read') { hands.put(i, 'point', p, 1.1); u.n = ((u.n ?? -1) + 1) % u.text.length; say(u.who, u.text[u.n]); }
    else if (u.kind === 'pet') { hands.put(i, 'open', p.setY(0.95), 1); say('The hound', 'It leans on your hand with its whole weight, which isn’t much, and looks at the guardhouse door.'); }
    else if (u.kind === 'sit') { me.sit = u; me.vx = me.vz = 0; sound('step', 'f'); }
    else if (u.kind === 'talk') { const q = u.who; q.busy = 7; hands.put(i, 'open', null, 0.7); h.vy = -260; say(q.name, q.says[q.line % q.says.length]); q.line++; sound('talk'); }
  }
  function letGo(i) { if (grips[i]) { grips[i] = null; hands.free(i); } }
  function lay() { // puts something down where one's looking, on whatever's there
    const i = hands.two[1].item ? 1 : 0, h = hands.two[i]; if (!h.item) return; const x = me.x - Math.sin(me.yaw) * 0.8, z = me.z - Math.cos(me.yaw) * 0.8; const y = world.ground(x, z, me.y + 1.1, { r: 0.05, step: STEP, floor: height.at(x, z) });
    if (!world.free(x, y, z, { r: 0.1, tall: 0.3, step: 0.03 })) return; const u = { kind: 'take', item: h.item, snuffed: h.snuffed, x, y: y + 0.01, z }; setOut(u); plan.uses.push(u); h.item = null; hands.put(i, 'open', new THREE.Vector3(x, y + 0.1, z), 0.3); sound('take'); px.touch();
  }

  // ---- the mouse and the keys
  const view = $('view'); let drag = false;
  const start = () => { on = true; $('start').style.display = 'none'; wake(); try { view.requestPointerLock?.()?.catch?.(() => { drag = true; }); } catch { drag = true; } };
  $('start').onclick = start; $('go').textContent = 'Click to walk in';
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === view) drag = false; else if (!drag) { on = false; keys.clear(); $('start').style.display = ''; $('go').textContent = 'Click to go on'; } });
  document.addEventListener('pointerlockerror', () => { drag = true; }); let turned = [0, 0];
  document.addEventListener('mousemove', (e) => { if (!on || (document.pointerLockElement !== view && !(drag && e.buttons))) return; const s = 0.0022, a = -e.movementX * s, b = -e.movementY * s; me.yaw += a; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch + b)); turned[0] += a; turned[1] += b; });
  document.addEventListener('mousedown', (e) => { if (!on || (e.target.closest && e.target.closest('#start'))) return; const i = e.button === 2 ? 1 : e.button === 0 ? 0 : -1; if (i >= 0 && !down[i]) { down[i] = true; act(i); } });
  document.addEventListener('mouseup', (e) => { const i = e.button === 2 ? 1 : 0; down[i] = false; letGo(i); }); document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => { if (!on || e.ctrlKey || e.metaKey) return; if (e.code === 'Space') e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (e.code === 'KeyT') { setDay(DAY[(DAY.indexOf(day) + 1) % 3]); px.touch(); } if (e.code === 'KeyQ') lay(); if (e.code === 'Space') jump(); }); document.addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); down.fill(false); letGo(0); letGo(1); });
  function jump() {
    if (me.sit) { me.sit = null; return; } const g = grips[0] || grips[1];
    if (g) { const up = Math.max(0.3, g.y - me.y + 0.18); me.vy = Math.sqrt(2 * 13 * up); me.climb = { t: 0.9, x: -Math.sin(me.yaw), z: -Math.cos(me.yaw), y: g.y }; letGo(0); letGo(1); me.air = true; sound('grab'); for (const h of hands.two) h.tired = Math.min(1, h.tired + 0.12); } else if (!me.air) { me.vy = 4.6; me.air = true; sound('step', footing()); }
  }

  function tick(dt, show = true) {
    clock += dt; for (let i = soon.length - 1; i >= 0; i--) if (soon[i][0] <= clock) soon.splice(i, 1)[0][1](); me.turn = [turned[0] / Math.max(dt, 0.001) / 6, turned[1] / Math.max(dt, 0.001) / 6]; turned = [0, 0];
    let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0); if ((f || s) && me.sit) me.sit = null;
    const l = Math.hypot(f, s) || 1, wet = height.at(me.x, me.z) < -0.15, pace = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.4 : 2.9) * (wet ? 0.6 : 1), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); let wx = ((-sy * f + cy * s) / l) * pace, wz = ((-cy * f - sy * s) / l) * pace;
    const hang = grips[0] || grips[1]; if (hang) { wx *= 0.35; wz *= 0.35; } const quick = Math.min(1, dt * (me.air ? 2.5 : 11)); me.vx += (wx - me.vx) * quick; me.vz += (wz - me.vz) * quick;
    if (me.climb) { me.climb.t -= dt; if (me.climb.t < 0) me.climb = null; else if (me.y > me.climb.y - 0.25) { me.vx = me.climb.x * 2.2; me.vz = me.climb.z * 2.2; } }
    if (me.sit) { me.x += (me.sit.x - me.x) * Math.min(1, dt * 7); me.z += (me.sit.z - me.z) * Math.min(1, dt * 7); me.y = under(me.sit.x, me.sit.z, 0.2); me.speed = 0; me.eyeY += (me.sit.h + 0.72 - (me.y > 0.4 ? me.y : 0) - me.eyeY) * Math.min(1, dt * 6); }
    else {
      world.update(); const to = world.move(me, { x: me.vx * dt, z: me.vz * dt }, WHO); if (to.hit) { me.vx = (to.x - me.x) / dt; me.vz = (to.z - me.z) / dt; } me.x = to.x; me.z = to.z;
      me.x = Math.max(-5 * S, Math.min((town.w + 5) * S, me.x)); me.z = Math.max(-1.6 * S, Math.min((town.d + 6) * S, me.z));
      const floor = under(me.x, me.z, me.y); me.onto = floor; me.vy -= 13 * dt;
      if (hang) { const top = Math.max(grips[0]?.y ?? -9, grips[1]?.y ?? -9), low = top - 1.95; if (me.y > floor + 0.02 || low > floor) { me.vy += ((low - me.y) * 40 - me.vy * 9) * dt + 13 * dt; } }
      me.y += me.vy * dt; if (me.y <= floor) { if (me.air && me.vy < -3) { sound('land'); me.dip = Math.min(0.28, -me.vy * 0.03); } me.y = me.vy > 0 ? me.y : Math.max(floor, me.y); if (me.vy <= 0) { me.y = me.y < floor - 0.02 ? me.y + (floor - me.y) * Math.min(1, dt * 14) : floor; me.vy = 0; me.air = false; } } else if (me.y > floor + 0.3 || me.vy > 0) me.air = true; else if (!me.air) { me.y = floor; me.vy = 0; }
      me.speed = me.air ? 0 : Math.hypot(me.vx, me.vz); const was = Math.floor(me.step); me.step += (me.speed * dt) / (me.speed > 4 ? 1.05 : 0.78); if (Math.floor(me.step) !== was && me.speed > 0.5) sound('step', footing()); me.eyeY += (me.eye - me.eyeY) * Math.min(1, dt * 9);
    }
    for (const i of [0, 1]) { const h = hands.two[i], load = grips[i] && me.y > me.onto + 0.05 ? (grips[1 - i] ? 0.07 : 0.15) : 0; h.tired = Math.max(0, Math.min(1, h.tired + (load ? load : -0.16) * dt)); if (h.tired >= 1 && grips[i]) { letGo(i); sound('miss'); } if (grips[i] && Math.hypot(grips[i].x - me.x, grips[i].z - me.z) > 1.7) letGo(i); }
    me.dip = (me.dip || 0) * Math.max(0, 1 - dt * 7); me.fall = Math.max(-4, Math.min(6, -me.vy)); const bob = Math.sin(me.step * Math.PI * 2 - 1.2) * 0.022 * Math.min(1.5, me.speed / 2.9); me.smooth = me.smooth === undefined || Math.abs(me.smooth - me.y) > 1.2 ? me.y : me.smooth + (me.y - me.smooth) * Math.min(1, dt * 16);
    camera.position.set(me.x, me.smooth + me.eyeY + bob - me.dip, me.z); camera.rotation.set(me.pitch, me.yaw, Math.cos(me.step * Math.PI) * 0.0035 * Math.min(1.5, me.speed / 2.9)); camera.updateMatrixWorld();

    // ---- doors, lids, the bell, the mill
    for (const u of plan.uses) {
      if (u.kind === 'door') { if (u.open !== u.want) { const d = u.want - u.open; u.open += Math.sign(d) * Math.min(Math.abs(d), dt * 1.9); const e = u.open * u.open * (3 - 2 * u.open), a = u.rot + e * 1.75; u.model.obj.rotation.y = a; if (u.pull && hands.two[u.pull.hand].point === u.pull.p) { const b = u.model.obj.position; u.pull.p.set(b.x + Math.cos(a) * 0.94, u.pull.p.y, b.z - Math.sin(a) * 0.94); } if (u.want) { if (u.open > 0.45) u.body.on = false; } else if (u.open <= 0) { u.body.on = true; if (me.x + R > u.body.x0 && me.x - R < u.body.x1 && me.z + R > u.body.z0 && me.z - R < u.body.z1) { u.want = 1; u.body.on = false; } } } }
      else if (u.kind === 'chest') { if (u.open !== u.want) { u.open += Math.sign(u.want - u.open) * Math.min(Math.abs(u.want - u.open), dt * 2.4); const lid = u.model.obj.getObjectByName('lid'); if (lid) lid.rotation.x = -1.75 * u.open * (2 - u.open); } }
      else if (u.kind === 'bell' && u.swing > 0.002) { u.swing *= Math.exp(-dt * 0.75); u.beat = (u.beat || 0) + dt * 6; const r = u.model.obj.getObjectByName('ringer'); if (r) r.rotation.x = Math.sin(u.beat) * 0.55 * u.swing; }
    }
    for (const m of moving) { const d = Math.hypot(m.x - me.x, m.z - me.z); if (m.sails) m.obj.rotation.z = clock * 0.32; else m.obj.visible = d < (m.name === 'chest' ? 13 : 45); }
    for (const p of folk) { const d = Math.hypot(p.x - me.x, p.z - me.z); p.root.visible = d < 60; p.update(dt, me, d < 60); } for (const b of beasts) b.mix.update(dt * 0.55);

    // ---- the light: the sun goes with the player; of the lamps, the ones that matter here
    const texel = 68 / 2048, sx = Math.round(me.x / 2) * 2, sz = Math.round(me.z / 2) * 2; void texel; sun.target.position.set(sx, 0, sz); sun.position.copy(sun.target.position).addScaledVector(sunDir, 70); heaven.mesh.position.copy(camera.position); heaven.u.time.value = water.u.time.value = clock;
    const home = inside(me.x, me.z); indoors += ((home >= 0 ? 1 : 0) - indoors) * Math.min(1, dt * 3); sun.intensity = day.sun[1]; sky.intensity = day.sky[2] * (1 - 0.42 * indoors);
    for (const q of lit) { const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz), ahead = (dx * -sy + dz * -cy) / (d || 1); q.want = (q.always || q.home >= 0 ? Math.max(day.lamps, q.always ? 0.62 : 0.3) : day.lamps) * (q.home < 0 && home >= 0 ? 0.4 : 1); q.score = q.want < 0.05 ? 1e9 : d - ahead * 5 + (q.home !== home && q.home >= 0 ? 7 : 0); }
    const near = lit.slice().sort((a, b) => a.score - b.score).slice(0, 6); // each keeps its place among the six while it's wanted
    for (const p of lamps) if (p.of && !near.includes(p.of)) { p.lv = (p.lv ?? 0) - dt * 3; if (p.lv <= 0) p.of = null; } for (const q of near) if (!lamps.some((p) => p.of === q)) { const p = lamps.find((k) => !k.of); if (p) { p.of = q; p.lv = 0; p.position.set(q.x, q.y, q.z); p.color.set(q.color); p.distance = q.reach; } }
    for (const p of lamps) { if (p.of && near.includes(p.of)) p.lv = Math.min(1, p.lv + dt * 3); const q = p.of; p.intensity = q ? q.power * q.want * p.lv * (q.fire ? 0.86 + 0.24 * noise(clock * 7, q.x) : 0.96 + 0.06 * noise(clock * 4, q.z)) : 0; }
    const c = hands.two.findIndex((h) => h.item === 'candle' && !h.snuffed); candle.intensity = c < 0 ? 0 : 8 + noise(clock * 6, 3) * 1.6; candle.position.set(me.x - sy * 0.5 + cy * (c ? 0.3 : -0.3), me.y + 1.45, me.z - cy * 0.5 - sy * (c ? 0.3 : -0.3));

    // ---- the hands and what they'd find
    aim = me.climb || hang ? null : look(); const text = aim ? LABEL[aim.kind](aim) : hang ? 'Space: up' : ''; if ($('aim').textContent !== text) $('aim').textContent = text; if (saying > 0) { saying -= dt; if (saying <= 0) $('say').style.display = 'none'; }
    let r = day.hand[0], g = day.hand[1], b = day.hand[2]; if (home >= 0) { const w = 0.86; r *= w; g *= w * 0.94; b *= w * 0.88; } let warm = 0; for (const p of lamps) if (p.of) { const d = Math.hypot(p.position.x - me.x, p.position.z - me.z, p.position.y - me.y - 1.2), k = (Math.max(0, 1 - d / p.distance) * p.of.power * p.of.want * p.lv) / 22; warm += k; } warm = Math.min(0.3, warm); r += warm; g += warm * 0.62; b += warm * 0.3; if (c >= 0) { r += 0.2; g += 0.12; b += 0.03; }
    hands.light(r, g, b); const H = ROWS, wide = Math.round(H * camera.aspect); hands.update(dt, wide, H, me, (p) => { v.copy(p).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.08) return null; v.applyMatrix4(camera.projectionMatrix); return [Math.max(-20, Math.min(wide + 20, ((v.x + 1) / 2) * wide)), Math.max(10, Math.min(H - 34, ((1 - v.y) / 2) * H + 8))]; }, show);
    bird -= dt; if (bird < 0) { bird = 3 + Math.random() * 9; if (!day.night && home < 0) sound('bird'); }
  }
  function fit() { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(k); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } addEventListener('resize', fit); fit();
  const frame = () => { const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; if (!window.town.hold) { if (on || clock < 0.4) tick(dt); px.render(); } requestAnimationFrame(frame); };
  window.town = { me, W, hands, keys, act, letGo, jump, lay, look: () => aim, plan, folk, px, hold: false, start: () => { on = true; $('start').style.display = 'none'; drag = true; }, ahead: (s) => { for (let i = 0; i < s * 60; i++) tick(1 / 60, i + 1 >= s * 60); }, draw: () => px.render(), day: (n) => { setDay(DAY.find((d) => d.name === n)); px.touch(); }, inside, hits, info: () => ({ ...px.stats, textures: renderer.info.memory.textures }) };
  coins(); requestAnimationFrame(frame);
}
build().then(run).catch((e) => { console.error(e); $('go').textContent = `It didn’t load: ${e.message}`; });
