// scene.js: EP01 "In This Town, Lost Things Walk Home" (draft, 17 shots, 900 frames).
// Built strictly from ../story-and-prompts.md.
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
const sky = createSky(E, { time: 'night', seed: 7, clouds: 18 });
const { mat, box, panel } = createKit(E);
const AV = createAvatarKit(E);
const THREE = E.THREE;

// ---------------------------------------------------------------- set: one main street
box('ground', [34, 26, 0.2], [0, 5, -0.1], mat('grass', { color: '#557F4E', rough: 0.95 }), 0);
box('street', [34, 8.4, 0.04], [0, -0.9, 0.02], mat('asphalt', { color: '#5E6068', rough: 0.95 }), 0);
box('sidewalk', [34, 1.6, 0.06], [0, 4.0, 0.03], mat('paving', { map: CT.tiles({ base: '#D8CDBA', grout: '#B9AC97', n: 4 }), tile: 0.6 }), 0);
for (let x = -14; x <= 14; x += 2) box('dash' + x, [1.0, 0.14, 0.02], [x, 1.6, 0.05], mat('dash', { color: '#F4E9C8', rough: 0.8 }), 0);
const B = createBuildings(E);
B.house({ at: [-4.6, 7.2, 0], floors: 1, walls: 'siding', wall: '#9CC7E8', roof: 'gable', ridge: 'y', pitch: 1.0, roofColor: '#2F6FB0',
          door: { x: 0, color: '#1F4E79' }, windows: { x: [-1.1, 1.1] }, porch: { depth: 1.1, w: 2.2 }, lit: true });
B.house({ at: [4.6, 7.2, 0], floors: 1, walls: 'stucco', wall: '#F2C9D8', roof: 'hip', roofColor: '#B6452C',
          door: { x: 0, color: '#8E3B63' }, windows: { x: [-1.1, 1.1], box: '#7A4A2A' }, porch: { depth: 1.1, w: 2.2 }, lit: true });
B.house({ at: [0, 7.8, 0], floors: 2, walls: 'plain', wall: '#F2C14E', roof: 'flat', base: 0.1, shopfront: {},
          awning: { colors: ['#2FA36B', '#FFFFFF'] }, sign: CT.sign({ number: '', text: 'TOWN HALL', icon: 'none', bg: '#FFF6DF', ink: '#5A2E12' }),
          signW: 2.0, signH: 0.55, lit: true });
B.house({ at: [-9.3, 7.4, 0], floors: 2, walls: 'brick', wall: '#B5654A', roof: 'gable', ridge: 'x', roofColor: '#5B6B7A', chimney: true, windows: { x: [-1.1, 1.1] }, lit: true });
B.house({ at: [9.3, 7.4, 0], floors: 2, walls: 'siding', wall: '#B8D8B0', roof: 'gable', ridge: 'x', roofColor: '#7A4A2A', chimney: true, windows: { x: [-1.1, 1.1] }, lit: true });
B.dress({ area: [-8.5, 4.9, 8.5, 5.6], items: { bush: 6, pot: 4, bench: 2, mailbox: 2 }, seed: 4, minGap: 0.9,
          avoid: [[-4.6, 5.2, 1.2], [4.6, 5.2, 1.2], [0, 5.0, 1.4]] });
B.dress({ area: [-13, 10.5, 13, 13], items: { tree: 7, pine: 4 }, seed: 9, minGap: 1.8 });
for (const x of [-6.5, -1.15, 2.2, 6.5]) {
  box('post' + x, [0.12, 0.12, 3.2], [x, 3.4, 1.6], mat('iron', { color: '#2F3440', rough: 0.5 }), 0.02);
  box('lamp' + x, [0.42, 0.42, 0.42], [x, 3.4, 3.35], mat('lamp', { color: '#FFE7A8', rough: 0.6, emit: 1.6 }), 0.05);
}
box('board', [1.7, 0.12, 2.3], [-2.75, 4.6, 1.7], mat('boardwood', { map: CT.woodPlanks(), tile: 1.2 }), 0.03);
box('boardleg', [0.12, 0.12, 0.8], [-2.75, 4.65, 0.4], mat('boardwood2', { color: '#7A5230' }), 0.01);
panel('rule', CT.sign({ number: '1', text: 'LOST?\nWALK HOME', icon: 'walk', ban: false }), [1.35, 1.95], [-2.75, 4.52, 1.75]);
for (const [x, y, z, s] of [[-6.6, 4.9, 0.3, 0.6], [-6.0, 5.0, 0.25, 0.5], [-6.35, 4.95, 0.82, 0.45]])
  box('movebox', [s, s, s], [x, y, z], mat('cardboard', { color: '#C99A5B', rough: 0.85 }), 0.02);
box('mat_leo', [1.0, 0.55, 0.04], [-4.6, 5.15, 0.05], mat('doormat', { color: '#8E6B4A', rough: 0.95 }), 0.01);
box('mat_rose', [1.0, 0.55, 0.04], [4.6, 5.15, 0.05], mat('doormat2', { color: '#A85D7A', rough: 0.95 }), 0.01);
// Rose's hinged front door (final fix: she opens it in S09 instead of clipping through)
const roseDoor = new THREE.Group(); roseDoor.rotation.order = 'ZYX';
roseDoor.position.set(4.08, 5.72, 0); E.SET.add(roseDoor);
{
  const dm = new THREE.MeshStandardMaterial({ color: new THREE.Color('#8E3B63'), roughness: 0.55 });
  const panelD = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.07, 2.18), dm);
  panelD.position.set(0.52, 0, 1.09); panelD.castShadow = true; roseDoor.add(panelD);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#E8B33A'), roughness: 0.3 }));
  knob.position.set(0.94, -0.08, 1.05); roseDoor.add(knob);
  const winD = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.55),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFE7A8'), roughness: 0.4, emissive: new THREE.Color('#8A6A20') }));
  winD.position.set(0.52, -0.045, 1.62); roseDoor.add(winD);
}

// ---------------------------------------------------------------- cast (original designs)
const LEO = AV.buildAvatar('Leo', {
  outfit: { front: CT.hoodieFront({ color: '#2FA36B', badge: 'star', badgeColor: '#FFD166' }), back: CT.hoodieBack({ color: '#2FA36B' }),
            sleeve: CT.sleeve({ color: '#2FA36B' }), leg: CT.jeansSneakers({ denim: '#3A3F4A', shoe: '#FFFFFF', stripe: '#2FA36B' }) },
  faces: CT.faceSheet({ eyes: 'round', freckles: true }), skin: '#E8B48C', scale: 0.92,
  hair: { color: '#241A12', cap: 0.18, back: 'short', sides: 'short', fringe: 'none', top: 'flat' },
});
{
  const capM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1F3A6E'), roughness: 0.6 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 14), capM);
  cap.scale.set(1, 1, 0.62); cap.position.set(0, 0.01, 0.335); LEO.neck.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.27, 0.03), capM);
  brim.position.set(0, -0.30, 0.30); brim.rotation.x = 0.12; LEO.neck.add(brim);
  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), capM); btn2.position.set(0, 0.01, 0.49); LEO.neck.add(btn2);
}
const ROSE = AV.buildAvatar('Rose', {
  outfit: { front: CT.tshirt({ color: '#9B6BFF', graphic: 'none' }), back: CT.tshirt({ color: '#9B6BFF', graphic: 'none' }),
            sleeve: CT.sleeve({ color: '#9B6BFF' }), leg: CT.jeansSneakers({ denim: '#5B4A6E', shoe: '#3A3A3A', stripe: '#9B6BFF' }) },
  faces: CT.faceSheet({ eyes: 'oval', brows: 'thin', lashes: true, wrinkles: true, glasses: 'round', blush: true }), skin: '#F2C9A5', scale: 1.05,
  hair: { color: '#E8E4DA', cap: 0.36, back: 'neck', sides: 'short', fringe: 'curtain', top: 'bun' },
});
const MAYOR = AV.buildAvatar('Mayor', {
  outfit: { front: CT.tshirt({ color: '#2B3A67', graphic: 'none' }), back: CT.tshirt({ color: '#2B3A67', graphic: 'none' }),
            sleeve: CT.sleeve({ color: '#2B3A67' }), leg: CT.jeansSneakers({ denim: '#23283B', shoe: '#1A1A1A', stripe: '#2B3A67' }) },
  faces: CT.faceSheet({ eyes: 'narrow', brows: 'thick', mustache: 'bushy' }), skin: '#C98E64', scale: 1.18,
  hair: { color: '#5A4632', cap: 0, back: 'short', sides: 'short', fringe: 'none', top: 'flat' },
});
{ const tie = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.36),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#D7263D'), roughness: 0.5 }));
  tie.position.set(0, -0.145, 0.26); MAYOR.hips.add(tie); }
const crowd = createCrowd(E, AV, { count: 18, area: [-6.0, 4.9, 6.0, 6.1], seed: 21, minGap: 0.8, faceToward: [0, 1.5],
  avoid: [[-4.6, 5.2, 1.3], [4.6, 5.2, 1.3], [-2.75, 4.6, 1.25], [0, 5.0, 1.2], ...clearPath([[-1.5, 4.5], [-0.3, 1.2]], 0.9)] });
crowd.react(200, 'look', { at: [-2.75, 4.6] });
crowd.react(515, 'look', { at: [1.7, 3.4] });
crowd.react(558, 'jump');
crowd.react(665, 'cheer');
crowd.react(705, 'calm');
crowd.react(758, 'cheer');

// ---------------------------------------------------------------- walking props (self-built)
function propGroup() { const g = new THREE.Group(); g.rotation.order = 'ZYX'; E.SET.add(g); return g; }
function part(g, geo, material, pos, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material); m.position.set(...pos); m.rotation.order = 'ZYX'; m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
const std = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: r });
const UMB = propGroup();
part(UMB, new THREE.ConeGeometry(0.58, 0.38, 10), std('#3E7CB1', 0.45), [0, 0, 0.72], [PI / 2, 0, 0]);
part(UMB, new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), std('#7A5230'), [0, 0, 0.32], [PI / 2, 0, 0]);
part(UMB, new THREE.TorusGeometry(0.11, 0.03, 8, 14, PI), std('#D7263D'), [0.11, 0, 0.02], [0, 0, PI]);
const SHOE = propGroup();
part(SHOE, new THREE.BoxGeometry(0.58, 0.26, 0.13), std('#D7263D', 0.4), [0, 0, 0.07]);
part(SHOE, new THREE.BoxGeometry(0.34, 0.24, 0.2), std('#F4F1EA', 0.5), [-0.1, 0, 0.22]);
part(SHOE, new THREE.BoxGeometry(0.2, 0.24, 0.14), std('#F4F1EA', 0.5), [0.18, 0, 0.18]);
part(SHOE, new THREE.BoxGeometry(0.16, 0.05, 0.05), std('#FFD166'), [-0.05, 0, 0.35], [0, 0.5, 0]);
const KEYS = propGroup();
part(KEYS, new THREE.TorusGeometry(0.17, 0.035, 8, 20), std('#E8B33A', 0.25), [0, 0, 0.42], [PI / 2, 0, 0]);
for (const dx of [-0.12, 0, 0.12]) {
  part(KEYS, new THREE.BoxGeometry(0.07, 0.04, 0.34), std('#E8B33A', 0.25), [dx, 0, 0.12]);
  part(KEYS, new THREE.BoxGeometry(0.12, 0.04, 0.07), std('#E8B33A', 0.25), [dx + 0.03, 0, 0.0]);
}
const KITE = propGroup(); KITE.scale.setScalar(0.72);
part(KITE, new THREE.BoxGeometry(0.78, 0.04, 0.78), std('#E63946', 0.4), [0, 0, 0], [0, PI / 4, 0]);
part(KITE, new THREE.BoxGeometry(0.05, 0.05, 1.05), std('#F4F1EA'), [0, -0.02, 0]);
part(KITE, new THREE.BoxGeometry(1.05, 0.05, 0.05), std('#F4F1EA'), [0, -0.02, 0]);
const tailBows = [];
for (let i = 0; i < 4; i++) tailBows.push(part(KITE, new THREE.BoxGeometry(0.16, 0.03, 0.09), std(i % 2 ? '#FFD166' : '#3E7CB1'), [0, 0, -0.62 - i * 0.24]));
const SOCK = propGroup();
part(SOCK, new THREE.BoxGeometry(0.2, 0.16, 0.42), std('#FFFFFF', 0.7), [0, 0, 0.32]);
part(SOCK, new THREE.BoxGeometry(0.36, 0.16, 0.16), std('#FFFFFF', 0.7), [0.1, 0, 0.09]);
part(SOCK, new THREE.BoxGeometry(0.21, 0.17, 0.07), std('#3E7CB1', 0.6), [0, 0, 0.5]);
const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const kiteString = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0x333333 }));
E.SET.add(kiteString);

// ---------------------------------------------------------------- actor timelines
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
const L = actor(LEO), R = actor(ROSE), M = actor(MAYOR);
const pL = placer(L), pR = placer(R), pM = placer(M);
const SIT = { legL: [-PI / 2, 0, 0], legR: [-PI / 2, 0, 0] };

pL.put(1, [-4.6, 5.6, 0]); L.pose(1).expr(1, EXPR.sleep);
pL.put(188, [-3.2, 4.6, 0], 0.4); L.pose(188).expr(188, EXPR.smile);
L.loc(246, [-3.2, 4.6, 0]).rot(246, [0, 0, 0.4]);
L.walk(247, 288, [-1.6, 4.6], [-0.35, 1.5], { step: 5, amp: 0.55 }); pL.note([-0.35, 1.5, 0], 0);
L.pose(252, { armR: [-2.6, 0, 0.3] }).pose(262, { armR: [-2.6, 0, 0.7] }).pose(272, { armR: [-2.6, 0, 0.3] }).pose(284);
L.expr(247, EXPR.laugh);
pL.put(289, [0.55, 2.3, 0], -0.5); L.pose(289, { armR: [-2.2, 0, 0.2], neck: [-0.35, 0, 0] }).expr(289, EXPR.surprised);
L.pose(308, { armR: [-1.6, 0, 0.15], neck: [-0.2, 0, 0] }).expr(308, EXPR.sad).pose(330, { neck: [0.25, 0, 0] });
pL.put(331, [-4.6, 5.05, 0.32]); L.pose(331, { ...SIT, armL: [-0.9, 0, -0.3], armR: [-0.9, 0, 0.3], neck: [0.2, 0, 0] }).expr(331, EXPR.sad);
L.pose(362, { ...SIT, armR: [-2.4, 0, 0.2], neck: [0.1, 0, 0] }).expr(362, EXPR.sleep);
L.pose(380, { ...SIT, neck: [0.3, 0, 0.15] }).expr(380, EXPR.sad);
L.loc(427, [-4.6, 5.05, 0.32]).rot(427, [0, 0, 0]);
L.walk(428, 452, [2.85, 3.4], [3.65, 4.25], { step: 4, amp: 0.7 }); pL.note([3.65, 4.25, 0], 0);
pL.put(453, [3.65, 4.25, 0], 0.35); L.pose(453, { armL: [0, 0, -0.7], armR: [0, 0, 0.7] }).expr(453, EXPR.surprised);
L.pose(475, { neck: [0, 0, 0.2] }).expr(475, EXPR.smile).pose(503);
pL.put(504, [1.75, 3.35, 0], -0.7); L.pose(504, { neck: [0.25, 0, 0] }).expr(504, EXPR.scared);
L.pose(530, { armL: [-1.2, 0, -0.3], armR: [-1.2, 0, 0.3], neck: [0.3, 0, 0] });
pL.put(549, [2.6, 3.1, 0], 0.5); L.pose(549, { armL: [0, 0, -1.2], armR: [0, 0, 1.2] }).expr(549, EXPR.surprised);
L.pose(575, { armL: [-1.4, 0, -0.4], armR: [-0.4, 0, 0.8], neck: [0, 0, -0.3] });
pL.put(599, [0, 2.7, 0]); L.pose(599, { neck: [0.2, 0, 0] }).expr(599, EXPR.sad);
L.pose(622, { armR: [-2.9, 0, 0.25], neck: [-0.15, 0, 0] }).expr(622, EXPR.surprised);
L.pose(645, { armR: [-1.6, 0, 0.4] }).expr(645, EXPR.laugh);
pL.put(646, [-1.3, 3.2, 0], 0.3); L.pose(646, { armL: [-1.5, 0, -0.3], armR: [-1.5, 0, 0.3] }).expr(646, EXPR.laugh);
pL.put(693, [3.75, 4.15, 0], 0.45); L.pose(693, { armR: [-1.5, 0, 0.35] }).expr(693, EXPR.smile);
L.pose(725, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45] }).expr(725, EXPR.laugh);
pL.put(750, [-0.55, 3.3, 0], -0.25); L.pose(750, { armL: [-2.2, 0, -0.3], armR: [-2.2, 0, 0.3], neck: [-0.4, 0, 0] }).expr(750, EXPR.laugh);
L.pose(770, { armL: [-2.5, 0, -0.2], armR: [-2.0, 0, 0.45], neck: [-0.4, 0, 0] });
pL.put(782, [0, 2.5, 0]); L.pose(782, { armR: [-2.9, 0, 0.35] }).expr(782, EXPR.laugh);
L.pose(820, { armR: [-2.9, 0, 0.65] }).pose(850, { armR: [-2.9, 0, 0.35] }).pose(880, { armL: [-2.9, 0, -0.4], armR: [-2.9, 0, 0.4] });

pR.put(1, [4.6, 5.8, 0]); R.pose(1).expr(1, EXPR.sleep);
pR.put(395, [4.6, 5.95, 0]); R.pose(395).expr(395, EXPR.smile);
R.loc(427, [4.6, 5.95, 0]).rot(427, [0, 0, 0]);
R.walk(428, 448, [4.6, 5.95], [4.6, 4.95], { step: 6, amp: 0.35 }); pR.note([4.6, 4.95, 0], 0);
pR.put(449, [4.6, 4.95, 0]); R.pose(449, { armL: [-1.3, 0, -0.4], armR: [-1.3, 0, 0.4], neck: [0.3, 0, 0] }).expr(449, EXPR.surprised);
R.pose(465, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45], neck: [0.25, 0, 0] }).expr(465, EXPR.sad);
R.pose(490, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45], neck: [0.05, 0, 0.15] }).expr(490, EXPR.smile);
pR.put(549, [5.6, 4.4, 0], -0.4); R.pose(549, { armL: [0, 0, -1.0], armR: [0, 0, 1.0] }).expr(549, EXPR.surprised);
pR.put(646, [4.9, 4.3, 0], 0.2); R.pose(646, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45] }).expr(646, EXPR.laugh);
pR.put(693, [4.85, 4.15, 0], -0.45); R.pose(693, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45], neck: [0.15, 0, 0] }).expr(693, EXPR.smile);
R.pose(730, { armL: [-1.45, 0, -0.45], armR: [-1.45, 0, 0.45] }).expr(730, EXPR.laugh);
pR.put(750, [0.65, 3.3, 0], 0.25); R.pose(750, { armL: [-2.2, 0, -0.3], armR: [-2.2, 0, 0.3], neck: [-0.4, 0, 0] }).expr(750, EXPR.laugh);
pR.put(782, [1.6, 3.6, 0], -0.3); R.pose(782, { armL: [-2.6, 0, -0.4], armR: [-2.6, 0, 0.4] }).expr(782, EXPR.laugh);

pM.put(1, [0.8, 5.6, 0]); M.pose(1).expr(1, EXPR.smile);
pM.put(138, [0.8, 4.55, 0]); M.pose(138, { neck: [0.35, 0, 0] }).expr(138, EXPR.surprised);
M.pose(168, { armR: [-1.7, 0, 0.2], neck: [0.2, 0, 0] }).expr(168, EXPR.laugh);
pM.put(188, [2.4, 4.7, 0], -0.3); M.pose(188, { armR: [-1.6, 0, 0.3] }).expr(188, EXPR.smirk);
pM.put(504, [0.35, 3.85, 0], 0.55); M.pose(504, { armR: [-1.65, 0, 0.1], neck: [0.15, 0, 0] }).expr(504, EXPR.scared);
M.pose(520, { armR: [-1.65, 0, 0.35] }).pose(536, { armR: [-1.65, 0, 0.1] }).pose(548, { armL: [0, 0, -1.1], armR: [0, 0, 1.1] });
pM.put(549, [-0.6, 3.6, 0], 0.4); M.pose(549, { armL: [-2.7, 0, -0.4], armR: [-2.7, 0, 0.4] }).expr(549, EXPR.surprised);
pM.put(599, [-3.1, 4.8, 0], 0.5); M.pose(599, { armL: [0, 0, -0.6], armR: [0, 0, 0.6] }).expr(599, EXPR.surprised);
pM.put(646, [0.8, 4.3, 0]); M.pose(646, { armR: [-1.7, 0, 0.2], neck: [0.2, 0, 0] }).expr(646, EXPR.laugh);
pM.put(750, [2.2, 4.5, 0], -0.3); M.pose(750, { armL: [-2.7, 0, -0.4], armR: [-2.7, 0, 0.4] }).expr(750, EXPR.laugh);
pM.put(782, [-1.7, 3.7, 0], 0.3); M.pose(782, { armR: [-2.6, 0, 0.4] }).expr(782, EXPR.laugh);

// ---------------------------------------------------------------- lights
const hemi = E.lights.hemi('#9FD3FF', '#8A9A7B', 0.85);
const sun = E.lights.sun({ target: [0, 4, 1], euler: [52, 12, -32], intensity: 3.0, size: 13, mapSize: 1024 });
E.lights.area([0, -7, 4.5], [0, 4, 1], 1.1, 12, 8, [0.95, 0.97, 1.0]);

// ---------------------------------------------------------------- camera (17 shots)
const cam = cameraCuts(E, [
  { from: 1,   keys: [[1, [0, -11.0, 6.7, 0, 4.2, 1.0]], [81, [0, -7.0, 3.2, 0, 3.6, 0.9]]] },
  { from: 82,  keys: [[82, [-1.6, -2.4, 1.15, -0.9, 1.7, 0.55]], [137, [0.2, -2.4, 1.2, 0.45, 1.8, 0.55]]] },
  { from: 138, keys: [[138, [0.7, 0.4, 1.0, 0.9, 4.0, 0.8]], [187, [0.75, 1.5, 1.15, 0.8, 4.3, 0.95]]] },
  { from: 188, keys: [[188, [0.3, -2.1, 1.85, -1.9, 4.8, 1.3]], [246, [-0.7, -1.1, 1.75, -2.2, 4.7, 1.4]]] },
  { from: 247, keys: [[247, [-1.7, 0.6, 1.25, -1.6, 4.6, 1.0]], [288, [-0.35, -2.3, 1.2, -0.35, 1.5, 1.0]]] },
  { from: 289, keys: [[289, [0.2, -2.1, 1.4, 1.1, 2.6, 1.9]], [330, [0.9, -1.9, 1.7, 2.0, 3.6, 2.7]]] },
  { from: 331, keys: [[331, [-4.6, 0.9, 1.3, -4.6, 5.05, 0.8]], [394, [-4.5, 2.2, 1.15, -4.6, 5.05, 0.78]]] },
  { from: 395, keys: [[395, [4.6, 1.7, 0.95, 4.6, 5.15, 0.6]], [427, [4.6, 2.8, 0.95, 4.6, 5.15, 0.65]]] },
  { from: 428, keys: [[428, [3.55, 0.3, 1.45, 3.95, 4.6, 1.0]], [460, [3.65, 1.1, 1.4, 4.05, 4.6, 1.0]]] },
  { from: 461, keys: [[461, [3.95, 1.3, 1.3, 4.25, 4.7, 1.0]], [503, [4.0, 1.9, 1.25, 4.3, 4.8, 1.0]]] },
  { from: 504, keys: [[504, [0.75, -0.7, 0.6, 1.0, 3.6, 1.2]], [548, [0.9, -0.2, 0.65, 1.05, 3.6, 1.25]]] },
  { from: 549, keys: [[549, [-1.2, -5.9, 2.7, 0, 3.6, 0.9]], [598, [1.2, -5.4, 2.5, 0.2, 3.6, 0.9]]] },
  { from: 599, keys: [[599, [0, -0.7, 1.2, 0, 2.7, 1.1]], [645, [0, 0.15, 1.18, 0, 2.7, 1.12]]] },
  { from: 646, keys: [[646, [0, -4.6, 2.2, 0, 3.8, 0.8]], [692, [0, -6.4, 3.0, 0, 4.0, 0.8]]] },
  { from: 693, keys: [[693, [4.3, 0.7, 1.35, 4.3, 4.15, 1.0]], [749, [4.3, 1.5, 1.3, 4.3, 4.15, 1.0]]] },
  { from: 750, keys: [[750, [0, -3.4, 1.6, 0, 3.6, 1.6]], [781, [0.3, -4.6, 2.6, 0.3, 4.2, 2.6]]] },
  { from: 782, keys: [[782, [0, -0.9, 1.25, 0, 2.5, 1.15]], [900, [0, -0.35, 1.22, 0, 2.5, 1.15]]] },
]);
E.setBlur((f) => (cam.whipping(f) ? 16 : null));

const btn = CT.subscribeButton();
E.overlay((ctx, f, W, H) => {
  if (f < 800) return;
  const t = Math.min(1, (f - 800) / 7), s = t < 1 ? 0.6 + 0.55 * t - 0.15 * t * t * 4 * (t - 0.5) * (t > 0.5) : 1;
  const w = W * 0.62 * s, h = (w * btn.height) / btn.width;
  ctx.drawImage(btn, (W - w) / 2, H * 0.24 - h / 2, w, h);
});

// ---------------------------------------------------------------- prop choreography
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (f, a, b) => clamp01((f - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const hop = (f, amp = 0.16, per = 9) => Math.abs(Math.sin((f / per) * PI)) * amp;
function place(g, x, y, z, rz = 0, rx = 0) { g.visible = true; g.position.set(x, y, z); g.rotation.set(rx, 0, rz); }
function hide(g) { g.visible = false; }

function props(f) {
  if (f < 82) { const t = seg(f, 1, 81); place(UMB, lerp(-6, -2.2, t), 1.5, hop(f), 0.12 * Math.sin(f * 0.7)); }
  else if (f < 138) { const t = seg(f, 82, 137); place(UMB, lerp(-1.7, -0.85, t), 2.15, hop(f, 0.2), 0.16 * Math.sin(f * 0.75)); }
  else if (f < 549) hide(UMB);
  else if (f < 599) { const t = seg(f, 549, 598); place(UMB, lerp(-5.5, 3.5, t), 1.3 + 0.7 * Math.sin(t * PI * 2), hop(f, 0.24, 7), 0.5 * Math.sin(f * 0.6)); }
  else if (f < 646) { const t = seg(f, 599, 645); place(UMB, lerp(3.5, 1.8, ease(t)), 1.6, hop(f, 0.1, 12), 0.1 * Math.sin(f * 0.5)); }
  else if (f < 693) { const t = seg(f, 646, 692); place(UMB, lerp(1.8, -4.0, ease(t)), lerp(1.6, 4.6, ease(t)), hop(f, 0.14, 10), 0.08 * Math.sin(f * 0.5)); }
  else hide(UMB);

  if (f < 82) { const t = seg(f, 1, 81); place(SHOE, lerp(6, 2.6, t), 2.1, hop(f + 4, 0.07, 8), 0.14 * Math.sin(f * 0.8)); }
  else if (f < 138) { const t = seg(f, 82, 137); place(SHOE, lerp(0.72, 0.32, t), 0.65, hop(f + 4, 0.09, 8), 0.16 * Math.sin(f * 0.85)); }
  else if (f < 549) hide(SHOE);
  else if (f < 599) { const t = seg(f, 549, 598); place(SHOE, lerp(5.5, -3.8, t), 2.2 - 0.8 * Math.sin(t * PI * 2), hop(f, 0.12, 6), 0.6 * Math.sin(f * 0.7)); }
  else if (f < 646) { const t = seg(f, 599, 645); place(SHOE, lerp(-3.8, -1.9, ease(t)), 1.9, hop(f, 0.05, 12), 0.1 * Math.sin(f * 0.5)); }
  else if (f < 693) { const t = seg(f, 646, 692); place(SHOE, lerp(-1.9, 3.9, ease(t)), lerp(1.9, 4.6, ease(t)), hop(f, 0.08, 10), 0.08 * Math.sin(f * 0.5)); }
  else hide(SHOE);

  if (f < 138) { const t = seg(f, 60, 137); place(KEYS, lerp(3.4, 1.7, t), 1.8, hop(f, 0.1, 7), 0.3 * Math.sin(f * 0.9)); }
  else if (f < 188) { const t = seg(f, 138, 170); place(KEYS, lerp(1.7, 0.8, ease(t)), lerp(1.8, 3.85, ease(t)), hop(f, 0.12, 7) * (1 - t), 0.25 * Math.sin(f * 0.9) * (1 - t)); }
  else if (f < 549) hide(KEYS);
  else if (f < 599) { const t = seg(f, 549, 598); place(KEYS, lerp(-2.5, 4.8, t), 1.7 + 0.9 * Math.sin(t * PI * 3), hop(f, 0.16, 6), 0.7 * Math.sin(f * 0.8)); }
  else if (f < 646) { const t = seg(f, 599, 645); place(KEYS, lerp(4.8, 2.2, ease(t)), 2.0, hop(f, 0.07, 12), 0.15 * Math.sin(f * 0.5)); }
  else if (f < 693) { const t = seg(f, 646, 692); place(KEYS, lerp(2.2, 0.8, ease(t)), lerp(2.0, 3.7, ease(t)), hop(f, 0.09, 10) * (1 - t), 0.1 * Math.sin(f * 0.5)); }
  else hide(KEYS);

  if (f < 247) hide(KITE);
  else if (f < 289) { const t = seg(f, 247, 288); place(KITE, lerp(-2.3, -0.9, t), lerp(4.4, 3.3, t), 3.0 + 0.25 * Math.sin(f * 0.22), 0.18 * Math.sin(f * 0.3)); }
  else if (f < 331) { const t = seg(f, 289, 330); place(KITE, lerp(1.0, 4.2, ease(t)), lerp(2.0, 5.4, t), lerp(2.3, 3.9, t), 0.5 * Math.sin(f * 0.35)); }
  else if (f < 395) hide(KITE);
  else if (f < 449) place(KITE, 4.6, 5.02, 0.62, 0.06 * Math.sin(f * 0.15), -0.18);
  else if (f < 504) place(KITE, 4.6, 4.58, 0.78, 0.05 * Math.sin(f * 0.12), -0.1);
  else if (f < 646) hide(KITE);
  else if (f < 750) place(KITE, 4.32, 4.42, 0.9, 0.05 * Math.sin(f * 0.12), -0.1);
  else if (f < 782) { const t = seg(f, 750, 781); place(KITE, 0.7 + 0.5 * Math.sin(f * 0.14), 5.2, lerp(3.4, 5.4, ease(t)) + 0.2 * Math.sin(f * 0.2), 0.22 * Math.sin(f * 0.18)); }
  else hide(KITE);
  tailBows.forEach((b, i) => { b.position.x = 0.14 * Math.sin(f * 0.3 - i * 0.9); b.rotation.z = 0.5 * Math.sin(f * 0.3 - i); });

  if (f < 549) hide(SOCK);
  else if (f < 599) { const t = seg(f, 549, 598); place(SOCK, lerp(4.5, -4.5, t), 1.0, hop(f, 0.08, 8), 0.2 * Math.sin(f * 0.8)); }
  else if (f < 800) hide(SOCK);
  else { const t = seg(f, 800, 885); place(SOCK, lerp(-2.3, 2.5, t), 0.75, hop(f, 0.09, 8), 0.18 * Math.sin(f * 0.85)); }

  kiteString.visible = f >= 750 && f < 782;
  if (kiteString.visible) {
    const p = stringGeo.attributes.position;
    p.setXYZ(0, 0.05, 3.15, 1.55); p.setXYZ(1, KITE.position.x, KITE.position.y, KITE.position.z - 0.4);
    p.needsUpdate = true;
  }
}

const NIGHT = (f) => f < 188 || (f >= 331 && f < 395);
function setFrame(f) {
  L.apply(f, AV); R.apply(f, AV); M.apply(f, AV);
  crowd.apply(f);
  props(f);
  roseDoor.rotation.z = f < 428 ? 0
    : f < 449 ? 1.85 * ease(seg(f, 428, 448))
    : f < 504 ? 1.85
    : f < 549 ? 1.85 * (1 - ease(seg(f, 504, 548))) : 0;
  const night = NIGHT(f);
  sky.setTime(night ? 'night' : 'day');
  hemi.intensity = night ? 0.42 : 0.85;
  sun.intensity = night ? 0.55 : 3.0;
  cam(f);
}
createCinematic(E, { sky });
E.start({
  first: 1, last: 900, label: 'EP01 lost things (draft)', setFrame,
  chapters: [
    { f: 1, title: 'The rule' }, { f: 82, title: 'Umbrellas hop' }, { f: 138, title: "Mayor's keys" },
    { f: 188, title: "Owner's door" }, { f: 247, title: 'Leo loses his kite' }, { f: 331, title: 'Waiting all night' },
    { f: 395, title: "Rose's door" }, { f: 461, title: 'She hugged it' }, { f: 504, title: 'The mayor blames Leo' },
    { f: 549, title: 'Wrong houses' }, { f: 599, title: 'The twist' }, { f: 693, title: 'Just like mine' },
    { f: 750, title: 'Flying together' }, { f: 782, title: 'Subscribe' },
  ],
});
