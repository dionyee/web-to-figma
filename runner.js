(async () => {
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const options = window.__webToFigmaCaptureOptions || {};
  const selector = options.selector || "body";
  const fullPage = selector === "body" || selector === "html";
  const iconCompat = options.enhanceSvg ? window.__webToFigmaIconCompat : null;
  const viewportStyleId = "__web_to_figma_capture_viewport_style__";
  const originalX = window.scrollX, originalY = window.scrollY;
  const started = performance.now();
  const preparation = { scrollRegions: 0, scrollSteps: 0, recoveredContainers: 0, warnings: [], mode: fullPage ? "lazy-scroll" : "element" };
  const savedScrolls = [];
  const capturedRoots = [];
  let serializationRestore;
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
  const restoreScrolls = async () => {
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
  const assertViewport = async () => {
    const validation = await chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_VALIDATE_VIEWPORT" });
    if (!validation?.ok) throw new Error(validation?.error || "采集宽度校验失败");
  };
  try {
    await assertViewport();
    await phase(options.enhanceSvg ? "正在准备 SVG 和页面资源…" : "正在准备页面资源…");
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
          for (const node of record.removedNodes) if ((node.textContent || "").trim().length > 2 || node.nodeName === "IMG") removedContent++;
        }
      });
      scrollObserver.observe(document.documentElement, { childList: true, subtree: true });
      // Bounded preparation of real scroll containers; no viewport/zoom changes.
      const seen = new Set(), queue = [];
      const discover = root => {
        for (const el of root.querySelectorAll("*")) {
          if (el.shadowRoot) discover(el.shadowRoot);
          if (seen.has(el) || ignored(el) || el.matches('textarea,select,[contenteditable="true"],[role="listbox"],[role="combobox"]')) continue;
          const s = getComputedStyle(el);
          if (el === document.scrollingElement || (el.clientWidth > 60 && el.clientHeight > 60 && s.display !== "none" && s.visibility !== "hidden" &&
            ((el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(s.overflowY)) ||
             (el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(s.overflowX))))) { seen.add(el); queue.push(el); }
        }
      };
      discover(document);
      const deadline = performance.now() + 15000;
      for (let index = 0; index < queue.length && index < 16; index++) {
        const el = queue[index];
        if (!el.isConnected) continue;
        remember(el);
        preparation.scrollRegions++;
        if (el.scrollLeft || el.scrollTop) { instantScroll(el, 0, 0); await delay(160); }
        for (const axis of ["y", "x"]) {
          let stable = 0, lastExtent = -1, reached = false;
          for (let step = 0; step < 70 && performance.now() < deadline; step++) {
            const extent = Math.max(0, axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth);
            const position = axis === "y" ? el.scrollTop : el.scrollLeft;
            if (position >= extent - 1) {
              stable = extent === lastExtent ? stable + 1 : 0; lastExtent = extent;
              if (stable >= 2 || extent === 0) { reached = true; break; }
              await delay(160); continue;
            }
            stable = 0;
            const next = Math.min(extent, position + Math.max(160, (axis === "y" ? el.clientHeight : el.clientWidth) * .8));
            instantScroll(el, axis === "x" ? next : el.scrollLeft, axis === "y" ? next : el.scrollTop);
            preparation.scrollSteps++;
            await delay(160);
          }
          if (!reached) preparation.warnings.push("滚动加载达到准备上限，部分内容可能未加载");
        }
        discover(document);
        if (performance.now() >= deadline) break;
      }
      if (queue.length > preparation.scrollRegions) preparation.warnings.push("部分滚动区域未遍历");
      await restoreScrolls();
      scrollObserver.disconnect();
      if (removedContent > 3) preparation.warnings.push("滚动时检测到内容替换，虚拟列表可能仅包含当前已挂载条目");
    }
    const selectedRoot = fullPage ? document : (window.figma.resolveCaptureElement?.(selector) || document.querySelector(selector));
    if (!selectedRoot) throw new Error("所选元素已变化，请重新选择");
    const images = [...selectedRoot.querySelectorAll("img")];
    if (selectedRoot instanceof HTMLImageElement) images.push(selectedRoot);
    const imageReady = Promise.allSettled(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => {
      const done = () => {
        clearTimeout(timer);
        img.removeEventListener("load", done);
        img.removeEventListener("error", done);
        resolve();
      };
      const timer = setTimeout(done, 10000);
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    })));
    const fontsReady = document.fonts?.status === "loading" ? new Promise(resolve => {
      const timer = setTimeout(resolve, 3000);
      document.fonts.ready.then(() => { clearTimeout(timer); resolve(); }, () => { clearTimeout(timer); resolve(); });
    }) : Promise.resolve();
    await Promise.all([imageReady, fontsReady]);
    if (images.some(img => !img.complete || (img.currentSrc && !img.naturalWidth))) preparation.warnings.push("部分图片未能加载，请检查采集结果");
    // Enhance only the requested subtree after lazy content has been prepared.
    const iconStats = iconCompat?.begin ? await iconCompat.begin(selectedRoot) : null;
    if (!fullPage) await delay(350);
    await settleFrames();
    // Do not serialize a scrolled-away form and then call the copy successful.
    // Recheck after resources/icons settle, since they can trigger another render.
    serializationRestore = async () => {
      if (!await restoreScrolls()) throw new Error("页面在采集准备期间改变了滚动区域，无法恢复原始位置。已停止复制，请待页面稳定后重试。");
    };
    await serializationRestore();
    const prepared = performance.now();
    await phase(fullPage ? "正在采集页面…" : "正在采集所选元素…");
    await assertViewport();
    // The serializer may await img.decode() again. Restore after that wait too,
    // immediately before it measures DOM geometry.
    window.__webToFigmaRestoreForSerialization = serializationRestore;
    let payload = await window.figma.serializeForDesign(selector);
    if (iconStats || fullPage) {
      const parsed = JSON.parse(payload);
      if (parsed.diagnostics?.failures?.length) preparation.warnings.push("部分页面资源采集失败，请检查采集结果");
      parsed.diagnostics = { ...(parsed.diagnostics || {}), iconStats, preparation };
      payload = JSON.stringify(parsed);
    }
    const serialized = performance.now();
    if (typeof payload !== "string" || !payload.length) throw new Error("采集返回空数据");
    if (options.storeOnly) window.__webToFigmaFramePayload = payload;
    else {
      await phase("正在写入剪贴板…");
      await assertViewport();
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
