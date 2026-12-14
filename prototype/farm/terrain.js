// 1 tile = 0.025 ha  ->  farm = 40 x 30 tiles = 30 ha (fixed; land cannot be bought or annexed)
const FU = 40,
  FV = 30,
  PROT = 32;
// Each established plot spans 40 tiles (one hectare).
const F = { pine: [11, 3, 16, 11], ban: [16.6, 3, 21.6, 11], cac: [11, 11.8, 16, 19.8] };
const fields = Object.entries(F);
// Stable link between each map field and its plot in the simulator (Plot.id).
const PLOT_ID = { pine: 1, ban: 2, cac: 3 };
const PLOT_CROP = { pine: "pineapple", ban: "banana", cac: "cacao" };
// Whether each field shows fruit. The static map shows all; the simulator overrides it.
const fruiting = { pine: true, ban: true, cac: true };
const riverU = (v) => 36 + 0.7 * Math.sin(v * 0.28) + 0.35 * Math.sin(v * 1.05 + 1);
const inFarm = (u, v) => u >= 0 && u <= FU && v >= 0 && v <= FV;
function zone(u, v) {
  const dr = Math.abs(u - riverU(v));
  if (dr < 0.5) return "water";
  if (dr < 0.68) return "bank";
  if (!inFarm(u, v)) {
    if (u >= -2.9 && u <= -1.7) return "pub";
    if (v >= 11 && v <= 11.8 && u > -1.7 && u < 0) return "road";
    if (dr < 3) return "owood";
    return vn(u * 0.11 + 40, v * 0.11 + 9) > 0.6 ? "owood" : "out";
  }
  if (u >= PROT) return "forest";
  if (v >= 11 && v <= 11.8) return "road";
  if (u >= 16 && u <= 16.6) return "path";
  if (v >= 6 && v < 11 && u < 8) return "yard";
  for (const [crop, [left, top, right, bottom]] of fields)
    if (u >= left && u < right && v >= top && v < bottom) return crop;
  return "wild";
}
const reserve = CS(["#c6c36b", "#cdcb70", "#d3ce75"]);
const PAL = {
  wild: CS(["#719942", "#9fb64f", "#bdc85d", "#dcce79"]),
  out: CS(["#7e8248", "#8e9252", "#9ea05c"]),
  forest: CS(["#3e4a24", "#4c5a2c", "#5c6a34"]),
  owood: CS(["#46522a", "#546230", "#627238"]),
  road: CS(["#ce8b4c", "#edb564", "#ffda85", "#ffe2a1"]),
  pub: CS(["#8a7e66", "#9a8e74", "#aa9e82"]),
  yard: CS(["#c68c54", "#e2ad67", "#ebc580"]),
  soil: CS(["#633035", "#774037", "#934d39", "#a45e43"]),
  bund: CS(["#a08442", "#b4964e", "#c6a85c"]),
  water: CS(["#206978", "#278e91", "#40b3a7", "#75daca"]),
  bank: CS(["#875139", "#c18045", "#f6bc65"]),
};
const FUR = C("#44221a"),
  RID = C("#9a5e48"),
  HI = C("#c4f0e6"),
  TUFT = CS(["#7a8a38", "#98a644"]),
  EDGE = C("#b0895a"),
  LIT = C("#e8d090");
const BG = C("#193b35");
function groundRow(y) {
  for (let x = 0; x < W; x++) {
    const fx = (x - OX) / TW,
      fy = (y - OY) / TH,
      u = (fx + fy) / 2,
      v = (fy - fx) / 2;
    if (u < U0 || u > U1 || v < V0 || v > V1) {
      buf[y * W + x] = BG;
      continue;
    }
    const z = zone(u, v),
      n = vn(u * 0.8, v * 0.8),
      r = h2(x, y);
    let c;
    switch (z) {
      case "wild":
        c = reserve[Math.floor(vn(u * 0.18, v * 0.18) * 2.65 + 0.17)];
        break;
      case "out": {
        c = tone(PAL[z], 0.11 + vn(u * 0.43, v * 0.43) * 0.66 + n * 0.14, x, y);
        if (r < 0.005 || h2(x, y + 1) < 0.005) c = TUFT[(x >> 1) & 1];
        else if (r > 0.994) c = LIT;
        break;
      }
      case "forest":
      case "owood":
        c = tone(PAL[z], 0.2 + n * 0.6 + (r - 0.5) * 0.3, x, y);
        if (r < 0.01) c = C("#8a6a3a");
        break;
      case "road":
      case "path": {
        const edge = z === "road" ? Math.min(v - 11, 11.8 - v) : Math.min(u - 16, 16.6 - u);
        c = edge < 0.045 ? EDGE : edge < 0.1 ? PAL.road[1] : PAL.road[2];
        if (z === "road" && n > 0.38 && Math.abs(edge - 0.23) < 0.024) c = PAL.road[1];
        break;
      }
      case "pub":
        c = tone(PAL.pub, 0.3 + n * 0.4 + (r - 0.5) * 0.3, x, y);
        if (Math.abs(u + 2.3) < 0.02 && (y >> 2) & 1) c = C("#e8e0c8");
        break;
      case "yard":
        c = n < 0.29 ? PAL.yard[1] : PAL.yard[2];
        break;
      case "water": {
        const d = Math.abs(u - riverU(v));
        c = tone(PAL.water, 0.18 + d * 1.65 + (n - 0.5) * 0.3, x, y);
        if ((y + Math.floor(n * 8)) % 7 === 0 && h2(Math.floor(x / 6), y) > 0.6) c = HI;
        if (d > 0.46) c = u > riverU(v) ? HI : PAL.water[0];
        break;
      }
      case "bank":
        c = tone(PAL.bank, 0.3 + n * 0.5, x, y);
        if (r < 0.03) c = C("#5a8030");
        break;
      default: {
        const f = F[z],
          e = Math.min(u - f[0], f[2] - u, v - f[1], f[3] - v);
        if (e < 0.1) {
          c = tone(PAL.bund, e < 0.03 ? 0.1 : 0.5 + (r - 0.5) * 0.4, x, y);
          break;
        }
        c = tone(PAL.soil, 0.3 + n * 0.5 + (r - 0.5) * 0.25, x, y);
        if (z === "pine") {
          const q = ((v - 3) * 2) % 1;
          if (q < 0.14) c = FUR;
          else if (q < 0.24) c = RID;
        } else if (z === "ban") {
          const q = (u - 16.6) % 1;
          if (q < 0.08) c = FUR;
          else if (q < 0.14) c = RID;
        } else if (r < 0.06) c = r < 0.03 ? C("#8a6a3a") : C("#5a7a30");
      }
    }
    buf[y * W + x] = c;
  }
}
