/* Ironball graphics kit: textures painted on canvases, armour geometry, the reflection map and the bloom pass.
   Plain script, no build step. index.html owns the scene; this file only makes the pieces. */
window.IronGfx = (() => {
'use strict';
const THREE = window.THREE;
if (!THREE) return null;

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function texture(c, { srgb = true, repeat = false, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}
const DISPLAY = '"Saira Stencil One", Impact, "Arial Black", sans-serif';

// ===================================================================
// Textures
// ===================================================================
// Greyscale height canvas -> tangent-space normal map (wraps at the edges, so it can tile)
function normalMap(src, strength) {
  const w = src.width, h = src.height, H = src.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, g] = canvas(w, h), out = g.createImageData(w, h), O = out.data, k = strength / 255;
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w, dn = ((y + 1) % h) * w, row = y * w;
    for (let x = 0; x < w; x++) {
      const l = H[(row + (x + w - 1) % w) * 4], r = H[(row + (x + 1) % w) * 4], u = H[(up + x) * 4], d = H[(dn + x) * 4];
      const nx = (l - r) * k, ny = (d - u) * k, n = 127 / Math.sqrt(nx * nx + ny * ny + 1), i = (row + x) * 4;
      O[i] = 128 + nx * n; O[i + 1] = 128 + ny * n; O[i + 2] = 128 + n; O[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  return c;
}
// a small tile of noise, used as a brush pattern so big canvases never need per-pixel work
function noiseTile(size, amp) {
  const [c, g] = canvas(size), img = g.createImageData(size, size), D = img.data;
  for (let i = 0; i < D.length; i += 4) { const v = Math.random() * 255; D[i] = D[i + 1] = D[i + 2] = v; D[i + 3] = amp; }
  g.putImageData(img, 0, 0);
  return c;
}
function blotches(g, w, h, n, r0, r1, rgb, a) {
  for (let k = 0; k < n; k++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(r0, r1), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a * rnd(0.4, 1)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function scratches(g, w, h, n, l0, l1, style, lw = 1) {
  g.strokeStyle = style; g.lineWidth = lw;
  for (let k = 0; k < n; k++) {
    const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.283), l = rnd(l0, l1), b = a + rnd(-0.3, 0.3);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l * 0.5, y + Math.sin(b) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}

// The relief of the steel deck: an 8 m tile of 2 x 2 bolted plates, two of them with tread
function floorRelief() {
  const S = 1024, P = S / 2, [c, g] = canvas(S);
  g.fillStyle = '#909090'; g.fillRect(0, 0, S, S);
  g.lineCap = 'round';
  for (const [px, py] of [[0, 0], [1, 1]]) {
    g.strokeStyle = '#a8a8a8'; g.lineWidth = 6;
    const n = 14, d = P / n;
    for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
      const x = px * P + i * d, y = py * P + j * d, s = (i + j) % 2 ? 1 : -1, l = d * 0.28;
      g.beginPath(); g.moveTo(x - l, y - l * s); g.lineTo(x + l, y + l * s); g.stroke();
    }
  }
  blotches(g, S, S, 26, 20, 70, '110,110,110', 0.35);           // dents
  scratches(g, S, S, 110, 20, 130, 'rgba(110,110,110,0.7)', 1.5);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {     // plate edges and bolts
    const x = i * P, y = j * P;
    g.strokeStyle = '#707070'; g.lineWidth = 12; g.strokeRect(x, y, P, P);
    g.strokeStyle = '#202020'; g.lineWidth = 7; g.strokeRect(x, y, P, P);
    for (const ox of [34, P / 2, P - 34]) for (const oy of [34, P / 2, P - 34]) {
      if (ox === P / 2 && oy === P / 2) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, 11);
      gr.addColorStop(0, '#f0f0f0'); gr.addColorStop(0.7, '#d0d0d0'); gr.addColorStop(0.8, '#606060'); gr.addColorStop(1, 'rgba(144,144,144,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, 11, 0, 6.283); g.fill();
    }
  }
  // roughness: scuffed steel with polished lanes and greasy patches (green channel)
  const [rc, r] = canvas(512);
  r.fillStyle = 'rgb(255,150,255)'; r.fillRect(0, 0, 512, 512);
  blotches(r, 512, 512, 30, 30, 110, '255,95,255', 0.7);
  blotches(r, 512, 512, 24, 20, 80, '255,215,255', 0.6);
  scratches(r, 512, 512, 150, 10, 80, 'rgba(255,80,255,0.6)');
  return { normal: texture(normalMap(c, 5), { srgb: false, repeat: true, aniso: 8 }), rough: texture(rc, { srgb: false, repeat: true, aniso: 4 }) };
}

// The whole pitch in one picture: plates, rust, worn paint, hazard stripes and the league emblem
function floorColour(HW, HL, GOAL_HW, max) {
  const H = Math.min(3264, max), M = H / (HL * 2), W = Math.round(HW * 2 * M), [c, g] = canvas(W, H);
  const X = x => (x + HW) * M, Y = z => (z + HL) * M;
  g.fillStyle = '#5a5958'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < HW / 2; i++) for (let j = 0; j < HL / 2; j++) {       // every plate has its own tone
    const v = rnd(-1, 1); g.fillStyle = v > 0 ? `rgba(150,140,126,${v * 0.16})` : `rgba(12,12,16,${-v * 0.3})`;
    g.fillRect(i * 4 * M, j * 4 * M, 4 * M, 4 * M);
  }
  blotches(g, W, H, 70, 2 * M, 7 * M, '20,16,14', 0.45);
  blotches(g, W, H, 90, 0.4 * M, 2.4 * M, '128,62,24', 0.3);
  for (let i = 0; i <= HW / 2; i++) for (let k = 0; k < 40; k++) {          // rust creeping out of the seams
    const y = rnd(0, H), l = rnd(0.2, 1.6) * M; g.fillStyle = `rgba(116,54,20,${rnd(0.05, 0.3)})`; g.fillRect(i * 4 * M - rnd(1, 5), y, rnd(3, 10), l);
  }

  // paint goes on its own layer so it can be worn away
  const [pc, p] = canvas(W, H);
  const line = (w, col) => { p.strokeStyle = col; p.lineWidth = w * M; };
  line(0.5, '#b9a88c');
  p.beginPath(); p.moveTo(0, Y(0)); p.lineTo(W, Y(0)); p.stroke();
  p.beginPath(); p.arc(X(0), Y(0), 4.92 * M, 0, 6.283); p.stroke();
  for (const s of [-1, 1]) { p.beginPath(); p.arc(X(0), Y(s * HL), 8.92 * M, 0, 6.283); p.stroke(); }
  // emblem: a gear around the launcher
  p.fillStyle = 'rgba(196,92,30,0.85)';
  p.beginPath();
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r = (i % 4 < 2 ? 3.7 : 3.2) * M; p.lineTo(X(0) + Math.cos(a) * r, Y(0) + Math.sin(a) * r); }
  p.closePath(); p.arc(X(0), Y(0), 2.5 * M, 0, 6.283, true); p.fill();
  // hazard stripes along the walls and in front of the goals
  const hazard = (x, z, w, d) => {
    p.save(); p.beginPath(); p.rect(X(x), Y(z), w * M, d * M); p.clip();
    p.fillStyle = '#d09a22'; p.fillRect(X(x), Y(z), w * M, d * M); p.fillStyle = '#15120f';
    for (let k = -d; k < w + d; k += 1.1) { p.beginPath(); p.moveTo(X(x + k), Y(z + d)); p.lineTo(X(x + k + 0.55), Y(z + d)); p.lineTo(X(x + k + 0.55 + d), Y(z)); p.lineTo(X(x + k + d), Y(z)); p.fill(); }
    p.restore();
  };
  hazard(-GOAL_HW, -HL + 0.1, GOAL_HW * 2, 0.7); hazard(-GOAL_HW, HL - 0.8, GOAL_HW * 2, 0.7);
  for (const s of [-1, 1]) { p.save(); p.translate(X(s * (HW - 0.35)), Y(0)); p.rotate(Math.PI / 2); p.translate(-X(0), -Y(0)); hazard(-3, -0.3, 6, 0.6); p.restore(); }
  // chevrons pointing up each wing
  line(0.3, 'rgba(185,168,140,0.65)');
  for (const s of [-1, 1]) for (const x of [-15, 15]) for (let k = 0; k < 3; k++) { const z = s * (6 + k * 1.1); p.beginPath(); p.moveTo(X(x - 1), Y(z)); p.lineTo(X(x), Y(z + s * 0.9)); p.lineTo(X(x + 1), Y(z)); p.stroke(); }
  // wear
  p.globalCompositeOperation = 'destination-out';
  blotches(p, W, H, 260, 0.3 * M, 2 * M, '0,0,0', 0.75);
  scratches(p, W, H, 900, 0.2 * M, 1.8 * M, 'rgba(0,0,0,0.85)', 1.6);
  p.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.62; g.drawImage(pc, 0, 0); g.globalAlpha = 1;

  scratches(g, W, H, 1400, 0.1 * M, 1.1 * M, 'rgba(214,206,190,0.13)');
  scratches(g, W, H, 60, 1 * M, 3 * M, 'rgba(8,8,10,0.35)', 3);              // skid marks
  g.fillStyle = g.createPattern(noiseTile(256, 26), 'repeat'); g.fillRect(0, 0, W, H);
  // soot gathers along the walls and at the furnace mouths
  for (const [x0, y0, x1, y1] of [[0, 0, 2.5 * M, 0], [W, 0, W - 2.5 * M, 0], [0, 0, 0, 3.5 * M], [0, H, 0, H - 3.5 * M]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(6,4,3,0.7)'); gr.addColorStop(1, 'rgba(6,4,3,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  return texture(c, { aniso: 8 });
}

// Pit wall: a 4 m run of riveted panels above a hazard kick plate
function wallMaps() {
  const W = 512, H = 256, [c, g] = canvas(W, H), [hc, h] = canvas(W, H);
  g.fillStyle = '#6b5a4e'; g.fillRect(0, 0, W, H);
  blotches(g, W, H, 26, 20, 90, '104,48,20', 0.5); blotches(g, W, H, 16, 20, 80, '20,16,14', 0.5);
  h.fillStyle = '#909090'; h.fillRect(0, 0, W, H);
  g.fillStyle = '#c08c1e'; g.fillRect(0, H - 46, W, 34); g.fillStyle = '#16120e';
  for (let x = -40; x < W + 40; x += 64) { g.beginPath(); g.moveTo(x, H - 12); g.lineTo(x + 32, H - 12); g.lineTo(x + 66, H - 46); g.lineTo(x + 34, H - 46); g.fill(); }
  for (let i = 0; i < 2; i++) {
    const x = i * 256;
    h.strokeStyle = '#303030'; h.lineWidth = 8; h.strokeRect(x, -8, 256, H + 16); h.strokeStyle = '#bbb'; h.lineWidth = 6; h.strokeRect(x + 26, 24, 204, 160);
    g.strokeStyle = 'rgba(10,8,6,0.8)'; g.lineWidth = 6; g.strokeRect(x, -8, 256, H + 16);
    for (const rx of [13, 243]) for (let y = 18; y < H; y += 44) { h.fillStyle = '#eee'; h.beginPath(); h.arc(x + rx, y, 6, 0, 6.283); h.fill(); g.fillStyle = 'rgba(190,170,150,0.5)'; g.beginPath(); g.arc(x + rx, y - 1, 5, 0, 6.283); g.fill(); }
  }
  for (let k = 0; k < 40; k++) { const x = rnd(0, W), l = rnd(20, 140); g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,38,14' : '10,8,7'},${rnd(0.1, 0.35)})`; g.fillRect(x, rnd(0, 60), rnd(1, 5), l); }
  scratches(g, W, H, 90, 10, 70, 'rgba(220,205,185,0.16)'); scratches(h, W, H, 60, 10, 80, 'rgba(100,100,100,0.7)', 1.5);
  g.fillStyle = g.createPattern(noiseTile(128, 24), 'repeat'); g.fillRect(0, 0, W, H);
  return { map: texture(c, { repeat: true }), normalMap: texture(normalMap(hc, 4), { srgb: false, repeat: true }) };
}

// LED boards on the walls. All sponsors are made up.
const ADS = [['IRONBALL', '#ff8a2a'], ['BONEMEAL LAGER', '#ffd23a'], ['GRIST & SONS LIMBS', '#6fe0ff'], ['VULCAN LEAGUE 2189', '#ff5a3a'], ['PIT 7 MORTUARY', '#b6ff6a']];
function adBoards() {
  const RW = 1024, RH = 160, [c, g] = canvas(RW, RH * ADS.length), t = texture(c);
  const draw = () => {
    ADS.forEach(([text, col], i) => {
      const y = i * RH;
      g.fillStyle = '#0a0706'; g.fillRect(0, y, RW, RH);
      g.fillStyle = col; g.globalAlpha = 0.14; g.fillRect(0, y, RW, RH); g.globalAlpha = 1;
      g.fillRect(0, y + 6, RW, 6); g.fillRect(0, y + RH - 12, RW, 6);
      g.font = `100px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, RW / 2, y + RH / 2 + 6, RW - 70);
    });
    g.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = 0; y < c.height; y += 5) g.fillRect(0, y, RW, 2);   // LED rows
    t.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.load) document.fonts.load('40px "Saira Stencil One"').then(draw, () => {});
  return { tex: t, rows: ADS.length };
}

// Shirt numbers, one 256 px cell per slot
function numberAtlas(nums) {
  const [c, g] = canvas(256 * nums.length, 256), t = texture(c);
  const draw = () => {
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = `210px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    nums.forEach((n, i) => g.fillText(n, i * 256 + 128, 140, 236)); t.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.load) document.fonts.load('40px "Saira Stencil One"').then(draw, () => {});
  return t;
}

// Four blood splats in a 2 x 2 atlas: ragged pools, fingers and satellite drops, with a raised wet rim
function splatAtlas() {
  const S = 512, C = S / 2, [c, g] = canvas(S), [hc, h] = canvas(S);
  h.fillStyle = '#000'; h.fillRect(0, 0, S, S);
  const shape = (x, cx, cy, blobs) => { x.beginPath(); for (const [bx, by, r] of blobs) { x.moveTo(cx + bx + r, cy + by); x.arc(cx + bx, cy + by, r, 0, 6.283); } x.fill(); };
  for (let k = 0; k < 4; k++) {
    const cx = (k % 2 + 0.5) * C, cy = ((k >> 1) + 0.5) * C, blobs = [];
    for (let i = 0; i < 26; i++) { const a = rnd(0, 6.283), d = rnd(0, 46); blobs.push([Math.cos(a) * d, Math.sin(a) * d, rnd(16, 34)]); }
    for (let i = 0; i < 9; i++) {
      const a = rnd(0, 6.283), far = rnd(70, 112);
      for (let d = 50; d < far; d += 4) blobs.push([Math.cos(a) * d, Math.sin(a) * d, Math.max(2, 9 * (1 - d / 125))]);
      blobs.push([Math.cos(a) * far, Math.sin(a) * far, rnd(3, 8)]);
    }
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.283), d = rnd(80, 116); blobs.push([Math.cos(a) * d, Math.sin(a) * d, rnd(1.5, 5)]); }
    g.fillStyle = '#fff'; shape(g, cx, cy, blobs);
    h.save(); h.filter = 'blur(5px)'; h.fillStyle = '#fff'; shape(h, cx, cy, blobs); h.restore();
  }
  // darker, thicker middles
  g.globalCompositeOperation = 'source-atop';
  for (let k = 0; k < 4; k++) { const cx = (k % 2 + 0.5) * C, cy = ((k >> 1) + 0.5) * C, gr = g.createRadialGradient(cx, cy, 10, cx, cy, 110); gr.addColorStop(0, '#c4c4c4'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(cx - C / 2, cy - C / 2, C, C); }
  return { map: texture(c), normal: texture(normalMap(hc, 2), { srgb: false }) };
}

// Furnace fire: tiles vertically so it can scroll upwards
function fireTexture() {
  const S = 256, [c, g] = canvas(S);
  g.fillStyle = '#5a1000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 90; k++) {
    const x = rnd(0, S), y = rnd(0, S), r = rnd(12, 46), hot = Math.random() < 0.35;
    for (const oy of [-S, 0, S]) for (const ox of [-S, 0, S]) {
      g.save(); g.translate(x + ox, y + oy); g.scale(0.55, 1.6);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, hot ? 'rgba(255,170,60,0.55)' : 'rgba(210,60,8,0.45)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
      g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
    }
  }
  return texture(c, { repeat: true });
}

// One spectator: head, shoulders, arms up
function fanSprite() {
  const [c, g] = canvas(64);
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round';
  g.beginPath(); g.arc(32, 20, 9, 0, 6.283); g.fill();
  g.beginPath(); g.roundRect ? g.roundRect(17, 31, 30, 33, 9) : g.rect(17, 31, 30, 33); g.fill();
  g.lineWidth = 7; g.beginPath(); g.moveTo(20, 38); g.lineTo(9, 14); g.moveTo(44, 38); g.lineTo(55, 14); g.stroke();
  g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 20, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.75)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return texture(c);
}

// The ball: a steel shell cut by glowing seams (emissive map)
function ballGlowMap() {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#6a5a44'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke();
  g.lineWidth = 7; for (const x of [32, 96, 160, 224]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  return texture(c);
}

// The launcher's iris: glowing slits between six steel blades (emissive map, used on a cylinder cap)
function irisMap() {
  const [c, g] = canvas(256);
  g.fillStyle = '#080402'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 7;
  g.beginPath(); g.arc(128, 128, 104, 0, 6.283); g.stroke();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(128 + Math.cos(a) * 24, 128 + Math.sin(a) * 24); g.lineTo(128 + Math.cos(a + 0.75) * 100, 128 + Math.sin(a + 0.75) * 100); g.stroke(); }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 20, 0, 6.283); g.fill();
  return texture(c);
}

// ===================================================================
// Geometry
// ===================================================================
// Box with rounded, softly shaded edges: 3 segments a side, the outer ring of vertices pulled in by r
function plate(w, h, d, r) {
  const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < P.count; i++) {
    const c = [P.getX(i), P.getY(i), P.getZ(i)], e = c.map(v => (Math.abs(v) > 0.9 ? Math.sign(v) : 0)), l = Math.hypot(...e) || 1;
    const p = c.map((v, k) => Math.sign(v) * (half[k] - r) + e[k] / l * r);
    P.setXYZ(i, p[0], p[1], p[2]); N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
  }
  return g;
}
// scale x and z along y: top at the highest point, bottom at the lowest
function taper(g, top, bottom) {
  g.computeBoundingBox(); const { min, max } = g.boundingBox, P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = bottom + (top - bottom) * (P.getY(i) - min.y) / (max.y - min.y); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  return g;
}
// join geometries that share a material into one draw call
function merge(...list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const a = new Float32Array(parts.reduce((n, g) => n + g.attributes[name].array.length, 0)); let o = 0;
    for (const g of parts) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  return out;
}

// Player armour. Every piece keeps the pivots and lengths the ragdolls and gibs expect.
function armour() {
  const B = plate, cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), sph = (...a) => new THREE.SphereGeometry(...a);
  return {
    // leg pivot at the hip, sole at -0.94
    leg: merge(cyl(0.125, 0.09, 0.46).translate(0, -0.2, 0), cyl(0.08, 0.075, 0.42).translate(0, -0.64, 0), sph(0.095, 8, 6).translate(0, -0.43, 0)),
    boot: merge(B(0.23, 0.17, 0.38, 0.045).translate(0, -0.855, 0.05), cyl(0.105, 0.12, 0.12).translate(0, -0.75, 0)),
    knee: merge(taper(B(0.22, 0.34, 0.1, 0.03), 1.05, 0.75).translate(0, -0.61, 0.075), B(0.21, 0.15, 0.13, 0.045).translate(0, -0.42, 0.1), taper(B(0.1, 0.3, 0.24, 0.035), 1.1, 0.8).translate(0, -0.18, 0.055)),
    // torso centred on the chest
    torso: merge(taper(B(0.6, 0.5, 0.36, 0.07), 1.04, 0.76).translate(0, 0.05, 0), B(0.25, 0.21, 0.09, 0.035).rotateX(-0.12).translate(-0.135, 0.13, 0.165), B(0.25, 0.21, 0.09, 0.035).rotateX(-0.12).translate(0.135, 0.13, 0.165), B(0.36, 0.13, 0.3, 0.04).translate(0, -0.45, 0)),
    belly: merge(taper(B(0.42, 0.34, 0.28, 0.06), 1, 0.9).translate(0, -0.33, 0), cyl(0.12, 0.16, 0.12).translate(0, 0.32, 0)),
    // belt, spine pack and collar ring in the trim colour
    plate: merge(B(0.4, 0.07, 0.32, 0.025).translate(0, -0.365, 0), B(0.12, 0.1, 0.05, 0.02).translate(0, -0.365, 0.17), new THREE.TorusGeometry(0.17, 0.035, 6, 14).rotateX(Math.PI / 2).translate(0, 0.31, 0), B(0.1, 0.08, 0.04, 0.015).translate(0, 0.13, 0.215)),
    pack: B(0.42, 0.36, 0.1, 0.04).translate(0, 0.07, -0.2),
    pad: merge(sph(0.21, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 0.85, 1.12), taper(B(0.27, 0.13, 0.32, 0.04), 1, 0.85).translate(0.0, -0.14, 0)),
    arm: merge(cyl(0.085, 0.07, 0.34).translate(0, -0.2, 0), cyl(0.065, 0.06, 0.26).translate(0, -0.46, 0), sph(0.075, 8, 6).translate(0, -0.36, 0)),
    glove: merge(taper(B(0.17, 0.24, 0.18, 0.04), 1.05, 0.8).translate(0, -0.5, 0), B(0.17, 0.16, 0.19, 0.05).translate(0, -0.69, 0.01)),
    // head pivot at the neck
    helmet: merge(sph(0.2, 16, 12).scale(1, 1.08, 1.12).translate(0, 0.19, 0), taper(B(0.25, 0.14, 0.2, 0.04), 1, 0.75).translate(0, 0.07, 0.1), cyl(0.06, 0.06, 0.42, 8).rotateZ(Math.PI / 2).translate(0, 0.18, 0)),
    visor: sph(0.212, 14, 4, Math.PI / 2 - 1.05, 2.1, 1.22, 0.42).scale(1, 1.08, 1.12).translate(0, 0.19, 0.004),
    crest: merge(taper(B(0.06, 0.13, 0.42, 0.02), 0.6, 1).translate(0, 0.42, -0.03), B(0.05, 0.2, 0.08, 0.02).translate(0, 0.3, -0.22)),
    stump: cyl(0.075, 0.1, 0.07, 8),
    bone: cyl(0.026, 0.03, 0.16, 6).translate(0, 0.03, 0),
  };
}
// a ragged lump of meat
function chunk(r) {
  const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position, seen = new Map();
  for (let i = 0; i < P.count; i++) {
    const key = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(4)).join();
    if (!seen.has(key)) seen.set(key, rnd(0.65, 1.3));
    const k = seen.get(key); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.75, P.getZ(i) * k);
  }
  g.computeVertexNormals(); return g;
}
// stretch a box's uvs so a tiling texture keeps its real size (metres per tile) on the long sides
function boxUV(g, w, d, tile) {
  const u = g.attributes.uv, len = [d, d, w, w, w, w];
  for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * len[Math.floor(i / 4)] / tile);
  return g;
}

// ===================================================================
// Reflections: a tiny furnace hall, blurred into an environment map once at start-up
// ===================================================================
function environment(renderer) {
  const s = new THREE.Scene(), geo = new THREE.BoxGeometry(1, 1, 1);
  const add = (color, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
  add(0x2a221e, 1, 0, 6, 0, 40, 24, 40);
  add(0x1a1512, 1, 0, -5.8, 0, 40, 0.2, 40);
  for (const x of [-9, 0, 9]) add(0xffe6cc, 9, x, 15, 0, 2.2, 0.3, 22);       // roof lights
  for (const z of [-19, 19]) add(0xff6a1e, 7, 0, 1, z, 16, 5, 0.4);           // furnaces
  for (const x of [-19, 19]) add(0x5fa8d8, 2.2, x, 5, 0, 0.4, 3, 26);         // cold side windows
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03);
  pm.dispose(); geo.dispose(); s.traverse(o => o.material && o.material.dispose());
  return rt.texture;
}

// ===================================================================
// Bloom: draw the scene in high range, blur what glows, then tone-map the sum onto the screen
// ===================================================================
class Bloom {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(tri); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mat = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    const box = 'uniform sampler2D t; uniform vec2 px; varying vec2 vUv; vec3 tap(float x, float y){ return texture2D(t, vUv + px * vec2(x, y)).rgb; }';
    // first step down: keep only the bright part, and cap it so one hot pixel cannot flicker
    this.bright = mat(`${box} vec3 b(vec3 c){ c = min(c, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.85, 2.2, l); }
      void main(){ gl_FragColor = vec4((b(tap(-1.,-1.)) + b(tap(1.,-1.)) + b(tap(-1.,1.)) + b(tap(1.,1.))) * 0.25, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.down = mat(`${box} void main(){ gl_FragColor = vec4(tap(0.,0.) * 0.5 + (tap(-1.,-1.) + tap(1.,-1.) + tap(-1.,1.) + tap(1.,1.)) * 0.125, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = mat(`${box} void main(){ gl_FragColor = vec4((tap(-1.,0.) + tap(1.,0.) + tap(0.,-1.) + tap(0.,1.)) / 6.0 + (tap(-.7,-.7) + tap(.7,-.7) + tap(-.7,.7) + tap(.7,.7)) / 12.0, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.final = mat(`uniform sampler2D t, glow; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(t, vUv).rgb + texture2D(glow, vUv).rgb * 0.42;
        vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.75;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      }`, { t: { value: null }, glow: { value: null } }, { toneMapped: true });
    const opt = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.mips = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, opt));
    this.size = new THREE.Vector2();
  }
  // half-float targets are optional in WebGL 2
  static supported(renderer) { return renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')); }
  pass(mat, from, to) {
    this.quad.material = mat; mat.uniforms.t.value = from.texture;
    if (mat.uniforms.px) mat.uniforms.px.value.set(1 / from.width, 1 / from.height);
    this.r.setRenderTarget(to); this.r.render(this.scene, this.cam);
  }
  render(scene, camera) {
    const r = this.r, s = r.getDrawingBufferSize(this.size);
    if (this.main.width !== s.x || this.main.height !== s.y) {
      this.main.setSize(s.x, s.y);
      this.mips.forEach((m, i) => m.setSize(Math.max(2, s.x >> (i + 2)), Math.max(2, s.y >> (i + 2))));
    }
    r.setRenderTarget(this.main); r.render(scene, camera);
    this.pass(this.bright, this.main, this.mips[0]);
    for (let i = 1; i < this.mips.length; i++) this.pass(this.down, this.mips[i - 1], this.mips[i]);
    r.autoClear = false;
    for (let i = this.mips.length - 1; i > 0; i--) this.pass(this.up, this.mips[i], this.mips[i - 1]);
    r.autoClear = true;
    this.final.uniforms.glow.value = this.mips[0].texture;
    this.pass(this.final, this.main, null);
  }
}

// ===================================================================
// Quality: AUTO starts from what the device looks like and steps down while frames are slow
// ===================================================================
const TIERS = [
  { ratio: 1, bloom: false, shadow: 1024 },
  { ratio: 1.3, bloom: false, shadow: 1024 },
  { ratio: 1.5, bloom: true, shadow: 1024 },
  { ratio: 2, bloom: true, shadow: 2048 },
];
class Quality {
  constructor(apply) {
    this.apply = apply; this.mode = 'auto'; this.tier = -1;
    try { const v = localStorage.getItem('ironball.gfx'); if (['auto', 'high', 'low'].includes(v)) this.mode = v; } catch (e) { /* storage unavailable */ }
    this.reset();
  }
  get start() { return window.matchMedia('(pointer: coarse)').matches ? 2 : 3; }
  set(t) { if (t !== this.tier) { this.tier = t; this.apply(TIERS[t]); } }
  reset() { this.n = -20; this.sum = 0; this.first = 0; this.locked = false; this.set(this.mode === 'low' ? 0 : this.mode === 'high' ? 3 : this.start); }
  setMode(m) { this.mode = m; try { localStorage.setItem('ironball.gfx', m); } catch (e) { /* storage unavailable */ } this.reset(); }
  // feed every frame's real length in seconds
  frame(dt) {
    if (this.mode !== 'auto' || this.locked || dt > 0.25) return;    // a long gap is a tab switch, not a slow frame
    if (this.n++ < 0) return;                                         // let shaders compile and the picture settle
    this.sum += dt; if (this.n < 50) return;
    const avg = this.sum / this.n; this.n = -20; this.sum = 0;
    if (avg < 1 / 46) return;
    if (!this.first) this.first = avg;
    if (this.tier > 0) this.set(this.tier - 1);
    // the lowest setting is no faster: the screen itself is capped (battery saver), so give the looks back
    else { if (avg > this.first * 0.9) this.set(this.start); this.locked = true; }
  }
}

return { floorRelief, floorColour, wallMaps, adBoards, numberAtlas, splatAtlas, fireTexture, fanSprite, ballGlowMap, irisMap, merge, armour, chunk, boxUV, environment, Bloom, Quality };
})();
