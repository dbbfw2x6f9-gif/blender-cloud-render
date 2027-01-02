// "In This Town, Every Sorry Makes a DOOR" — 30s test film (2027-01-02)
// Coordinates/staging: ~/workspace/town-test/story-and-plan.md (scene coordinate table)
import { setThree, T, D, cl, Classic, world, indoor, life, loadMouth, renderShot, loadFonts, mat, box, sign, direct, captions, texturize, grade } from '../lib/blocky/index.js'

function makeDoor(color, w, h) {
  const g = new T.Group()
  const frame = '#5d4326'
  box(g, 0.28, h, 0.34, frame, -w / 2, h / 2, 0); box(g, 0.28, h, 0.34, frame, w / 2, h / 2, 0)
  box(g, w + 0.56, 0.3, 0.34, frame, 0, h + 0.15, 0)
  const pivot = new T.Group(); pivot.position.set(-w / 2 + 0.14, 0, 0); g.add(pivot)
  box(pivot, w - 0.28, h - 0.1, 0.16, color, (w - 0.28) / 2, h / 2, 0)
  box(pivot, w * 0.55, h * 0.34, 0.06, '#ffffff', (w - 0.28) / 2, h * 0.68, 0.12)
  const knob = new T.Mesh(new T.SphereGeometry(0.14, 14, 10), mat('#f2c14e', 0.35)); knob.position.set(w - 0.55, h * 0.48, 0.2); pivot.add(knob)
  g.userData.pivot = pivot; g.userData.w = w; g.userData.h = h
  g.traverse((o) => { o.userData.carried = true })
  return g
}
function cat() {
  const g = new T.Group(); const c = '#e8873a'
  box(g, 0.55, 0.5, 1.0, c, 0, 0.55, 0); box(g, 0.52, 0.5, 0.5, c, 0, 0.95, 0.55)
  for (const s of [-1, 1]) { const e = box(g, 0.16, 0.3, 0.08, c, s * 0.17, 1.32, 0.5); e.rotation.z = -s * 0.2 }
  for (const [x, z] of [[-0.18, 0.35], [0.18, 0.35], [-0.18, -0.35], [0.18, -0.35]]) box(g, 0.16, 0.42, 0.16, c, x, 0.21, z)
  const tail = box(g, 0.14, 0.9, 0.14, c, 0, 0.95, -0.6); tail.rotation.x = 0.5
  box(g, 0.1, 0.1, 0.05, '#222', -0.14, 1.0, 0.82); box(g, 0.1, 0.1, 0.05, '#222', 0.14, 1.0, 0.82)
  g.traverse((o) => { o.userData.carried = true })
  return g
}

export default {
  async create({ THREE, scene }) {
    setThree(THREE); await loadFonts()
    const w = world({ kind: 'plaza', theme: 'autumn', seed: 47 }); scene.add(w.root); scene.fog = w.fog
    const lib = indoor({ kind: 'library', at: [600, 0, 0], seed: 7 }); scene.add(lib.root ?? lib)
    const S = { mouth: await loadMouth(), mood: w.mood }
    const C = (o) => { const c = Classic(o); scene.add(c.root); return c }
    S.milo = C({ name: 'milo', skin: '#e2bb98', top: { kind: 'hoodie', color: '#1e90e6' }, pants: { kind: 'plain', color: '#1d2a52' }, hair: { style: 'parted_bangs', color: '#5a3a22' }, seed: 31 })
    S.june = C({ name: 'june', skin: '#e6c3a5', top: { kind: 'hoodie', color: '#f2b233' }, pants: { kind: 'jeans' }, hair: { style: 'braid', color: '#3a2620' }, scale: 0.8, seed: 37 })
    S.man = C({ name: 'man', skin: '#c59a74', top: { kind: 'plaid', color: '#3e7d4e' }, pants: { kind: 'jeans' }, hair: { style: 'messy', color: '#231d1c' }, seed: 41 })
    S.woman = C({ name: 'woman', rig: 'woman', skin: '#d3ab88', top: { kind: 'tee', color: '#b54a7d' }, pants: { kind: 'plain', color: '#33304a' }, hair: { style: 'bob', color: '#6b3b25' }, seed: 43 })
    S.man.wear('headphones'); S.woman.wear('headphones')
    S.all = [S.milo, S.june, S.man, S.woman]
    S.life = life(w, { people: 4, cars: 0, seed: 53, stage: [[0, 6, 10], [600, 0, 20]] }); scene.add(S.life.root)
    S.doorMid = makeDoor('#c0392b', 2.2, 3.6); S.doorMid.position.set(1.4, 0, 2.6); scene.add(S.doorMid)
    S.doorSmall = makeDoor('#7d4a9e', 0.9, 1.4); S.doorSmall.position.set(0.4, 0, 3.4); scene.add(S.doorSmall)
    S.doorGiantPlaza = makeDoor('#1e7d6e', 3.4, 5.6); S.doorGiantPlaza.position.set(0, 0, 1.6); scene.add(S.doorGiantPlaza)
    S.doorCat = makeDoor('#e8873a', 1.5, 2.1); S.doorCat.position.set(-0.2, 0, 3.2); scene.add(S.doorCat)
    S.doorBed = makeDoor('#3d8bfd', 2.6, 4.6); S.doorBed.position.set(0, 0, 1.4); scene.add(S.doorBed)
    S.doorJam = makeDoor('#6b4a2c', 2.4, 4.8); S.doorJam.position.set(596.5, 0, -6); scene.add(S.doorJam)
    S.doorGiant = makeDoor('#c0392b', 4.2, 7.5); S.doorGiant.position.set(603.5, 0, -6.5); scene.add(S.doorGiant)
    S.doors = [S.doorMid, S.doorSmall, S.doorGiantPlaza, S.doorCat, S.doorBed, S.doorJam, S.doorGiant]
    S.cat = cat(); scene.add(S.cat)
    S.scarf = new T.Group(); box(S.scarf, 0.5, 1.6, 0.18, '#d92b2b', 0, 0, 0); box(S.scarf, 0.5, 0.3, 0.2, '#f2f2f2', 0, -0.7, 0)
    S.scarf.traverse((o) => { o.userData.carried = true }); scene.add(S.scarf)
    const sg = sign('LIBRARY', 5, 1.2, '#3a2c1c', '#f7e8c8', 160); sg.position.set(600, 9.5, -9.6); scene.add(sg)
    texturize(S.doorJam); texturize(S.doorGiant)
    // obstacle boxes for the director/QA sampler (Three coords: x, y-up, z)
    S.obstacles = [
      { id: 'fountain', min: [-4, 0, -12], max: [4, 3, -4] },
      { id: 'stallL', min: [-18, 0, -14], max: [-12, 5, -2] },
      { id: 'stallR', min: [12, 0, -14], max: [18, 5, -2] },
      { id: 'libShelfL', min: [588, 0, -8], max: [593, 8, 4] },
      { id: 'libShelfR', min: [607, 0, -8], max: [612, 8, 4] },
      { id: 'libBackWall', min: [587, 0, -10.4], max: [613, 12, -9.8] },
      { id: 'doorJamFrame', min: [595.2, 0, -6.2], max: [597.8, 5.1, -5.8] },
    ]
    return S
  },
  update(env) {
    const { state: S, globalT: t, index: k, raw, dur, camera } = env, p = cl(raw / dur)
    const d = direct(env, [...S.all, ...S.life.people])
    const { show, cam } = d
    let u = raw; const cut = (...ws) => { const n = d.cut(...ws); u = d.u; return n }
    for (const o of [...S.doors, S.cat, S.scarf]) o.visible = false
    const door = (o, openK) => { o.visible = true; o.userData.pivot.rotation.y = -cl(openK) * 1.9 }
    const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x) }
    let moodAt = [0, 0, 4]
    if (k === 0) { // rule: Milo medium push, door pops behind; June reaction
      const n = cut('sorry', 'door')
      if (n < 2) { show(S.milo, -2.8, 0, 6, 14, n ? 'smile' : 'neutral'); d.talk(S.milo); d.gest(S.milo); if (n === 1) { door(S.doorMid, ease(u / 0.5)); d.burst('sparkle', 'sorry', [0, 2, 2.8], { n: 14 }) } cam([-7.5, 4.2, 19 - u * 1.5], [-1.4, 3.6, 5], 50, 12) }
      else { d.allowEmpty(); show(S.june, 2.8, 0, 6, -18, 'oh'); d.pop(S.june); door(S.doorMid, 1); cam([7.5, 3.8, 17], [1.4, 3.2, 5], 46, 11) }
    } else if (k === 1) { // fake = mouse door close; real = giant door wide pull
      const n = cut('real')
      if (n === 0) { show(S.milo, -2.8, 0, 6, 30, 'smirk'); d.talk(S.milo); S.milo.pose({ armR: [80, 10], head: [8, 18, 0] }); S.doorSmall.position.set(0.4, 0, 3.4); door(S.doorSmall, ease(cl((raw - d.at('mouse')) / 0.4))); cam([-4.5, 2.4, 14.5], [-0.8, 2.4, 5], 48, 10) }
      else { show(S.milo, -1.9, 0, 7, 10, 'oh'); S.doorGiantPlaza.position.set(1.9, 0, 1.6); d.talk(S.milo); S.milo.pose({ head: [-22, 0, 0], armL: [40, 30], armR: [40, 30] }); door(S.doorGiantPlaza, ease(u / 0.7)); d.burst('sparkle', 'real', [0, 3, 2], { n: 18 }); cam([8.5, 3.6, 24 + u * 3], [-1.6, 4.2, 4], 54) }
    } else if (k === 2) { // town copes: earmuffs walkers, Milo crossed arms
      const n = cut('earmuffs')
      d.walk(S.man, -9 + raw * 3.0, 0, -2.2, 90, 'neutral', 3.0); d.walk(S.woman, 10.5 - raw * 3.0, 0, 2.2, -90, 'neutral', 3.0)
      S.man.pose({ armL: [132, 6], armR: [132, 6] }); S.woman.pose({ armL: [132, 6], armR: [132, 6] })
      show(S.milo, 0, 0, 5.6, 0, 'smirk'); d.talk(S.milo); d.emote(S.milo, 'crossed_arms')
      if (n === 0) cam([0, 5.2, 25], [0, 3.8, 7], 56); else cam([-8, 4.4, 20], [0.4, 3.8, 7], 50, 14)
    } else if (k === 3) { // me: proud close orbit, big 3
      const n = cut('3')
      show(S.milo, -1.4, 0, 6, 18, 'smug'); d.talk(S.milo); d.emote(S.milo, 'crossed_arms'); S.milo.pose({ head: [-6, Math.sin(t * 1.8) * 10, 0] })
      if (n === 0) d.shot('medium', S.milo, { side: 24, move: 'orbit' }); else { d.shot('face', S.milo, { side: -16, move: 'push' }); d.big(3) }
    } else if (k === 4) { // June says it 20x: hopping, small doors pop
      const n = cut('20')
      d.allowEmpty(); const hop = Math.abs(Math.sin(t * 7)) * 0.55
      show(S.june, 1.6, hop, 6, -10 + Math.sin(t * 4) * 12, 'happy'); S.june.airborne = true; d.laugh(S.june)
      door(S.doorSmall, ease(cl((raw - 0.3) / 0.4))); S.doorSmall.position.set(-1.6, 0, 3.6)
      if (n === 1) { door(S.doorCat, ease(u / 0.4)); S.doorCat.position.set(4.4, 0, 3.8); d.big(20) }
      if (n === 0) cam([6.5, 3.8, 17], [0.8, 3.2, 5], 48, 12); else cam([-5.5, 3.2, 18], [1.2, 3.4, 5], 52)
    } else if (k === 5) { // library jammed: June pushes door (contact), worried close
      moodAt = [600, 0, 0]
      const n = cut('jammed')
      d.allowEmpty(); door(S.doorJam, 0.04 + Math.abs(Math.sin(t * 5)) * 0.03)
      if (n === 0) { show(S.june, 595.2, 0, -2.4, 165, 'worried'); S.june.pose({ armL: [85, 8], armR: [85, 8], torso: [10, 0, 0] }); d.contact(S.june, S.june); cam([602.5, 5.5, 11], [596.2, 3.2, -3.5], 52) }
      else { show(S.june, 594.8, 0, 3.2, 8, 'scared'); d.emote(S.june, 'worried'); S.june.pose({ armR: [150 + Math.sin(t * 10) * 10, 10] }); cam([600.5, 4.2, 12.5], [595, 3.2, 2.5], 48, 11) }
    } else if (k === 6) { // fake sorry: cat door, cat walks in
      const n = cut('tiny', 'cat')
      show(S.milo, -3.2, 0, 6.4, 24, n ? 'neutral' : 'smile'); d.talk(S.milo)
      if (n === 0) { d.gest(S.milo); cam([-7.5, 4, 17], [-2.2, 3.6, 6], 48, 12) }
      else {
        door(S.doorCat, ease(u / 0.45)); S.doorCat.position.set(-0.2, 0, 3.2)
        const ck = ease(cl((raw - d.at('cat')) / 0.9)); S.cat.visible = true
        S.cat.scale.setScalar(1.45); S.cat.position.set(-4.6 + ck * 4.2, Math.abs(Math.sin(t * 11)) * 0.06, 4.8 - ck * 0.7); S.cat.rotation.y = D(78 - ck * 40)
        if (n === 1) cam([3.5, 2.8, 15.5], [-1.6, 2.6, 5.5], 50, 12); else { d.allowEmpty(); cam([3.2, 1.8, 11], [-0.6, 1.4, 4.2], 46, 8) }
      }
    } else if (k === 7) { // truth: scarf held up, sincere close low
      const n = cut('hid')
      show(S.milo, -1.2, 0, 6, 8, 'sad'); d.talk(S.milo)
      if (n === 1) { S.scarf.visible = true; S.scarf.position.set(0.1, 3.0, 6.8); S.scarf.scale.setScalar(0.8); S.scarf.rotation.z = Math.sin(t * 3) * 0.12; S.milo.pose({ armR: [95, 14], head: [10, -8, 0] }) }
      else S.milo.pose({ head: [14, 0, 0], armL: [20, 24], armR: [20, 24] })
      if (n === 0) d.shot('medium', S.milo, { side: -20, move: 'push' }); else cam([2.8, 2.8, 15.5], [-0.7, 3.7, 6.2], 46, 10)
    } else if (k === 8) { // giant door in library wall, June walks out
      moodAt = [600, 0, 0]
      const n = cut('boom', 'giant')
      d.allowEmpty()
      if (n === 0) { show(S.june, 594.8, 0, 3.2, 20, 'oh'); door(S.doorJam, 0.04); cam([600.5, 4.2, 12.5], [595.5, 3.4, 2], 48, 11) }
      else {
        door(S.doorGiant, ease(cl((raw - d.at('boom')) / 0.6))); d.burst('sparkle', 'boom', [603.5, 3.5, -5.5], { n: 26, size: 2 }); d.shake('boom', 0.35); d.sfx('boom', 'boom', { gain: -4 })
        const wk = ease(cl((u - 0.35) / 1.1))
        if (wk <= 0) { show(S.june, 603.4, 0, -4.4, 0, 'oh'); S.june.pose({ head: [0, 30, 0] }) }
        else { show(S.june, 603.4 + wk * 0.6, 0, -4.4 + wk * 7.2, 8, 'happy'); if (wk < 1) S.june.walk(t * 11); else S.june.pose({ armL: [150, 14], armR: [150, 14] }) }
        if (n === 1) cam([593.5, 6.5, 14], [602, 3.8, -2.5], 54); else cam([610.5, 5, 14 - u * 1.5], [604.5, 3.4, 0], 50, 12)
      }
    } else { // hug + bedroom door, pull wide
      const n = cut('whispered', 'bedroom')
      const hk = ease(cl(raw / 0.8))
      show(S.milo, -5.1 + hk * 0.45, 0, 6, 55, 'smile'); d.talk(S.milo)
      show(S.june, -0.9 - hk * 1.05, 0, 6.3, -55, 'happy')
      if (hk > 0.75) { d.contact(S.milo, S.june); S.milo.pose({ armL: [52, 38], armR: [52, 38] }); S.june.pose({ armL: [52, 38], armR: [52, 38] }) }
      if (n >= 1) { S.doorBed.position.set(-5.7, 0, 2.2); door(S.doorBed, ease(u / 0.6)); d.burst('sparkle', 'bedroom', [-5.7, 2.6, 2.6], { n: 16 }) }
      if (n === 0) cam([-8, 3.8, 16], [-3.1, 3.4, 6], 48, 12)
      else if (n === 1) cam([1.8, 3.6, 16], [-3.1, 3.6, 5], 50, 12)
      else cam([-3.1, 5.2, 20 + u * 3.5], [-3.1, 3.8, 5], 56)
    }
    S.life.step(t)
    S.mood(k === 5 || k === 8 ? 'day' : 'day', moodAt)
    d.done()
    // QA sampler hook: record actual actor/camera trajectories per frame
    const g = globalThis
    g.__TOWN_OBSTACLES__ = S.obstacles
    const rec = (g.__TOWN_SAMPLES__ ??= {})
    const frame = Math.round(t * 24)
    rec[frame] = {
      beat: k, t,
      actors: S.all.filter((c) => c.root.visible).map((c) => ({ id: c.name, pos: [c.root.position.x, c.root.position.y, c.root.position.z], scale: c.root.scale.x })),
      cam: [camera.position.x, camera.position.y, camera.position.z],
    }
  },
  render({ renderer, scene, camera, state }) { renderShot(renderer, scene, camera, { dof: state.dof, blur: 0.008 }) },
  overlay(env) { grade(env.ctx, env.W, env.H, { look: env.state.tone ?? 'none' }); captions(env) },
}
