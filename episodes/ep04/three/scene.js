// scene.js: EP04 "In This Town, You Forget Yesterday" (draft, 13 shots, 900 frames).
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
const sky = createSky(E, { time: 'day', seed: 7, clouds: 14 });
const { mat, box, panel } = createKit(E);
const AV = createAvatarKit(E);
const THREE = E.THREE;
const std = (c, r = 0.55) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: r });

box('ground', [34, 26, 0.2], [0, 5, -0.1], mat('grass', { color: '#6FA85E', rough: 0.95 }), 0);
box('street', [34, 8.4, 0.04], [0, -0.9, 0.02], mat('asphalt', { color: '#6A6C74', rough: 0.95 }), 0);
box('sidewalk', [34, 1.6, 0.06], [0, 4.0, 0.03], mat('paving', { map: CT.tiles({ base: '#D8CDBA', grout: '#B9AC97', n: 4 }), tile: 0.6 }), 0);
for (let x = -14; x <= 14; x += 2) box('dash' + x, [1.0, 0.14, 0.02], [x, 1.6, 0.05], mat('dash', { color: '#F4E9C8', rough: 0.8 }), 0);
for (let i = 0; i < 5; i++) box('zebra' + i, [0.55, 2.6, 0.02], [-1.6 + i * 0.8, -1.15, 0.055], mat('zebra', { color: '#EDEAE2', rough: 0.85 }), 0);

const B = createBuildings(E);
B.house({ at: [-4.6, 7.6, 0], floors: 1, walls: 'siding', wall: '#9CC7E8', roof: 'gable', ridge: 'y', pitch: 1.0, roofColor: '#2F6FB0',
          door: { x: 0, color: '#1F4E79' }, windows: { x: [-1.1, 1.1] }, porch: { depth: 1.1, w: 2.2 }, lit: true });
B.house({ at: [4.6, 7.6, 0], floors: 1, walls: 'stucco', wall: '#F2C9D8', roof: 'hip', roofColor: '#B6452C',
          door: { x: 0, color: '#8E3B63' }, windows: { x: [-1.1, 1.1], box: '#7A4A2A' }, porch: { depth: 1.1, w: 2.2 }, lit: true });
B.house({ at: [0, 8.2, 0], floors: 2, walls: 'brick', wall: '#C96F4A', roof: 'gable', ridge: 'x', pitch: 0.8, roofColor: '#5B6B7A', base: 0.1,
          door: { x: 0, color: '#7A3B1E' }, windows: { x: [-1.2, 1.2] }, lit: true });
B.house({ at: [-9.3, 7.8, 0], floors: 2, walls: 'brick', wall: '#B5654A', roof: 'gable', ridge: 'x', roofColor: '#5B6B7A', chimney: true, windows: { x: [-1.1, 1.1] }, lit: true });
B.house({ at: [9.3, 7.8, 0], floors: 2, walls: 'siding', wall: '#B8D8B0', roof: 'gable', ridge: 'x', roofColor: '#7A4A2A', chimney: true, windows: { x: [-1.1, 1.1] }, lit: true });
B.dress({ area: [-8.5, 4.9, 8.5, 5.6], items: { bush: 5, pot: 3, bench: 2, mailbox: 2 }, seed: 4, minGap: 0.9,
          avoid: [[-4.6, 5.2, 1.6], [4.6, 5.2, 1.4], [0, 5.0, 1.4], [2.2, 5.0, 1.2]] });
B.dress({ area: [-13, 11, 13, 13.5], items: { tree: 7, pine: 4 }, seed: 9, minGap: 1.8 });
for (const x of [-6.5, -1.55, 2.2, 6.5]) {
  box('post' + x, [0.12, 0.12, 3.2], [x, 3.4, 1.6], mat('iron', { color: '#2F3440', rough: 0.5 }), 0.02);
  box('lamp' + x, [0.42, 0.42, 0.42], [x, 3.4, 3.35], mat('lamp', { color: '#FFE7A8', rough: 0.6, emit: 1.2 }), 0.05);
}
box('board', [1.7, 0.12, 2.3], [-1.35, 5.25, 1.7], mat('boardwood', { map: CT.woodPlanks(), tile: 1.2 }), 0.03);
box('boardleg', [0.12, 0.12, 0.8], [-1.35, 5.3, 0.4], mat('boardwood2', { color: '#7A5230' }), 0.01);
panel('rule', CT.sign({ number: '4', text: 'FORGET\nYESTERDAY', icon: 'sleep', ban: false }), [1.35, 1.95], [-1.35, 5.17, 1.75]);

function propGroup() { const g = new THREE.Group(); g.rotation.order = 'ZYX'; E.SET.add(g); return g; }
function part(g, geo, material, pos, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material); m.position.set(...pos); m.rotation.order = 'ZYX'; m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function tree(x, y, sc = 1, c = '#4E8A4E') {
  const g = propGroup(); g.position.set(x, y, 0); g.scale.setScalar(sc);
  part(g, new THREE.CylinderGeometry(0.09, 0.13, 1.1, 8), std('#7A5230', 0.9), [0, 0, 0.55]);
  part(g, new THREE.SphereGeometry(0.72, 14, 11), std(c, 0.95), [0, 0, 1.55]);
  part(g, new THREE.SphereGeometry(0.5, 12, 10), std(c, 0.95), [0.45, 0.15, 1.25]);
  part(g, new THREE.SphereGeometry(0.45, 12, 10), std('#5FA85E', 0.95), [-0.42, -0.1, 1.3]);
  return g;
}
tree(-7.6, 3.1, 1.15); tree(7.7, 3.0, 1.05, '#5FA85E'); tree(-6.2, 5.9, 0.9); tree(6.3, 5.9, 0.95);
for (let i = 0; i < 26; i++) {
  const x = -8 + i * 0.64, c = ['#E63946', '#FFD166', '#FF8FAB', '#FFFFFF'][i % 4];
  if (Math.abs(x) < 1.3 || Math.abs(x + 4.6) < 1.4 || Math.abs(x - 4.6) < 1.4) continue;
  const g = propGroup(); g.position.set(x, 4.62, 0);
  part(g, new THREE.SphereGeometry(0.17, 10, 8), std('#4E8A4E', 0.95), [0, 0, 0.15]);
  part(g, new THREE.SphereGeometry(0.055, 8, 6), std(c, 0.6), [0.09, -0.1, 0.3]);
  part(g, new THREE.SphereGeometry(0.05, 8, 6), std(c, 0.6), [-0.1, -0.06, 0.26]);
}

const BED = propGroup(); BED.position.set(-4.6, 4.35, 0);
part(BED, new THREE.BoxGeometry(1.15, 2.1, 0.28), std('#7A5230'), [0, 0, 0.32]);
part(BED, new THREE.BoxGeometry(1.05, 2.0, 0.2), std('#F4F1EA', 0.8), [0, 0, 0.55]);
part(BED, new THREE.BoxGeometry(1.08, 0.95, 0.13), std('#3E7CB1', 0.8), [0, -0.55, 0.70]);
part(BED, new THREE.BoxGeometry(1.08, 0.16, 0.15), std('#FFD166', 0.8), [0, -0.10, 0.71]);
part(BED, new THREE.BoxGeometry(0.66, 0.44, 0.17), std('#FFFFFF', 0.85), [0, 0.74, 0.70]);
part(BED, new THREE.BoxGeometry(1.15, 0.1, 0.95), std('#7A5230'), [0, 1.08, 0.58]);
part(BED, new THREE.BoxGeometry(1.15, 0.09, 0.5), std('#7A5230'), [0, -1.06, 0.42]);
const CLOCK = propGroup(); CLOCK.position.set(-5.55, 4.3, 0);
part(CLOCK, new THREE.BoxGeometry(0.42, 0.16, 0.42), std('#D7263D', 0.4), [0, 0, 0.42]);
part(CLOCK, new THREE.CylinderGeometry(0.15, 0.15, 0.04, 20), std('#FFFFFF', 0.4), [0, -0.1, 0.42], [PI / 2, 0, 0]);
part(CLOCK, new THREE.BoxGeometry(0.5, 0.3, 0.08), std('#7A5230'), [0, 0, 0.16]);
box('bedwall', [3.4, 0.12, 2.5], [-4.6, 5.62, 1.25], mat('bedwall', { color: '#F6E3C8', rough: 0.95 }), 0.01);
box('bedwin', [1.05, 0.06, 1.15], [-5.35, 5.53, 1.62], mat('bedwin', { color: '#BFE3FF', rough: 0.3, emit: 0.35 }), 0.01);
box('bedwinbar', [0.06, 0.08, 1.15], [-5.35, 5.5, 1.62], mat('winbar', { color: '#FFFFFF', rough: 0.7 }), 0);
for (const cx of [-5.98, -4.72]) box('curtain' + cx, [0.24, 0.1, 1.3], [cx, 5.49, 1.6], mat('curtain', { color: '#E63946', rough: 0.9 }), 0.03);
panel('starposter', CT.sign({ number: '', text: 'DREAM\nBIG', icon: 'none', bg: '#2B3A67', ink: '#FFD166' }), [0.7, 0.9], [-3.55, 5.53, 1.7]);
const CAL = panel('calendar', CT.sign({ number: '', text: 'DAY 1', icon: 'none', bg: '#FFFFFF', ink: '#D7263D' }), [0.72, 0.92], [-4.35, 5.53, 1.72]);
box('rug', [2.5, 3.1, 0.03], [-4.45, 4.1, 0.045], mat('rug', { color: '#C95D7B', rough: 0.95 }), 0.01);
box('rugin', [2.1, 2.7, 0.035], [-4.45, 4.1, 0.05], mat('rugin', { color: '#E8A2B8', rough: 0.95 }), 0.01);
const DESK = propGroup(); DESK.position.set(-2.85, 4.55, 0);
part(DESK, new THREE.BoxGeometry(1.0, 0.55, 0.08), std('#C99A5B', 0.6), [0, 0, 0.72]);
for (const dx of [-0.42, 0.42]) part(DESK, new THREE.BoxGeometry(0.08, 0.08, 0.72), std('#7A5230'), [dx, 0, 0.36]);
part(DESK, new THREE.BoxGeometry(0.45, 0.32, 0.04), std('#3E7CB1', 0.5), [0.1, 0, 0.79], [0, 0, 0.3]);
part(DESK, new THREE.BoxGeometry(0.52, 0.45, 0.07), std('#B5654A', 0.65), [0, -0.72, 0.46]);
part(DESK, new THREE.BoxGeometry(0.52, 0.07, 0.55), std('#B5654A', 0.65), [0, -0.92, 0.78]);
{ const g = propGroup(); g.position.set(-3.55, 5.05, 0);
  part(g, new THREE.BoxGeometry(0.52, 0.45, 0.55), std('#8A6A45', 0.8), [0, 0, 0.28]);
  part(g, new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), std('#2F3440', 0.5), [0, 0, 0.76]);
  part(g, new THREE.CylinderGeometry(0.13, 0.19, 0.24, 12), std('#FFE7A8', 0.7), [0, 0, 1.05]); }

box('baseframe', [1.5, 0.18, 2.5], [2.2, 5.35, 1.25], mat('baseframe', { color: '#4A3A2C', rough: 0.9 }), 0.02);
box('basedark', [1.24, 0.1, 2.24], [2.2, 5.42, 1.12], mat('basedark', { color: '#14161F', rough: 1 }), 0);
for (let i = 0; i < 4; i++) box('bstep' + i, [1.1, 0.34, 0.12], [2.2, 5.15 - i * 0.05, 0.55 - i * 0.16], mat('bstep', { color: '#6E6258', rough: 0.95 }), 0.01);
const DOOR = propGroup(); DOOR.position.set(1.62, 5.28, 0);
part(DOOR, new THREE.BoxGeometry(1.16, 0.09, 2.24), std('#5B3A22', 0.85), [0.58, 0, 1.12]);
part(DOOR, new THREE.SphereGeometry(0.06, 10, 8), std('#FFD166', 0.35), [1.02, -0.09, 1.05]);
panel('basesign', CT.sign({ number: '', text: 'BASEMENT', icon: 'none', bg: '#3A2E22', ink: '#FFD166' }), [1.05, 0.42], [2.2, 5.2, 2.72]);
box('notewall', [3.3, 0.14, 2.7], [5.6, 5.75, 1.35], mat('notewall', { color: '#8A7A66', rough: 0.95 }), 0.01);
const noteCols = ['#FFF6DF', '#FFE9A8', '#FFFFFF', '#FFD9D9'];
for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
  const x = 4.25 + c * 0.39 + ((r * 7 + c * 3) % 5 - 2) * 0.02, z = 0.45 + r * 0.4;
  box(`wallnote${r}_${c}`, [0.3, 0.03, 0.34], [x, 5.66, z], mat('wn' + ((r + c) % 4), { color: noteCols[(r + c) % 4], rough: 0.9 }), 0.005, false);
}
for (let i = 0; i < 14; i++) {
  const x = 4.3 + (i % 7) * 0.42, y = 4.85 + Math.floor(i / 7) * 0.35;
  box('notepile' + i, [0.34, 0.26, 0.05 + (i % 3) * 0.03], [x, y, 0.06], mat('np' + (i % 4), { color: noteCols[i % 4], rough: 0.9 }), 0.005, false);
}
const BIGCAL = panel('bigcal', CT.sign({ number: '', text: 'DAY 1\nDAY 1\nDAY 1', icon: 'none', bg: '#FFFFFF', ink: '#D7263D' }), [1.45, 1.85], [5.9, 5.9, 1.8]);

function heroNote(name, num, lines, bg = '#FFF6DF') {
  const m = panel(name, CT.sign({ number: num, text: lines, icon: 'eye', ban: false, bg, ink: '#1E1E24' }),
    [0.92, 1.25], [-2.35, 3.1, 1.3]);
  m.visible = false; return m;
}
const NOTE1 = heroNote('note1', '1', "DON'T TRUST\nTHE NEIGHBOR");
const NOTE2 = heroNote('note2', '2', "DON'T OPEN\nTHE BASEMENT");
const NOTE3 = heroNote('note3', '3', "DON'T TRUST\nYESTERDAY'S ME");
const NOTE4 = heroNote('note4', '', 'TRUST\nTHE NEIGHBOR', '#DFF5D8');


// ---- Interior sets (2027-01-02: bedroom/basement must be indoors, not bed on street) ----
function roomShell(cx, cy, w, d, h, wallC, floorC) {
  const g = propGroup(); g.position.set(cx, cy, 0);
  const wallM = std(wallC, 0.95), floorM = std(floorC, 0.9);
  part(g, new THREE.BoxGeometry(w, d, 0.08), floorM, [0, 0, 0.04]);                       // floor
  for (let i = 0; i < 7; i++) part(g, new THREE.BoxGeometry(w, 0.03, 0.012), std('#8A6A45', 0.9), [0, -d/2 + (i+0.5)*d/7, 0.085]);
  part(g, new THREE.BoxGeometry(w, 0.14, h), wallM, [0, d/2, h/2]);                        // back wall
  part(g, new THREE.BoxGeometry(0.14, d, h), wallM, [-w/2, 0, h/2]);                       // left wall
  part(g, new THREE.BoxGeometry(0.14, d, h), wallM, [w/2, 0, h/2]);                        // right wall
  part(g, new THREE.BoxGeometry(w, 0.5, 0.1), std('#FFFFFF', 0.9), [0, d/2 - 0.28, h - 0.05]); // ceiling strip
  part(g, new THREE.BoxGeometry(w, 0.06, 0.22), std('#FFFFFF', 0.9), [0, d/2 - 0.1, 0.11]);     // skirting
  return g;
}
const BEDROOM = roomShell(-4.15, 4.15, 5.4, 3.6, 4.0, '#F3E2C7', '#B98A5A');
{ // bedroom window with curtains + morning light panel on back wall, wardrobe, shelf, lamp glow
  const g = BEDROOM;
  part(g, new THREE.BoxGeometry(1.5, 0.06, 1.7), std('#BFE3FF', 0.3), [-1.2, 1.72, 2.35]);
  part(g, new THREE.BoxGeometry(0.07, 0.08, 1.7), std('#FFFFFF', 0.8), [-1.2, 1.7, 2.35]);
  part(g, new THREE.BoxGeometry(1.5, 0.08, 0.07), std('#FFFFFF', 0.8), [-1.2, 1.7, 2.35]);
  for (const dx of [-2.05, -0.35]) part(g, new THREE.BoxGeometry(0.34, 0.1, 1.95), std('#E63946', 0.9), [dx, 1.68, 2.3]);
  part(g, new THREE.BoxGeometry(1.0, 0.55, 2.3), std('#8A6A45', 0.85), [2.05, 1.45, 1.15]);   // wardrobe
  part(g, new THREE.BoxGeometry(0.05, 0.06, 0.5), std('#5B4632', 0.8), [1.85, 1.14, 1.2]);
  part(g, new THREE.BoxGeometry(0.05, 0.06, 0.5), std('#5B4632', 0.8), [2.25, 1.14, 1.2]);
  part(g, new THREE.BoxGeometry(1.5, 0.3, 0.07), std('#A67C52', 0.85), [0.75, 1.62, 2.75]);   // shelf
  for (let i = 0; i < 5; i++) part(g, new THREE.BoxGeometry(0.16, 0.2, 0.42), std(['#E63946','#2FA36B','#FFB703','#3E7CB1','#9B6BFF'][i], 0.8), [0.25 + i*0.24, 1.6, 3.0]);
  part(g, new THREE.BoxGeometry(2.6, 1.9, 0.03), std('#C95D7B', 0.95), [-0.3, -0.2, 0.1]);     // rug
  part(g, new THREE.BoxGeometry(2.2, 1.55, 0.035), std('#E8A2B8', 0.95), [-0.3, -0.2, 0.105]);
}
const CELLAR = roomShell(5.15, 4.35, 4.6, 3.4, 3.6, '#6E6258', '#4A423A');
{ const g = CELLAR; // beams, hanging bulb, crates, pipes: basement interior
  for (let i = 0; i < 3; i++) part(g, new THREE.BoxGeometry(4.6, 0.18, 0.22), std('#4A3A2C', 0.95), [0, -1.0 + i*1.0, 3.35]);
  part(g, new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), std('#2F3440', 0.6), [0.4, 0.2, 3.0]);
  const bulb = part(g, new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFE7A8'), emissive: new THREE.Color('#FFC95E'), emissiveIntensity: 1.6 }), [0.4, 0.2, 2.6]);
  part(g, new THREE.BoxGeometry(0.7, 0.7, 0.7), std('#8A6A45', 0.9), [-1.75, 1.15, 0.35]);
  part(g, new THREE.BoxGeometry(0.55, 0.55, 0.55), std('#A67C52', 0.9), [-1.7, 1.1, 0.98]);
  part(g, new THREE.CylinderGeometry(0.09, 0.09, 4.4, 10), std('#7A828E', 0.5), [0, 1.55, 3.05], [0, 0, PI/2]);
}

const leoSpec = {
  outfit: { front: CT.hoodieFront({ color: '#2FA36B', badge: 'star', badgeColor: '#FFD166' }), back: CT.hoodieBack({ color: '#2FA36B' }),
            sleeve: CT.sleeve({ color: '#2FA36B' }), leg: CT.jeansSneakers({ denim: '#3A3F4A', shoe: '#FFFFFF', stripe: '#2FA36B' }) },
  faces: CT.faceSheet({ eyes: 'round', freckles: true }), skin: '#F2C79B', scale: 0.92,
  hair: { color: '#74300D', cap: 0.42, back: 'short', sides: 'short', fringe: 'straight', top: 'flat' },
};
const LEO = AV.buildAvatar('Leo', leoSpec);
// Leo: no cap/brim (2027-01-02 full-check fix: brim covered eyes when head bowed; reference layered hair only)
const NEIGHBOR = AV.buildAvatar('Neighbor', {
  outfit: { front: CT.tshirt({ color: '#2B3A67', graphic: 'none' }), back: CT.tshirt({ color: '#2B3A67', graphic: 'none' }),
            sleeve: CT.sleeve({ color: '#2B3A67' }), leg: CT.jeansSneakers({ denim: '#23283B', shoe: '#1A1A1A', stripe: '#2B3A67' }) },
  faces: CT.faceSheet({ eyes: 'narrow', brows: 'thick', mustache: 'bushy' }), skin: '#C98E64', scale: 1.18,
  hair: { color: '#5A4632', cap: 0, back: 'short', sides: 'short', fringe: 'none', top: 'flat' },
});
{ const tie = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.36), std('#D7263D', 0.5));
  tie.position.set(0, -0.145, 0.26); NEIGHBOR.hips.add(tie); }
const ROSE = AV.buildAvatar('Rose', {
  outfit: { front: CT.tshirt({ color: '#9B6BFF', graphic: 'none' }), back: CT.tshirt({ color: '#9B6BFF', graphic: 'none' }),
            sleeve: CT.sleeve({ color: '#9B6BFF' }), leg: CT.jeansSneakers({ denim: '#5B4A6E', shoe: '#3A3A3A', stripe: '#9B6BFF' }) },
  faces: CT.faceSheet({ eyes: 'oval', brows: 'thin', lashes: true, wrinkles: true, glasses: 'round', blush: true }), skin: '#F2C9A5', scale: 1.05,
  hair: { color: '#E8E4DA', cap: 0.36, back: 'neck', sides: 'short', fringe: 'curtain', top: 'bun' },
});
function kid(name, color, skin, hairColor, scale = 0.9) {
  return AV.buildAvatar(name, {
    outfit: { front: CT.tshirt({ color, graphic: 'none' }), back: CT.tshirt({ color, graphic: 'none' }),
              sleeve: CT.sleeve({ color }), leg: CT.jeansSneakers({ denim: '#3A4A6E', shoe: '#FFFFFF', stripe: color }) },
    faces: CT.faceSheet({ eyes: 'round' }), skin, scale,
    hair: { color: hairColor, cap: 0.3, back: 'short', sides: 'short', fringe: 'straight', top: 'flat' },
  });
}
const K1 = kid('Kid1', '#E63946', '#8A5A3B', '#14100C');
const K2 = kid('Kid2', '#FFB703', '#F2C9A5', '#7A4A1E', 0.86);
const crowd = createCrowd(E, AV, { count: 8, area: [-6.4, 5.5, 6.4, 6.4], seed: 21, minGap: 1.15, faceToward: [0, 1.5],
  avoid: [[-4.6, 5.2, 1.7], [4.6, 5.2, 1.5], [0, 5.0, 1.4], [2.2, 5.0, 1.3], [-1.35, 5.2, 1.1], [-2.85, 4.6, 1.3], [0.75, 5.3, 1.4], [5.6, 5.4, 1.6], ...clearPath([[0, 4.6], [0, 2.6]], 0.9)] });
crowd.react(20, 'look', { at: [0, 2] }); crowd.react(660, 'look', { at: [4.15, 4.4] }); crowd.react(760, 'cheer');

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
const L = actor(LEO), N = actor(NEIGHBOR), R = actor(ROSE), A1 = actor(K1), A2 = actor(K2);
const pL = placer(L), pN = placer(N), pR = placer(R), p1 = placer(A1), p2 = placer(A2);
function walk2(A, f0, f1, p0, p1, { step = 5, amp = 0.55, run = false, fromRot = null, toRot = null } = {}) {
  const h = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + PI / 2;
  const h0 = fromRot === null ? h : fromRot, h1 = toRot === null ? h : toRot;
  const cyc = step * 2;
  for (let f = f0; f <= f1; f += 3) {
    const t = (f - f0) / (f1 - f0);
    const u = 0.45 * t + 0.55 * (t * t * (3 - 2 * t));
    const ph = ((f - f0) / cyc) * PI * 2;
    const env = Math.min(1, Math.min(t, 1 - t) * 5 + 0.25);
    const sw = Math.sin(ph) * amp * env;
    const bob = Math.abs(Math.cos(ph)) * (run ? 0.075 : 0.045) * env;
    const turn = Math.min(1, t * 4), turnE = turn * turn * (3 - 2 * turn);
    const endTurn = Math.max(0, (t - 0.8) / 0.2), endE = endTurn * endTurn * (3 - 2 * endTurn);
    const rot = h0 + (h - h0) * turnE + (h1 - h) * endE;
    A.loc(f, [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, bob]).rot(f, [0, 0, rot]);
    A.pose(f, { legL: [sw, 0, 0.03], legR: [-sw, 0, -0.03],
                armL: [-sw * 0.85, 0, -0.12 - Math.abs(sw) * 0.1], armR: [sw * 0.85, 0, 0.12 + Math.abs(sw) * 0.1],
                hips: [(run ? 0.16 : 0.07) * env, Math.sin(ph) * 0.05 * env, 0], neck: [-(run ? 0.1 : 0.04) * env, 0, Math.sin(ph) * 0.04] });
  }
  A.loc(f1, [p1[0], p1[1], 0]).rot(f1, [0, 0, h1]).pose(f1);
}
const LYING = { legL: [-0.15, 0, 0], legR: [0.15, 0, 0], armL: [0.4, 0, -0.5], armR: [0.4, 0, 0.5], neck: [-0.38, 0, 0] };
const BEDPOS = [-4.6, 4.02, 0.68], BEDROT = [-PI / 2 + 0.1, 0, 0];
function wake(f) {
  L.loc(f, BEDPOS).rot(f, BEDROT).pose(f, LYING).expr(f, EXPR.sleep);
  L.pose(f + 10, { armL: [-0.9, 0, -0.4], armR: [-0.9, 0, 0.4], neck: [0.12, 0, 0] }).expr(f + 10, EXPR.surprised);
  L.loc(f + 16, [-4.6, 4.3, 0.62]).rot(f + 16, [-1.02, 0, 0]);
  L.pose(f + 20, { armL: [-2.7, 0, -0.45], armR: [-2.7, 0, 0.45], neck: [-0.15, 0, 0] });
  L.loc(f + 28, [-4.3, 3.9, 0.5]).rot(f + 28, [-0.35, 0, 0.5]);
  L.pose(f + 28, { legL: [-1.2, 0, 0.1], legR: [-0.7, 0, -0.1], armL: [0.5, 0, -0.7], armR: [0.5, 0, 0.7] });
  L.loc(f + 36, [-4.05, 3.45, 0.1]).rot(f + 36, [-0.1, 0, 0.25]);
  L.pose(f + 36, { legL: [-0.5, 0, 0], legR: [0.35, 0, 0], hips: [0.3, 0, 0], armL: [-0.8, 0, -0.5], armR: [-0.8, 0, 0.5] });
  L.loc(f + 42, [-3.95, 3.25, 0]).rot(f + 42, [0, 0, 0.15]).pose(f + 42, { hips: [0.12, 0, 0] });
  pL.note([-3.95, 3.25, 0], 0.15);
}

pL.put(1, [-0.6, 2.5, 0], 0.1); L.pose(1, { armR: [-2.6, 0, 0.55], neck: [0, 0, 0.22] }).expr(1, EXPR.surprised);
L.pose(35, { armR: [-2.6, 0, 0.95], neck: [0, 0, -0.18] }).pose(70, { armL: [0, 0, -0.9], armR: [0, 0, 0.9] }).expr(70, EXPR.sad);
wake(71);
L.pose(122, { hips: [0.55, 0, 0], armR: [0.9, 0, 0.3], neck: [0.16, 0, 0] }).expr(122, EXPR.surprised);
L.rot(122, [0, 0, -0.85]); L.rot(134, [0, 0, -0.3]);
L.pose(134, { armR: [-2.2, 0, 0.3], neck: [-0.1, 0, 0] });
pL.put(141, [-3.3, 3.1, 0], 0.35); L.pose(141, { armL: [-1.6, 0, -0.3], armR: [-1.6, 0, 0.3] }).expr(141, EXPR.scared);
L.loc(185, [-3.55, 2.95, 0]).pose(185, { armL: [-0.8, 0, -0.5], armR: [-0.8, 0, 0.5], hips: [0.18, 0, 0] });
L.pose(210, { neck: [0.1, 0, 0.3] }).expr(210, EXPR.sad); L.loc(210, [-3.55, 2.95, 0]).rot(210, [0, 0, 0.35]);
wake(211);
L.pose(262, { armL: [-1.6, 0, -0.3], armR: [-1.6, 0, 0.3] }).expr(262, EXPR.scared);
L.pose(280, { neck: [0, 0, -0.45], armR: [-1.9, 0, 0.2] }); L.loc(280, [-3.95, 3.25, 0]).rot(280, [0, 0, 0.15]);
wake(281);
L.pose(332, { armL: [-2.9, 0, -0.5], armR: [-2.9, 0, 0.5], neck: [0.14, 0, 0] }).expr(332, EXPR.scared);
L.pose(350, { armL: [-2.7, 0, -0.8], armR: [-2.7, 0, 0.8], hips: [0.15, 0, 0] }); L.loc(350, [-3.95, 3.25, 0]).rot(350, [0, 0, 0.15]);
walk2(L, 351, 398, [-3.95, 3.25], [1.55, 4.35], { step: 4, amp: 0.7, run: true, fromRot: 0.15, toRot: -0.5 });
pL.note([1.55, 4.35, 0], -0.5);
L.pose(404, { armR: [-1.5, 0, 0.25], hips: [0.2, 0, 0] }).expr(404, EXPR.surprised);
L.pose(420, { armL: [0, 0, -1.0], armR: [0, 0, 1.0], neck: [0.12, 0, 0] }).expr(420, EXPR.scared);
pL.put(421, [4.35, 3.75, 0], -0.55); L.pose(421, { armL: [0.5, 0, -0.4], armR: [0.5, 0, 0.4], neck: [0.14, 0, 0] }).expr(421, EXPR.scared);
L.pose(465, { neck: [0, 0, 0.4] }).pose(500, { neck: [0.15, 0, -0.35], armR: [-1.4, 0, 0.3] });
pL.put(501, [3.55, 3.5, 0], 0.35); L.pose(501, { armR: [-1.9, 0, 0.15] }).expr(501, EXPR.surprised);
L.pose(535, { neck: [0, 0, 0.3] }).pose(555, { neck: [0, 0, -0.3] }).pose(570, { armL: [-2.8, 0, -0.5], armR: [-2.8, 0, 0.5] }).expr(570, EXPR.scared);
L.loc(570, [3.55, 3.5, 0]).rot(570, [0, 0, 0.35]); // hold: no drift into S09 bed pose
wake(571); wake(608); // ends 650 so S10 put(651) is not overridden
L.pose(650, { armL: [0, 0, -1.1], armR: [0, 0, 1.1], neck: [0.14, 0, 0] }).expr(650, EXPR.sad);
pL.put(651, [2.05, 2.75, 0], -0.1); L.pose(651, { neck: [0.12, 0, 0] }).expr(651, EXPR.sad);
L.pose(695, { neck: [0, 0, 0.2], armR: [-0.8, 0, 0.3] }).expr(695, EXPR.surprised);
L.pose(735, { armR: [-2.7, 0, 0.4] }).expr(735, EXPR.smile);
L.pose(752, { armR: [-2.7, 0, 0.9], neck: [0, 0, 0.15] }).pose(770, { armR: [-2.7, 0, 0.4] });
L.pose(790, { armL: [-2.5, 0, -0.45], armR: [-2.5, 0, 0.45], neck: [-0.1, 0, 0] }).expr(790, EXPR.laugh);
pL.put(791, [-2.85, 3.85, 0.42], 0); L.pose(791, { legL: [-PI / 2, 0, 0], legR: [-PI / 2, 0, 0], armR: [-1.2, 0, 0.25], neck: [0.16, 0, 0] }).expr(791, EXPR.smile);
L.pose(812, { legL: [-PI / 2, 0, 0], legR: [-PI / 2, 0, 0], armR: [-1.35, 0, 0.45], neck: [0.16, 0, 0] });
pL.put(826, [-3.95, 3.3, 0], -0.85); L.pose(826, { hips: [0.6, 0, 0], armR: [0.95, 0, 0.3], neck: [0.16, 0, 0] });
pL.put(842, BEDPOS); L.pose(842, LYING).expr(842, EXPR.sleep); L.rot(842, BEDROT);
wake(851);
L.pose(878, { armR: [-2.7, 0, 0.45], neck: [0, 0, 0.12] }).expr(878, EXPR.smile);
L.pose(892, { armR: [-2.7, 0, 0.9], neck: [0, 0, -0.1] }).pose(900, { armR: [-2.7, 0, 0.45] }).expr(900, EXPR.smile);

pN.put(1, [4.6, 4.9, 0], 0.15); N.pose(1, { armR: [-2.7, 0, 0.4] }).expr(1, EXPR.smile);
N.pose(30, { armR: [-2.7, 0, 0.9] }).pose(55, { armR: [-2.7, 0, 0.4] });
pN.put(141, [-5.35, 6.6, 0], 0.15); // neighbor outside bedroom window, waving N.pose(141, { armR: [-2.7, 0, 0.4] });
N.pose(170, { armR: [-2.7, 0, 0.9] }).pose(195, { armR: [-2.7, 0, 0.4] });
pN.put(351, [7.6, 5.0, 0], 0.2); N.pose(351);
pN.put(651, [4.15, 4.55, 0], 0.25); N.pose(651, { armR: [-2.7, 0, 0.4] }).expr(651, EXPR.smile);
for (let f = 665; f <= 790; f += 25) N.pose(f, { armR: [-2.7, 0, (f / 25) % 2 ? 0.95 : 0.4], neck: [0, 0, 0.12] });
N.pose(790, { armL: [-2.5, 0, -0.45], armR: [-2.5, 0, 0.45], neck: [-0.1, 0, 0] }).expr(790, EXPR.laugh);
pN.put(851, [4.6, 4.9, 0], 0.15); N.pose(851, { armR: [-2.7, 0, 0.4] });
pR.put(1, [-6.3, 4.7, 0], 0.3); R.pose(1, { armR: [-2.6, 0, 0.55], neck: [0, 0, 0.2] }).expr(1, EXPR.surprised);
R.pose(40, { armR: [-2.6, 0, 0.95], neck: [0, 0, -0.15] });
pR.put(211, [-7.8, 5.3, 0], 0.3); R.pose(211);
pR.put(651, [1.45, 4.55, 0], 0.2); R.pose(651, { armL: [-0.8, 0, -0.25], armR: [-0.8, 0, 0.25] }).expr(651, EXPR.surprised);
R.pose(760, { armL: [-2.5, 0, -0.4], armR: [-2.5, 0, 0.4] }).expr(760, EXPR.laugh);
p1.put(1, [1.8, 3.9, 0], -0.2); A1.pose(1, { armR: [-2.6, 0, 0.55], neck: [0, 0, 0.2] }).expr(1, EXPR.surprised);
A1.pose(45, { armL: [0, 0, -0.9], armR: [0, 0, 0.9] }).expr(45, EXPR.sad);
p1.put(211, [-7.2, 5.0, 0], 0.3); A1.pose(211);
p1.put(651, [-1.6, 3.6, 0], 0.35); A1.pose(651, { armR: [-1.6, 0, 0.3] });
p2.put(1, [-2.6, 4.35, 0], 0.25); A2.pose(1, { armL: [-2.6, 0, -0.55], neck: [0, 0, -0.2] }).expr(1, EXPR.surprised);
A2.pose(50, { armL: [-2.6, 0, -0.95], neck: [0, 0, 0.15] });
p2.put(211, [7.4, 5.2, 0], -0.3); A2.pose(211);
p2.put(651, [6.2, 4.3, 0], 0.4); A2.pose(651, { armL: [-1.4, 0, -0.3], armR: [-1.4, 0, 0.3] });

const hemi = E.lights.hemi('#9FD3FF', '#8A9A7B', 0.9);
const sun = E.lights.sun({ target: [0, 4, 1], euler: [52, 12, -32], intensity: 3.1, size: 13, mapSize: 1024 });
E.lights.area([0, -7, 4.5], [0, 4, 1], 1.1, 12, 8, [0.95, 0.97, 1.0]);

const cam = cameraCuts(E, [
  { from: 1,   keys: [[1, [0.2, -5.2, 2.4, -0.5, 3.4, 1.0]], [70, [0.0, -4.6, 2.25, -0.55, 3.2, 1.0]]] },
  { from: 71,  keys: [[71, [-4.3, 0.6, 2.3, -4.4, 4.2, 0.9]], [140, [-5.0, 0.9, 1.8, -4.1, 3.6, 0.85]]] },
  { from: 141, keys: [[141, [-3.1, 0.7, 2.0, -3.9, 4.0, 1.15]], [210, [-3.0, 1.1, 1.9, -3.9, 4.0, 1.1]]] },
  { from: 211, keys: [[211, [-4.3, 0.6, 2.2, -4.4, 4.2, 0.9]], [280, [-2.5, 0.5, 2.0, -2.9, 4.2, 1.1]]] },
  { from: 281, keys: [[281, [-4.3, 0.6, 2.2, -4.4, 4.2, 0.9]], [350, [-3.2, 0.8, 1.9, -3.7, 3.7, 1.05]]] },
  { from: 351, keys: [[351, [-1.2, -1.8, 1.8, 0.2, 3.8, 1.0]], [420, [0.9, 0.2, 1.7, 1.85, 4.7, 1.1]]] },
  { from: 421, keys: [[421, [4.3, 1.2, 2.0, 5.0, 4.8, 1.2]], [500, [4.7, 1.5, 2.0, 5.2, 5.0, 1.25]]] },
  { from: 501, keys: [[501, [3.6, 1.3, 2.05, 4.4, 4.6, 1.2]], [570, [3.8, 1.6, 2.0, 4.5, 4.7, 1.25]]] },
  { from: 571, keys: [[571, [-4.3, 0.6, 2.2, -4.4, 4.2, 0.9]], [650, [-4.0, 0.9, 2.0, -4.2, 4.0, 0.95]]] },
  { from: 651, keys: [[651, [2.7, -5.0, 2.25, 2.9, 3.7, 1.0]], [720, [2.8, -4.5, 2.15, 2.95, 3.75, 1.0]]] },
  { from: 721, keys: [[721, [2.75, -4.7, 2.2, 2.9, 3.7, 1.0]], [790, [2.85, -4.2, 2.1, 2.95, 3.75, 1.05]]] },
  { from: 791, keys: [[791, [-1.9, 1.2, 2.1, -2.8, 4.2, 0.95]], [826, [-5.0, 0.9, 1.8, -4.0, 3.6, 0.85]], [850, [-4.4, 0.5, 2.4, -4.4, 4.2, 0.9]]] },
  { from: 851, keys: [[851, [-4.3, 0.6, 2.2, -4.4, 4.2, 0.95]], [900, [-3.9, 0.9, 2.0, -4.1, 3.9, 1.0]]] },
]);
E.setBlur((f) => (cam.whipping(f) ? 16 : null));
const btn = CT.subscribeButton();
E.overlay((ctx, f, W, H) => {
  if (f < 862) return;
  const t = Math.min(1, (f - 862) / 7), s = 0.6 + 0.4 * t;
  const w = W * 0.62 * s, h = (w * btn.height) / btn.width;
  ctx.drawImage(btn, (W - w) / 2, H * 0.24 - h / 2, w, h);
});

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (f, a, b) => clamp01((f - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
function setFrame(f) {
  L.apply(f, AV); N.apply(f, AV); R.apply(f, AV); A1.apply(f, AV); A2.apply(f, AV);
  crowd.apply(f);
  NOTE1.visible = f >= 118 && f < 211;
  NOTE2.visible = f >= 256 && f < 281;
  NOTE3.visible = f >= 322 && f < 351;
  NOTE4.visible = f >= 800 && f < 842;
  for (const [m, x] of [[NOTE1, -2.15], [NOTE2, -2.7], [NOTE3, -2.75], [NOTE4, -1.5]]) {
    m.position.x = x; m.position.y = 3.05; m.position.z = 1.35 + Math.sin(f * 0.18) * 0.03;
    m.rotation.z = Math.sin(f * 0.12) * 0.03;
  }
  DOOR.rotation.z = -1.9 * ease(seg(f, 402, 420)) * (f < 791 ? 1 : 1 - ease(seg(f, 791, 820)));
  BIGCAL.visible = f >= 501 && f < 571;
  BIGCAL.rotation.z = (f >= 501 && f < 571) ? Math.sin(f * 0.7) * 0.02 : 0;
  CAL.rotation.z = Math.sin(f * 0.15) * 0.015;
  CLOCK.rotation.z = ((f >= 71 && f < 105) || (f >= 211 && f < 240) || (f >= 281 && f < 310) || (f >= 851 && f < 880))
    ? 0.09 * Math.sin(f * 1.9) : 0;
  if (f >= 791 && f < 851) { sky.setTime('night'); hemi.intensity = 0.45; sun.intensity = 0.6; }
  else if (f >= 421 && f < 571) { sky.setTime('dusk'); hemi.intensity = 0.66; sun.intensity = 1.8; }
  else { sky.setTime('day'); hemi.intensity = 0.9; sun.intensity = 3.1; }
  const indoor = (f >= 71 && f < 351) || (f >= 571 && f < 651) || f >= 791;
  BEDROOM.visible = indoor;
  CELLAR.visible = f >= 421 && f < 571;
  cam(f);
}
createCinematic(E, { sky });
E.start({
  first: 1, last: 900, label: 'EP04 memory (draft)', setFrame,
  chapters: [
    { f: 1, title: 'Forget yesterday' }, { f: 71, title: 'Note under the bed' },
    { f: 141, title: "Don't trust the neighbor" }, { f: 211, title: "Don't open the basement" },
    { f: 281, title: "Don't trust yesterday's me" }, { f: 351, title: 'Opened it anyway' },
    { f: 421, title: 'Thousands of notes' }, { f: 501, title: 'Day one, for years' },
    { f: 571, title: 'Living it again' }, { f: 651, title: 'He waves every morning' },
    { f: 721, title: 'He remembers me' }, { f: 791, title: "Tonight's note" },
    { f: 851, title: 'Subscribe' },
  ],
});
