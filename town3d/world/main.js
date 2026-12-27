// Tessera, on foot: the game's own world, its people and its rules, run just
// as they are, and seen from inside.
import * as THREE from 'three';
import { Pixels } from '../vendor/artsystem-pixels.js';
import { Fire } from '../vendor/artsystem-fire.js';
import { makeSky, makeWater } from '../src/sky.js';
import { Grip } from './grip.js';
import { Motes } from './motes.js';
import { Perils } from './perils.js';
import { Deeds } from './deeds.js';
import { Spread } from './spread.js';
import { Board, Sheet, Talk } from './talk.js';
import { Stage } from './stage.js';
import { noise } from '../src/ground.js';
import { Atlas } from './atlas.js';
import { Land } from './land.js';
import { Body } from './body.js';
import { lightAt } from './light.js';
import { Hand3, Seer, trace } from './sim.js';
import { B, S, V, kindOf, up } from './grid.js';
import { load } from './models.js';
import { Crowd } from './folks.js';
import { about, any, keeping, which } from './keep.js';
import { Game } from '../../src/game/game.js';
import { UI } from '../../src/ui/ui.js';
import { Audio } from '../../src/game/audio.js';
import { buildTextures } from '../../src/render/textures.js';

const $ = (id) => document.getElementById(id), ask = new URLSearchParams(location.search), ROWS = Number(ask.get('rows')) || 288;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.05, 900); camera.rotation.order = 'YXZ'; scene.fog = new THREE.Fog(0xffffff, 42, 98);
const sun = new THREE.DirectionalLight(0xffffff, 3), sky = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 150 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target, sky);
const lamps = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffb060, 0, 10, 1.6); scene.add(l); return l; }), torch = new THREE.PointLight(0xffb860, 0, 13, 0.55); scene.add(torch);
export const heaven = makeSky(), water = makeWater({ w: 0, d: 0 }, { wet: () => 0, corner: () => 0 }); scene.add(heaven.mesh);

const audio = new Audio(), ui = Object.assign(new UI(audio), { middle: true }), seer = new Seer(), input = new Hand3(), fire = new Fire(), motes = new Motes(fire), hands = new Grip({}), over = $('over').getContext('2d');
const W = { THREE, scene, camera, renderer, audio, ui, seer, input, hands, fire, motes, torch, heaven, water, clock: 0, rows: ROWS, indoors: 0, turn: [0, 0], yaw: 0, pitch: 0, sunDir: new THREE.Vector3(0, 1, 0), parts: [], sheet: null };

function start(o = {}) {
  const game = (W.game = new Game({ seed: o.seed ?? 12345, renderer: seer, audio, ui, save: o.save ?? null, hero: o.hero ?? null, learned: true, intro: false })); ui.showHud = false; ui.game = game;
  if (o.town) { const s = game.world.ow.settlements.filter((q) => q.type === o.town && !q.haven && !q.empire)[Number(o.nth) || 0], l = game.sim.layoutOf(s.id), d = [l.plaza, l.market, l.buildings[0].door].find((q) => q && Number.isFinite(q.x)); game.teleportPlayer(Math.round(d.x + 2), 6, Math.round(d.z + 3)); game.loadAround(game.player.x, game.player.z, true); game.updateSettlements(true); }
  if (o.at) { const [x, z] = o.at.split(',').map(Number); game.teleportPlayer(x, 6, z); game.loadAround(x, z, true); game.updateSettlements(true); } if (o.time) game.minute = Number(o.time);
  W.px = new Pixels(renderer, scene, camera, { rows: ROWS, cell: 0.8, outline: 0.75, shadows: 2, far: 400 }); W.px.fire = motes;
  W.atlas = new Atlas(renderer); W.land = new Land(game, W.atlas, scene, { fire, px: W.px, water, onLights: () => { W.lit = null; } }); W.body = new Body(game); W.crowd = new Crowd({ game, scene, camera, atlas: W.atlas, px: W.px }); hands.px = W.px; hands.crowd = W.crowd; W.px.hand = hands.scene; W.px.handFov = 55; const aa = game.aimAngle.bind(game); game.aimAngle = () => (game.seat && !game.seat.host ? aa() : Math.atan2(-Math.cos(W.yaw), -Math.sin(W.yaw)));
  W.parts = [(W.deeds = new Deeds(W)), (W.spread = new Spread(W)), (W.talk = new Talk(W)), (W.board = new Board(W)), (W.stage = new Stage(W)), (W.perils = new Perils(W))]; W.sheet = new Sheet(W);
  const w = game.world, was = w.onChange; w.onChange = (x, y, z, a, b, m) => { was?.(x, y, z, a, b, m); if (a !== -1 || kindOf(w.getBlock(x, y, z)).b.render !== 'door') W.land.changed(x, z); if (a > 0 && kindOf(a).log && b === 0) W.felled = { x, y, z }; };
  const fell = game.fellTree.bind(game); game.fellTree = (x, y, z, drops) => { const p = game.player, l = Math.hypot(x - p.x, z - p.z) || 1; W.land.fell(x, y, z, (x - p.x) / l, (z - p.z) / l); audio.play('crumble'); return fell(x, y, z, drops); };
  if (o.yaw) W.yaw = Number(o.yaw); else { // looking the way there's most to see
    let best = -1; const e = new THREE.Vector3(W.body.x * S, W.body.y + 1.6, W.body.z * S), f = new THREE.Vector3(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; f.set(-Math.sin(a), 0.02, -Math.cos(a)); let q = 0; for (const s of [-0.35, 0, 0.35]) { f.set(-Math.sin(a + s), 0.02, -Math.cos(a + s)); q += Math.min(40, trace(game.world, e, f, 40)?.t ?? 40) * (s ? 0.6 : 1); } if (q > best) { best = q; W.yaw = a; } } }
  if (o.pitch) W.pitch = Number(o.pitch); return game;
}

const fwd = new THREE.Vector3(), v = new THREE.Vector3();
function aim() {
  const p = W.game.player; camera.getWorldDirection(fwd); const hit = trace(W.game.world, camera.position, fwd, 9); seer.seq++; W.hit = hit; let near = hit ? hit.t : 9; seer.pick = hit ? { x: hit.x, y: hit.y, z: hit.z, face: hit.face === 'under' ? 'front' : hit.face, id: hit.id, seq: seer.seq } : null; seer.side = hit && hit.face !== 'top' ? (hit.n[0] || hit.n[2] ? [hit.n[0], hit.n[2]] : [0, 0]) : [-Math.round(Math.sin(W.yaw)), -Math.round(Math.cos(W.yaw))]; seer.pickEnt = null; void p; const who = W.crowd.pick(camera.position, fwd, Math.min(near, 9)); W.who = who; if (who) { near = who.t; seer.pickEnt = { e: who.e, up: who.up, part: who.up > 0.8 ? 'head' : who.up > 0.4 ? 'chest' : 'legs', seq: ++seer.seq }; }
  for (const f of W.parts) f.aim?.(fwd, near);
}
function walk(dt) {
  const k = input.keys, on = !ui.modal && !W.hold, f = on ? (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) : 0, s = on ? (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) : 0, p = W.game.player, l = Math.hypot(f, s) || 1, sy = Math.sin(W.yaw), cy = Math.cos(W.yaw), still = p.dead || p.stunT > 0 || p.restrained || p.kneelT > 0 || p.sitting || p.rootT > 0;
  if ((f || s) && p.sitting) p.sitting = null; const pace = still ? 0 : (k.has('ShiftLeft') || k.has('ShiftRight') ? 5.4 : 3.1) * (p.blocking ? 0.5 : 1) * (p.swing || p.commitT > 0 ? 0.6 : 1); W.body.update(dt, [((-sy * f + cy * s) / l) * pace, ((-cy * f - sy * s) / l) * pace]);
  p.dir = Math.abs(sy) > Math.abs(cy) ? (sy > 0 ? 1 : 3) : cy > 0 ? 2 : 0;
}
function lightUp(dt) {
  const g = W.game, b = W.body, cloud = g.weather && g.weather.kind !== 'clear' ? Math.min(1, g.weather.level ?? 0) : 0, d = lightAt(g.minute, cloud); W.day = d; W.sunDir.copy(d.dir); const wx = b.x * S, wz = b.z * S; let over = 0; for (let y = Math.ceil(camera.position.y / V + 6); y < 16; y++) if (kindOf(g.world.getBlock(Math.floor(b.x), y, Math.floor(b.z))).full || kindOf(g.world.getBlock(Math.floor(b.x), y, Math.floor(b.z))).roof) { over = 1; break; } W.indoors += (over - W.indoors) * Math.min(1, dt * 3);
  sun.color.copy(d.sun); sun.intensity = d.s; sky.color.copy(d.sky); sky.groundColor.copy(d.gr); sky.intensity = d.k * (1 - 0.3 * W.indoors); scene.fog.color.copy(d.fog); (scene.background ??= new THREE.Color()).copy(d.low); for (const k of ['top', 'low', 'cloud', 'under', 'hill', 'snow', 'disc']) heaven.u[k].value.copy(d[k]); heaven.u.sun.value.copy(d.dir); heaven.u.night.value = d.night; ['deep', 'mid', 'light', 'foam'].forEach((k, i) => water.u[k].value.copy(d.water[i])); water.u.sun.value.copy(d.dir);
  const sx = Math.round(wx / 2) * 2, sz = Math.round(wz / 2) * 2; sun.target.position.set(sx, b.y, sz); sun.position.copy(sun.target.position).addScaledVector(d.dir, 70); heaven.mesh.position.copy(camera.position); heaven.u.time.value = water.u.time.value = W.clock;
  W.lit ??= W.land.lights().map((l) => ({ ...l, x: l.x * S, y: up(l.y), z: l.z * S })); const sy = Math.sin(W.yaw), cy = Math.cos(W.yaw), near = []; for (const q of W.lit) { const dx = q.x - wx, dz = q.z - wz, r = Math.hypot(dx, dz); if (r > 34) continue; q.want = q.fire || g.dungeon ? 1 : Math.max(d.lamps, 0.35); q.score = r - ((dx * -sy + dz * -cy) / (r || 1)) * 5; near.push(q); } near.sort((a, c) => a.score - c.score); near.length = Math.min(6, near.length);
  // Down below there's no sky: the dark of the place, what burns in it, and as much as you can make out close to.
  const D = g.dungeon; heaven.mesh.visible = !D; if (D) { const q = D.pal?.dark ?? D.T?.dark ?? [0.07, 0.075, 0.1]; W.indoors = 1; sun.intensity = 0; sky.color.setRGB(q[0], q[1], q[2]).multiplyScalar(7.5); sky.groundColor.copy(sky.color).multiplyScalar(0.7); sky.intensity = 1; scene.fog.color.setRGB(q[0] * 0.4, q[1] * 0.4, q[2] * 0.4); scene.background.copy(scene.fog.color); scene.fog.near = 5; scene.fog.far = 34; if (torch.intensity < 1.2) { torch.intensity = 1.2; torch.color.setRGB(0.55, 0.62, 0.8); torch.position.copy(camera.position); W.dim = true; } else if (W.dim) { W.dim = false; torch.color.set(0xffb860); } } else { scene.fog.near = 42; scene.fog.far = 98; }
  const same = (a, c) => a && a.x === c.x && a.y === c.y && a.z === c.z; for (const p of lamps) if (p.of && !near.some((q) => same(q, p.of))) { p.lv -= dt * 3; if (p.lv <= 0) p.of = null; } for (const q of near) if (!lamps.some((p) => same(p.of, q))) { const p = lamps.find((k) => !k.of); if (p) { p.of = q; p.lv = 0; p.position.set(q.x, q.y, q.z); p.color.set(q.color); p.distance = q.reach; } }
  for (const p of lamps) { const q = p.of; if (q && near.some((k) => same(k, q))) p.lv = Math.min(1, p.lv + dt * 3); p.intensity = q ? q.power * (q.want ?? 1) * p.lv * (q.fire ? 0.86 + 0.24 * noise(W.clock * 7, q.x) : 0.96 + 0.06 * noise(W.clock * 4, q.z)) * (0.55 + 0.45 * Math.max(d.lamps, W.indoors)) * (D ? 1.5 : 1) : 0; }
}
const floorAt = (x, y, z) => { const w = W.game.world, i = Math.floor(x / S), j = Math.floor(z / S), k = Math.floor(y / V + 6); return kindOf(w.getBlock(i, k, j)).full ? up(k + 1) : kindOf(w.getBlock(i, k - 1, j)).full ? up(k) : -99; };
let acc = 0;
function tick(dt, show = true) {
  W.clock += dt; const g = W.game, b = W.body; input.menu = !!ui.modal; walk(dt);
  const run = b.speed / 5, bob = Math.sin(b.step * Math.PI * 2 - 1.2) * 0.022 * Math.min(1.5, b.speed / 2.9); if (b.landed) { W.dip = Math.min(0.3, b.landed * 0.03); audio.play('step'); b.landed = 0; } W.dip = (W.dip || 0) * Math.max(0, 1 - dt * 7); const sit = g.player.sitting || g.player.sleeping ? 0.55 : 0; W.low = (W.low || 0) + (sit - (W.low || 0)) * Math.min(1, dt * 6); const sh = g.shake > 0 ? g.shake * 0.05 : 0;
  camera.position.set(b.x * S + (Math.random() - 0.5) * sh, b.smooth + 1.62 + bob - W.dip - W.low + (Math.random() - 0.5) * sh, b.z * S); camera.rotation.set(W.pitch, W.yaw, Math.cos(b.step * Math.PI) * 0.0035 * Math.min(1.5, run * 1.7)); for (const q of g.wounds ?? []) { if (q.t > 0.3) continue; const f = Math.sin(Math.min(1, q.t / 0.06) * 1.571) * (1 - q.t / 0.3) * (0.4 + q.k), l = Math.hypot(q.dx, q.dz) || 1; camera.rotation.z += ((q.dx * Math.cos(W.yaw) - q.dz * Math.sin(W.yaw)) / l) * 0.07 * f; camera.rotation.x += ((-q.dx * Math.sin(W.yaw) - q.dz * Math.cos(W.yaw)) / l) * 0.05 * f; } W.stage.camera(camera); W.talk.camera(camera); W.spread.camera(camera); if (W.fly) camera.position.set(...W.fly); camera.updateMatrixWorld(); aim();
  acc += dt; const STEP = 1 / 30; let n = 0; while (acc >= STEP && n < 3) { acc -= STEP; n++; try { g.update(STEP, input); } catch (e) { if (!(W.clock - (W.erred ?? -9) < 1)) console.error(e); W.erred = W.clock; } } if (n === 3) acc = 0; ui.update(dt, g);
  for (const q of seer.news) { if (q.k === 'lid') W.land.lids.set(q.id, W.clock + q.secs); else for (const f of W.parts) f.news?.(q); } seer.news.length = 0;
  W.land.update(b.x, b.z); W.land.tick(dt, W.clock, b.x * S, b.z * S); W.crowd.update(dt, { x: b.x * S, y: b.y, z: b.z * S }); lightUp(dt); motes.update(dt, floorAt); for (const f of W.parts) f.update?.(dt);
  const H = ROWS, wide = Math.round(H * camera.aspect), d = W.day, h = d.hand, q = 1 - 0.14 * W.indoors; let warm = 0; for (const p of lamps) if (p.of) warm += (Math.max(0, 1 - Math.hypot(p.position.x - camera.position.x, p.position.z - camera.position.z, p.position.y - camera.position.y) / p.distance) * p.intensity) / 20; warm = Math.min(0.3 + 0.28 * W.indoors, warm * (0.7 + 0.5 * W.indoors) + (W.deeds?.glow ?? 0) * 0.28 * (1 - d.s / 3.4)); hands.light(sun, sky, { in: W.indoors, warm, r: h.r * q + warm, g: h.g * q + warm * 0.62, b: h.b * q + warm * 0.3 });
  const me = { turn: [W.turn[0] / Math.max(dt, 0.001) / 6, W.turn[1] / Math.max(dt, 0.001) / 6], speed: b.speed, step: b.step, fall: Math.max(-4, Math.min(6, -b.vy)), air: b.air }; W.turn = [0, 0];
  hands.update(dt, me, W, H); const c = over.canvas; if (c.width !== wide || c.height !== H) { c.width = wide; c.height = H; over.imageSmoothingEnabled = false; }
  if (show) { over.clearRect(0, 0, wide, H); const lie = W.spread.view || W.talk.view, near = lie ? W.sheet.open(wide, H) : null; W.sheet.m.visible = !!lie; for (const f of W.parts) f.draw?.(near && (f === W.spread || f === W.talk) ? near : over, wide, H); if (W.board.on) W.board.paint(ui, g); }
}
export const project = (p) => { const H = ROWS, wide = Math.round(H * camera.aspect); v.copy(p).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.08) return null; v.applyMatrix4(camera.projectionMatrix); return [Math.max(-20, Math.min(wide + 20, ((v.x + 1) / 2) * wide)), Math.max(10, Math.min(H - 10, ((1 - v.y) / 2) * H))]; };
W.project = project;
function fit() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } addEventListener('resize', fit); fit();

async function begin() {
  await Promise.all([hands.load(), document.fonts.ready]); buildTextures(); const o = Object.fromEntries(ask); if (o.seed) o.seed = Number(o.seed); const life = await which(ask); Object.assign(o, { ...life, town: o.town ?? life.town, time: o.time ?? life.time }); if (o.save) delete o.seed; start(o); const H = keeping(W.game, ui, life);
  await Promise.all(['oak', 'birch', 'pine', 'grass1', 'door', 'chest', 'bed', 'table', 'chair', 'hearth', 'barrel', 'crate', 'sconce', 'lamp', 'fern', 'bush', 'rock1', 'rock2'].map(load));
  const press = (W.press = (b, down, shift) => { for (const f of W.parts) if (f.button?.(b, down, shift)) return; input.button(b, down, shift); });
  let on = false, last = performance.now(), drag = false, loose = false; const view = $('view');
  // The pointer's held while you're walking about. With something open in
  // front of you it's let go (your hand follows it instead), so Escape comes to
  // the game and shuts what's open; held again after. Escape while walking is
  // the browser's to answer, and brings up the menu.
  const hold = () => { try { view.requestPointerLock?.()?.catch?.(() => { drag = true; }); } catch { drag = true; } };
  const rest = () => { rest.at = performance.now(); on = false; loose = false; input.clear(); $('start').style.display = ''; $('go').textContent = 'Go on'; };
  const mind = () => { if (!on || window.world3.hold) return; if (ui.modal && !loose) { loose = true; input.clear(); if (document.pointerLockElement) document.exitPointerLock(); } else if (!ui.modal && loose) { loose = false; hold(); } };
  const go = () => { on = true; $('start').style.display = 'none'; audio.unlock?.(); if (ui.modal) loose = true; else hold(); }; $('go').onclick = go; $('go').textContent = life.mine ? (life.save ? 'Go on' : 'Begin') : any() ? 'Look about' : 'Look about a town'; $('note').textContent = life.note ?? (life.meta ? about(life.meta) : life.mine ? W.game.playerName : ''); const open = (f) => () => { go(); f(); }; $('new').onclick = open(H.newWorld); $('keep').onclick = open(H.save); $('other').onclick = open(H.load); $('keep').hidden = life.visit; $('other').hidden = !any(); $('menu').hidden = false;
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === view) drag = false; else if (!drag && !loose && !ui.modal) rest(); });
  document.addEventListener('mousemove', (e) => { if (!on) return; if (loose && document.pointerLockElement !== view) { const wide = Math.round(ROWS * camera.aspect); input.mouse.x = (e.clientX / innerWidth) * wide - (wide - 512) / 2; input.mouse.y = (e.clientY / innerHeight) * ROWS - (ROWS - 288) / 2; return; } if (document.pointerLockElement !== view && !(drag && e.buttons)) return; if (ui.modal) { const o = W.busy ? 200 : 0; input.mouse.x = Math.max(-o, Math.min(511 + o, input.mouse.x + e.movementX * 0.5)); input.mouse.y = Math.max(0, Math.min(287, input.mouse.y + e.movementY * 0.5)); return; } const k = 0.0022, a = -e.movementX * k, c = -e.movementY * k; W.yaw += a; W.pitch = Math.max(-1.45, Math.min(1.45, W.pitch + c)); W.turn[0] += a; W.turn[1] += c; });
  document.addEventListener('mousedown', (e) => { if (on && drag && !loose && !document.pointerLockElement) { drag = false; hold(); } if (on && !(e.target.closest && e.target.closest('#start, button'))) press(e.button, true, e.shiftKey); }); document.addEventListener('mouseup', (e) => { if (on) press(e.button, false, e.shiftKey); }); document.addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('wheel', (e) => { if (on) input.wheel += Math.sign(e.deltaY); }, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.metaKey) return; if (e.code === 'Escape' && !e.repeat && !ui.modal && W.game) { e.preventDefault(); if (on) { if (document.pointerLockElement) document.exitPointerLock(); rest(); } else if (performance.now() - (rest.at ?? 0) > 300) go(); return; } if (!on) return; if (['Space', 'Tab', 'F1', 'F2', 'F3', 'F5'].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'F5') { e.preventDefault(); H.quickSave(); return; } if (ui.modal && /^(inventory|container|trade|craft|gift|dialogue|journal|quests|text|document|map)$/.test(ui.top()?.kind) && /^Key[WASD]$/.test(e.code)) { ui.close(ui.top()); input.keys.add(e.code); return; } const k = input.key(e, true); if (k === 'Space' && !ui.modal) W.body.jump(); }); document.addEventListener('keyup', (e) => input.key(e, false)); addEventListener('blur', () => input.clear());
  const frame = () => { const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; if (!window.world3.hold) { if (on || W.clock < 0.4) tick(dt); mind(); W.px.render(); } requestAnimationFrame(frame); };
  window.world3 = Object.assign(W, { hold: false, begin: () => { on = true; drag = true; $('start').style.display = 'none'; }, ahead: (s) => { const n = Math.max(1, Math.round(s * 30)); for (let i = 0; i < n; i++) tick(1 / 30, i === n - 1); }, draw: () => W.px.render(), info: () => ({ ...W.px.stats, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, chunks: W.land.chunks.size }) }); requestAnimationFrame(frame);
}
begin().catch((e) => { console.error(e); $('go').textContent = `It didn’t load: ${e.message}`; });
void B;
