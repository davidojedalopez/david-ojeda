// Treat a wrapped link as one stroke in reading order, not one per line.
(() => {
  const hover = matchMedia("(any-hover: hover) and (forced-colors: none)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const strokes = new Map();

  function measure(link) {
    // Use text, not the full click target of flex links (books and navigation).
    const text = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const rects = [];
    while (text.nextNode()) {
      range.selectNodeContents(text.currentNode);
      for (const rect of range.getClientRects()) {
        if (rect.width) rects.push(rect);
      }
    }
    return rects;
  }

  function line(rect, start, scale, color) {
    const canvas = document.createElement("canvas");
    canvas.className = "long-swell";
    canvas.setAttribute("aria-hidden", "true");
    const { width, left, bottom } = rect;
    const height = 9 * scale;
    Object.assign(canvas.style, {
      left: `${left + scrollX}px`, top: `${bottom + scrollY}px`,
      width: `${width}px`, height: `${height}px`,
    });
    canvas.width = Math.ceil(width * devicePixelRatio);
    canvas.height = Math.ceil(height * devicePixelRatio);
    const ctx = canvas.getContext("2d");
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.28;
    // Repeat the broad, uneven curves without stretching the last wave.
    const cycle = "c34 6 67 -10 99 0 c31 6 73 -9 101 0 ";
    const path = new Path2D("M0 5 " + cycle.repeat(Math.ceil(width / (200 * scale))));
    document.body.append(canvas);

    function paint(from, to, draw) {
      if (to <= start || from >= start + width) return;
      ctx.clearRect(from - start, 0, to - from, height);
      if (!draw) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(from - start, 0, to - from, height);
      ctx.clip();
      ctx.scale(scale, height / 10);
      ctx.stroke(path);
      ctx.restore();
    }
    return { rect, start, canvas, paint };
  }

  function remove(link) {
    const stroke = strokes.get(link);
    cancelAnimationFrame(stroke.frame);
    for (const part of stroke.lines) part.canvas.remove();
    link.classList.remove("drawing");
    strokes.delete(link);
  }

  function createStroke(link) {
    const rects = measure(link);
    if (!rects.length) return;
    const scale = link.matches(".site-title") ? 1.55 : 1;
    const color = getComputedStyle(link).getPropertyValue("--accent").trim();
    const stroke = { lines: [], length: 0, scrollX, scrollY };
    for (const rect of rects) {
      stroke.lines.push(line(rect, stroke.length, scale, color));
      stroke.length += rect.width;
    }
    strokes.set(link, stroke);
    link.classList.add("drawing");
    return stroke;
  }

  function crossingPoint(stroke, event) {
    // Convert back to the viewport where the stroke was measured.
    const px = event.clientX + scrollX - stroke.scrollX;
    const py = event.clientY + scrollY - stroke.scrollY;
    // Project the pointer onto the nearest text fragment at each crossing.
    let distance = Infinity;
    let origin = 0;
    for (const { rect, start } of stroke.lines) {
      const x = Math.max(rect.left, Math.min(rect.right, px));
      const y = Math.max(rect.top, Math.min(rect.bottom, py));
      const d = Math.hypot(px - x, py - y);
      if (d < distance) {
        distance = d;
        origin = start + x - rect.left;
      }
    }
    return origin;
  }

  function animate(link, event, draw) {
    const stroke = strokes.get(link) || (draw && createStroke(link));
    if (!stroke) return;
    const origin = event ? crossingPoint(stroke, event) : 0;

    // Keep the ink already on screen if the pointer reverses mid-stroke.
    cancelAnimationFrame(stroke.frame);
    const start = performance.now();
    const duration = draw ? 340 : 260;
    function tick(now) {
      const t = !event || reduced.matches ? 1 : Math.min(1, Math.max(0, now - start) / duration);
      const spread = t * (1.5 - .5 * t);
      const from = origin * (1 - spread);
      const to = origin + (stroke.length - origin) * spread;
      for (const part of stroke.lines) part.paint(from, to, draw);
      if (t < 1) stroke.frame = requestAnimationFrame(tick);
      else if (!draw) remove(link);
    }
    tick(start);
  }

  function cross(event) {
    if (!hover.matches || event.pointerType === "touch") return;
    const link = event.target.closest("a[href]");
    if (!link || link.contains(event.relatedTarget)) return;
    animate(link, event, event.type === "pointerover");
  }
  document.addEventListener("pointerover", cross);
  document.addEventListener("pointerout", cross);

  function reset() {
    for (const link of strokes.keys()) remove(link);
  }
  function reflow() {
    const active = [...strokes.keys()].find(link => link.matches(":hover"));
    reset();
    if (active && hover.matches) animate(active, null, true);
  }
  window.addEventListener("resize", reflow);
  window.addEventListener("pagehide", reset);
  hover.addEventListener("change", reset);
  document.fonts.addEventListener("loadingdone", reflow);
  document.getElementById("headings-only").addEventListener("change", reflow);
})();