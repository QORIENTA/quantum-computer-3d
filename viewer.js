(() => {
  "use strict";

  const {parts, sources, startView, makeRenderer} = window.QuantumModel;
  const view = {...startView};
  const renderer = makeRenderer();
  const find = id => document.getElementById(id);
  const canvas = find("model");
  const context = canvas.getContext("2d");
  const stage = find("stage");
  const select = find("part");
  const slider = find("spread");
  const anchor = find("anchor");
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pointers = new Map();
  let frame = 0, previousTime = 0, spin = false, motion = null, image;
  let tap = null;

  parts.forEach((part, i) => select.add(new Option(part.name, String(i))));
  for (const source of sources) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = source.url;
    link.rel = "noreferrer";
    link.target = "_blank";
    link.textContent = source.title;
    row.append(link);
    find("sources").append(row);
  }

  function requestDraw() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(time) {
    frame = 0;
    if (spin) view.yaw += Math.min(60, time - previousTime) * .00038;
    previousTime = time;
    if (motion) {
      const t = clamp((time - motion.start) / 1050, 0, 1);
      view.spread = motion.from + (motion.to - motion.from) * t * t * (3 - 2 * t);
      if (t === 1) {
        view.spread = motion.to;
        motion = null;
      }
    }
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height || !context) return;
    const active = spin || pointers.size || motion;
    const density = Math.min(window.devicePixelRatio || 1, 2,
      Math.sqrt((active ? 850000 : 1900000) / (width * height)));
    const w = Math.max(1, Math.round(width * density));
    const h = Math.max(1, Math.round(height * density));
    if (!image || image.width !== w || image.height !== h) {
      canvas.width = w;
      canvas.height = h;
      image = context.createImageData(w, h);
    }
    const point = renderer.render(view, w, h, image.data);
    context.putImageData(image, 0, 0);
    anchor.hidden = view.isolated || point.x < 0 || point.y < 0 || point.x > 1 || point.y > 1;
    anchor.style.left = point.x * 100 + "%";
    anchor.style.top = point.y * 100 + "%";
    const amount = view.isolated ? 0 : Math.round(view.spread * 100);
    slider.value = String(amount);
    slider.setAttribute("aria-valuetext", amount + "% separated");
    find("amount").textContent = amount + "%";
    find("magnification").textContent = Math.round(view.zoom * 100) + "%";
    find("mode").textContent = view.isolated ? "Isolated" :
      amount === 100 ? "Disassembled" : amount ? "Partially separated" : "Assembled";
    find("explode").textContent = (motion ? motion.to : amount) ? "Reassemble" : "Disassemble";
    find("zoom-in").disabled = view.zoom >= 4;
    find("zoom-out").disabled = view.zoom <= .55;
    find("spin").setAttribute("aria-pressed", String(spin));
    if (spin || motion) requestDraw();
  }

  function fit() {
    view.zoom = 1;
    view.panX = view.panY = 0;
  }
  function choose(i) {
    view.selected = (i + parts.length) % parts.length;
    const part = parts[view.selected];
    select.value = String(view.selected);
    find("index").textContent = (view.selected + 1) + " / " + parts.length;
    for (const prop of ["name", "tag", "description", "detail"]) {
      find(prop).textContent = part[prop];
    }
    slider.disabled = find("explode").disabled = view.isolated;
    find("isolate").textContent = view.isolated ? "Show all parts" : "Isolate component";
    if (view.isolated) fit();
    requestDraw();
  }
  function rotate(dx, dy) {
    spin = false;
    view.yaw += dx;
    view.pitch = clamp(view.pitch + dy, -1.55, 1.55);
    requestDraw();
  }
  function zoom(factor) {
    view.zoom = clamp(view.zoom * factor, .55, 4);
    requestDraw();
  }
  function reset() {
    spin = false;
    motion = null;
    Object.assign(view, startView);
    choose(startView.selected);
  }
  function isolate() {
    spin = false;
    motion = null;
    view.isolated = !view.isolated;
    fit();
    choose(view.selected);
  }
  function toggleSpin() {
    spin = !spin;
    previousTime = performance.now();
    requestDraw();
  }

  find("previous").onclick = () => choose(view.selected - 1);
  find("next").onclick = () => choose(view.selected + 1);
  select.onchange = () => choose(Number(select.value));
  find("isolate").onclick = isolate;
  find("reset").onclick = reset;
  find("spin").onclick = toggleSpin;
  find("zoom-in").onclick = () => zoom(1.2);
  find("zoom-out").onclick = () => zoom(1/1.2);
  find("explode").onclick = () => {
    const to = (motion ? motion.to : view.spread) ? 0 : 1;
    fit();
    if (reduced.matches) {
      motion = null;
      view.spread = to;
    } else {
      motion = {start:performance.now(), from:view.spread, to};
    }
    requestDraw();
  };
  slider.oninput = () => {
    motion = null;
    view.spread = Number(slider.value) / 100;
    requestDraw();
  };

  function pan(x, y) {
    view.panX = clamp(view.panX + x / stage.clientWidth, -.65, .65);
    view.panY = clamp(view.panY + y / stage.clientHeight, -.65, .65);
  }
  canvas.addEventListener("pointerdown", e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    spin = false;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    tap = pointers.size === 1 ? pointers.get(e.pointerId) : null;
    requestDraw();
  });
  canvas.addEventListener("pointermove", e => {
    const before = pointers.get(e.pointerId);
    if (!before) return;
    const x = e.clientX, y = e.clientY;
    if (tap && Math.hypot(x - tap.x, y - tap.y) < 4) return;
    tap = null;
    const dx = x - before.x, dy = y - before.y;
    pointers.set(e.pointerId, {x, y});
    if (pointers.size === 2) {
      for (const [id, other] of pointers) {
        if (id === e.pointerId) continue;
        const oldDistance = Math.hypot(other.x - before.x, other.y - before.y);
        const newDistance = Math.hypot(other.x - x, other.y - y);
        if (oldDistance > 1 && newDistance > 1) zoom(newDistance / oldDistance);
        pan(dx / 2, dy / 2);
      }
    } else if (e.shiftKey) pan(dx, dy);
    else rotate(-dx * .009, dy * .009);
    requestDraw();
  });
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (tap && e.type === "pointerup" && !view.isolated) {
      const rect = canvas.getBoundingClientRect();
      const part = renderer.pick((e.clientX-rect.left)/rect.width, (e.clientY-rect.top)/rect.height);
      if (part >= 0) choose(part);
    }
    tap = null;
    requestDraw();
  }
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) canvas.addEventListener(event, release);
  canvas.addEventListener("wheel", e => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY, -150, 150) * .0018));
  }, {passive:false});
  canvas.addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const action = {
      ArrowLeft:()=>rotate(.12,0), ArrowRight:()=>rotate(-.12,0),
      ArrowUp:()=>rotate(0,-.12), ArrowDown:()=>rotate(0,.12),
      "+":()=>zoom(1.15), "=":()=>zoom(1.15), "-":()=>zoom(1/1.15),
      Home:reset, " ":toggleSpin, i:isolate, I:isolate,
    }[e.key];
    if (action) {
      e.preventDefault();
      if (!e.repeat || e.key.length > 1 || "+=-".includes(e.key)) action();
    }
  });
  document.addEventListener("visibilitychange", requestDraw);
  new ResizeObserver(requestDraw).observe(stage);
  reset();
})();
