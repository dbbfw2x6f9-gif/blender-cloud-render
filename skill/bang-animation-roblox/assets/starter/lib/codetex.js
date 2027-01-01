// codetex.js: textures for blocky avatars and sets, drawn with Canvas2D. No image files, no image model.
// Every function returns a <canvas>, used as a THREE.CanvasTexture (sRGB). Every argument is optional.
// Slot sizes: shirt front/back 1024x1024, sleeve and leg 512x1024 (upright, v = up), face sheet 4x2 cells
// (cell 0.884 wide : 1 high), walls and floors 1024x1024 tiling without seams.

// ---------------------------------------------------------------- helpers
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function rgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
// k > 0 lightens toward white, k < 0 darkens
export function shade(hex, k) {
  const f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  const [r, g, b] = rgb(hex);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function mix(h1, h2, t) {
  const a = rgb(h1), b = rgb(h2);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function grain(ctx, w, h, amt, seed) {          // fine per-pixel noise (fabric weave, wood pores)
  const img = ctx.getImageData(0, 0, w, h), d = img.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const n = (r() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}
function band(ctx, x0, y0, x1, y1, w, h, color) { // soft gradient band (cloth folds, light)
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
function vignette(ctx, w, h, a) {
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
function stroke(ctx, color, width, fn, dash) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); fn(ctx); ctx.stroke();
  ctx.restore();
}
function fill(ctx, color, fn) { ctx.fillStyle = color; ctx.beginPath(); fn(ctx); ctx.fill(); }

// ---------------------------------------------------------------- base fabric
function fabric(ctx, w, h, color, seed, { folds = 6, wrinkles = 0, vig = 0.16, foldAlpha = 0.065 } = {}) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < folds; i++) {             // vertical folds
    const x = r() * w, bw = w * (0.06 + r() * 0.14);
    band(ctx, x - bw, 0, x + bw, 0, w, h, r() < 0.55 ? `rgba(0,0,0,${foldAlpha})` : `rgba(255,255,255,${foldAlpha * 0.9})`);
  }
  for (let i = 0; i < wrinkles; i++) {          // horizontal wrinkles
    const y = r() * h, bh = h * (0.015 + r() * 0.03);
    band(ctx, 0, y - bh, 0, y + bh, w, h, r() < 0.6 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)');
  }
  vignette(ctx, w, h, vig);
  grain(ctx, w, h, 9, seed + 7);
}
function ribbing(ctx, x, y, w, h, color, unit) {  // rib knit: hems, cuffs
  ctx.fillStyle = shade(color, -0.1);
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.13)';
  ctx.lineWidth = Math.max(1, unit * 0.004);
  for (let i = x + unit * 0.012; i < x + w; i += unit * 0.016) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i, y + h); ctx.stroke(); }
  ctx.restore();
  stroke(ctx, 'rgba(0,0,0,0.25)', unit * 0.006, (c) => { c.moveTo(x, y); c.lineTo(x + w, y); });
  stroke(ctx, 'rgba(255,255,255,0.18)', unit * 0.004, (c) => { c.moveTo(x, y + unit * 0.006); c.lineTo(x + w, y + unit * 0.006); });
}

// ---------------------------------------------------------------- chest patches (badges)
function patch(x, kind, bx, by, br, bg, rim) {
  fill(x, bg, (p) => p.arc(bx, by, br, 0, Math.PI * 2));
  stroke(x, rim, br * 0.16, (p) => p.arc(bx, by, br, 0, Math.PI * 2));
  x.save(); x.translate(bx, by); x.scale(br, br);
  const white = '#FFFFFF';
  if (kind === 'bolt') fill(x, white, (p) => { p.moveTo(0.13, -0.67); p.lineTo(-0.33, 0.1); p.lineTo(-0.03, 0.1); p.lineTo(-0.16, 0.67); p.lineTo(0.35, -0.13); p.lineTo(0.03, -0.13); p.closePath(); });
  if (kind === 'star') fill(x, white, (p) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.27 : 0.62; p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); });
  if (kind === 'heart') fill(x, white, (p) => { p.moveTo(0, 0.55); p.bezierCurveTo(-0.75, 0.05, -0.45, -0.65, 0, -0.25); p.bezierCurveTo(0.45, -0.65, 0.75, 0.05, 0, 0.55); });
  if (kind === 'paw') { fill(x, white, (p) => p.ellipse(0, 0.2, 0.32, 0.26, 0, 0, 7));
    for (const [px, py] of [[-0.36, -0.18], [-0.12, -0.42], [0.12, -0.42], [0.36, -0.18]]) fill(x, white, (p) => p.arc(px, py, 0.12, 0, 7)); }
  if (kind === 'smile') { stroke(x, white, 0.11, (p) => p.arc(0, 0, 0.5, 0, 7));
    for (const sx of [-0.18, 0.18]) fill(x, white, (p) => p.arc(sx, -0.12, 0.08, 0, 7));
    stroke(x, white, 0.1, (p) => p.arc(0, 0.02, 0.27, 0.2 * Math.PI, 0.8 * Math.PI)); }
  x.restore();
}

// ---------------------------------------------------------------- hoodie
// badge: 'none' (default) | 'bolt' | 'star' | 'heart' | 'paw' | 'smile' - a small round patch on the left chest.
// Give each character its own (or none): the same badge on every hoodie makes a cast look like a uniform.
export function hoodieFront({ color = '#EE5A04', cord = '#F4F4F2', badge = 'none', badgeColor = null, size = 1024, seed = 11 } = {}) {
  const [c, x] = mk(size, size), W = size, H = size;
  fabric(x, W, H, color, seed);
  // neck opening + hood shadow
  fill(x, shade(color, -0.45), (p) => p.ellipse(W / 2, -0.02 * H, 0.2 * W, 0.11 * H, 0, 0, Math.PI));
  stroke(x, shade(color, -0.18), 0.022 * W, (p) => p.ellipse(W / 2, -0.02 * H, 0.21 * W, 0.12 * H, 0, 0, Math.PI));
  // hood strings
  for (const s of [-1, 1]) {
    const x0 = W / 2 + s * 0.085 * W;
    const path = (p) => { p.moveTo(x0, 0.06 * H); p.lineTo(x0, 0.5 * H); };
    stroke(x, 'rgba(0,0,0,0.25)', 0.042 * W, path);
    stroke(x, cord, 0.032 * W, path);
    fill(x, '#9AA0A6', (p) => p.roundRect(x0 - 0.016 * W, 0.5 * H, 0.032 * W, 0.045 * H, 0.008 * W));
  }
  if (badge === 'moon') {   // yellow crescent printed straight on the chest (R6 reference hoodie)
    x.save(); x.translate(0.235 * W, 0.4 * H); x.rotate(0.45);
    fill(x, badgeColor || '#FFD91A', (p) => p.arc(0, 0, 0.115 * W, 0, Math.PI * 2));
    fill(x, color, (p) => p.arc(0.062 * W, -0.026 * W, 0.098 * W, 0, Math.PI * 2));
    x.restore();
  }
  else if (badge && badge !== 'none' && !badge.startsWith('#')) patch(x, badge, 0.74 * W, 0.32 * H, 0.075 * W, badgeColor || shade(color, -0.3), shade(color, 0.3));
  else if (badge && badge.startsWith('#')) patch(x, 'bolt', 0.74 * W, 0.32 * H, 0.075 * W, badge, shade(color, 0.3));   // old API: a colour = bolt
  // kangaroo pocket
  const pocket = (p) => { p.moveTo(0.25 * W, 0.62 * H); p.lineTo(0.75 * W, 0.62 * H); p.lineTo(0.84 * W, 0.79 * H);
    p.lineTo(0.84 * W, 0.91 * H); p.lineTo(0.16 * W, 0.91 * H); p.lineTo(0.16 * W, 0.79 * H); p.closePath(); };
  x.save(); x.shadowColor = 'rgba(0,0,0,0.25)'; x.shadowBlur = 0.02 * W; x.shadowOffsetY = 0.006 * W;
  fill(x, shade(color, -0.015), pocket); x.restore();
  stroke(x, shade(color, -0.1), 0.005 * W, pocket);
  stroke(x, shade(color, -0.14), 0.01 * W, (p) => { p.moveTo(0.25 * W, 0.62 * H); p.lineTo(0.16 * W, 0.79 * H); p.moveTo(0.75 * W, 0.62 * H); p.lineTo(0.84 * W, 0.79 * H); });
  stroke(x, shade(color, -0.25), 0.004 * W, (p) => { p.moveTo(0.27 * W, 0.64 * H); p.lineTo(0.73 * W, 0.64 * H); }, [0.012 * W, 0.009 * W]);
  ribbing(x, 0, 0.93 * H, W, 0.07 * H, color, W);
  return c;
}
export function hoodieBack({ color = '#EE5A04', size = 1024, seed = 12 } = {}) {
  const [c, x] = mk(size, size), W = size, H = size;
  fabric(x, W, H, color, seed);
  const hood = (p) => { p.moveTo(0.1 * W, 0); p.bezierCurveTo(0.12 * W, 0.22 * H, 0.36 * W, 0.31 * H, 0.5 * W, 0.31 * H);
    p.bezierCurveTo(0.64 * W, 0.31 * H, 0.88 * W, 0.22 * H, 0.9 * W, 0); p.closePath(); };
  x.save(); x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 0.035 * W; x.shadowOffsetY = 0.015 * W;
  fill(x, shade(color, -0.05), hood); x.restore();
  stroke(x, shade(color, -0.28), 0.005 * W, hood);
  stroke(x, shade(color, -0.25), 0.005 * W, (p) => { p.moveTo(0.5 * W, 0); p.lineTo(0.5 * W, 0.3 * H); });
  ribbing(x, 0, 0.93 * H, W, 0.07 * H, color, W);
  return c;
}
// Plain sleeve fabric. Creases are short soft curves around the elbow (about 45-60% down), never full-width bands:
// bands across the whole sleeve cross the vertical folds and read as a check / plaid pattern.
export function sleeve({ color = '#EE5A04', w = 512, h = 1024, seed = 13 } = {}) {
  const [c, x] = mk(w, h);
  fabric(x, w, h, color, seed, { folds: 2, foldAlpha: 0.04 });
  const r = rng(seed + 3);
  for (let i = 0; i < 5; i++) {
    const y = h * (0.42 + r() * 0.2), len = w * (0.3 + r() * 0.35), x0 = r() * (w - len), bend = h * 0.012 * (r() - 0.5) * 2;
    stroke(x, r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)', h * 0.008,
      (p) => { p.moveTo(x0, y); p.quadraticCurveTo(x0 + len / 2, y + bend, x0 + len, y); });
  }
  ribbing(x, 0, 0.9 * h, w, 0.1 * h, color, w * 2);
  return c;
}
// graphic: 'none' (default) | 'star' - a big chest print
export function tshirt({ color = '#4DA3FF', w = 1024, h = 1024, seed = 14, graphic = 'none' } = {}) {
  const [c, x] = mk(w, h);
  fabric(x, w, h, color, seed);
  stroke(x, shade(color, -0.25), 0.03 * w, (p) => p.ellipse(w / 2, 0, 0.16 * w, 0.09 * h, 0, 0, Math.PI));
  if (graphic === 'star') {
    fill(x, '#FFFFFF', (p) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.06 * w : 0.14 * w;
      p.lineTo(w / 2 + Math.cos(a) * r, 0.42 * h + Math.sin(a) * r); } p.closePath(); });
  }
  ribbing(x, 0, 0.94 * h, w, 0.06 * h, color, w);
  return c;
}

// ---------------------------------------------------------------- jeans + sneakers (one leg slot: trousers on top, shoe at the bottom)
export function jeansSneakers({ denim = '#355C99', shoe = '#F6F6F4', stripe = '#E03A3A', w = 512, h = 1024, seed = 21 } = {}) {
  const [c, x] = mk(w, h);
  const hem = 0.78 * h;
  x.fillStyle = denim;
  x.fillRect(0, 0, w, hem);
  x.save(); x.beginPath(); x.rect(0, 0, w, hem); x.clip();
  x.strokeStyle = 'rgba(255,255,255,0.05)'; x.lineWidth = 2;              // diagonal twill weave
  for (let i = -h; i < w; i += 7) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h * 0.35, h); x.stroke(); }
  x.strokeStyle = 'rgba(0,0,0,0.06)';
  for (let i = -h + 3; i < w; i += 7) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h * 0.35, h); x.stroke(); }
  band(x, 0.2 * w, 0, 0.8 * w, 0, w, hem, 'rgba(255,255,255,0.14)');      // faded centre
  const r = rng(seed);
  for (let i = 0; i < 9; i++) {                                            // creases above the ankle
    const y = hem * (0.62 + r() * 0.34), len = w * (0.25 + r() * 0.35), x0 = r() * (w - len);
    stroke(x, r() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.12)', 0.012 * h,
      (p) => { p.moveTo(x0, y); p.quadraticCurveTo(x0 + len / 2, y + 0.012 * h * (r() - 0.5) * 2, x0 + len, y); });
  }
  for (const sx of [0.07, 0.93]) stroke(x, 'rgba(255,255,255,0.10)', 0.005 * w, (p) => { p.moveTo(sx * w, 0); p.lineTo(sx * w, hem); }, [0.018 * w, 0.012 * w]);
  x.restore();
  vignette(x, w, hem, 0.12);
  grain(x, w, h, 10, seed);
  ribbing(x, 0, hem - 0.03 * h, w, 0.03 * h, denim, w * 2);              // hem
  // shoe
  const g = x.createLinearGradient(0, hem, 0, 0.93 * h);
  g.addColorStop(0, shade(shoe.slice(0, 7), -0.02)); g.addColorStop(1, shade(shoe.slice(0, 7), -0.14));
  x.fillStyle = g; x.fillRect(0, hem, w, 0.15 * h);
  fill(x, '#FFFFFF', (p) => p.roundRect(0.3 * w, hem - 0.005 * h, 0.4 * w, 0.06 * h, 0.03 * w));      // tongue
  for (let i = 0; i < 4; i++) {                                                                      // laces
    const y = hem + 0.012 * h + i * 0.022 * h;
    stroke(x, 'rgba(150,158,166,0.55)', 0.018 * w, (p) => { p.moveTo(0.32 * w, y); p.lineTo(0.68 * w, y + 0.014 * h); p.moveTo(0.68 * w, y); p.lineTo(0.32 * w, y + 0.014 * h); });
    stroke(x, '#FFFFFF', 0.012 * w, (p) => { p.moveTo(0.32 * w, y); p.lineTo(0.68 * w, y + 0.014 * h); p.moveTo(0.68 * w, y); p.lineTo(0.32 * w, y + 0.014 * h); });
    
  }
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0.93 * h, w, 0.07 * h);                                     // sole
  x.fillStyle = stripe; x.fillRect(0, 0.945 * h, w, 0.016 * h);
  x.fillStyle = shade(stripe, -0.2); x.fillRect(0, 0.972 * h, w, 0.006 * h);
  x.fillStyle = '#3A3D42'; x.fillRect(0, 0.99 * h, w, 0.01 * h);
  stroke(x, 'rgba(0,0,0,0.25)', 0.004 * h, (p) => { p.moveTo(0, 0.93 * h); p.lineTo(w, 0.93 * h); });
  return c;
}

// ---------------------------------------------------------------- 4x2 face sheet
// Order: 0 smile, 1 surprised, 2 smirk, 3 sad, 4 sleep, 5 laugh, 6 mischief, 7 scared (avatar.js EXPR).
// Cell coordinates are in cell widths (x 0..1, y 0..1.131 down); transparent background.
// Face options (pick per character from the story; every character should read differently at a glance):
//   eyes: 'oval' (default) | 'round' | 'wide' | 'narrow' | 'dot';  eyeSize: 0.7..1.3;  eyeGap: -0.05..0.06 (wider set)
//   brows: 'normal' | 'thick' | 'thin' | 'flat' | 'none';  lashes: true;  freckles: true;  blush: true | '#colour'
//   glasses: 'none' | 'round' | 'square';  mustache: 'none' | 'thin' | 'bushy' | 'handlebar';  wrinkles: true (older)
export function faceSheet({ ink = '#141414', mouth = '#4A1020', tongue = '#FF6F86', cell = 512, eyes = 'oval', eyeSize = 1,
  eyeGap = 0, brows = 'normal', lashes = false, freckles = false, blush = false, glasses = 'none', mustache = 'none',
  wrinkles = false } = {}) {
  const cw = cell, ch = Math.round(cell / 0.884);
  const [c, x] = mk(cw * 4, ch * 2);
  const L = 0.017;                                              // line width (thin sticker lines, reference)
  const BY = 0.0, MY = 0.0, EY = 0.0;                           // brow / mouth / eye offsets (cell widths)
  const BW = { normal: 1.35, thick: 2.0, thin: 0.8, flat: 1.35 }[brows] || 1.0;
  const gx = (cx) => cx + (cx < 0.5 ? -eyeGap : eyeGap);
  const brow = (x0, y0, xm, ym, x1, y1, wdt = L) => {
    if (brows === 'none') return;
    if (brows === 'flat') ym = ym + ((y0 + y1) / 2 - ym) * 0.7;
    stroke(x, ink, wdt * BW, (p) => { p.moveTo(gx(x0), y0 + BY); p.quadraticCurveTo(gx(xm), ym + BY, gx(x1), y1 + BY); });
  };
  const mouthLine = (fn) => { x.save(); x.translate(0, MY); stroke(x, ink, L, fn); x.restore(); };
  const SHAPE = { oval: [1, 1], round: [1.12, 0.9], wide: [1.3, 0.85], narrow: [1.1, 0.55], dot: [0.45, 0.32] }[eyes] || [1, 1];
  const eye = (cx, cy, rx = 0.037, ry = 0.06, look = [0, 0], hi = true, under = false) => {
    rx *= SHAPE[0] * eyeSize; ry *= SHAPE[1] * eyeSize; cy += EY; cx = gx(cx);
    fill(x, ink, (p) => p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2));
    if (under) stroke(x, ink, L * 0.8, (p) => { p.moveTo(cx - rx * 0.95, cy + ry + 0.028); p.quadraticCurveTo(cx, cy + ry + 0.052, cx + rx * 0.95, cy + ry + 0.028); });
    if (lashes && hi) {                                       // three little lashes on the outer top of each eye
      const out = cx < 0.5 ? -1 : 1;
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + out * (0.55 + k * 0.32), px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
        stroke(x, ink, L * 0.7, (p) => { p.moveTo(px, py); p.lineTo(px + Math.cos(a) * 0.03, py + Math.sin(a) * 0.03); });
      }
    }
    // R6 sticker face: plain solid black oval eyes, no anime highlights (周嘉 2027-01-02 reference)
  };
  const openMouth = (path, tongueY, tongueRx = 0.07) => {
    x.save(); x.translate(0, MY); fill(x, mouth, path); x.beginPath(); path(x); x.clip();
    fill(x, tongue, (p) => p.ellipse(0.5, tongueY, tongueRx, 0.045, 0, 0, Math.PI * 2)); x.restore();
    x.save(); x.translate(0, MY); stroke(x, ink, L * 0.85, path); x.restore();
  };
  // Compact feature layout (reference): brows y~0.30, eyes cx 0.405/0.595 cy 0.45 (small narrow ovals,
  // ~6% of head width), mouth centred y 0.66..0.90. Features sit centre-low with tight spacing.
  const E = [
    () => { brow(0.345, 0.315, 0.405, 0.285, 0.465, 0.31); brow(0.535, 0.31, 0.595, 0.285, 0.655, 0.315);
      eye(0.405, 0.45); eye(0.595, 0.45);
      mouthLine((p) => { p.moveTo(0.415, 0.72); p.quadraticCurveTo(0.5, 0.815, 0.585, 0.72); }); },
    () => { brow(0.34, 0.30, 0.405, 0.262, 0.47, 0.295); brow(0.53, 0.295, 0.595, 0.262, 0.66, 0.30);
      eye(0.405, 0.45, 0.037, 0.062, [0, 0], true, true); eye(0.595, 0.45, 0.037, 0.062, [0, 0], true, true);
      // big D-shaped open mouth, solid black, white teeth line at the bottom (reference shocked face):
      // width ~22% of head width, height ~18% of head height
      x.save(); x.translate(0, MY);
      fill(x, '#0A0A0A', (p) => { p.moveTo(0.355, 0.895); p.lineTo(0.645, 0.895); p.bezierCurveTo(0.645, 0.745, 0.58, 0.672, 0.5, 0.672); p.bezierCurveTo(0.42, 0.672, 0.355, 0.745, 0.355, 0.895); p.closePath(); });
      fill(x, '#FFFFFF', (p) => p.rect(0.378, 0.858, 0.244, 0.021));
      x.restore(); },
    () => { brow(0.345, 0.325, 0.405, 0.305, 0.465, 0.32); brow(0.535, 0.295, 0.595, 0.26, 0.66, 0.285);
      eye(0.405, 0.45, 0.035, 0.056); eye(0.595, 0.45, 0.035, 0.056);
      mouthLine((p) => { p.moveTo(0.405, 0.76); p.quadraticCurveTo(0.53, 0.82, 0.625, 0.71); }); },
    () => { brow(0.34, 0.30, 0.405, 0.275, 0.465, 0.27); brow(0.535, 0.27, 0.595, 0.275, 0.66, 0.30);
      eye(0.405, 0.465, 0.034, 0.054); eye(0.595, 0.465, 0.034, 0.054);
      mouthLine((p) => { p.moveTo(0.43, 0.8); p.quadraticCurveTo(0.5, 0.725, 0.57, 0.8); }); },
    () => { brow(0.345, 0.325, 0.405, 0.3, 0.465, 0.32); brow(0.535, 0.32, 0.595, 0.3, 0.655, 0.325);
      stroke(x, ink, L, (p) => { p.moveTo(0.36, 0.455); p.quadraticCurveTo(0.405, 0.505, 0.45, 0.455); p.moveTo(0.55, 0.455); p.quadraticCurveTo(0.595, 0.505, 0.64, 0.455); });
      mouthLine((p) => { p.moveTo(0.455, 0.765); p.quadraticCurveTo(0.5, 0.805, 0.545, 0.765); }); },
    () => { brow(0.34, 0.295, 0.405, 0.265, 0.47, 0.29); brow(0.53, 0.29, 0.595, 0.265, 0.66, 0.295);
      stroke(x, ink, L * 1.1, (p) => { p.moveTo(0.36, 0.465); p.quadraticCurveTo(0.405, 0.405, 0.45, 0.465); p.moveTo(0.55, 0.465); p.quadraticCurveTo(0.595, 0.405, 0.64, 0.465); });
      openMouth((p) => { p.moveTo(0.39, 0.68); p.lineTo(0.61, 0.68); p.bezierCurveTo(0.605, 0.82, 0.56, 0.885, 0.5, 0.885); p.bezierCurveTo(0.44, 0.885, 0.395, 0.82, 0.39, 0.68); p.closePath(); }, 0.855, 0.075); },
    () => { brow(0.34, 0.285, 0.405, 0.31, 0.47, 0.345, L * 1.2); brow(0.53, 0.345, 0.595, 0.31, 0.66, 0.285, L * 1.2);
      for (const [cx, sg] of [[0.405, 1], [0.595, -1]]) {    // eyes half covered by slanted lids
        x.save(); x.beginPath(); const q = gx(cx); x.moveTo(q - 0.06, 0.425 - sg * 0.018); x.lineTo(q + 0.06, 0.425 + sg * 0.018); x.lineTo(q + 0.06, 0.56); x.lineTo(q - 0.06, 0.56); x.clip();
        eye(cx, 0.465, 0.036, 0.056); x.restore();
        stroke(x, ink, L, (p) => { p.moveTo(gx(cx) - 0.05, 0.425 - sg * 0.018); p.lineTo(gx(cx) + 0.05, 0.425 + sg * 0.018); });
      }
      openMouth((p) => { p.moveTo(0.395, 0.71); p.quadraticCurveTo(0.52, 0.72, 0.625, 0.685); p.bezierCurveTo(0.605, 0.83, 0.555, 0.87, 0.5, 0.87); p.bezierCurveTo(0.445, 0.87, 0.4, 0.82, 0.395, 0.71); p.closePath(); }, 0.845, 0.07); },
    () => { brow(0.34, 0.29, 0.405, 0.255, 0.47, 0.26); brow(0.53, 0.26, 0.595, 0.255, 0.66, 0.29);
      eye(0.405, 0.45, 0.042, 0.066, [0, 0], false, true); eye(0.595, 0.45, 0.042, 0.066, [0, 0], false, true);
      openMouth((p) => { p.moveTo(0.385, 0.765); p.bezierCurveTo(0.42, 0.7, 0.46, 0.74, 0.5, 0.715); p.bezierCurveTo(0.54, 0.7, 0.58, 0.74, 0.615, 0.765);
        p.bezierCurveTo(0.61, 0.855, 0.56, 0.85, 0.5, 0.855); p.bezierCurveTo(0.44, 0.85, 0.39, 0.855, 0.385, 0.765); p.closePath(); }, 0.84, 0.08); },
  ];
  const extras = () => {                                         // the same on all 8 expressions
    if (blush) for (const bx of [0.27, 0.73]) fill(x, typeof blush === 'string' ? blush : 'rgba(255,110,130,0.35)', (p) => p.ellipse(bx, 0.64, 0.055, 0.032, 0, 0, 7));
    if (freckles) for (const sx of [-1, 1]) for (const [dx, dy] of [[0, 0], [0.04, 0.025], [-0.035, 0.03], [0.015, 0.06]])
      fill(x, 'rgba(120,60,30,0.55)', (p) => p.arc(0.5 + sx * (0.17 + dx), 0.6 + dy, 0.008, 0, 7));
    if (wrinkles) {
      for (const sx of [-1, 1]) {
        const ex = 0.5 + sx * (0.095 + eyeGap) + sx * 0.075;
        stroke(x, 'rgba(20,20,20,0.55)', L * 0.45, (p) => { p.moveTo(ex, 0.44); p.lineTo(ex + sx * 0.035, 0.42); p.moveTo(ex, 0.475); p.lineTo(ex + sx * 0.035, 0.49); });
        stroke(x, 'rgba(20,20,20,0.45)', L * 0.45, (p) => { p.moveTo(0.5 + sx * 0.13, 0.66); p.quadraticCurveTo(0.5 + sx * 0.15, 0.73, 0.5 + sx * 0.13, 0.79); });
      }
    }
    if (mustache !== 'none') {
      const my = 0.655;
      if (mustache === 'thin') stroke(x, ink, L * 0.8, (p) => { p.moveTo(0.41, my + 0.01); p.quadraticCurveTo(0.5, my - 0.02, 0.59, my + 0.01); });
      if (mustache === 'bushy') for (const sx of [-1, 1]) fill(x, ink, (p) => p.ellipse(0.5 + sx * 0.05, my, 0.06, 0.028, sx * -0.2, 0, 7));
      if (mustache === 'handlebar') for (const sx of [-1, 1]) {
        fill(x, ink, (p) => p.ellipse(0.5 + sx * 0.048, my, 0.052, 0.022, 0, 0, 7));
        stroke(x, ink, L * 0.9, (p) => { p.moveTo(0.5 + sx * 0.09, my); p.quadraticCurveTo(0.5 + sx * 0.14, my + 0.008, 0.5 + sx * 0.14, my - 0.035); });
      }
    }
    if (glasses !== 'none') {
      const r = 0.085 * Math.max(0.9, eyeSize);
      for (const cx0 of [0.405, 0.595]) {
        const cx = gx(cx0), cy = 0.45 + EY;
        if (glasses === 'round') stroke(x, ink, L * 0.7, (p) => p.arc(cx, cy, r, 0, 7));
        else stroke(x, ink, L * 0.7, (p) => p.roundRect(cx - r * 1.05, cy - r * 0.85, r * 2.1, r * 1.7, 0.03));
      }
      stroke(x, ink, L * 0.7, (p) => { p.moveTo(gx(0.405) + r, 0.45 + EY - 0.015); p.quadraticCurveTo(0.5, 0.45 + EY - 0.035, gx(0.595) - r, 0.45 + EY - 0.015); });
    }
  };
  E.forEach((draw, i) => {
    x.save();
    x.translate((i % 4) * cw, Math.floor(i / 4) * ch);
    x.scale(cw, cw);
    draw();
    extras();
    x.restore();
  });
  return c;
}

// ---------------------------------------------------------------- sets
export function wallpaperStars({ base = '#88CDFA', star = '#FFFFFF', moon = '#FFE27A', size = 1024, n = 10, seed = 31 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), s = size / n;
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  const starAt = (cx, cy, rad, rot) => fill(x, star, (p) => { for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? rad * 0.45 : rad; p.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } p.closePath(); });
  const moonAt = (cx, cy, rad, rot) => { x.save(); x.translate(cx, cy); x.rotate(rot);
    fill(x, moon, (p) => { p.arc(0, 0, rad, 0.35 * Math.PI, 1.65 * Math.PI, false); p.arc(rad * 0.45, 0, rad * 0.8, 1.55 * Math.PI, 0.45 * Math.PI, true); p.closePath(); }); x.restore(); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const cx = (i + (j % 2) * 0.5 + 0.25) * s, cy = (j + 0.5) * s, isMoon = (i + j * 3) % 4 === 0;
    for (const dx of [-size, 0, size]) {                         // drawn again across the edge: no seam
      if (isMoon) moonAt(cx + dx, cy, s * 0.2, r() * 0.6 - 0.3); else starAt(cx + dx, cy, s * 0.21, r() * 0.8);
    }
  }
  grain(x, size, size, 5, seed);
  return c;
}
export function tiles({ base = '#94EAB0', grout = '#DDF8E6', size = 1024, n = 6, seed = 32 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), s = size / n, gw = size * 0.012;
  x.fillStyle = grout; x.fillRect(0, 0, size, size);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x0 = i * s + gw / 2, y0 = j * s + gw / 2, t = s - gw;
    x.fillStyle = shade(base, (r() - 0.5) * 0.08);
    x.fillRect(x0, y0, t, t);
    const g = x.createLinearGradient(x0, y0, x0 + t, y0 + t);
    g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
    x.fillStyle = g; x.fillRect(x0, y0, t, t);
    x.strokeStyle = 'rgba(0,0,0,0.08)'; x.lineWidth = 2; x.strokeRect(x0 + 1, y0 + 1, t - 2, t - 2);
  }
  grain(x, size, size, 5, seed);
  return c;
}
export function woodPlanks({ light = '#EFA445', dark = '#D4822A', gap = '#7A4515', size = 1024, rows = 8, seed = 33 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), ph = size / rows;
  x.fillStyle = gap; x.fillRect(0, 0, size, size);
  for (let j = 0; j < rows; j++) {
    let x0 = -r() * size * 0.5;
    while (x0 < size) {
      const len = size * (0.32 + r() * 0.4), col = mix(dark, light, r());
      for (const dx of [0, size]) {                              // wraps left-right
        const px = x0 - dx, py = j * ph + 2, pw = len - 4, phh = ph - 4;
        if (px + pw < 0 || px > size) continue;
        x.fillStyle = col; x.fillRect(px, py, pw, phh);
        const g = x.createLinearGradient(0, py, 0, py + phh);
        g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.10)');
        x.fillStyle = g; x.fillRect(px, py, pw, phh);
        x.save(); x.beginPath(); x.rect(px, py, pw, phh); x.clip();
        const rr = rng((seed * 131 + j * 17 + Math.round(x0)) >>> 0);
        for (let k = 0; k < 9; k++) {                            // grain lines
          const gy = py + rr() * phh, amp = phh * (0.02 + rr() * 0.05), wl = size * (0.15 + rr() * 0.25), ph0 = rr() * 6.28;
          x.strokeStyle = `rgba(80,40,10,${0.10 + rr() * 0.12})`; x.lineWidth = 1 + rr() * 2;
          x.beginPath();
          for (let t = 0; t <= pw; t += 8) x.lineTo(px + t, gy + Math.sin(ph0 + t / wl * 6.28) * amp);
          x.stroke();
        }
        if (rr() < 0.25) { const kx = px + rr() * pw, ky = py + phh * (0.3 + rr() * 0.4);
          stroke(x, 'rgba(90,45,12,0.45)', 3, (p) => p.ellipse(kx, ky, phh * 0.12, phh * 0.07, 0, 0, Math.PI * 2)); }
        x.restore();
      }
      x0 += len;
    }
  }
  grain(x, size, size, 8, seed);
  return c;
}
export function quilt({ blue = '#7FA9E3', yellow = '#F6D25E', cream = '#F5F0E4', size = 1024, n = 4, seed = 34 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), s = size / n;
  const kinds = ['blueX', 'yellow', 'dots', 'stripeB', 'stripeY', 'creamX'];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x0 = i * s, y0 = j * s, k = kinds[(i * 2 + j * 3 + Math.floor(r() * 2)) % kinds.length];
    x.save(); x.beginPath(); x.rect(x0, y0, s, s); x.clip();
    x.fillStyle = { blueX: blue, yellow, dots: cream, stripeB: cream, stripeY: cream, creamX: cream }[k];
    x.fillRect(x0, y0, s, s);
    if (k === 'dots') for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) fill(x, (a + b) % 2 ? blue : yellow, (p) => p.arc(x0 + (a + 0.5) * s / 5, y0 + (b + 0.5) * s / 5, s * 0.03, 0, 7));
    if (k === 'stripeB' || k === 'stripeY') for (let a = 0; a < 6; a++) { x.fillStyle = k === 'stripeB' ? blue : yellow; x.fillRect(x0 + (a + 0.25) * s / 6, y0, s / 12, s); }
    if (k === 'blueX' || k === 'creamX') stroke(x, k === 'blueX' ? '#FFFFFF' : blue, s * 0.018, (p) => { p.moveTo(x0 + s * 0.12, y0 + s * 0.12); p.lineTo(x0 + s * 0.88, y0 + s * 0.88); p.moveTo(x0 + s * 0.88, y0 + s * 0.12); p.lineTo(x0 + s * 0.12, y0 + s * 0.88); }, [s * 0.05, s * 0.035]);
    const g = x.createRadialGradient(x0 + s / 2, y0 + s / 2, s * 0.15, x0 + s / 2, y0 + s / 2, s * 0.72);   // puffy padding
    g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
    x.fillStyle = g; x.fillRect(x0, y0, s, s);
    stroke(x, 'rgba(255,255,255,0.85)', s * 0.012, (p) => p.rect(x0 + s * 0.06, y0 + s * 0.06, s * 0.88, s * 0.88), [s * 0.04, s * 0.03]);
    x.restore();
    stroke(x, 'rgba(0,0,0,0.25)', s * 0.012, (p) => p.rect(x0, y0, s, s));
  }
  grain(x, size, size, 6, seed);
  return c;
}
export function bricks({ brick = '#9A4129', mortar = '#BBAE9E', size = 1024, rows = 16, cols = 6, seed = 35 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows, bw = size / cols, m = size * 0.008;
  x.fillStyle = mortar; x.fillRect(0, 0, size, size);
  const tone = Array.from({ length: rows * cols }, () => (r() - 0.5) * 0.3);
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
    const x0 = i * bw + (j % 2) * bw / 2, y0 = j * bh;
    x.fillStyle = shade(brick, tone[j * cols + ((i % cols) + cols) % cols]);   // same brick on both edges: no seam
    x.fillRect(x0 + m / 2, y0 + m / 2, bw - m, bh - m);
    const g = x.createLinearGradient(0, y0, 0, y0 + bh);
    g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.16)');
    x.fillStyle = g; x.fillRect(x0 + m / 2, y0 + m / 2, bw - m, bh - m);
  }
  grain(x, size, size, 18, seed);
  return c;
}

// ---------------------------------------------------------------- building surfaces (tile without seams)
// Clapboard / lap siding: horizontal boards with a shadow line under each.
export function siding({ color = '#E9D6B4', rows = 14, size = 1024, seed = 36 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows;
  for (let j = 0; j < rows; j++) {
    const y0 = j * bh;
    x.fillStyle = shade(color, (r() - 0.5) * 0.06); x.fillRect(0, y0, size, bh);
    const g = x.createLinearGradient(0, y0, 0, y0 + bh);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
    x.fillStyle = g; x.fillRect(0, y0, size, bh);
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y0 + bh - size * 0.004, size, size * 0.004);
  }
  grain(x, size, size, 10, seed);
  return c;
}
// Roof shingles: staggered rows of slightly uneven tabs.
export function shingles({ color = '#5B6B7A', rows = 12, cols = 8, size = 1024, seed = 37 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows, bw = size / cols;
  x.fillStyle = shade(color, -0.35); x.fillRect(0, 0, size, size);
  const tone = Array.from({ length: rows * cols }, () => (r() - 0.5) * 0.22);
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
    const x0 = i * bw + (j % 2) * bw / 2, y0 = j * bh;
    x.fillStyle = shade(color, tone[j * cols + ((i % cols) + cols) % cols]);
    x.fillRect(x0 + 2, y0, bw - 4, bh - 3);
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(x0 + 2, y0 + bh - 7, bw - 4, 4);
  }
  grain(x, size, size, 14, seed);
  return c;
}
// Clay roof tiles: rows of rounded tiles (warm towns, shophouses).
export function roofTiles({ color = '#C4622D', rows = 10, cols = 9, size = 1024, seed = 38 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows, bw = size / cols;
  x.fillStyle = shade(color, -0.4); x.fillRect(0, 0, size, size);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x0 = i * bw, y0 = j * bh, tone = (r() - 0.5) * 0.18;
    const g = x.createLinearGradient(x0, 0, x0 + bw, 0);
    g.addColorStop(0, shade(color, tone - 0.25)); g.addColorStop(0.45, shade(color, tone + 0.18)); g.addColorStop(1, shade(color, tone - 0.3));
    x.fillStyle = g; x.beginPath(); x.roundRect(x0 + 3, y0, bw - 6, bh - 2, [0, 0, bw / 2.2, bw / 2.2]); x.fill();
  }
  grain(x, size, size, 12, seed);
  return c;
}

// ---------------------------------------------------------------- signs and screen graphics
// A rule poster for the town: a number badge, a pictogram (optionally crossed out) and 1-3 lines of text.
// icon: 'walk' | 'run' | 'talk' | 'sleep' | 'eye' | 'none';  ban: draw the red circle-and-slash over the icon.
export function sign({ number = '1', text = 'NO RUNNING', icon = 'run', ban = true, bg = '#FFF6DF', ink = '#1E1E24',
  accent = '#E03A3A', w = 512, h = 768, seed = 41 } = {}) {
  const [c, x] = mk(w, h);
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < 6; i++) band(x, 0, r() * h, 0, r() * h + h * 0.1, w, h, 'rgba(120,90,40,0.05)');   // old paper
  stroke(x, ink, w * 0.035, (p) => p.rect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08));
  if (number) {                                                           // number badge, top left
    fill(x, accent, (p) => p.arc(w * 0.2, w * 0.2, w * 0.12, 0, 7));
    x.fillStyle = '#FFFFFF'; x.font = `900 ${Math.round(w * 0.15)}px Impact, "Arial Black", sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(number), w * 0.2, w * 0.21);
  }
  const cx = w / 2, cy = h * 0.42, R = w * 0.28;
  x.save(); x.translate(cx, cy); x.lineCap = 'round'; x.lineJoin = 'round';
  const fig = (pose) => {                                                 // a pictogram person, stick style
    x.strokeStyle = ink; x.fillStyle = ink; x.lineWidth = R * 0.16;
    fill(x, ink, (p) => p.arc(pose.head[0] * R, pose.head[1] * R, R * 0.14, 0, 7));
    x.beginPath();
    for (const seg of pose.lines) { x.moveTo(seg[0] * R, seg[1] * R); for (let k = 2; k < seg.length; k += 2) x.lineTo(seg[k] * R, seg[k + 1] * R); }
    x.stroke();
  };
  const P = {
    walk: { head: [0.05, -0.62], lines: [[0.02, -0.45, -0.02, 0.05, -0.25, 0.55], [-0.02, 0.05, 0.2, 0.55], [0.0, -0.35, -0.25, -0.05], [0.0, -0.35, 0.25, -0.1]] },
    run: { head: [0.18, -0.6], lines: [[0.12, -0.43, -0.05, 0.02, -0.45, 0.3], [-0.05, 0.02, 0.3, 0.2, 0.2, 0.55], [0.08, -0.33, -0.3, -0.25], [0.08, -0.33, 0.42, -0.2]] },
    talk: { head: [-0.15, -0.35], lines: [[-0.15, -0.18, -0.15, 0.45], [-0.15, -0.05, -0.45, 0.2], [-0.15, -0.05, 0.1, 0.2]] },
    sleep: { head: [-0.5, 0.05], lines: [[-0.33, 0.1, 0.45, 0.1], [0.45, 0.1, 0.5, 0.3], [-0.6, 0.32, 0.6, 0.32]] },
  };
  if (icon === 'talk') {
    fig(P.talk);
    stroke(x, ink, R * 0.12, (p) => p.ellipse(R * 0.32, -R * 0.55, R * 0.3, R * 0.2, 0, 0, 7));
    fill(x, ink, (p) => { p.moveTo(R * 0.12, -R * 0.42); p.lineTo(R * 0.02, -R * 0.28); p.lineTo(R * 0.24, -R * 0.38); });
  } else if (icon === 'eye') {
    stroke(x, ink, R * 0.12, (p) => { p.moveTo(-R * 0.7, 0); p.quadraticCurveTo(0, -R * 0.6, R * 0.7, 0); p.quadraticCurveTo(0, R * 0.6, -R * 0.7, 0); });
    fill(x, ink, (p) => p.arc(0, 0, R * 0.22, 0, 7));
  } else if (P[icon]) fig(P[icon]);
  if (icon !== 'none' && ban) {
    x.strokeStyle = accent; x.lineWidth = R * 0.18;
    x.beginPath(); x.arc(0, 0, R * 1.02, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(-R * 0.72, -R * 0.72); x.lineTo(R * 0.72, R * 0.72); x.stroke();
  }
  x.restore();
  const lines = String(text).toUpperCase().split('\n');
  const fs = Math.round(w * (lines.length > 2 ? 0.105 : 0.13));
  x.fillStyle = ink; x.font = `900 ${fs}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((ln, i) => x.fillText(ln, w / 2, h * 0.76 + (i - (lines.length - 1) / 2) * fs * 1.08, w * 0.86));
  grain(x, w, h, 6, seed);
  return c;
}

// A subscribe button for the end card (a pill with a bell), transparent background.
export function subscribeButton({ label = 'SUBSCRIBE', color = '#E62117', w = 1024, h = 256 } = {}) {
  const [c, x] = mk(w, h);
  x.save(); x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = h * 0.08; x.shadowOffsetY = h * 0.04;
  fill(x, color, (p) => p.roundRect(h * 0.1, h * 0.12, w - h * 0.2, h * 0.7, h * 0.35)); x.restore();
  x.fillStyle = '#FFFFFF'; x.font = `900 ${Math.round(h * 0.34)}px Impact, "Arial Black", sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, w / 2 - h * 0.25, h * 0.48);
  const bx = w - h * 0.62, by = h * 0.46, br = h * 0.17;                 // bell
  fill(x, '#FFFFFF', (p) => { p.moveTo(bx - br, by + br * 0.6); p.quadraticCurveTo(bx - br, by - br * 1.1, bx, by - br * 1.1);
    p.quadraticCurveTo(bx + br, by - br * 1.1, bx + br, by + br * 0.6); p.closePath(); });
  fill(x, '#FFFFFF', (p) => p.arc(bx, by + br * 0.85, br * 0.28, 0, 7));
  return c;
}
