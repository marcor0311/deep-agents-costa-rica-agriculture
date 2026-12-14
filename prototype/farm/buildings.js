// Screen-space pixel shapes anchored to the isometric ground plane.
function atelier(origin) {
  const at = (x, y) => [Math.round(origin[0] + x), Math.round(origin[1] + y)];
  const ink = "#30202a";
  function shape(c, points, edge = ink) {
    poly(
      points.map(([x, y]) => at(x, y)),
      C(c),
      edge ? C(edge) : 0,
    );
  }
  function pen(c, x, y, X, Y) {
    line(at(x, y), at(X, Y), C(c));
  }
  function oval(c, x, y, w, h) {
    for (let j = -h; j <= h; j++) {
      const d = Math.round(w * Math.sqrt(1 - (j * j) / (h * h)));
      pen(c, x - d, y + j, x + d, y + j);
    }
  }
  return { shape, pen, oval, ink };
}
function house() {
  const [x, y] = P(0.8, 10);
  const { shape, pen, oval, ink } = atelier([x, y - 70]);
  const cream = "#fff0be",
    honey = "#d69f68",
    wood = "#824436";
  // A raised gallery with an open staircase.
  for (const [a, b] of [
    [3, 0],
    [38, 18],
    [70, 34],
    [104, 52],
    [143, 33],
    [180, 14],
  ]) {
    shape(wood, [
      [a, b + 42],
      [a + 6, b + 45],
      [a + 6, b + 71],
      [a, b + 68],
    ]);
    pen(honey, a + 1, b + 45, a + 1, b + 67);
  }
  shape("#633731", [
    [0, 43],
    [107, 96],
    [185, 57],
    [185, 64],
    [107, 103],
    [0, 50],
  ]);
  shape("#d59057", [
    [0, 43],
    [107, 96],
    [185, 57],
    [78, 4],
  ]);
  for (let i = 5; i < 107; i += 9) pen("#ac7046", i, 43 + i / 2, i + 78, 4 + i / 2);
  // Painted clapboard, deep recesses and louvred shutters.
  shape("#43afa0", [
    [24, 31],
    [118, 78],
    [118, 18],
    [24, -13],
  ]);
  shape("#287776", [
    [118, 78],
    [178, 48],
    [178, 2],
    [118, 18],
  ]);
  for (let i = 0; i < 44; i += 7) {
    pen("#297571", 24, 31 - i, 118, 78 - i);
    pen("#185655", 118, 78 - i, 178, 48 - i);
    pen("#78cba9", 24, 30 - i, 118, 77 - i);
  }
  function opening(a, b, dir, door = false) {
    const face = (l, t, r, d, c) =>
      shape(c, [
        [a + l, b + t + (dir * l) / 2],
        [a + r, b + t + (dir * r) / 2],
        [a + r, b + d + (dir * r) / 2],
        [a + l, b + d + (dir * l) / 2],
      ]);
    face(-2, -2, 18, door ? 31 : 22, cream);
    face(0, 0, 16, door ? 30 : 20, "#203741");
    if (door) {
      face(1, 14, 15, 29, wood);
      oval("#ffcc55", a + 12, b + 24, 1, 1);
    } else {
      for (const u of [-9, 19]) {
        face(u, 0, u + 6, 20, "#ac493d");
      }
    }
    pen(cream, a + 8, b + 4 * dir, a + 8, b + 4 * dir + (door ? 13 : 20));
    pen(cream, a, b + 9, a + 16, b + 9 + dir * 8);
  }
  opening(35, 12, 1);
  opening(65, 21, 1, true);
  opening(140, 35, -1);
  for (let i = 0; i < 5; i++) {
    let a = 42 - 5 * i,
      b = 64 + 6 * i;
    shape(wood, [
      [a, b],
      [a + 23, b + 11],
      [a + 23, b + 16],
      [a, b + 5],
    ]);
    shape("#edb76d", [
      [a, b],
      [a + 23, b + 11],
      [a + 28, b + 9],
      [a + 5, b - 2],
    ]);
  }
  function rail(a, b, len, dir) {
    for (let j = 1; j < len; j += 7) {
      let v = b + (j * dir) / 2;
      pen(wood, a + j + 1, v - 14, a + j + 1, v);
      pen(cream, a + j, v - 14, a + j, v);
    }
    for (const h of [0, 14]) {
      pen(ink, a, b - h + 1, a + len, b + (len * dir) / 2 - h + 1);
      pen(cream, a, b - h, a + len, b + (len * dir) / 2 - h);
    }
  }
  rail(1, 43, 39, 1);
  rail(70, 78, 36, 1);
  rail(107, 96, 76, -1);
  for (const [a, b] of [
    [2, 1],
    [40, 20],
    [69, 34],
    [106, 53],
    [182, 15],
  ]) {
    for (let i = -2; i <= 2; i++) pen([ink, cream, cream, honey, ink][i + 2], a + i, b - 11, a + i, b + 43);
    for (const d of [-1, 1])
      if (a + d * 10 > 0 && a + d * 10 < 182) pen(cream, a, b + 6, a + d * 10, b - 5);
  }
  roof([x, y - 81]);
}
function roof(origin) {
  const { shape, pen, ink } = atelier(origin);
  // Hipped zinc roof. Parallel standing seams follow each plane.
  shape("#683646", [
    [-8, 0],
    [106, 57],
    [195, 12],
    [195, 18],
    [106, 63],
    [-8, 6],
  ]);
  shape("#863a40", [
    [-8, 0],
    [81, -45],
    [103, -48],
    [128, -36],
    [195, 12],
    [106, 57],
  ]);
  shape("#c7533a", [
    [-8, 0],
    [106, 57],
    [128, -36],
    [103, -48],
  ]);
  shape("#923a39", [
    [106, 57],
    [195, 12],
    [128, -36],
  ]);
  // A seam is the segment where x + slope*y intersects each roof plane.
  function seams(points, slope, shadow, glint) {
    const keys = points.map(([x, y]) => x + slope * y);
    for (let k = Math.min(...keys) + 8; k < Math.max(...keys); k += 15) {
      const ends = [];
      points.forEach(([x, y], i) => {
        const j = (i + 1) % points.length;
        if (k < Math.min(keys[i], keys[j]) || k >= Math.max(keys[i], keys[j])) return;
        const t = (k - keys[i]) / (keys[j] - keys[i]);
        ends.push([x + t * (points[j][0] - x), y + t * (points[j][1] - y)]);
      });
      if (ends.length !== 2) continue;
      const [[a, b], [c, d]] = ends;
      pen(shadow, a, b, c, d);
      pen(glint, a + 1, b, c + 1, d);
    }
  }
  seams(
    [
      [-8, 0],
      [106, 57],
      [128, -36],
      [103, -48],
    ],
    0.7,
    "#ab4336",
    "#db6847",
  );
  seams(
    [
      [106, 57],
      [195, 12],
      [128, -36],
    ],
    -0.65,
    "#80343a",
    "#b3503e",
  );
  for (const [a, b, c, d] of [
    [-8, 0, 103, -48],
    [103, -48, 128, -36],
    [128, -36, 106, 57],
    [128, -36, 195, 12],
    [-8, 0, 106, 57],
    [106, 57, 195, 12],
  ]) {
    pen(ink, a, b, c, d);
    pen("#ffa765", a, b - 1, c, d - 1);
  }
}
function truck() {
  const [x, y] = P(1.85, 11.75);
  const { shape, pen, oval, ink } = atelier([x - 48, y - 42]);
  // Single-cab Hilux. Local axes run along the chassis, across it and up.
  const point = ([u, v, h]) => [u + v, 24 + (u - v) / 2 - h];
  const panel = (color, ...corners) => shape(color, corners.map(point));
  const trim = (color, a, b) => pen(color, ...point(a), ...point(b));
  const body = "#e2e3eb",
    light = "#fafbf8",
    dark = "#b2b5c6",
    chrome = "#c5d2c5";
  const axles = [19, 69];
  const ground = -10,
    radius = 9,
    hub = ground + radius;
  // Project vertical slices of a wheel in the same longitudinal plane as the door.
  function disc(u, v, r, color, floor = ground) {
    const width = Math.round(r * 0.75);
    for (let i = -width; i <= width; i++) {
      const dz = r * Math.sqrt(1 - (i / (width + 0.35)) ** 2);
      trim(color, [u + i, v, Math.max(floor, hub - dz)], [u + i, v, hub + dz]);
    }
  }
  function wheel(u, v) {
    for (let depth = 4; depth >= 0; depth--) disc(u, v + depth, radius, "#191923");
    if (v > 0) return;
    disc(u, v, radius, "#292933");
    disc(u, v, 5, "#bbc0ca");
    disc(u, v, 3.5, "#444958");
    disc(u, v, 1.8, chrome);
  }
  shape(
    "#886143",
    [
      [5, 2, ground],
      [5, 25, ground],
      [78, 25, ground],
      [78, 2, ground],
    ].map(point),
    null,
  );
  for (const u of axles) wheel(u, 23);
  // Recessed steel bed.
  panel(dark, [0, 0, 14], [0, 27, 14], [38, 27, 14], [38, 0, 14]);
  panel("#787d90", [4, 4, 14], [4, 24, 14], [36, 24, 14], [36, 4, 14]);
  panel("#abb0be", [4, 4, 14], [4, 24, 14], [12, 16, 14], [12, 4, 14]);
  panel("#969bad", [12, 4, 14], [12, 16, 14], [36, 16, 14], [36, 4, 14]);
  trim(light, [1, 27, 14], [37, 27, 14]);
  panel(body, [0, 0, 0], [0, 0, 14], [38, 0, 14], [38, 0, 0]);
  trim("#ffffff", [1, 0, 13], [37, 0, 13]);
  trim("#c0c3d0", [2, 0, 9], [37, 0, 9]);
  trim("#ffbb52", [2, 0, 3], [2, 0, 8]);
  // Door, windscreen and square bonnet.
  panel(body, [39, 0, 0], [39, 0, 30], [53, 0, 30], [61, 0, 15], [81, 0, 14], [81, 0, 0]);
  panel(light, [39, 0, 30], [39, 27, 30], [53, 27, 30], [53, 0, 30]);
  panel("#355466", [42, 0, 16], [42, 0, 27], [52, 0, 27], [57, 0, 16]);
  trim("#a8ded7", [43, 0, 26], [51, 0, 26]);
  panel("#284555", [53, 0, 30], [53, 27, 30], [61, 27, 15], [61, 0, 15]);
  shape(
    "#79b6bc",
    [
      [55, 2, 29],
      [55, 25, 29],
      [60, 25, 17],
      [60, 2, 17],
    ].map(point),
    null,
  );
  trim("#d5eee0", [56, 11, 28], [59, 4, 18]);
  panel(light, [61, 0, 15], [61, 27, 15], [81, 27, 14], [81, 0, 14]);
  trim("#c0c3d0", [40, 0, 9], [80, 0, 9]);
  trim(ink, [59, 0, 14], [59, 0, 1]);
  trim(ink, [43, 0, 12], [47, 0, 12]);
  oval(ink, 57, 36, 2, 2);
  panel(dark, [81, 0, 0], [81, 0, 14], [81, 27, 14], [81, 27, 0]);
  panel("#26303a", [81, 1, 6], [81, 1, 12], [81, 26, 12], [81, 26, 6]);
  trim(chrome, [81, 8, 9], [81, 19, 9]);
  for (const v of [2, 20]) panel("#fff0ad", [81, v, 7], [81, v, 12], [81, v + 5, 12], [81, v + 5, 7]);
  panel(chrome, [81, 0, 1], [81, 0, 5], [81, 27, 5], [81, 27, 1]);
  for (const u of axles) {
    disc(u, 0, radius + 2, "#989eac", 0);
    disc(u, 0, radius + 1, "#181722", 0);
    wheel(u, -1);
  }
}
function shed() {
  const [x, y] = P(5.55, 8.15);
  const { shape, pen, ink } = atelier([x, y - 37]);
  shape("#985134", [
    [0, 0],
    [52, 26],
    [52, 63],
    [0, 37],
  ]);
  shape("#683631", [
    [52, 26],
    [99, 3],
    [99, 40],
    [52, 63],
  ]);
  for (let i = 2; i < 50; i += 4) {
    pen("#d1884b", i, i / 2, i, 36 + i / 2);
    pen("#492e2a", 52 + i, 26 - i / 2, 52 + i, 62 - i / 2);
  }
  shape("#352532", [
    [6, 12],
    [30, 24],
    [30, 52],
    [6, 40],
  ]);
  for (const h of [0, 13]) {
    pen("#efb362", 31, 27 + h, 48, 35 + h);
    pen("#efb362", 31, 39 + h, 48, 35 + h);
  }
  shape("#322635", [
    [65, 26],
    [87, 15],
    [87, 28],
    [65, 39],
  ]);
  for (let i = 0; i < 21; i += 5) pen("#bb8856", 65 + i, 26 - i / 2, 65 + i, 39 - i / 2);
  shape("#244956", [
    [-7, 1],
    [51, 30],
    [107, 2],
    [49, -27],
  ]);
  for (let i = 0; i < 55; i += 4) {
    pen("#61958c", -6 + i, 1 + i / 2, 49 + i, -26 + i / 2);
    pen("#406b71", -5 + i, 1 + i / 2, 50 + i, -26 + i / 2);
  }
  pen("#ffdb8b", -7, 2, 51, 31);
  for (const [u, v, h] of [
    [5.95, 8.2, 0],
    [7.3, 7.9, 0],
    [7.3, 7.9, 9],
    [7.66, 7.9, 0],
  ]) {
    box(u, v, u + 0.34, v + 0.32, h, h + 9, "#d88e40", "#964023", "#ffbe64");
    line(P(u + 0.1, v + 0.32, h + 6), P(u + 0.24, v + 0.32, h + 6), OL);
  }
}
function tank(u, v) {
  const [x, y] = P(u, v);
  for (let j = 0; j < 26; j++)
    for (let i = -9; i <= 9; i++) {
      const e = (i * i) / 81;
      if (e > 1) continue;
      const yy = y - j + Math.round(Math.sqrt(1 - e) * 4);
      px(
        x + i,
        yy,
        tone(CS(["#2e5a72", "#3f6f8a", "#5a8aa8", "#7aa8c4"]), 0.85 - ((i + 9) / 18) * 0.7, i, j),
      );
    }
  for (let i = -9; i <= 9; i++) {
    const e = (i * i) / 81,
      dy = Math.round(Math.sqrt(1 - e) * 4);
    px(x + i, y - 26 - dy, C("#8ab8d4"));
    px(x + i, y - 26 + dy, C("#5a8aa8"));
    px(x + i, y + dy + 1, OL);
  }
  const { oval, pen, ink } = atelier([x, y]);
  oval(ink, 0, -26, 10, 5);
  oval("#81bdb9", 0, -26, 9, 4);
  oval("#264855", 0, -27, 4, 2);
  pen("#ecbe58", 6, -4, 12, -4);
  pen("#704534", 12, -4, 12, -1);
  for (let j = -26; j <= 0; j++) {
    px(x - 10, y + j, OL);
    px(x + 10, y + j, OL);
  }
  for (let j = -20; j < -4; j += 6)
    for (let i = -9; i <= 9; i++)
      px(x + i, y + j + Math.round(Math.sqrt(1 - (i * i) / 81) * 4), C("#2e5a72"));
}
function clothesline() {
  const a = P(0.3, 6.4),
    b = P(0.3, 9.4);
  const Lp = (p) => {
    for (let j = 0; j < 22; j++) {
      px(p[0], p[1] - j, C("#7a5232"));
      px(p[0] + 1, p[1] - j, C("#5a3a22"));
    }
  };
  Lp(a);
  Lp(b);
  line([a[0], a[1] - 20], [b[0], b[1] - 20], C("#e8e0cc"));
  const cl = ["#c0503a", "#3f7aa0", "#f4eee0", "#e0b040"];
  for (let k = 0; k < 4; k++) {
    const t = 0.15 + k * 0.2,
      x = Math.round(a[0] + (b[0] - a[0]) * t),
      y = Math.round(a[1] + (b[1] - a[1]) * t) - 19;
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++) px(x + i, y + j, C(i === 4 ? "#2a1a12" : cl[k]));
  }
}
function fencePost(u, v, du, dv, gate) {
  const a = P(u, v),
    b = P(u + du, v + dv);
  for (let j = 0; j < (gate ? 16 : 10); j++) {
    px(a[0], a[1] - j, C("#7a5232"));
    px(a[0] + 1, a[1] - j, C("#5a3a22"));
  }
  px(a[0], a[1] - (gate ? 16 : 10), C("#946a40"));
  if (!gate) {
    line([a[0] + 1, a[1] - 4], [b[0], b[1] - 4], C("#755340"));
    line([a[0] + 1, a[1] - 9], [b[0], b[1] - 9], C("#66422c"));
    line([a[0] + 1, a[1] - 8], [b[0], b[1] - 8], C("#bd8b56"));
  }
}
function neighborHouse(u0, v0, wl, wr, rf) {
  const u1 = u0 + 2,
    v1 = v0 + 1.6,
    vm = (v0 + v1) / 2;
  box(u0, v0, u1, v1, 0, 8, "#6b3a22", "#4e2a18");
  box(u0, v0, u1, v1, 8, 34, wl, wr);
  poly([P(u0 + 0.3, v1, 8), P(u0 + 0.8, v1, 8), P(u0 + 0.8, v1, 26), P(u0 + 0.3, v1, 26)], C("#3a2418"));
  poly([P(u0 + 1.2, v1, 16), P(u0 + 1.7, v1, 16), P(u0 + 1.7, v1, 27), P(u0 + 1.2, v1, 27)], C("#2f4a4a"));
  poly(
    [P(u0 - 0.15, vm, 52), P(u1 + 0.15, vm, 52), P(u1 + 0.15, v0 - 0.2, 32), P(u0 - 0.15, v0 - 0.2, 32)],
    C(rf),
  );
  poly([P(u1, v1, 34), P(u1, v0, 34), P(u1, vm, 50)], C(wr));
  poly(
    [P(u0 - 0.15, v1 + 0.2, 32), P(u1 + 0.15, v1 + 0.2, 32), P(u1 + 0.15, vm, 52), P(u0 - 0.15, vm, 52)],
    C(rf),
  );
  for (let u = u0; u < u1 + 0.1; u += 0.15) line(P(u, v1 + 0.2, 32), P(u, vm, 52), C("#5a5a52"));
}
