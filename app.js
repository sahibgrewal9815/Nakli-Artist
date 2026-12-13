(() => {
  const $ = id => document.getElementById(id), KEY = "fono-tracer-v1";
  const DEF = { opacity: 50, zoom: 100, rot: 0, x: 0, y: 0, contrast: 100, detail: 30, mode: "photo", inv: false, fx: false, fy: false, lock: false, grid: 0, facing: "environment" };
  let S = Object.assign({}, DEF, (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return {}; } })());
  let src = null, stream = null, peeking = false;
  const art = $("art"), actx = art.getContext("2d", { willReadFrequently: true });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const msg = t => $("msg").textContent = t;

  // clock
  const tick = () => { const d = new Date(); $("clock").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  tick(); setInterval(tick, 5000);

  // camera
  async function startCam() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: S.facing }, width: { ideal: 1920 } }, audio: false });
      $("cam").srcObject = stream; $("tTorch").disabled = false;
      const tr = stream.getVideoTracks()[0], cp = (tr.getCapabilities && tr.getCapabilities()) || {};
      $("czWrap").hidden = !cp.zoom;
      if (cp.zoom) { const z = $("camZoom"); z.min = cp.zoom.min; z.max = Math.min(cp.zoom.max, 8); z.step = cp.zoom.step || .1; z.value = cp.zoom.min; }
    } catch { msg("Camera blocked. Allow access and use https."); }
    try { if (navigator.wakeLock) await navigator.wakeLock.request("screen"); } catch {}
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {}); });
  $("flipCam").onclick = () => { S.facing = S.facing === "environment" ? "user" : "environment"; save(); startCam(); };
  $("tTorch").onclick = async () => {
    const tr = stream && stream.getVideoTracks()[0], on = !$("tTorch").classList.contains("on");
    try { await tr.applyConstraints({ advanced: [{ torch: on }] }); setSw("tTorch", on); }
    catch { $("torchMeta").textContent = "Not supported"; }
  };

  // image processing
  function process() {
    if (!src) return;
    const max = 1600, k = Math.min(1, max / Math.max(src.width, src.height));
    const w = Math.round(src.width * k), h = Math.round(src.height * k);
    art.width = w; art.height = h; actx.drawImage(src, 0, 0, w, h);
    if (S.mode !== "photo" || S.contrast !== 100 || S.inv) {
      const im = actx.getImageData(0, 0, w, h), d = im.data, c = S.contrast / 100, n = w * h;
      const g = new Float32Array(n);
      for (let i = 0; i < n; i++) { const o = i * 4; let v = .299 * d[o] + .587 * d[o + 1] + .114 * d[o + 2]; g[i] = Math.max(0, Math.min(255, (v - 128) * c + 128)); }
      if (S.mode === "lines") {
        const th = 255 - S.detail * 2.4, ink = S.inv ? 245 : 30;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x; let a = 0;
          if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
            const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
            const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
            a = Math.min(255, Math.hypot(gx, gy) * 0.5);
          }
          a = a > th * .45 ? Math.min(255, (a - th * .45) * 5) : 0;
          const o = i * 4; d[o] = d[o + 1] = d[o + 2] = ink; d[o + 3] = a;
        }
      } else {
        for (let i = 0; i < n; i++) {
          const o = i * 4;
          if (S.mode === "gray") { const v = S.inv ? 255 - g[i] : g[i]; d[o] = d[o + 1] = d[o + 2] = v; }
          else for (let j = 0; j < 3; j++) { let v = (d[o + j] - 128) * c + 128; v = Math.max(0, Math.min(255, v)); d[o + j] = S.inv ? 255 - v : v; }
        }
      }
      actx.putImageData(im, 0, 0);
    }
    place();
  }
  let pend = 0; const reprocess = () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(process); };

  // transform
  function place() {
    const L = $("layer"), s = S.zoom / 100, fx = S.fx ? -1 : 1, fy = S.fy ? -1 : 1;
    L.style.transform = `translate(-50%,-50%) translate(${S.x}px,${S.y}px) rotate(${S.rot}deg) scale(${s * fx},${s * fy})`;
    L.style.opacity = peeking ? 0 : S.opacity / 100;
    L.style.width = art.width + "px"; L.style.height = art.height + "px";
    drawGrid();
  }
  function drawGrid() {
    const n = S.grid, g = $("grid");
    if (!n) { g.style.background = "none"; return; }
    const c = S.inv ? "rgba(255,255,255,.85)" : "rgba(35,38,35,.7)", p = 100 / n;
    g.style.background = `linear-gradient(to right,${c} 1px,transparent 1px) 0 0/${p}% 100%,linear-gradient(to bottom,${c} 1px,transparent 1px) 0 0/100% ${p}%`;
    g.style.boxShadow = `inset 0 0 0 1px ${c}`;
  }
  function setSw(id, on) { const b = $(id); b.classList.toggle("on", on); b.classList.toggle("off", !on); b.textContent = on ? "ON" : "OFF"; }
  function sync() {
    $("opacity").value = S.opacity; $("opOut").textContent = S.opacity;
    $("zoom").value = S.zoom; $("zoomOut").textContent = Math.round(S.zoom) + "%";
    $("rot").value = S.rot; $("rotOut").textContent = Math.round(S.rot) + "°";
    $("contrast").value = S.contrast; $("detail").value = S.detail;
    document.querySelectorAll("#mode a").forEach(a => a.classList.toggle("on", a.dataset.m === S.mode));
    $("modeTxt").textContent = { photo: "Original", gray: "Grayscale", lines: "Line art" }[S.mode];
    setSw("tInv", S.inv); setSw("tFx", S.fx); setSw("tFy", S.fy); setSw("tLock", S.lock); setSw("tGrid", !!S.grid);
    $("gridMeta").textContent = S.grid ? S.grid + " × " + S.grid : "Off";
    $("lockTxt").textContent = S.lock ? "Locked" : "Free";
    place(); save();
  }

  // load
  $("loadBtn").onclick = $("loadBtn2").onclick = () => $("file").click();
  $("file").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(); img.onload = () => {
      src = img; $("layer").hidden = false; $("empty").hidden = true;
      const fit = Math.min(innerWidth / img.width, (innerHeight * .5) / img.height, 1);
      S.zoom = Math.max(10, Math.round(fit * Math.min(1, 1600 / Math.max(img.width, img.height)) ** -1 * 100)); S.x = 0; S.y = -innerHeight * .08;
      S.zoom = Math.min(500, S.zoom); process(); sync(); msg("Drag to move. Pinch to zoom and rotate.");
      URL.revokeObjectURL(img.src);
    }; img.src = URL.createObjectURL(f);
  };

  // controls
  const bind = (id, key, fn) => $(id).oninput = e => { S[key] = +e.target.value; fn ? fn() : sync(); };
  bind("opacity", "opacity"); bind("zoom", "zoom"); bind("rot", "rot");
  bind("contrast", "contrast", () => { sync(); reprocess(); }); bind("detail", "detail", () => { sync(); reprocess(); });
  $("opDown").onclick = () => { S.opacity = Math.max(0, S.opacity - 5); sync(); };
  $("opUp").onclick = () => { S.opacity = Math.min(100, S.opacity + 5); sync(); };
  document.querySelectorAll("#mode a").forEach(a => a.onclick = () => { S.mode = a.dataset.m; sync(); reprocess(); });
  $("tInv").onclick = () => { S.inv = !S.inv; sync(); reprocess(); };
  $("tFx").onclick = () => { S.fx = !S.fx; sync(); };
  $("tFy").onclick = () => { S.fy = !S.fy; sync(); };
  $("tLock").onclick = () => { S.lock = !S.lock; sync(); };
  $("tGrid").onclick = () => { S.grid = { 0: 3, 3: 4, 4: 6, 6: 0 }[S.grid]; sync(); };
  $("reset").onclick = () => { const f = S.facing; S = Object.assign({}, DEF, { facing: f }); sync(); reprocess(); };
  $("peek").addEventListener("contextmenu", e => e.preventDefault());
  const hold = on => { peeking = on; place(); };
  const pk = $("peek"); pk.onpointerdown = () => hold(true); pk.onpointerup = pk.onpointerleave = pk.onpointercancel = () => hold(false);

  $("camZoom").oninput = e => { const tr = stream && stream.getVideoTracks()[0]; if (tr) tr.applyConstraints({ advanced: [{ zoom: +e.target.value }] }).catch(() => {}); };
  // phone UI: tabs, collapsible sheet, haptics
  document.querySelectorAll("#tabs a").forEach(a => a.onclick = () => {
    document.querySelectorAll("#tabs a").forEach(x => x.classList.toggle("on", x === a));
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.t === a.dataset.t));
  });
  $("handle").onclick = () => $("sheet").classList.toggle("min");
  document.addEventListener("click", e => { if (e.target.closest(".sw,.round,.seg a,.go,.chip")) navigator.vibrate && navigator.vibrate(8); });
  document.addEventListener("gesturestart", e => e.preventDefault());
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  // focus mode
  const focus = on => document.body.classList.toggle("focus", on);
  $("focusBtn").onclick = () => focus(true); $("unfocus").onclick = () => focus(false);
  addEventListener("keydown", e => { if (e.key === "Escape") focus(false); if (e.key === "f") focus(!document.body.classList.contains("focus")); });

  // gestures: drag, pinch zoom + rotate, wheel
  const P = new Map(); let g0 = null;
  const info = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), r: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; };
  const stage = $("stage");
  stage.onpointerdown = e => { if (S.lock || !src) return; stage.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) g0 = { ...info(), z: S.zoom, rot: S.rot }; };
  stage.onpointermove = e => {
    if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId);
    if (P.size === 1) { S.x += e.clientX - p.x; S.y += e.clientY - p.y; }
    p.x = e.clientX; p.y = e.clientY;
    if (P.size === 2 && g0) { const n = info(); S.zoom = Math.max(10, Math.min(500, g0.z * n.d / g0.d)); S.rot = Math.max(-180, Math.min(180, g0.rot + n.r - g0.r)); }
    sync();
  };
  const up = e => { P.delete(e.pointerId); g0 = null; };
  stage.onpointerup = stage.onpointercancel = up;
  stage.addEventListener("wheel", e => { if (S.lock || !src) return; e.preventDefault(); S.zoom = Math.max(10, Math.min(500, S.zoom * (e.deltaY < 0 ? 1.06 : .94))); sync(); }, { passive: false });

  sync(); startCam();
})();
