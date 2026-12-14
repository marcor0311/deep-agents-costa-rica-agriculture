// ---------- world geometry ----------
const TW = 32,
  TH = 16,
  U0 = -16,
  U1 = 46,
  V0 = -16,
  V1 = 33;
const OX = (V1 - U0) * TW + 16,
  OY = -(U0 + V0) * TH + 200;
const W = (U1 - V0 - (U0 - V1)) * TW + 32,
  H = (U1 + V1 - (U0 + V0)) * TH + 250;
const P = (u, v, h = 0) => [Math.round(OX + (u - v) * TW), Math.round(OY + (u + v) * TH - h)];
const buf = new Uint32Array(W * H);
const C = (h) => {
  const n = parseInt(h.slice(1), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
const CS = (a) => a.map(C);
const OL = C("#2a1a12");
// ---------- noise ----------
const h2 = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vn = (x, y) => {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi,
    sx = xf * xf * (3 - 2 * xf),
    sy = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi),
    b = h2(xi + 1, yi),
    c = h2(xi, yi + 1),
    d = h2(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x, y) => B4[((y & 3) << 2) | (x & 3)] / 16 - 0.47;
const tone = (pal, l, x, y) =>
  pal[Math.max(0, Math.min(pal.length - 1, Math.floor(l * pal.length + dith(x, y) * 0.23)))];
let rs = 1;
const rnd = () => {
  rs |= 0;
  rs = (rs + 0x6d2b79f5) | 0;
  let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// ---------- raster primitives ----------
const px = (x, y, c) => {
  if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c;
};
const mul = (x, y, f) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x,
    c = buf[i];
  buf[i] =
    (0xff000000 | ((((c >> 16) & 255) * f) << 16) | ((((c >> 8) & 255) * f) << 8) | ((c & 255) * f)) >>> 0;
};
function fillPoly(pts, c, fn) {
  let y0 = 1e9,
    y1 = -1e9;
  for (const p of pts) {
    if (p[1] < y0) y0 = p[1];
    if (p[1] > y1) y1 = p[1];
  }
  y0 = Math.max(0, Math.floor(y0));
  y1 = Math.min(H - 1, Math.ceil(y1));
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5,
      xs = [];
    for (let i = 0, n = pts.length; i < n; i++) {
      const a = pts[i],
        b = pts[(i + 1) % n];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc))
        xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.round(xs[k])),
        xb = Math.min(W, Math.round(xs[k + 1]));
      for (let x = xa; x < xb; x++) {
        if (fn) fn(x, y);
        else buf[y * W + x] = c;
      }
    }
  }
}
function line(a, b, c, fn) {
  let [x0, y0] = a,
    [x1, y1] = b;
  const dx = Math.abs(x1 - x0),
    dy = -Math.abs(y1 - y0),
    sx = x0 < x1 ? 1 : -1,
    sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    fn ? fn(x0, y0) : px(x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) {
      e += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      e += dx;
      y0 += sy;
    }
  }
}
const stroke = (pts, c) => {
  for (let i = 0; i < pts.length; i++) line(pts[i], pts[(i + 1) % pts.length], c);
};
const poly = (pts, c, o = OL) => {
  fillPoly(pts, c);
  if (o) stroke(pts, o);
};
const box = (u0, v0, u1, v1, h0, h1, cl, cr, ct) => {
  poly([P(u0, v1, h0), P(u1, v1, h0), P(u1, v1, h1), P(u0, v1, h1)], C(cl));
  poly([P(u1, v1, h0), P(u1, v0, h0), P(u1, v0, h1), P(u1, v1, h1)], C(cr));
  if (ct) poly([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)], C(ct));
};
