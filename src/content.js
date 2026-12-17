(() => {
  "use strict";

  const MINIMAP_WIDTH_REST = 14;
  const MINIMAP_WIDTH_EXPANDED = 22;
  const ADDITION_COLOR = "rgba(46, 160, 67, 0.9)";
  const DELETION_COLOR = "rgba(248, 81, 73, 0.9)";
  const DEBOUNCE_MS = 120;

  let containerEl = null;
  let canvasEl = null;
  let viewportEl = null;
  let ctx = null;

  let isDragging = false;
  let recalcTimer = null;
  let resizeObserver = null;
  let mutationObserver = null;
  let observedTarget = null;
  let lastUrl = window.location.href;

  function isPrFilesPage() {
    return /^\/[^/]+\/[^/]+\/pull\/\d+\/files(?:\/|$)/.test(window.location.pathname);
  }

  function ensureMinimapDom() {
    if (containerEl && document.body.contains(containerEl)) {
      return;
    }

    containerEl = document.createElement("div");
    containerEl.id = "pr-diff-minimap-container";
    containerEl.setAttribute("aria-hidden", "true");
    containerEl.title = "PR-Diff Minimap: Click or drag to jump";

    canvasEl = document.createElement("canvas");
    canvasEl.id = "pr-diff-minimap-canvas";
    ctx = canvasEl.getContext("2d");

    viewportEl = document.createElement("div");
    viewportEl.id = "pr-diff-minimap-viewport";

    containerEl.appendChild(canvasEl);
    containerEl.appendChild(viewportEl);
    document.body.appendChild(containerEl);

    bindMinimapEvents();
  }

  function removeMinimapDom() {
    document.body.classList.remove("pr-diff-minimap-active");
    if (containerEl) {
      containerEl.remove();
      containerEl = null;
      canvasEl = null;
      viewportEl = null;
      ctx = null;
    }
    isDragging = false;
  }

  function scrollToClientY(clientY) {
    if (!containerEl) return;

    const rect = containerEl.getBoundingClientRect();
    const clampedY = Math.max(0, Math.min(clientY - rect.top, rect.height));
    const ratio = rect.height > 0 ? clampedY / rect.height : 0;

    const docHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    );
    const maxScrollTop = Math.max(0, docHeight - window.innerHeight);
    const targetScrollTop = ratio * docHeight - window.innerHeight * 0.5;

    window.scrollTo({
      top: Math.max(0, Math.min(targetScrollTop, maxScrollTop)),
      behavior: isDragging ? "auto" : "smooth"
    });
  }

  function bindMinimapEvents() {
    if (!containerEl) return;

    containerEl.addEventListener("mousedown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      isDragging = true;
      containerEl.classList.add("is-dragging");
      scrollToClientY(event.clientY);
    });

    window.addEventListener("mousemove", (event) => {
      if (!isDragging) return;
      scrollToClientY(event.clientY);
    });

    window.addEventListener("mouseup", () => {
      if (!isDragging) return;
      isDragging = false;
      if (containerEl) {
        containerEl.classList.remove("is-dragging");
      }
      updateViewportBox();
    });
  }

  function collectDiffMarkers() {
    const docHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    );
    if (docHeight <= 0) return { markers: [], docHeight: 1 };

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const markers = [];

    // Query file containers first to ensure we only collect markers inside PR diff files
    const fileContainers = document.querySelectorAll(
      ".js-file, [data-testid='file-tree-container'] ~ * .file, [data-tagsearch-path]"
    );

    const scopes = fileContainers.length > 0 ? Array.from(fileContainers) : [document];

    for (const scope of scopes) {
      // Skip collapsed file bodies if hidden
      const diffBody = scope.querySelector(".js-file-content, .data.highlight.blob-wrapper");
      if (diffBody && (diffBody.offsetParent === null || getComputedStyle(diffBody).display === "none")) {
        continue;
      }

      const rows = scope.querySelectorAll(
        ".blob-code-addition, .blob-code-deletion, tr.blob-code-addition, tr.blob-code-deletion"
      );

      for (const row of rows) {
        const isAddition = row.classList.contains("blob-code-addition");
        const isDeletion = row.classList.contains("blob-code-deletion");
        if (!isAddition && !isDeletion) continue;

        const rect = row.getBoundingClientRect();
        if (rect.height <= 0) continue;

        const docTop = rect.top + scrollY;
        markers.push({
          type: isAddition ? "add" : "del",
          top: docTop,
          height: rect.height
        });
      }
    }

    return { markers, docHeight };
  }

  function resizeCanvas() {
    if (!containerEl || !canvasEl || !ctx) return;

    const cssWidth = containerEl.classList.contains("is-dragging") || containerEl.matches(":hover")
      ? MINIMAP_WIDTH_EXPANDED
      : MINIMAP_WIDTH_REST;
    const cssHeight = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;

    const targetWidth = Math.round(cssWidth * dpr);
    const targetHeight = Math.round(cssHeight * dpr);

    if (canvasEl.width !== targetWidth || canvasEl.height !== targetHeight) {
      canvasEl.width = targetWidth;
      canvasEl.height = targetHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { cssWidth, cssHeight };
  }

  function renderMinimap() {
    if (!isPrFilesPage()) {
      removeMinimapDom();
      return;
    }

    ensureMinimapDom();
    document.body.classList.add("pr-diff-minimap-active");

    const dimensions = resizeCanvas();
    if (!dimensions || !ctx) return;

    const { cssWidth, cssHeight } = dimensions;
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const { markers, docHeight } = collectDiffMarkers();
    const scale = cssHeight / docHeight;

    // Group adjacent same-type markers into clean visual blocks
    let current = null;
    for (const marker of markers) {
      const y = marker.top * scale;
      const h = Math.max(1.5, marker.height * scale);

      if (
        current &&
        current.type === marker.type &&
        y <= current.y + current.h + 1
      ) {
        const bottom = Math.max(current.y + current.h, y + h);
        current.h = bottom - current.y;
      } else {
        if (current) flushMarker(current, cssWidth);
        current = { type: marker.type, y, h };
      }
    }
    if (current) flushMarker(current, cssWidth);

    updateViewportBox();
  }

  function flushMarker(block, cssWidth) {
    if (!ctx) return;
    ctx.fillStyle = block.type === "add" ? ADDITION_COLOR : DELETION_COLOR;

    if (block.type === "add") {
      // Additions slightly toward the right side of the minimap strip
      const x = Math.floor(cssWidth * 0.35);
      const w = Math.max(3, Math.ceil(cssWidth * 0.65));
      ctx.fillRect(x, block.y, w, Math.max(1.5, block.h));
    } else {
      // Deletions slightly toward the left side of the minimap strip
      const x = 0;
      const w = Math.max(3, Math.ceil(cssWidth * 0.65));
      ctx.fillRect(x, block.y, w, Math.max(1.5, block.h));
    }
  }

  function updateViewportBox() {
    if (!viewportEl || !containerEl) return;

    const docHeight = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    );
    const trackHeight = containerEl.clientHeight || window.innerHeight;

    if (docHeight <= 0) {
      viewportEl.style.top = "0px";
      viewportEl.style.height = `${trackHeight}px`;
      return;
    }

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const rawHeight = (window.innerHeight / docHeight) * trackHeight;
    const boxHeight = Math.max(20, Math.min(trackHeight, rawHeight));
    const maxBoxTop = Math.max(0, trackHeight - boxHeight);
    const scrollRatio =
      docHeight > window.innerHeight
        ? scrollY / (docHeight - window.innerHeight)
        : 0;
    const boxTop = Math.max(0, Math.min(maxBoxTop, scrollRatio * maxBoxTop));

    viewportEl.style.top = `${boxTop}px`;
    viewportEl.style.height = `${boxHeight}px`;
  }

  function scheduleRecalculate() {
    clearTimeout(recalcTimer);
    recalcTimer = setTimeout(() => {
      attachObservers();
      renderMinimap();
    }, DEBOUNCE_MS);
  }

  function attachObservers() {
    const nextTarget =
      document.querySelector("#files, .js-diff-progressive-container, main") ||
      document.body;

    if (observedTarget === nextTarget && mutationObserver && resizeObserver) {
      return;
    }

    if (mutationObserver) mutationObserver.disconnect();
    if (resizeObserver) resizeObserver.disconnect();

    observedTarget = nextTarget;

    mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.target &&
          containerEl &&
          containerEl.contains(mutation.target)
        ) {
          continue;
        }
        scheduleRecalculate();
        break;
      }
    });

    mutationObserver.observe(observedTarget, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "open"]
    });

    resizeObserver = new ResizeObserver(() => {
      scheduleRecalculate();
    });

    resizeObserver.observe(document.documentElement);
    if (document.body) {
      resizeObserver.observe(document.body);
    }
  }

  function handleNavigationCheck() {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      scheduleRecalculate();
    }
  }

  // Listen to scroll, resize, and GitHub Turbo / PJAX / History SPA events
  window.addEventListener("scroll", updateViewportBox, { passive: true });
  window.addEventListener("resize", scheduleRecalculate, { passive: true });
  window.addEventListener("popstate", handleNavigationCheck);
  window.addEventListener("turbo:load", scheduleRecalculate);
  window.addEventListener("turbo:render", scheduleRecalculate);
  window.addEventListener("pjax:end", scheduleRecalculate);

  // Fallback URL watcher for pushState / replaceState SPA transitions
  setInterval(handleNavigationCheck, 500);

  // Initial boot
  scheduleRecalculate();
})();