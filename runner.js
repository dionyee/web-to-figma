(async () => {
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const options = window.__webToFigmaCaptureOptions || {};
  const controller = options.controller = new AbortController();
  const {signal} = controller;
  // Stop waiting for shared proxy requests without cancelling other tabs' work.
  options.waitForResource = promise => {
    const aborted = () => rejectWait(signal.reason);
    let rejectWait;
    const interrupted = new Promise((_, reject) => {
      rejectWait = reject;
      if (signal.aborted) aborted();
      else signal.addEventListener("abort", aborted, {once: true});
    });
    return Promise.race([promise, interrupted]).finally(() => signal.removeEventListener("abort", aborted));
  };
  const selector = options.selector || "body";
  const fullPage = selector === "body" || selector === "html";
  const iconCompat = options.enhanceSvg ? window.__webToFigmaIconCompat : null;
  const viewportStyleId = "__web_to_figma_capture_viewport_style__";
  const originalX = window.scrollX, originalY = window.scrollY;
  const started = performance.now();
  const preparation = { scrollRegions: 0, scrollSteps: 0, recoveredContainers: 0, warnings: [], mode: fullPage ? "lazy-scroll" : "element" };
  const savedScrolls = [];
  const capturedRoots = [];
  let serializationRestore, contentAdded = false;
  const imageAttrs = new Map();
  let scrollObserver, removedContent = 0;
  const instantScroll = (el, x, y) => el?.scrollTo({ left: x, top: y, behavior: "instant" });
  const ignored = el => {
    for (let node = el; node; node = node.parentElement || node.getRootNode()?.host) {
      if (node.id === "__figma_capture_toolbar__" || node.getAttribute?.("data-h2d-ignore") === "true") return true;
    }
    return false;
  };
  const pathFor = el => {
    const path = [];
    for (let node = el; node && node !== document.documentElement;) {
      if (node.parentElement) { path.unshift([...node.parentElement.children].indexOf(node)); node = node.parentElement; }
      else if (node.getRootNode()?.host) { path.unshift("shadow", [...node.getRootNode().children].indexOf(node)); node = node.getRootNode().host; }
      else return null;
    }
    return path;
  };
  const atPath = path => {
    let node = document.documentElement;
    for (const part of path || []) { node = part === "shadow" ? node?.shadowRoot : node?.children?.[part]; if (!node) break; }
    return node;
  };
  const resolveScroll = state => {
    if (state.el.isConnected) return state.el;
    const same = node => node?.tagName === state.tag && node.id === state.id && node.getAttribute("role") === state.role && node.getAttribute("class") === state.className;
    if (state.id) {
      const root = state.tree instanceof ShadowRoot ? atPath(state.hostPath)?.shadowRoot : document;
      const matches = root?.querySelectorAll("#" + CSS.escape(state.id));
      if (matches?.length === 1 && same(matches[0])) return matches[0];
    }
    const node = state.path && atPath(state.path);
    return same(node) ? node : null;
  };
  const remember = el => {
    if (savedScrolls.some(state => state.el === el || resolveScroll(state) === el)) return;
    const tree = el.getRootNode();
    savedScrolls.push({ el, x: el.scrollLeft, y: el.scrollTop, tag: el.tagName, id: el.id,
      role: el.getAttribute("role"), className: el.getAttribute("class"), path: pathFor(el), tree,
      hostPath: tree instanceof ShadowRoot ? pathFor(tree.host) : null });
  };
  // Snapshot all existing scroll regions before moving any ancestor. A reactive
  // page may replace a later region while an earlier one is being prepared.
  const snapshot = root => {
    capturedRoots.push(root);
    for (const el of root.querySelectorAll("*")) {
      if (ignored(el)) continue;
      if (el.shadowRoot) snapshot(el.shadowRoot);
      if (el === document.scrollingElement || el.scrollTop || el.scrollLeft ||
        (el.clientWidth > 0 && el.clientHeight > 0 && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2))) remember(el);
    }
  };
  snapshot(document);
  const hasVisibleDialog = capturedRoots.some(root => [...root.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],.ant-modal,.ant-drawer,.el-dialog,.el-drawer,.vxe-modal--box,.ivu-modal,.van-popup')].some(el => {
    if (ignored(el)) return false;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden" && s.opacity !== "0";
  }));
  if (fullPage && hasVisibleDialog) preparation.mode = "preserve-dialog";
  const inPosition = () => Math.abs(scrollX - originalX) <= 1 && Math.abs(scrollY - originalY) <= 1 && savedScrolls.every(state => {
    const el = resolveScroll(state);
    return el === state.el && Math.abs(el.scrollLeft - state.x) <= 1 && Math.abs(el.scrollTop - state.y) <= 1;
  });
  const restoreScrolls = async () => {
    if (inPosition()) return true;
    let stable = 0;
    for (let pass = 0; pass < 5; pass++) {
      window.scrollTo({ left: originalX, top: originalY, behavior: "instant" });
      for (const state of savedScrolls) {
        const el = resolveScroll(state);
        if (!el) continue;
        if (el !== state.el && !state.recovered) { state.recovered = true; preparation.recoveredContainers++; }
        if (Math.abs(el.scrollLeft - state.x) > 1 || Math.abs(el.scrollTop - state.y) > 1) instantScroll(el, state.x, state.y);
      }
      await settleFrames();
      const intact = Math.abs(scrollX - originalX) <= 1 && Math.abs(scrollY - originalY) <= 1 && savedScrolls.every(state => {
        const el = resolveScroll(state);
        return el && Math.abs(el.scrollLeft - state.x) <= 1 && Math.abs(el.scrollTop - state.y) <= 1;
      });
      stable = intact ? stable + 1 : 0;
      if (stable >= 2) return true;
    }
    return false;
  };
  const settleFrames = () => new Promise(resolve => {
    let first, second;
    const finish = () => { clearTimeout(timer); cancelAnimationFrame(first); cancelAnimationFrame(second); resolve(); };
    const timer = setTimeout(finish, 100);
    first = requestAnimationFrame(() => { second = requestAnimationFrame(finish); });
  });
  const phase = text => chrome.runtime.sendMessage({
    type: "FIGMA_CAPTURE_STAGE", requestId: options.requestId, text,
  }).catch(() => {});
  if (!window.figma?.serializeForDesign || !window.figma?.copyPayloadForDesign) {
    throw new Error("采集器接口不可用，请刷新网页重试");
  }
  const assertViewport = async (commit = false) => {
    const validation = await chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_VALIDATE_VIEWPORT", requestId: options.requestId, commit });
    if (!validation?.ok) throw new Error(validation?.error || "采集宽度校验失败");
  };
  try {
    await assertViewport();
    if (!options.skipPreparation && fullPage) await phase("正在加载页面内容…");
    if (Number.isInteger(options.captureWidth)) {
      const style = document.createElement("style");
      style.id = viewportStyleId;
      style.setAttribute("data-h2d-ignore", "true");
      style.setAttribute("data-figma-capture-ignore", "true");
      style.textContent = `html,body{width:${options.captureWidth}px!important;min-width:${options.captureWidth}px!important}html{overflow-y:scroll!important;scrollbar-width:none!important}html::-webkit-scrollbar{width:0!important;height:0!important}`;
      (document.head || document.documentElement).appendChild(style);
      await settleFrames();
      await assertViewport();
    }
    if (fullPage && !options.skipPreparation && !hasVisibleDialog) {
      scrollObserver = new MutationObserver(records => {
        for (const record of records) {
          if (record.target.parentElement?.closest('[data-h2d-ignore="true"],#__figma_capture_toolbar__')) continue;
          if (record.addedNodes.length) contentAdded = true;
          for (const node of record.removedNodes) if ((node.textContent || "").trim().length > 2 || node.nodeName === "IMG") removedContent++;
        }
      });
      scrollObserver.observe(document.documentElement, { childList: true, subtree: true });
      for (const root of capturedRoots) if (root !== document) scrollObserver.observe(root, { childList: true, subtree: true });
      // Bounded preparation of real scroll containers; no viewport/zoom changes.
      const seen = new WeakSet(), queue = [];
      const discover = root => {
        for (const el of root.querySelectorAll("*")) {
          if (ignored(el)) continue;
          if (el.shadowRoot) discover(el.shadowRoot);
          if (seen.has(el) || el.matches('textarea,select,[contenteditable="true"],[role="listbox"],[role="combobox"]')) continue;
          const s = getComputedStyle(el);
          if (el === document.scrollingElement || (el.clientWidth > 60 && el.clientHeight > 60 && s.display !== "none" && s.visibility !== "hidden" &&
            ((el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(s.overflowY)) ||
             (el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(s.overflowX))))) { seen.add(el); queue.push(el); }
        }
      };
      discover(document);
      let nextReport = performance.now() + 750;
      const deadline = performance.now() + 15000;
      for (let index = 0; index < queue.length && index < 16; index++) {
        const el = queue[index];
        if (!el.isConnected) continue;
        remember(el);
        preparation.scrollRegions++;
        if (el.scrollLeft || el.scrollTop) { instantScroll(el, 0, 0); await settleFrames(); }
        for (const axis of ["y", "x"]) {
          let stable = 0, lastExtent = -1, reached = false;
          for (let step = 0; step < 70 && performance.now() < deadline; step++) {
            signal.throwIfAborted();
            const extent = Math.max(0, axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth);
            const position = axis === "y" ? el.scrollTop : el.scrollLeft;
            if (position >= extent - 1) {
              stable = extent === lastExtent ? stable + 1 : 0; lastExtent = extent;
              if (stable >= 2 || extent === 0) { reached = true; break; }
              await delay(90); continue;
            }
            stable = 0;
            const next = Math.min(extent, position + Math.max(160, (axis === "y" ? el.clientHeight : el.clientWidth) * .8));
            instantScroll(el, axis === "x" ? next : el.scrollLeft, axis === "y" ? next : el.scrollTop);
            preparation.scrollSteps++;
            if (performance.now() >= nextReport) {
              void phase(`正在加载内容 · 已滚动 ${preparation.scrollSteps} 次`);
              nextReport = performance.now() + 750;
            }
            await settleFrames();
          }
          if (!reached) preparation.warnings.push("滚动加载达到准备上限，部分内容可能未加载");
        }
        if (contentAdded) { contentAdded = false; discover(document); }
        if (performance.now() >= deadline) break;
      }
      if (queue.length > preparation.scrollRegions) preparation.warnings.push("部分滚动区域未遍历");
      await restoreScrolls();
      scrollObserver.disconnect();
      if (removedContent > 3) preparation.warnings.push("滚动时检测到内容替换，虚拟列表可能仅包含当前已挂载条目");
    }
    // Frame identity must be bound before serializing the parent. Do not
    // serialize (or write) a throwaway copy while preparing the page.
    const needsFrames = () => options.initialPass && (options.initialPass === "frame" ||
      window.frames.length || capturedRoots.some(root => root.querySelector("iframe,frame")));
    const deferMerge = () => ({success: true, needsFrames: true, preparation, warnings: [...new Set(preparation.warnings)]});
    signal.throwIfAborted();
    if (needsFrames()) return deferMerge();
    const selectedRoot = fullPage ? document : (window.figma.resolveCaptureElement?.(selector) || document.querySelector(selector));
    if (!selectedRoot) throw new Error("所选元素已变化，请重新选择");
    const images = [...selectedRoot.querySelectorAll("img")];
    if (selectedRoot instanceof HTMLImageElement) images.push(selectedRoot);
    // Share one bounded decode budget with the serializer, even for new images.
    const deadline = performance.now() + 3500;
    const pending = new Map();
    const waitFor = async (promise, ms) => {
      let timer;
      const timeout = new Promise(resolve => { timer = setTimeout(resolve, Math.max(0, ms)); });
      try {
        await options.waitForResource(Promise.race([promise.catch(() => {}), timeout]));
      } finally {
        clearTimeout(timer);
      }
    };
    options.decodeImages = imgs => {
      const jobs = [];
      for (const img of imgs) {
        if (!imageAttrs.has(img)) imageAttrs.set(img, img.getAttribute("loading"));
        if (img.loading === "lazy" && !img.complete) img.loading = "eager";
        const src = img.currentSrc || img.src;
        if (!src && !img.srcset) continue;
        if (pending.get(img)?.src !== src) pending.set(img, {src, promise: img.decode()});
        jobs.push(pending.get(img).promise);
      }
      return waitFor(Promise.allSettled(jobs), deadline - performance.now());
    };
    if (images.some(img => !img.complete) || document.fonts?.status === "loading") await phase("正在加载图片和字体…");
    await Promise.all([options.decodeImages(images), document.fonts?.status === "loading" && waitFor(document.fonts.ready, 3000)]);
    signal.throwIfAborted();
    if (images.some(img => !img.complete || (img.currentSrc && !img.naturalWidth))) preparation.warnings.push("部分图片未加载");
    // Enhance only the requested subtree after lazy content has been prepared.
    if (iconCompat?.begin) await phase("正在处理图标…");
    const iconStats = iconCompat?.begin ? await iconCompat.begin(selectedRoot) : null;
    signal.throwIfAborted();
    await settleFrames();
    // Do not serialize a scrolled-away form and then call the copy successful.
    // Recheck after resources/icons settle, since they can trigger another render.
    serializationRestore = async () => {
      if (!await restoreScrolls()) throw new Error("页面在采集准备期间改变了滚动区域，无法恢复原始位置。已停止复制，请待页面稳定后重试。");
    };
    await serializationRestore();
    const prepared = performance.now();
    await phase("正在生成图层…");
    await assertViewport();
    // The serializer may await img.decode() again. Restore after that wait too,
    // immediately before it measures DOM geometry.
    window.__webToFigmaRestoreForSerialization = serializationRestore;
    let payload = await window.figma.serializeForDesign(selector);
    signal.throwIfAborted();
    if (needsFrames()) return deferMerge();
    if (iconStats || fullPage || !options.storeOnly) {
      const parsed = JSON.parse(payload);
      if (parsed.diagnostics?.failures?.length) preparation.warnings.push("部分资源未采集");
      parsed.diagnostics = { ...(parsed.diagnostics || {}), iconStats, preparation };
      if (options.initialPass) parsed.diagnostics.frameCapture = {merged: 0, frames: [], warnings: [...new Set(preparation.warnings)]};
      payload = JSON.stringify(parsed);
    }
    const serialized = performance.now();
    if (typeof payload !== "string" || !payload.length) throw new Error("采集返回空数据");
    if (options.initialPass && payload.length > 80 * 1024 * 1024) throw new Error("页面数据超过 80 MB 限制");
    if (options.storeOnly) window.__webToFigmaFramePayload = payload;
    else {
      await assertViewport(true);
      await window.figma.copyPayloadForDesign(payload);
    }
    return {
      success: true, length: payload.length, iconStats, preparation, warnings: [...new Set(preparation.warnings)],
      // Blob.size avoids allocating another full UTF-8 buffer only to count bytes.
      payloadBytes: new Blob([payload]).size,
      timings: { prepareMs: Math.round(prepared - started), serializeMs: Math.round(serialized - prepared), totalMs: Math.round(performance.now() - started) },
    };
  } catch (error) {
    return { success: false, error: String(error?.message || error) };
  } finally {
    for (const [img, loading] of imageAttrs) {
      if (loading === "lazy" && img.loading === "eager") img.setAttribute("loading", loading);
    }
    const restored = await restoreScrolls();
    if (!restored) preparation.warnings.push("页面布局变化后未能完全恢复滚动位置");
    scrollObserver?.disconnect();
    delete window.__w2fSelectedElement;
    if (window.__webToFigmaRestoreForSerialization === serializationRestore) delete window.__webToFigmaRestoreForSerialization;
    document.getElementById(viewportStyleId)?.remove();
    delete window.__webToFigmaCaptureOptions;
    if (iconCompat?.end) iconCompat.end();
  }
})();
