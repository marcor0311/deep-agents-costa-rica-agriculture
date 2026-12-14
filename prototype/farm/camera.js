if (typeof window !== "undefined" && window.document) {
  const view = document.getElementById("view"),
    ctx = view.getContext("2d"),
    mini = document.getElementById("mini"),
    mctx = mini.getContext("2d"),
    tip = document.getElementById("tip");
  let wc,
    cam = { x: 0, y: 0, z: 3 },
    dpr = 1;
  let preset = "start";
  const availableHeight = () =>
    Math.max(120, innerHeight - (innerWidth <= 900 || innerHeight <= 540 ? 150 : 192));
  const fz = () => Math.min((innerWidth - 24) / W, availableHeight() / H);
  function select(name) {
    preset = name;
    for (const id of ["home", "fields", "fit"])
      document.getElementById(id).setAttribute("aria-pressed", String(id === name));
    tip.hidden = true;
  }
  const clamp = () => {
    cam.z = Math.max(Math.min(fz(), 1), Math.min(8, cam.z));
    const [, ay] = P(U0, V0),
      [bx] = P(U1, V0),
      [cx] = P(U0, V1),
      [, dy] = P(U1, V1);
    cam.x = Math.max(cx, Math.min(bx, cam.x));
    cam.y = Math.max(ay - 100, Math.min(dy, cam.y));
  };
  function draw() {
    if (!wc) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#2a3a24";
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.imageSmoothingEnabled = false;
    const z = cam.z * dpr;
    ctx.setTransform(
      z,
      0,
      0,
      z,
      Math.round(view.width / 2 - cam.x * z),
      Math.round(view.height / 2 - cam.y * z),
    );
    ctx.drawImage(wc, 0, 0);
    mini.hidden = preset === "fit";
    if (mini.hidden) return;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(wc, 0, 0, mini.width, mini.height);
    const s = mini.width / W;
    mctx.strokeStyle = "#fff6d8";
    mctx.lineWidth = 2;
    mctx.strokeRect(
      (cam.x - innerWidth / 2 / cam.z) * s,
      (cam.y - innerHeight / 2 / cam.z) * s,
      (innerWidth / cam.z) * s,
      (innerHeight / cam.z) * s,
    );
  }
  function resize() {
    dpr = devicePixelRatio || 1;
    view.width = innerWidth * dpr;
    view.height = innerHeight * dpr;
    if (preset) return frame(preset);
    clamp();
    draw();
  }
  function frame(name) {
    select(name);
    const narrow = innerWidth < 680;
    // Bounds include the top of the roof and the last row of cacao.
    const [x, y, w, h] =
      name === "fit"
        ? [W / 2, H / 2, W, H]
        : name === "fields"
          ? [P(13, 11)[0], P(13, 11)[1], 960, 520]
          : name === "home" || narrow
            ? [P(3, 9)[0] + 24, P(3, 9)[1] - 32, 410, 255]
            : [P(11, 10)[0], P(11, 10)[1] - 32, 1220, 640];
    const z = Math.min((innerWidth - 24) / w, availableHeight() / h);
    cam = { x, y: y - 10 / z, z };
    clamp();
    draw();
  }
  const zoomAt = (f, sx, sy) => {
    select(null);
    const wx = cam.x + (sx - innerWidth / 2) / cam.z,
      wy = cam.y + (sy - innerHeight / 2) / cam.z;
    cam.z *= f;
    clamp();
    cam.x = wx - (sx - innerWidth / 2) / cam.z;
    cam.y = wy - (sy - innerHeight / 2) / cam.z;
    clamp();
    draw();
  };
  let drag = null;
  view.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY };
    view.setPointerCapture(e.pointerId);
    view.classList.add("drag");
  });
  view.addEventListener("pointermove", (e) => {
    if (drag) {
      if (preset) select(null);
      cam.x -= (e.clientX - drag.x) / cam.z;
      cam.y -= (e.clientY - drag.y) / cam.z;
      drag = { x: e.clientX, y: e.clientY };
      clamp();
      draw();
    }
    if (drag || e.pointerType === "touch") return;
    const wx = cam.x + (e.clientX - innerWidth / 2) / cam.z,
      wy = cam.y + (e.clientY - innerHeight / 2) / cam.z,
      fx = (wx - OX) / TW,
      fy = (wy - OY) / TH,
      u = (fx + fy) / 2,
      v = (fy - fx) / 2,
      t = u < U0 || u > U1 || v < V0 || v > V1 ? null : spot(u, v);
    tip.hidden = !t;
    tip.textContent = t || "";
  });
  const up = () => {
    drag = null;
    view.classList.remove("drag");
  };
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  view.addEventListener("pointerleave", () => {
    tip.hidden = true;
  });
  view.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY);
    },
    { passive: false },
  );
  const miniGo = (e) => {
    select(null);
    const r = mini.getBoundingClientRect();
    cam.x = ((e.clientX - r.left) / r.width) * W;
    cam.y = ((e.clientY - r.top) / r.height) * H;
    clamp();
    draw();
  };
  let md = false;
  mini.addEventListener("pointerdown", (e) => {
    md = true;
    miniGo(e);
  });
  addEventListener("pointermove", (e) => {
    if (md) miniGo(e);
  });
  addEventListener("pointerup", () => (md = false));
  addEventListener("keydown", (e) => {
    if (e.target.tagName === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
    const s = 60 / cam.z,
      k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") cam.x -= s;
    else if (k === "arrowright" || k === "d") cam.x += s;
    else if (k === "arrowup" || k === "w") cam.y -= s;
    else if (k === "arrowdown" || k === "s") cam.y += s;
    else if (k === "+" || k === "=") return zoomAt(1.25, innerWidth / 2, innerHeight / 2);
    else if (k === "-") return zoomAt(0.8, innerWidth / 2, innerHeight / 2);
    else if (k === "f") return frame("fit");
    else return;
    select(null);
    e.preventDefault();
    clamp();
    draw();
  });
  view.addEventListener("dblclick", () => frame("start"));
  document.getElementById("zin").onclick = () => zoomAt(1.25, innerWidth / 2, innerHeight / 2);
  document.getElementById("zout").onclick = () => zoomAt(0.8, innerWidth / 2, innerHeight / 2);
  for (const id of ["home", "fields", "fit"]) document.getElementById(id).onclick = () => frame(id);
  const ld = document.getElementById("load");
  build((f) => {
    ld.textContent = "Preparing the farm… " + Math.round(f * 100) + "%";
  }).then(() => {
    wc = document.createElement("canvas");
    wc.width = W;
    wc.height = H;
    wc.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), W, H), 0, 0);
    mini.height = Math.round((mini.width * H) / W);
    document.getElementById("load").remove();
    addEventListener("resize", resize);
    resize();
  });
} else {
  globalThis.__p = build().then(() => ({ W, H, items: items.length, buf }));
}
