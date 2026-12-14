if (typeof window !== "undefined" && window.document) {
  const view = document.getElementById("view"),
    ctx = view.getContext("2d"),
    mini = document.getElementById("mini"),
    mctx = mini.getContext("2d");
  let wc,
    cam = { x: 0, y: 0, z: 3 },
    dpr = 1;
  let preset = "home";
  const availableHeight = () => Math.max(120, innerHeight - 192);
  const fz = () => Math.min((innerWidth - 24) / W, availableHeight() / H);
  function select(name) {
    preset = name;
    for (const id of ["home", "fields", "fit", "start"])
      document.getElementById(id).setAttribute("aria-pressed", String(id === name));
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
    ctx.fillStyle = "#193b35";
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

    // Frame the house and yard closely. The map preset shows the full property.
    const [x, y, w, h] =
      name === "fit"
        ? [W / 2, H / 2, W, H]
        : name === "fields"
          ? [P(13, 11)[0], P(13, 11)[1], 960, 520]
          : name === "home"
            ? [P(3, 9)[0] + 36, P(3, 9)[1] - 31, 452, 265]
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
  const housePath = new Path2D();
  const [houseX, houseY] = P(0.8, 10);
  // Follow the roof, raised gallery and stairs in screen space.
  for (const [index, [x, y]] of [
    [-8, -81], [81, -126], [103, -129], [128, -117], [195, -69],
    [185, -6], [107, 35], [48, 24], [22, 24], [0, -2],
  ].entries()) {
    housePath[index === 0 ? "moveTo" : "lineTo"](houseX + x, houseY + y);
  }
  housePath.closePath();
  const overHouse = (e) => wc && ctx.isPointInPath(housePath, e.clientX * dpr, e.clientY * dpr);
  let drag = null;
  view.addEventListener("pointerdown", (e) => {
    if (drag || !e.isPrimary || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    view.setPointerCapture(e.pointerId);
    view.classList.add("drag");
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag) {
      view.classList.toggle("over-house", overHouse(e));
    } else if (e.pointerId === drag.id) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      drag.moved = true;
      if (preset) select(null);
      cam.x -= (e.clientX - drag.x) / cam.z;
      cam.y -= (e.clientY - drag.y) / cam.z;
      drag.x = e.clientX;
      drag.y = e.clientY;
      clamp();
      draw();
    }
  });
  const up = (e) => {
    if (e.pointerId !== drag?.id) return;
    const open = e.type === "pointerup" && !drag.moved && overHouse(e);
    drag = null;
    view.classList.remove("drag");
    if (open) openHousePanel();
  };
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  view.addEventListener("lostpointercapture", up);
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
    if (document.getElementById("house-panel").open) return;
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
  view.addEventListener("dblclick", () => frame("home"));
  document.getElementById("zin").onclick = () => zoomAt(1.25, innerWidth / 2, innerHeight / 2);
  document.getElementById("zout").onclick = () => zoomAt(0.8, innerWidth / 2, innerHeight / 2);
  for (const id of ["home", "fields", "fit", "start"])
    document.getElementById(id).onclick = () => {
      frame(id);
      if (id === "home") openHousePanel();
    };
  const toCanvas = () => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), W, H), 0, 0);
    return canvas;
  };
  // Paint the farm again after the simulator changes it. The camera is left exactly where it is.
  let repainting = Promise.resolve();
  window.repaintFarm = () =>
    (repainting = repainting.then(async () => {
      await build(() => {}); // yield while building so dragging and zooming keep working
      wc = toCanvas();
      draw();
    }));
  const ld = document.getElementById("load");
  (window.loadSimulation ? window.loadSimulation() : Promise.resolve())
    .then(() =>
      build((f) => {
        ld.textContent = "Preparing the farm… " + Math.round(f * 100) + "%";
      }),
    )
    .then(() => {
      wc = toCanvas();
      mini.height = Math.round((mini.width * H) / W);
      document.getElementById("load").remove();
      addEventListener("resize", resize);
      resize();
    });
} else {
  globalThis.__p = build().then(() => ({ W, H, items: items.length, buf }));
}
