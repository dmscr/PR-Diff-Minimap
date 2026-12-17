/* PR-Diff Minimap: DOM scanner, minimap renderer, and scroll sync. */
(() => {
  "use strict";

  const ROUTE = /^\/[^/]+\/[^/]+\/pull\/\d+\/(files|changes)(\/|$)/;
  const COLORS = { add: "#2da44e", del: "#cf222e" };
  const MIN_MARK_PX = 2;
  const SNAP_PX = 6;

  // GitHub ships two diff UIs: the classic one and the newer React one.
  const CLASSIC = {
    add: ".js-file .blob-code-addition",
    del: ".js-file .blob-code-deletion",
  };
  const REACT_ROWS = 'tr.diff-line-row, tr[class*="diffLineRow"]';
  const react = (type) => {
    const t = `:is(.${type}, [data-diff-type="${type}"])`;
    return `:scope > td${t}, :scope > td > ${t}`;
  };
  const REACT = { add: react("addition"), del: react("deletion") };

  let root, canvas, slider;
  let blocks = []; // {type, top, bottom} in document coordinates
  let docHeight = 1;
  let scanTimer = 0, firstPending = 0, frame = 0;
  let dragging = false;
  let resizeObserver = null;

  const scroller = () => document.scrollingElement || document.documentElement;
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

  function collectRows() {
    const rows = { add: new Set(), del: new Set() };
    for (const type of ["add", "del"]) {
      for (const cell of document.querySelectorAll(CLASSIC[type])) {
        rows[type].add(cell.closest("tr") || cell);
      }
    }
    for (const row of document.querySelectorAll(REACT_ROWS)) {
      for (const type of ["add", "del"]) {
        if (row.querySelector(REACT[type])) rows[type].add(row);
      }
    }
    return rows;
  }

  function scan() {
    scanTimer = 0;
    firstPending = 0;
    if (!root) return;

    const rows = collectRows();
    const y0 = scroller().scrollTop;
    const next = [];

    for (const type of ["add", "del"]) {
      const spans = [];
      for (const row of rows[type]) {
        const r = row.getBoundingClientRect();
        if (r.height <= 0) continue; // collapsed or hidden file
        spans.push({ type, top: r.top + y0, bottom: r.bottom + y0 });
      }
      spans.sort((a, b) => a.top - b.top);
      let last = null;
      for (const s of spans) {
        if (last && s.top <= last.bottom + 2) {
          last.bottom = Math.max(last.bottom, s.bottom);
        } else {
          next.push((last = s));
        }
      }
    }

    blocks = next.sort((a, b) => a.top - b.top);
    docHeight = Math.max(scroller().scrollHeight, 1);
    paint();
    syncSlider();
  }

  // Debounced, but never postponed more than 600ms on a busy page.
  function scheduleScan() {
    const now = performance.now();
    if (!firstPending) firstPending = now;
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, Math.min(150, Math.max(0, firstPending + 600 - now)));
  }

  function paint() {
    const w = root.clientWidth, h = root.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Deletions use the left half and additions the right half,
    // so both stay visible when they share rows (split view).
    const scale = h / docHeight;
    for (const b of blocks) {
      const height = Math.max((b.bottom - b.top) * scale, MIN_MARK_PX);
      ctx.fillStyle = COLORS[b.type];
      ctx.fillRect(b.type === "del" ? 1 : w / 2, b.top * scale, w / 2 - 1, height);
    }
    root.dataset.blocks = String(blocks.length);
  }

  function syncSlider() {
    frame = 0;
    if (!root) return;
    const s = scroller();
    const h = root.clientHeight;
    const size = Math.min(h, Math.max(20, (s.clientHeight / s.scrollHeight) * h));
    const range = s.scrollHeight - s.clientHeight;
    const top = range > 0 ? (s.scrollTop / range) * (h - size) : 0;
    slider.style.height = `${size}px`;
    slider.style.transform = `translateY(${top}px)`;
  }

  function onScroll() {
    if (root && !frame) frame = requestAnimationFrame(syncSlider);
  }

  function scrollToPointer(clientY, isClick) {
    const s = scroller();
    const h = root.clientHeight;
    const y = clamp(clientY - root.getBoundingClientRect().top, 0, h);
    const scale = h / docHeight;
    let target = y / scale - s.clientHeight / 2;

    if (isClick) {
      let best = null, bestDist = SNAP_PX;
      for (const b of blocks) {
        const top = b.top * scale;
        const bottom = Math.max(b.bottom * scale, top + MIN_MARK_PX);
        const d = y < top ? top - y : y > bottom ? y - bottom : 0;
        if (d < bestDist || (!best && d <= bestDist)) { best = b; bestDist = d; }
      }
      if (best) {
        const size = best.bottom - best.top;
        if (size < s.clientHeight * 0.6) {
          target = best.top + size / 2 - s.clientHeight / 2;
        } else {
          // Big block: land on the clicked spot, but not above its start.
          target = Math.max(target, best.top - s.clientHeight * 0.2);
        }
      }
    }

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: clamp(target, 0, s.scrollHeight - s.clientHeight),
      behavior: isClick && !reduced ? "smooth" : "instant",
    });
  }

  function mount() {
    root = document.createElement("div");
    root.id = "prdm-root";
    root.title = "PR-Diff Minimap";
    root.setAttribute("aria-hidden", "true");
    canvas = document.createElement("canvas");
    canvas.id = "prdm-canvas";
    slider = document.createElement("div");
    slider.id = "prdm-viewport";
    root.append(canvas, slider);

    let startY = 0;
    root.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      root.setPointerCapture(e.pointerId);
      startY = e.clientY;
      dragging = false;
      scrollToPointer(e.clientY, true);
    });
    root.addEventListener("pointermove", (e) => {
      if (!root.hasPointerCapture(e.pointerId)) return;
      if (!dragging && Math.abs(e.clientY - startY) < 3) return;
      dragging = true;
      root.classList.add("prdm-dragging");
      scrollToPointer(e.clientY, false);
    });
    const end = () => {
      dragging = false;
      root?.classList.remove("prdm-dragging");
    };
    root.addEventListener("pointerup", end);
    root.addEventListener("pointercancel", end);
    root.addEventListener("lostpointercapture", end);

    document.documentElement.append(root);
    resizeObserver = new ResizeObserver(scheduleScan);
    resizeObserver.observe(document.body);
    resizeObserver.observe(root);
    scan();
  }

  function unmount() {
    resizeObserver?.disconnect();
    resizeObserver = null;
    clearTimeout(scanTimer);
    scanTimer = firstPending = 0;
    root?.remove();
    root = canvas = slider = null;
    blocks = [];
  }

  function update() {
    if (!ROUTE.test(location.pathname)) {
      if (root) unmount();
      return;
    }
    if (root && !root.isConnected) unmount();
    if (!root) return mount();
    // Turbo can replace <body>; observing the same node twice is a no-op.
    resizeObserver.observe(document.body);
    scheduleScan();
  }

  new MutationObserver((records) => {
    if (root && records.every((r) => root.contains(r.target))) return;
    if (root || ROUTE.test(location.pathname)) update();
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "hidden", "open", "style", "data-details-container-group"],
  });

  for (const ev of ["turbo:load", "turbo:render", "pjax:end"]) {
    document.addEventListener(ev, update);
  }
  window.addEventListener("popstate", update);
  window.addEventListener("resize", () => root && scheduleScan());
  window.addEventListener("scroll", onScroll, { passive: true });

  update();
})();
