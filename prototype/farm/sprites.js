// ---------- sprites ----------
class Spr {
  constructor(w, h, ax, ay) {
    this.w = w;
    this.h = h;
    this.ax = ax;
    this.ay = ay;
    this.d = new Uint32Array(w * h);
  }
  p(x, y, c) {
    x = Math.round(x) + this.ax;
    y = Math.round(y) + this.ay;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  g(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
  }
  outline(c) {
    const o = this.d.slice();
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!this.g(x, y) && (this.g(x - 1, y) || this.g(x + 1, y) || this.g(x, y - 1) || this.g(x, y + 1)))
          o[y * this.w + x] = c;
    this.d = o;
    return this;
  }
}
const stamp = (s, x, y) => {
  const bx = x - s.ax,
    by = y - s.ay;
  for (let j = 0; j < s.h; j++)
    for (let i = 0; i < s.w; i++) {
      const c = s.d[j * s.w + i];
      if (c) px(bx + i, by + j, c);
    }
};
const sline = (s, x0, y0, x1, y1, c, w = 0) => {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = x0 + (x1 - x0) * t,
      y = y0 + (y1 - y0) * t;
    for (let a = -w; a <= w; a++)
      for (let b = -w; b <= w; b++) s.p(x + a, y + b, typeof c === "function" ? c(t, a, b) : c);
  }
};
function canopy(s, blobs, pal, hi) {
  for (const [cx, cy, r] of blobs) {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const dx = x - cx,
          dy = y - cy,
          d = Math.hypot(dx, dy),
          ang = Math.atan2(dy, dx),
          re = r + (h2(Math.floor(ang * 3 + cx * 7), Math.floor(cy)) - 0.5) * 2.2;
        if (d > re) continue;
        let l = 0.58 - ((dx * 0.55 + dy * 0.8) / r) * 0.42 + (h2(x * 3 + cx, y * 5 + cy) - 0.5) * 0.28;
        if (d > re - 1.4 && dx * 0.6 + dy > 0) l -= 0.38;
        s.p(x, y, tone(pal, l, x, y));
      }
  }
  if (hi)
    for (const [cx, cy, r] of blobs) {
      for (let k = 0; k < r * 0.8; k++) {
        const x = cx - r * 0.45 + (rnd() - 0.5) * r * 0.7,
          y = cy - r * 0.45 + (rnd() - 0.5) * r * 0.6;
        s.p(x, y, hi);
      }
    }
}
function trunk(s, x0, top, w, pal) {
  for (let y = 0; y >= top; y--)
    for (let x = -w; x <= w; x++) {
      const l = 0.75 - ((x + w) / (2 * w + 1)) * 0.6 + (h2(x, y * 3) - 0.5) * 0.3;
      s.p(x0 + x, y, tone(pal, l, x, y));
    }
}
const BARK = CS(["#3e2616", "#5a3a22", "#7a5230", "#946a40"]);
const LEAF = CS(["#163834", "#21543d", "#347341", "#60963e", "#a1bb48"]);
const LEAF2 = CS(["#1c3433", "#205345", "#337751", "#62994a"]);
const LEAF3 = CS(["#26401c", "#365a24", "#4c762e", "#6c9440", "#90b452"]);
function mkTree(type, seed) {
  rs = seed;
  let s;
  if (type === 0) {
    s = new Spr(50, 60, 25, 57);
    trunk(s, 0, -18, 1, BARK);
    sline(s, 0, -12, -6, -19, BARK[1]);
    sline(s, 0, -13, 7, -20, BARK[1]);
    const b = [];
    for (let i = 0; i < 9; i++) b.push([(rnd() - 0.5) * 24, -24 - rnd() * 16, 6 + rnd() * 4.5]);
    b.sort((a, c) => c[1] - a[1]);
    canopy(s, b, LEAF, C("#9cc45a"));
  } else if (type === 1) {
    s = new Spr(70, 84, 35, 81);
    trunk(s, 0, -42, 2, BARK);
    for (let i = 0; i < 3; i++)
      sline(s, 0, -30 - i * 5, (i % 2 ? 1 : -1) * (10 + i * 4), -46 - i * 3, BARK[1]);
    s.p(-3, 0, BARK[0]);
    s.p(4, 0, BARK[0]);
    sline(s, -2, -1, -6, 1, BARK[1]);
    sline(s, 2, -1, 7, 1, BARK[1]);
    const b = [];
    for (let i = 0; i < 9; i++) b.push([(rnd() - 0.5) * 50, -50 - rnd() * 12, 6 + rnd() * 5]);
    b.sort((a, c) => c[1] - a[1]);
    canopy(s, b, LEAF3, C("#a8c862"));
  } else {
    s = new Spr(40, 46, 20, 43);
    trunk(s, 0, -12, 1, BARK);
    const b = [];
    for (let i = 0; i < 7; i++) b.push([(rnd() - 0.5) * 16, -17 - rnd() * 12, 5 + rnd() * 3.5]);
    b.sort((a, c) => c[1] - a[1]);
    canopy(s, b, LEAF2, C("#6a9a54"));
  }
  return s.outline(C("#14240f"));
}
function mkPalm(seed) {
  rs = seed;
  const s = new Spr(98, 120, 49, 116),
    lean = (rnd() - 0.5) * 23,
    height = 62 + rnd() * 19;
  for (let i = 0; i <= height; i++) {
    const x = lean * (i / height) ** 2,
      w = i < 7 ? 3 : 2;
    for (let d = -w; d <= w; d++)
      s.p(x + d, -i, C(i % 6 === 0 ? "#694233" : d < 0 ? "#d9a65c" : d === 0 ? "#b57040" : "#814632"));
  }
  const greens = CS(["#103d36", "#20583c", "#44813e", "#87ab39", "#c2ca48"]);
  for (const side of [-1, 1])
    for (const [width, rise, drop, shade] of [
      [12, 34, -15, 3],
      [29, 32, -4, 4],
      [36, 18, 9, 3],
      [28, 10, 24, 2],
      [15, 13, 29, 3],
    ]) {
      const w = width + rnd() * 4;
      for (let i = 0; i <= w; i += 0.5) {
        const t = i / w,
          x = lean + side * i,
          y = -height + drop * t - 4 * rise * t * (1 - t) * 0.64;
        const r = 6 * Math.sin(t * 3.14);
        for (let j = 0; j < r; j++) {
          if (j > r * 0.45 && Math.floor(i) % 4 === 0) continue;
          s.p(x + side * j * 0.42, y + j, greens[j > r * 0.68 ? shade - 2 : shade - 1]);
        }
        s.p(x, y, greens[shade]);
      }
    }
  for (const [x, y] of [
    [-3, 3],
    [2, 2],
    [0, 6],
  ]) {
    sline(s, lean + x, -height + y, lean + x + 1, -height + y + 1, C("#87422c"), 2);
    s.p(lean + x - 1, -height + y - 1, C("#ffb849"));
  }
  return s.outline(C("#22312a"));
}
const PINE = CS(["#24504a", "#367461", "#639774", "#a6c889"]);
function mkPine(seed, fruit) {
  rs = seed;
  const s = new Spr(26, 27, 13, 24);
  for (let k = 0; k < 16; k++) {
    const a = -Math.PI * (0.04 + (k / 15) * 0.92) + (rnd() - 0.5) * 0.2,
      L = 7 + rnd() * 5,
      lit = 0.7 + Math.cos(a) * -0.3;
    for (let i = 1; i <= L; i++) {
      const x = Math.cos(a) * i,
        y = -1 + Math.sin(a) * i * 0.8 + (i / L) * (i / L) * 2;
      s.p(x, y, i > L - 1 && rnd() < 0.4 ? C("#b89a5a") : tone(PINE, lit - (i / L) * 0.15, i, k));
    }
  }
  if (fruit) {
    for (let y = -13; y <= -5; y++)
      for (let x = -3; x <= 3; x++) {
        const e = (x * x) / 11 + (y + 9) ** 2 / 19;
        if (e > 1) continue;
        const d = (x + y) & 1 ? C("#d87818") : C("#ffcf41");
        s.p(x, y, x < -1 && y < -8 ? C("#f0cc6a") : x > 1 ? C("#a86a22") : d);
      }
    for (const [x, y] of [
      [0, -11],
      [0, -12],
      [-1, -11],
      [1, -11],
      [-2, -12],
      [2, -12],
      [0, -13],
      [1, -14],
    ])
      s.p(x, y - 3, tone(PINE, 0.88, x, y));
  }
  return s.outline(C("#22301c"));
}
function mkBan(seed, fruit = true) {
  rs = seed;
  const s = new Spr(60, 54, 30, 51),
    ST = CS(["#4e5a28", "#6a7a34", "#8a9a48", "#a8b460"]);
  for (let y = 0; y >= -19; y--)
    for (let x = -1; x <= 1; x++) s.p(x, y, tone(ST, 0.7 - x * 0.25 + (h2(x, y) - 0.5) * 0.3, x, y));
  sline(s, -1, -6, -4, -2, C("#9a7a3a"));
  sline(s, -1, -9, -5, -4, C("#8a6a30"));
  const LV = CS(["#125443", "#287642", "#519637", "#81b334", "#c6d44a"]);
  const angs = [-3.0, -2.55, -2.1, -1.6, -1.15, -0.65, -0.2];
  for (const a0 of angs) {
    const a = a0 + (rnd() - 0.5) * 0.2,
      L = 13 + rnd() * 10,
      bx = 0,
      by = -19;
    for (let i = 0; i <= L; i += 0.5) {
      const t = i / L,
        x = bx + Math.cos(a) * i,
        y = by + Math.sin(a) * i * 0.75 + t * t * (5 + Math.abs(Math.cos(a)) * 8),
        w = 5.8 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.5,
        nx = -Math.sin(a),
        ny = Math.cos(a);
      for (let k = -w; k <= w; k += 0.5) {
        if (Math.abs(k) > w - 1 && h2(Math.floor(i * 2), Math.floor(k + 9) + Math.floor(a * 10)) < 0.18)
          continue;
        const l = (k < 0 ? 0.78 : 0.42) - (Math.abs(k) / w) * 0.15 + (Math.cos(a) < 0 ? 0.05 : -0.05);
        s.p(
          x + nx * k,
          y + ny * k * 0.7,
          Math.abs(k) < 0.5 ? C("#b8d886") : tone(LV, l, Math.round(x + nx * k), Math.round(y + ny * k)),
        );
      }
    }
  }
  if (!fruit) return s.outline(C("#1a2e14"));
  for (let r = 0; r < 4; r++) {
    const w = 4 - Math.floor(r / 2);
    for (let c = 0; c < w; c++) {
      s.p(1 + c, -16 + r * 2, C(c === 0 ? "#ffe176" : "#eac94c"));
      s.p(1 + c, -15 + r * 2, C(c === w - 1 ? "#6a7a2a" : "#8a9a3a"));
    }
  }
  s.p(3, -9, C("#7a2a4a"));
  s.p(3, -8, C("#5a1a34"));
  s.p(4, -9, C("#7a2a4a"));
  sline(s, 3, -18, 3, -10, C("#6a7a34"));
  return s.outline(C("#1a2e14"));
}
function mkCac(seed, fruit = true) {
  rs = seed;
  const s = new Spr(40, 44, 20, 41);
  trunk(s, 0, -13, 1, BARK);
  sline(s, 0, -11, -7, -19, BARK[1]);
  sline(s, 0, -12, 7, -20, BARK[1]);
  sline(s, 0, -12, 0, -22, BARK[2]);
  const b = [];
  for (let i = 0; i < 6; i++) b.push([(rnd() - 0.5) * 18, -22 - rnd() * 9, 5 + rnd() * 3]);
  b.sort((a, c) => c[1] - a[1]);
  canopy(s, b, LEAF2, C("#6a9a54"));
  for (let k = 0; k < 4; k++) {
    const x = rnd() * 8 - 4,
      y = -18 - rnd() * 10;
    s.p(x, y, C("#b05a3a"));
    s.p(x + 1, y, C("#c8704a"));
  }
  if (!fruit) return s.outline(C("#16260f"));
  const PC = [
    ["#e0b040", "#f0d070", "#b88a2a"],
    ["#d07a2a", "#e89a48", "#a85a1e"],
    ["#a83a2a", "#c85a40", "#7a2a1e"],
  ];
  for (let k = 0; k < 3; k++) {
    const pc = PC[Math.floor(rnd() * 3)],
      x = [-4, 3, -2][k] + Math.round(rnd()),
      y = [-8, -11, -16][k] + Math.round(rnd() * 2);
    for (let j = 0; j < 7; j++)
      for (let i = -2; i <= 2; i++)
        if ((i * i) / 5 + (j - 3) ** 2 / 10 <= 1)
          s.p(x + i, y + j, C(i < 0 ? pc[1] : i > 0 ? pc[2] : pc[0]));
  }
  return s.outline(C("#16260f"));
}
function mkBush(seed) {
  rs = seed;
  const s = new Spr(24, 18, 12, 16);
  const b = [];
  for (let i = 0; i < 4; i++) b.push([(rnd() - 0.5) * 10, -4 - rnd() * 4, 3 + rnd() * 2.5]);
  b.sort((a, c) => c[1] - a[1]);
  canopy(s, b, CS(["#3a4f22", "#4f6a2c", "#6a8a38", "#8aa84a"]), C("#b0c868"));
  if (rnd() < 0.35)
    for (let k = 0; k < 4; k++)
      s.p((rnd() - 0.5) * 10, -5 - rnd() * 5, C(rnd() < 0.5 ? "#e04a3a" : "#f0c040"));
  return s.outline(C("#1e2a12"));
}
function mkGrass(seed) {
  rs = seed;
  const s = new Spr(14, 14, 7, 12),
    G = CS(["#6a7a30", "#8a9a3a", "#a8b04a", "#d0c070"]);
  for (let k = 0; k < 9; k++) {
    const x = (rnd() - 0.5) * 10,
      h = 3 + rnd() * 7,
      lean = (rnd() - 0.5) * 3;
    for (let i = 0; i < h; i++) s.p(x + (lean * i) / h, -i, tone(G, 0.3 + (i / h) * 0.7, k, i));
  }
  return s;
}
function mkFern(seed) {
  rs = seed;
  const s = new Spr(26, 16, 13, 14),
    F = CS(["#1e3a1a", "#2e5426", "#447432", "#5f9440"]);
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI * (0.05 + (k / 6) * 0.9),
      L = 7 + rnd() * 4;
    for (let i = 0; i <= L; i++) {
      const x = Math.cos(a) * i,
        y = Math.sin(a) * i * 0.6 + (i / L) ** 2 * 4;
      s.p(x, y, tone(F, 0.8 - (i / L) * 0.4, i, k));
      if (i % 2) s.p(x, y + 1, tone(F, 0.3, i, k));
    }
  }
  return s.outline(C("#12200e"));
}
function mkRock(seed) {
  rs = seed;
  const s = new Spr(16, 12, 8, 10);
  canopy(
    s,
    [
      [0, -3, 4 + rnd() * 2],
      [(rnd() - 0.5) * 5, -2, 3],
    ],
    CS(["#4a4a44", "#6a6a60", "#8a8a7c", "#acac9a"]),
  );
  return s.outline(C("#26261f"));
}
function mkReed(seed) {
  rs = seed;
  const s = new Spr(10, 18, 5, 16);
  for (let k = 0; k < 5; k++) {
    const x = k * 2 - 4,
      h = 8 + rnd() * 7;
    for (let i = 0; i < h; i++) s.p(x, -i, C(i > h - 3 ? "#6a4020" : i % 3 ? "#7aa040" : "#5a8030"));
  }
  return s;
}
function mkStump() {
  const s = new Spr(10, 8, 5, 6);
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 0; y++) s.p(x, y, tone(BARK, 0.7 - ((x + 3) / 7) * 0.5, x, y));
  for (let x = -2; x <= 2; x++) s.p(x, -4, C("#c8a070"));
  return s.outline(OL);
}
function grid(rows, map) {
  const h = rows.length,
    w = Math.max(...rows.map((r) => r.length)),
    s = new Spr(w, h, w >> 1, h - 1);
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (map[ch]) s.d[y * w + x] = C(map[ch]);
    }),
  );
  return s;
}
// Three-quarter silhouettes. The hat and shoulder line face the path.
function person({ shirt, shade, hat, skin, scarf, elder = false }) {
  const s = new Spr(33, 38, 16, 35);
  const dot = (x, y, w, h, c) => {
    for (let j = -h; j <= h; j++)
      for (let i = -w; i <= w; i++) if ((i * i) / w / w + (j * j) / h / h <= 1.12) s.p(x + i, y + j, C(c));
  };
  const bar = (x, y, X, Y, c, w = 0) => sline(s, x, y, X, Y, C(c), w);
  const dark = "#342232";
  for (const a of [-3, 3]) {
    const b = a > 0 ? 0 : -1;
    bar(a, -10, a, b - 2, "#273043", 2);
    dot(a + 1, b - 1, 3, 1, dark);
  }
  dot(0, -12, 5, 6, shade);
  dot(-1, -13, 4, 5, shirt);
  bar(-4, -8, 4, -8, "#643330");
  for (const a of [-1, 1]) {
    dot(a * 5, -14, 2, 3, a < 0 ? shirt : shade);
    bar(a * 5, -12, a * 6, -9, skin, 1);
    dot(a * 6, -9, 1, 1, "#c77d4c");
  }
  dot(0, -22, 6, 5, dark);
  dot(1, -21, 5, 4, skin);
  dot(-4, -21, 1, 1, "#c07b51");
  for (const a of [0, 4]) bar(a, -22, a, -21, "#221923");
  bar(2, -20, 3, -20, "#d78c56");
  if (elder) {
    bar(-3, -20, 0, -17, "#e9d7b9", 1);
    bar(0, -17, 4, -18, "#f5edcc", 1);
    bar(1, -19, 4, -19, "#ffe6be");
    s.p(2, -18, C(dark));
  } else bar(1, -18, 3, -18, dark);
  dot(0, -26, 9, 2, "#a7582e");
  dot(-1, -27, 8, 2, hat);
  dot(-1, -29, 5, 4, hat);
  bar(-5, -28, 4, -28, scarf, 1);
  bar(-7, -26, 8, -26, hat);
  return s.outline(C("#271b29"));
}
const SPR = {
  tree: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => mkTree(i % 3, 100 + i)),
  palm: [1, 2, 3].map((i) => mkPalm(200 + i)),
  pin: [1, 2, 3, 4, 5, 6].map((i) => mkPine(300 + i, true)),
  ban: [1, 2, 3].map((i) => mkBan(400 + i)),
  cac: [1, 2, 3].map((i) => mkCac(500 + i)),
  // The same plants once harvested: identical leaves, no fruit.
  pinBare: [1, 2, 3, 4, 5, 6].map((i) => mkPine(300 + i, false)),
  banBare: [1, 2, 3].map((i) => mkBan(400 + i, false)),
  cacBare: [1, 2, 3].map((i) => mkCac(500 + i, false)),
  bush: [1, 2, 3, 4].map((i) => mkBush(600 + i)),
  grass: [1, 2, 3].map((i) => mkGrass(700 + i)),
  fern: [1, 2].map((i) => mkFern(800 + i)),
  rock: [1, 2].map((i) => mkRock(900 + i)),
  reed: [1, 2].map((i) => mkReed(950 + i)),
  stump: [mkStump()],
  winston: [
    person({
      shirt: "#fff3d5",
      shade: "#bfac8d",
      hat: "#ffdf84",
      scarf: "#a2322e",
      skin: "#79402d",
      elder: true,
    }),
  ],
  w1: [
    person({
      shirt: "#ef6841",
      shade: "#a33231",
      hat: "#f7ca6e",
      scarf: "#ffe48c",
      skin: "#905238",
    }),
  ],
  w2: [person({ shirt: "#43afbf", shade: "#337890", hat: "#eae5c1", scarf: "#31687a", skin: "#a96840" })],
  w3: [
    person({
      shirt: "#efb13a",
      shade: "#b65c24",
      hat: "#347665",
      scarf: "#f9d787",
      skin: "#80422b",
    }),
  ],
  w4: [person({ shirt: "#ffce51", shade: "#c27629", hat: "#e75d31", scarf: "#2f5353", skin: "#895133" })],
  hen: [
    grid(
      [
        "........rr..",
        ".......rwrk.",
        "kk....kwwkk.",
        "kwkk..kwwwyy",
        ".kwwkkwwwk..",
        ".kwwwwwwWk..",
        "..kwwwWWk...",
        "...kkkkk....",
        "....y.y.....",
        "....yyyy....",
      ],
      {
        k: "#2a1a12",
        w: "#f4eee0",
        W: "#c8bea8",
        r: "#c0382a",
        y: "#e0a030",
      },
    ),
    grid(
      [
        ".......rr.",
        "kk....kbbk",
        "kbkk.kbkk.",
        "kbbbkbbbby",
        ".kbbbbbBk.",
        "..kbbbBk..",
        "...kkkk...",
        "...y..y...",
      ],
      {
        k: "#2a1a12",
        b: "#a0522d",
        B: "#7a3a1e",
        r: "#c0382a",
        y: "#e0a030",
      },
    ),
  ],
  dog: [
    grid(
      [
        "............kk..k..",
        "...........kddkkdk.",
        "k..........kDdddk..",
        "kk.........kDdkddkk",
        "kdk.......kdddddwek",
        ".kDkkkkkkkddwwwwkk.",
        "..kdddddddddwrkk...",
        "..kddDdddddwwk.....",
        "..kddDDDDDwwwk.....",
        "..kdkkkwwkkddk.....",
        "..kdkkdk..kdkkk....",
        "..kwwkkk..kwwwk....",
        "..kkkk....kkkkk....",
      ],
      { k: "#2a1a12", w: "#fff2ce", r: "#d34b36", d: "#d88e42", D: "#a07a40", e: "#2a1a12" },
    ),
  ],
};
const pick = (k, i) => SPR[k][Math.abs(i) % SPR[k].length];
const ANI = {
  toucan: grid(
    [
      "...kkkk......",
      "..kbbbbk.....",
      "..kbwbbkkkkk.",
      "..kyyyooooogk",
      "..kyyykkkkkk.",
      "..kbybbk.....",
      "..kbbbbk.....",
      "...kbbk......",
      "..ktttttttt..",
      "..........t..",
    ],
    { k: "#1a1210", b: "#22201e", w: "#e8e8e0", y: "#f0d040", o: "#e8702a", g: "#5a9a3a", t: "#6a4a2a" },
  ),
  monkey: grid(
    [
      "..kkk...",
      ".kbbbk..",
      ".kbfbk..",
      "..kbk...",
      ".kbbbk..",
      "kbbbbbk.",
      "kbbbbbkk",
      ".kbkbk.k",
      "........k",
      "tttttttt",
    ],
    { k: "#120c0a", b: "#2a201a", f: "#5a3a2a", t: "#6a4a2a" },
  ),
  coati: grid(
    [
      "kk..........",
      "tk......kk..",
      "kt.....kddk.",
      ".tk..kkdddDe",
      "..kkddddddk.",
      "..kdddddddk.",
      "...kdk..kdk.",
      "...kk...kk..",
    ],
    { k: "#2a1a12", t: "#c89a62", d: "#9a6a3a", D: "#c8a070", e: "#1a1210" },
  ),
  iguana: grid(["..........kk..", "kk......kkggk.", "..kkk.kkggggek", "....kkgggggk..", "......kgkkgk.."], {
    k: "#1e2a12",
    g: "#6a9a3a",
    e: "#1a1210",
  }),
  heron: grid(
    [
      "....kk..",
      "...kwwk.",
      "...kwwyy",
      "....kwk.",
      "....kwk.",
      "...kwwk.",
      "..kwwwwk",
      "..kwwwk.",
      "...kwk..",
      "....k...",
      "....k...",
      "...kk...",
    ],
    { k: "#3a3a3a", w: "#f4f4ee", y: "#e0b030" },
  ),
  frog: grid([".r.r.", "kgggk", "gGgGg", ".g.g."], {
    k: "#1a2a10",
    g: "#4ab83a",
    G: "#2a7a2a",
    r: "#e02a2a",
  }),
  morpho: grid(["bb.bb", "bBkBb", ".b.b."], { b: "#2a8ae8", B: "#5ab8ff", k: "#1a1210" }),
  macaw: grid(
    [
      "..kkk...",
      ".krrrk..",
      ".krwyk..",
      "..krrk..",
      "..kryk..",
      "..kbbk..",
      "...kbk..",
      "...kk...",
      "..tttt..",
    ],
    { k: "#1a1210", r: "#d8302a", w: "#f4f4ee", y: "#f0c030", b: "#2a6ad8", t: "#6a4a2a" },
  ),
  cow: grid(
    [
      "..h....h...............",
      ".khkkkkhk..kkkkkkkk....",
      "kkwwwwwwkkkwbbwwwwbkk..",
      ".kwwwwwwkwbbbbwwwbbbk..",
      ".kwkwwkwkwbbwwwwwwbbkk.",
      ".kwwwwwwkwwwwwwwwwwwkk.",
      "..kppppkwwwwbbbwwwwwk.k",
      "..kpkpPkwwwbbbbbwwwWk.k",
      "...kkkkWWwwwwwwwwWWk..b",
      ".....kwkwkkkkppkkwWk..b",
      ".....kwkwk..kkk.kkwk...",
      ".....kwkkk......kkwk...",
      ".....kkk........kkkk...",
    ],
    { k: "#332532", w: "#ffefc5", W: "#ae8060", b: "#55373a", h: "#c99958", p: "#f2a486", P: "#b96352" },
  ),
  horse: grid(
    [
      "..k.k.................",
      "..kbkkkk..............",
      ".kbdbbbbk.............",
      ".kdkddbbk.............",
      "kddddddbbkkkkkkkkkk...",
      "kwwkddddddddddddddbkk.",
      "kkk.kdddddddddddddbkkk",
      "....kdddddddddddddbkkk",
      "....kbddddddddddbbbk.k",
      "....kbbbbbbbbbbbbbk..k",
      "....kdkbk....kbkkdk..k",
      "....kdkkbk....kbkdk...",
      "....kwkkwk....kwkwk...",
      "....kkk.kk....kk.kk...",
    ],
    { k: "#35232b", d: "#b46339", w: "#fff0bb", b: "#633837" },
  ),
};
