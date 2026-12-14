// ---------- objects ----------
const items = [],
  shadows = [];
const add = (u, v, s, sh, lift = 0) => {
  const [x, y] = P(u, v);
  items.push({ k: y + (lift ? 1 : 0), f: () => stamp(s, x, y - lift) });
  if (sh) shadows.push([x + Math.round(sh[0] * 0.55), y + 1, sh[0], sh[1]]);
};
const put = (u, v, f) => {
  items.push({ k: P(u, v)[1], f });
};
async function build(prog) {
  for (let y = 0; y < H; y++) {
    groundRow(y);
    if (prog && (y & 63) === 0) {
      prog((y / H) * 0.7);
      await new Promise((r) => setTimeout(r));
    }
  }
  fillPoly([P(U0, V1), P(U1, V1), P(U1, V1, -26), P(U0, V1, -26)], C("#6b3a22"));
  stroke([P(U0, V1), P(U1, V1), P(U1, V1, -26), P(U0, V1, -26)], OL);
  fillPoly([P(U1, V1), P(U1, V0), P(U1, V0, -26), P(U1, V1, -26)], C("#54291a"));
  stroke([P(U1, V1), P(U1, V0), P(U1, V0, -26), P(U1, V1, -26)], OL);

  rs = 4242;
  // Space each row from its field boundary, leaving the paths clear.
  const planting = { pine: ["pin", 11, 16, 5], ban: ["ban", 5, 8, 11], cac: ["cac", 4, 6, 10] };
  for (const [crop, [left, top, right, bottom]] of fields) {
    const [sprite, cols, rows, radius] = planting[crop];
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const u = left + ((i + 0.5) * (right - left)) / cols;
        const v = top + ((j + 0.5) * (bottom - top)) / rows;
        add(u, v, pick(sprite, Math.floor(rnd() * SPR[sprite].length)), [radius, Math.round(radius * 0.4)]);
      }
  }
  // protected forest (right side) and woods outside along the river
  const treesAt = (z, step, ferns) => {
    for (let u = U0; u < U1; u += step)
      for (let v = V0; v < V1; v += step) {
        const uu = u + (rnd() - 0.5) * step * 0.8,
          vv = v + (rnd() - 0.5) * step * 0.8;
        if (
          zone(uu, vv) !== z ||
          Math.abs(uu - riverU(vv)) < 1.68 ||
          (uu > 41 && uu < 47 && vv > 5 && vv < 11) ||
          (uu > 10 && uu < 16 && vv > 30.5)
        )
          continue;
        if (z === "forest" && vn(uu * 0.6, vv * 0.6) < 0.3 && rnd() < 0.7) {
          if (rnd() < 0.5) add(uu, vv, pick("fern", 1));
          continue;
        }
        add(uu, vv, pick("tree", Math.floor(rnd() * 12)), [14, 5]);
        if (ferns && rnd() < 0.45) add(uu + 0.25, vv + 0.2, pick("fern", Math.floor(rnd() * 2)));
      }
  };
  treesAt("forest", 0.5, 1);
  treesAt("owood", 0.55, 0);
  for (let v = V0; v < V1; v += 0.35) {
    const c = riverU(v);
    if (rnd() < 0.6) add(c - 0.6, v, pick("reed", Math.floor(rnd() * 2)));
    if (rnd() < 0.5) add(c + 0.62, v + 0.1, pick("reed", Math.floor(rnd() * 2)));
    if (rnd() < 0.08) add(c + (rnd() - 0.5) * 0.4, v, pick("rock", Math.floor(rnd() * 2)));
  }
  // wildlife in the protected area
  const spotIn = (z, tries = 50) => {
    for (let i = 0; i < tries; i++) {
      const u = PROT + rnd() * (FU - PROT),
        v = rnd() * FV;
      if (zone(u, v) === z) return [u, v];
    }
    return [PROT + 1, 1];
  };
  for (let i = 0; i < 7; i++) {
    const [u, v] = spotIn("forest");
    add(u, v, ANI.toucan, null, 30 + Math.floor(rnd() * 14));
  }
  for (let i = 0; i < 5; i++) {
    const [u, v] = spotIn("forest");
    add(u, v, ANI.macaw, null, 28 + Math.floor(rnd() * 12));
  }
  for (let i = 0; i < 5; i++) {
    const [u, v] = spotIn("forest");
    add(u, v, ANI.monkey, null, 26 + Math.floor(rnd() * 14));
  }
  for (let i = 0; i < 6; i++) {
    const v = rnd() * FV,
      c = riverU(v);
    add(c + (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.4), v, ANI.coati, [5, 2]);
  }
  for (let i = 0; i < 14; i++) {
    const v = rnd() * FV;
    add(riverU(v) + (rnd() - 0.5) * 2, v, ANI.morpho, null, 8 + Math.floor(rnd() * 20));
  }
  for (let i = 0; i < 8; i++) {
    const v = rnd() * FV,
      c = riverU(v);
    add(c + (rnd() < 0.5 ? -0.62 : 0.6), v, rnd() < 0.5 ? ANI.heron : ANI.iguana, [4, 2]);
  }
  for (let i = 0; i < 8; i++) {
    const v = rnd() * FV,
      c = riverU(v);
    add(c + (rnd() < 0.5 ? -0.7 : 0.72), v, ANI.frog);
  }
  // undeveloped farmland and the land around the farm
  for (let n = 0; n < 4200; n++) {
    const u = U0 + rnd() * (U1 - U0),
      v = V0 + rnd() * (V1 - V0),
      z = zone(u, v),
      r = rnd();
    if (z === "wild") {
      // Keep a clear sightline from the yard to the fields.
      if (u < 8.2 && v > 5.6 && v < 11.2) continue;
      const grove = vn(u * 0.43, v * 0.43);
      if (grove < 0.43 || (u < 24 && v > 2 && v < 22 && r > 0.42)) continue;
      if (r < 0.38) add(u, v, pick("grass", n));
      else if (r < 0.56) add(u, v, pick("bush", n), [6, 2]);
      else if (r < 0.63) add(u, v, pick("fern", n));
      else if (r < 0.66) add(u, v, pick("stump", 0));
      else if (r < 0.69) add(u, v, pick("rock", n));
      else if (r < 0.735) add(u, v, pick("tree", n), [14, 5]);
      else if (r < 0.754) add(u, v, pick("palm", n), [10, 3]);
    } else if (z === "out") {
      if (r < 0.32) add(u, v, pick("grass", n));
      else if (r < 0.45) add(u, v, pick("bush", n), [6, 2]);
      else if (r < 0.5) add(u, v, pick("tree", n), [14, 5]);
      else if (r < 0.52) add(u, v, pick("palm", n), [10, 3]);
    }
  }
  // neighbours: pasture with cattle and horses, two distant houses, a banana patch
  const outSpot = () => {
    for (let i = 0; i < 80; i++) {
      const u = U0 + rnd() * (U1 - U0),
        v = V0 + rnd() * (V1 - V0);
      if (zone(u, v) === "out") return [u, v];
    }
    return [-4, -4];
  };
  for (let i = 0; i < 18; i++) {
    const [u, v] = outSpot();
    add(u, v, ANI.cow, [8, 2]);
  }
  for (let i = 0; i < 4; i++) {
    const [u, v] = outSpot();
    add(u, v, ANI.horse, [7, 2]);
  }
  put(14, 32.8, () => nHouse(12, 31.2, "#e8d48a", "#c4b06a", "#5a7a8a"));
  put(45.5, 8.6, () => nHouse(43.5, 7, "#d89a8a", "#b47a6a", "#8a3a2a"));
  for (let u = 4; u < 9; u += 0.9)
    for (let v = 31; v < 32.8; v += 0.9)
      if (zone(u, v) === "out") add(u, v, pick("ban", Math.floor(rnd() * 3)), [10, 4]);
  // fence on the fixed 30 ha boundary (gate at the road)
  const fence = (u, v, du, dv) => {
    if (zone(u, v) === "water" || zone(u + du, v + dv) === "water" || zone(u, v) === "bank") return;
    items.push({ k: P(u, v)[1], f: () => fencePost(u, v, du, dv) });
  };
  for (let u = 0; u < FU; u += 0.5) {
    fence(u, 0, 0.5, 0);
    fence(u, FV, 0.5, 0);
  }
  for (let v = 0; v < FV; v += 0.5) {
    if (!(v >= 10.5 && v < 11.8)) fence(0, v, 0, 0.5);
    fence(FU, v, 0, 0.5);
  }
  items.push({ k: P(0, 11)[1], f: () => fencePost(0, 11, 0, 0, 1) });
  items.push({ k: P(0, 11.8)[1], f: () => fencePost(0, 11.8, 0, 0, 1) });
  // home
  put(3.6, 10.1, house);
  put(7.1, 8.1, shed);
  put(3.4, 11.7, truck);
  put(5.4, 9.9, () => tank(5.4, 9.9));
  put(0.3, 9.4, line2);
  add(5.15, 10.65, pick("palm", 0), [10, 3]);
  add(0.5, 6.3, pick("palm", 1), [10, 3]);
  add(7.6, 6.2, pick("palm", 2), [10, 3]);
  add(0.45, 10.65, pick("winston", 0), [4, 2]);
  add(10.55, 8.6, pick("w1", 0), [4, 2]);
  add(19, 11.45, pick("w2", 0), [4, 2]);
  add(10.1, 15.6, pick("w3", 0), [4, 2]);
  add(4.1, 11.95, pick("w4", 0), [4, 2]);
  add(3.2, 10.6, pick("hen", 0));
  add(3.7, 10.4, pick("hen", 1));
  add(2.8, 10.8, pick("hen", 0));
  add(5.8, 10.6, pick("dog", 0), [4, 2]);
  if (prog) {
    prog(0.85);
    await new Promise((r) => setTimeout(r));
  }
  for (const [x, y, rx, ry] of shadows)
    for (let j = -ry; j <= ry; j++)
      for (let i = -rx; i <= rx; i++)
        if ((i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1) mul(x + i + j, y + j, 0.65);
  for (const [u0, v0, u1, v1] of [
    [0.4, 7, 3.8, 9.3],
    [5.4, 6.7, 7.4, 8.3],
    [1.1, 11, 3.5, 11.9],
  ])
    fillPoly([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], 0, (x, y) => mul(x, y, 0.7));
  items.sort((a, b) => a.k - b.k);
  for (const it of items) it.f();
}
const LABEL = {
  wild: "Undeveloped farmland · 17 ha in total",
  pine: "Pineapple · existing plantation · 1 ha",
  ban: "Banana · existing plantation · 1 ha",
  cac: "Cacao · existing plantation · 1 ha",
  forest: "Protected forest · 6 ha · cannot be farmed or built on",
  water: "River",
  bank: "Riverbank",
  yard: "House, shed and yard · 1 ha",
  road: "Farm road",
  path: "Farm path",
  out: "Neighbouring land · outside the farm",
  owood: "Forest · outside the farm",
  pub: "Public road to Siquirres and Moín",
};
function spot(u, v) {
  if (u >= 0.6 && u <= 4 && v >= 6.8 && v <= 10.4) return "Don Winston's house";
  if (u >= 5.4 && u <= 7.3 && v >= 6.5 && v <= 8.4) return "Farm shed";
  if (u >= 1.1 && u <= 3.5 && v >= 11 && v <= 11.8) return "Don Winston's truck · 1.5 t";
  if (u >= 5 && u <= 5.8 && v >= 9.5 && v <= 10.2) return "Water tank";
  const z = zone(u, v);
  if ((z === "water" || z === "bank") && inFarm(u, v)) return "River · inside the protected area";
  return LABEL[z];
}
