// scene.js: Brew Town foam (flat draft, 11 shots, 900 frames / 30s).
import { createEngine, PI } from './lib/engine.js';
import { createKit } from './lib/kit.js';
import { createAvatarKit, EXPR } from './lib/avatar.js';
import { actor, cameraCuts } from './lib/anim.js';
import { createCrowd, clearPath } from './lib/crowd.js';
import { createBuildings } from './lib/buildings.js';
import { createSky } from './lib/sky.js';
import { createCinematic } from './lib/cinematic.js';
import * as CT from './lib/codetex.js';

const E = createEngine({ width: 1080, height: 1920, fps: 30, lens: 36, sky: '#9FD3FF' });
const sky = createSky(E, { time: 'day', seed: 11, clouds: 16 });
const { mat, box, panel } = createKit(E);
const AV = createAvatarKit(E);
const THREE = E.THREE;
const std = (c, r = 0.55) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: r });
function mesh(geo, material, pos, rot = [0, 0, 0], parent = E.SET) {
  const m = new THREE.Mesh(geo, material); m.position.set(...pos);
  m.rotation.order = 'ZYX'; m.rotation.set(...rot); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}

// ---- set: festival plaza, giant barrel centre, clock tower right
box('ground', [36, 28, 0.2], [0, 6, -0.1], mat('grass', { color: '#6FA85C', rough: 0.95 }), 0);
box('plaza', [18, 14, 0.06], [0, 1.8, 0.03], mat('paving', { map: CT.tiles({ base: '#E8D9B8', grout: '#C4AF87', n: 4 }), tile: 0.7 }), 0);
const B = createBuildings(E);
B.house({ at: [-6.2, 9.0, 0], floors: 2, walls: 'siding', wall: '#F2C14E', roof: 'gable', ridge: 'y', pitch: 1.0, roofColor: '#B6452C', door: { x: 0, color: '#7A4A2A' }, windows: { x: [-1.1, 1.1] }, lit: true });
B.house({ at: [-2.8, 10.2, 0], floors: 1, walls: 'stucco', wall: '#B8D8B0', roof: 'hip', roofColor: '#2F6FB0', door: { x: 0, color: '#1F4E79' }, windows: { x: [-1.1, 1.1] }, lit: true });
B.house({ at: [2.2, 10.4, 0], floors: 2, walls: 'brick', wall: '#C97B5A', roof: 'gable', ridge: 'x', roofColor: '#5B6B7A', chimney: true, windows: { x: [-1.1, 1.1] }, lit: true });
B.dress({ area: [-9, 6.5, -4.5, 7.5], items: { bush: 4, pot: 3, bench: 1 }, seed: 5, minGap: 0.9 });
B.dress({ area: [-13, 12, 13, 14.5], items: { tree: 7, pine: 4 }, seed: 9, minGap: 1.8 });

// clock tower
box('tower', [1.9, 1.9, 6.4], [4.9, 8.6, 3.2], mat('towerwall', { map: CT.tiles({ base: '#EFE3C8', grout: '#C9B48A', n: 3 }), tile: 0.8 }), 0.03);
mesh(new THREE.ConeGeometry(1.65, 1.7, 4).rotateX(PI / 2).rotateZ(PI / 4), std('#2F6FB0', 0.6), [4.9, 8.6, 7.25]);
mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 28), std('#FFF6DF', 0.4), [4.9, 7.6, 5.55]);
box('hand1', [0.09, 0.05, 0.55], [4.9, 7.52, 5.78], mat('hands', { color: '#2F3440' }), 0.01);
box('hand2', [0.42, 0.05, 0.09], [5.08, 7.52, 5.5], mat('hands2', { color: '#2F3440' }), 0.01);
box('towerdoor', [0.8, 0.1, 1.7], [4.9, 7.62, 0.85], mat('tdoor', { color: '#7A4A2A' }), 0.02);

// giant barrel
const barrel = new THREE.Group(); barrel.position.set(0, 6.4, 0); E.SET.add(barrel);
mesh(new THREE.CylinderGeometry(1.55, 1.35, 3.1, 24), std('#9A6228', 0.7), [0, 0, 1.55], [PI / 2, 0, 0], barrel);
for (const z of [0.45, 1.55, 2.65]) mesh(new THREE.TorusGeometry(1.52 - Math.abs(z - 1.55) * 0.07, 0.07, 8, 32), std('#4A3A28', 0.4), [0, 0, z], [0, 0, 0], barrel);
mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.12, 24), std('#C98A3A', 0.5), [0, 0, 3.08], [PI / 2, 0, 0], barrel);
// NOTE cylinder axis is Y in three; rotation x=PI/2 above maps axis to Z(up in set coords handled by engine group)

// foam layers: stacked blobby spheres, revealed by level
const foamMat = std('#FFF3D6', 0.35);
const foam = [];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let layer = 0; layer < 9; layer++) {
  const g = new THREE.Group(); g.position.set(0, 6.4, 3.25 + layer * 0.52); E.SET.add(g);
  const n = 9 - Math.min(4, layer);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, r = 0.95 - layer * 0.055;
    const s = mesh(new THREE.SphereGeometry(0.52 - layer * 0.02 + rnd() * 0.14, 14, 12), foamMat,
      [Math.cos(a) * r, Math.sin(a) * r * 0.8, rnd() * 0.16], [0, 0, 0], g);
    s.scale.z = 0.75;
  }
  const c = mesh(new THREE.SphereGeometry(0.72 - layer * 0.03, 16, 12), foamMat, [0, 0, 0.12], [0, 0, 0], g);
  c.scale.z = 0.7;
  foam.push(g);
}
// drips down barrel front at high level
const drips = [];
for (const x of [-0.9, -0.3, 0.45, 1.0]) {
  const d = mesh(new THREE.CapsuleGeometry(0.16, 0.9, 4, 10).rotateX(PI / 2), foamMat, [x, 4.95, 2.2]);
  drips.push(d);
}

// ladder up the barrel front-left + top platform
for (const x of [-2.05, -1.55]) box('rail' + x, [0.09, 0.09, 3.5], [x, 4.85, 1.75], mat('ladder', { color: '#7A5230' }), 0.01);
for (let i = 0; i < 8; i++) box('rung' + i, [0.55, 0.07, 0.07], [-1.8, 4.85, 0.35 + i * 0.42], mat('rung', { color: '#A87A44' }), 0.01);
box('platform', [1.1, 0.9, 0.1], [-1.8, 5.15, 3.42], mat('plat', { color: '#8A6238' }), 0.02);

// festival sign (broken, tilted) + fallen piece
const signG = new THREE.Group(); signG.position.set(2.9, 3.6, 0); signG.rotation.y = -0.14; E.SET.add(signG);
const post = mesh(new THREE.BoxGeometry(0.12, 0.12, 1.9), std('#7A5230'), [0, 0, 0.95], [0, 0, 0], signG);
const boardM = mesh(new THREE.BoxGeometry(1.9, 0.1, 0.95), std('#FFF6DF', 0.6), [0, 0, 1.95], [0, 0, 0], signG);
{
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#FFF6DF'; x.fillRect(0, 0, 1024, 512);
  x.strokeStyle = '#8A4A12'; x.lineWidth = 26; x.strokeRect(24, 24, 976, 464);
  x.fillStyle = '#8A4A12'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 190px Impact, "Arial Black", sans-serif';
  x.fillText('FOAM', 512, 150); x.fillText('FEST!', 512, 350);
  const sp = panel('festsign', c, [1.78, 0.89], [2.63, 3.52, 1.93]); sp.rotation.y = -0.14;
}
const fallen = mesh(new THREE.BoxGeometry(0.85, 0.08, 0.5), std('#F2D492', 0.7), [3.85, 2.95, 0.14], [0.25, 0, 0.7]);

// bunting between poles
const buntCols = ['#E63946', '#FFD166', '#2FA36B', '#3E7CB1', '#FF8FAB'];
for (const x of [-4.6, 4.6]) box('pole' + x, [0.1, 0.1, 3.6], [x, 2.6, 1.8], mat('pole', { color: '#7A5230' }), 0.01);
for (let i = 0; i < 17; i++) {
  const t = i / 16, x = -4.6 + t * 9.2, z = 3.55 - Math.sin(t * PI) * 0.55;
  mesh(new THREE.ConeGeometry(0.17, 0.42, 3).rotateX(-PI / 2), std(buntCols[i % 5], 0.6), [x, 2.6, z - 0.2]);
}
// string lights / lamps
for (const x of [-3.4, 3.4]) {
  box('lampost' + x, [0.11, 0.11, 3.0], [x, 4.6, 1.5], mat('iron', { color: '#2F3440' }), 0.02);
  box('lamp' + x, [0.4, 0.4, 0.4], [x, 4.6, 3.15], mat('lamp', { color: '#FFE7A8', emit: 1.4 }), 0.05);
}

// golden bubbles (pop payoff)
const bubbles = [];
const bubMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFD166'), roughness: 0.15, transparent: true, opacity: 0.85, emissive: new THREE.Color('#8A5A00') });
for (let i = 0; i < 90; i++) {
  const b = mesh(new THREE.SphereGeometry(0.07 + rnd() * 0.15, 10, 8), bubMat, [0, 0, -10]);
  b.castShadow = false;
  bubbles.push({ m: b, x: -5.5 + rnd() * 11, y: 1.2 + rnd() * 6.5, ph: rnd(), sp: 0.5 + rnd() * 0.8, sw: rnd() * PI * 2 });
}

// ---- cast: Leo (orange), friend Mia (pink hair), crowd
const LEO = AV.buildAvatar('Leo', {
  outfit: { front: CT.hoodieFront({ color: '#F2762E', badge: 'star', badgeColor: '#FFF3D6' }), back: CT.hoodieBack({ color: '#F2762E' }),
            sleeve: CT.sleeve({ color: '#F2762E' }), leg: CT.jeansSneakers({ denim: '#2E4A6B', shoe: '#FFFFFF', stripe: '#F2762E' }) },
  faces: CT.faceSheet({ eyes: 'round', freckles: true }), skin: '#E8B48C', scale: 0.92,
  hair: { color: '#3A2412', cap: 0.3, back: 'short', sides: 'short', fringe: 'swept', top: 'messy' },
});
const MIA = AV.buildAvatar('Mia', {
  outfit: { front: CT.tshirt({ color: '#3E7CB1', graphic: 'none' }), back: CT.tshirt({ color: '#3E7CB1', graphic: 'none' }),
            sleeve: CT.sleeve({ color: '#3E7CB1' }), leg: CT.jeansSneakers({ denim: '#5B4A6E', shoe: '#FFD166', stripe: '#3E7CB1' }) },
  faces: CT.faceSheet({ eyes: 'oval', lashes: true, blush: true }), skin: '#C98E64', scale: 0.9,
  hair: { color: '#E86AA8', cap: 0.36, back: 'long', sides: 'long', fringe: 'curtain', top: 'flat' },
});
const crowd = createCrowd(E, AV, { count: 16, area: [-5.2, 3.6, 5.2, 4.7], seed: 31, minGap: 0.85, faceToward: [0, 6.4],
  avoid: [[0, 4.2, 1.5], [2.9, 3.6, 1.2], [-1.8, 4.6, 1.1], ...clearPath([[-1.8, 3.4], [-1.8, 4.8]], 0.8)] });
crowd.react(90, 'look', { at: [0, 6.4] });
crowd.react(285, 'look', { at: [0, 6.4] });
crowd.react(340, 'point', { at: [0, 6.4] });
crowd.react(450, 'jump');
crowd.react(470, 'look', { at: [0, 6.4] });
crowd.react(660, 'cheer');
crowd.react(800, 'cheer');

function placer(A) {
  let cur = null;
  return {
    put(f, pos, rot = 0) {
      if (cur && f > 1) { A.loc(f - 1, cur.pos).rot(f - 1, [0, 0, cur.rot]); }
      A.loc(f, pos).rot(f, [0, 0, rot]); cur = { pos, rot };
    },
    note(pos, rot = 0) { cur = { pos, rot }; },
  };
}
const L = actor(LEO), M = actor(MIA);
const pL = placer(L), pM = placer(M);

pL.put(1, [-2.2, 3.1, 0], 0.3); L.pose(1).expr(1, EXPR.smile);
L.pose(70, { armR: [-1.6, 0, 0.3] }).expr(70, EXPR.laugh);
pL.put(148, [-1.1, 3.0, 0], -0.35); L.pose(148, { armL: [0, 0, -0.6], armR: [0, 0, 0.6] }).expr(148, EXPR.smirk);
L.pose(185, { neck: [0, 0, 0.25] });
pL.put(206, [1.15, 3.05, 0], -0.85); L.pose(206, { armR: [-1.65, 0, 0.1] }).expr(206, EXPR.scared);
L.pose(230, { armR: [-1.65, 0, 0.4] }).pose(255, { armR: [-1.65, 0, 0.1], neck: [0.15, 0, 0] });
pL.put(277, [-2.6, 3.3, 0], 0.45); L.pose(277, { neck: [-0.3, 0, 0] }).expr(277, EXPR.surprised);
L.pose(330, { armL: [-0.9, 0, -0.3], armR: [-0.9, 0, 0.3], neck: [-0.35, 0, 0] });
pL.put(363, [-1.4, 3.2, 0], 0.2); L.pose(363, { armL: [0, 0, -1.1], armR: [0, 0, 1.1], neck: [-0.4, 0, 0] }).expr(363, EXPR.scared);
L.pose(450, { armL: [-2.6, 0, -0.4], armR: [-2.6, 0, 0.4], neck: [-0.45, 0, 0] });
L.loc(491, [-1.4, 3.2, 0]).rot(491, [0, 0, 0.2]);
// climb the ladder (loc keys up the rungs, arms alternating)
pL.put(492, [-1.8, 4.45, 0]); L.pose(492, { armL: [-2.7, 0, -0.25], armR: [-1.8, 0, 0.25] }).expr(492, EXPR.surprised);
L.loc(520, [-1.8, 4.5, 1.25]).pose(520, { armL: [-1.8, 0, -0.25], armR: [-2.7, 0, 0.25], legL: [-0.7, 0, 0], legR: [0.3, 0, 0] });
L.loc(548, [-1.8, 4.55, 2.5]).pose(548, { armL: [-2.7, 0, -0.25], armR: [-1.8, 0, 0.25], legL: [0.3, 0, 0], legR: [-0.7, 0, 0] });
L.loc(566, [-1.8, 4.95, 3.47]).rot(566, [0, 0, 0]).pose(566, { neck: [0.2, 0, 0] }).expr(566, EXPR.sad);
pL.note([-1.8, 4.95, 3.47], 0);
L.pose(592, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45], neck: [0.28, 0, 0] }); // deep breath, hands to chest
L.pose(618, { armL: [0, 0, -0.9], armR: [0, 0, 0.9], neck: [0.05, 0, 0] }).expr(618, EXPR.sad); // admits it, open arms
L.pose(638, { neck: [0.3, 0, 0] });
L.pose(660, { armL: [-2.8, 0, -0.45], armR: [-2.8, 0, 0.45], neck: [-0.3, 0, 0] }).expr(660, EXPR.laugh);
L.pose(734, { armL: [-2.8, 0, -0.45], armR: [-2.8, 0, 0.45] });
L.pose(820, { armL: [-1.6, 0, -0.3], armR: [-2.9, 0, 0.4] }).pose(880, { armL: [-2.9, 0, -0.4], armR: [-1.6, 0, 0.3] });

pM.put(1, [2.0, 3.2, 0], -0.3); M.pose(1).expr(1, EXPR.smile);
M.pose(90, { armR: [-1.6, 0, 0.3], neck: [-0.25, 0, 0] }).expr(90, EXPR.laugh);
pM.put(206, [2.15, 3.15, 0], 0.55); M.pose(206, { armL: [-1.2, 0, -0.3], armR: [-1.2, 0, 0.3] }).expr(206, EXPR.surprised);
M.pose(245, { neck: [0.3, 0, 0] }).expr(245, EXPR.sad);
pM.put(277, [2.5, 3.5, 0], -0.4); M.pose(277, { neck: [-0.3, 0, 0] }).expr(277, EXPR.surprised);
pM.put(363, [1.9, 3.3, 0], -0.2); M.pose(363, { armL: [0, 0, -1.0], armR: [0, 0, 1.0], neck: [-0.4, 0, 0] }).expr(363, EXPR.scared);
M.pose(470, { armL: [-2.5, 0, -0.4], armR: [-2.5, 0, 0.4] });
pM.put(566, [1.6, 3.4, 0], 0.35); M.pose(566, { neck: [-0.35, 0, 0] }).expr(566, EXPR.surprised);
M.pose(625, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45] }).expr(625, EXPR.smile);
M.pose(665, { armL: [-2.8, 0, -0.45], armR: [-2.8, 0, 0.45] }).expr(665, EXPR.laugh);
M.pose(820, { armL: [-2.9, 0, -0.4], armR: [-1.6, 0, 0.3] }).pose(880, { armL: [-1.6, 0, -0.3], armR: [-2.9, 0, 0.4] });

// ---- lights
const hemi = E.lights.hemi('#9FD3FF', '#8A9A7B', 0.85);
const sun = E.lights.sun({ target: [0, 5, 1], euler: [52, 12, -32], intensity: 3.0, size: 14, mapSize: 1024 });
E.lights.area([0, -7, 5], [0, 5, 1.5], 1.1, 12, 8, [0.95, 0.97, 1.0]);

// ---- camera (11 shots)
const cam = cameraCuts(E, [
  { from: 1,   keys: [[1, [0, -7.8, 4.6, 0, 5.0, 2.0]], [70, [0, -5.2, 3.0, 0, 4.8, 2.2]]] },
  { from: 71,  keys: [[71, [-2.6, -1.2, 2.2, 0, 6.0, 3.2]], [147, [-1.8, 0.2, 2.9, 0.2, 6.2, 3.9]]] },
  { from: 148, keys: [[148, [-0.4, -2.6, 1.7, -0.4, 3.6, 1.2]], [205, [0.2, -2.2, 1.7, 0.2, 3.6, 1.2]]] },
  { from: 206, keys: [[206, [1.7, -1.4, 1.35, 1.9, 3.4, 1.1]], [276, [2.1, -0.6, 1.3, 2.2, 3.5, 1.1]]] },
  { from: 277, keys: [[277, [0, -6.2, 3.2, 0, 5.0, 2.4]], [362, [0, -4.8, 2.8, 0, 5.2, 2.8]]] },
  { from: 363, keys: [[363, [-3.4, -2.8, 2.6, 0.4, 6.2, 3.8]], [425, [-2.6, -1.8, 3.6, 0.6, 6.4, 4.8]]] },
  { from: 426, keys: [[426, [1.6, -6.6, 4.4, 1.4, 6.6, 4.4]], [491, [2.0, -8.2, 5.4, 1.6, 6.8, 4.8]]] },
  { from: 492, keys: [[492, [-3.6, 0.6, 1.6, -1.8, 4.8, 1.4]], [565, [-3.4, 1.2, 3.2, -1.8, 5.0, 3.2]]] },
  { from: 566, keys: [[566, [-1.8, 0.4, 3.9, -1.8, 5.0, 4.1]], [638, [-1.75, 1.15, 3.85, -1.8, 5.0, 4.15]]] },
  { from: 639, keys: [[639, [0, -5.4, 4.0, 0, 5.6, 3.6]], [733, [0, -7.2, 4.4, 0, 5.4, 3.2]]] },
  { from: 734, keys: [[734, [0, -7.4, 4.2, 0, 5.2, 2.8]], [900, [0, -6.0, 3.6, 0, 5.0, 2.8]]] },
]);
E.setBlur((f) => (cam.whipping(f) ? 16 : null));

// ---- foam level timeline + bubbles
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (f, a, b) => clamp01((f - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function foamLevel(f) {
  if (f < 71) return 1;
  if (f < 148) return lerp(1, 2.2, ease(seg(f, 71, 147)));
  if (f < 277) return 2.2;
  if (f < 363) return lerp(2.2, 4.6, ease(seg(f, 277, 362)));
  if (f < 492) return lerp(4.6, 9, ease(seg(f, 363, 491)));
  if (f < 645) return 9;
  return 0; // popped
}
function setFrame(f) {
  L.apply(f, AV); M.apply(f, AV);
  crowd.apply(f);
  const lvl = foamLevel(f);
  foam.forEach((g, i) => {
    const t = clamp01(lvl - i);
    g.visible = t > 0.02;
    const wob = 1 + 0.03 * Math.sin(f * 0.18 + i * 1.3);
    g.scale.set(Math.max(0.01, t) * wob, Math.max(0.01, t) * wob, Math.max(0.01, t));
    g.position.x = (f >= 566 && f < 645) ? 0.035 * Math.sin(f * 0.9 + i) : 0; // trembling before pop
  });
  drips.forEach((d, i) => { d.visible = lvl > 5.5 && f < 645; d.scale.z = 0.6 + 0.1 * Math.sin(f * 0.2 + i * 2); });
  const pop = seg(f, 645, 733);
  bubbles.forEach((b) => {
    if (f < 645) { b.m.visible = false; return; }
    b.m.visible = true;
    const fall = ((f - 645) / 30 * b.sp + b.ph) % 1;
    const burst = ease(seg(f, 645, 675));
    b.m.position.set(
      lerp(0, b.x, burst) + 0.25 * Math.sin(f * 0.12 + b.sw),
      lerp(6.4, b.y, burst),
      lerp(6.8, 7.6, burst) - fall * 7.2);
    const s = 1 - fall * 0.35; b.m.scale.setScalar(s);
  });
  const dusk = f >= 277 && f < 639;
  sky.setTime(dusk ? 'dusk' : 'day');
  hemi.intensity = dusk ? 0.6 : 0.85;
  sun.intensity = dusk ? 1.7 : 3.0;
  cam(f);
}
createCinematic(E, { sky });
E.start({
  first: 1, last: 900, label: 'Brew Town foam (flat draft)', setFrame,
  chapters: [
    { f: 1, title: 'Brew Town rule' }, { f: 71, title: 'Foam rises' }, { f: 148, title: 'Except Leo' },
    { f: 206, title: 'Blames his friend' }, { f: 277, title: 'Confessing secrets' }, { f: 363, title: 'Layer after layer' },
    { f: 426, title: 'Past the clock tower' }, { f: 492, title: 'Leo climbs' }, { f: 566, title: 'Admits it' },
    { f: 639, title: 'Pop! Golden bubbles' }, { f: 734, title: 'Saved' },
  ],
});
