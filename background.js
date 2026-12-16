const WORLD = "ISOLATED";
const CAPTURE_FILE = "capture.js";
const ICON_COMPAT_FILE = "icon-compat.js";
const RUNNER_FILE = "runner.js";
const TOOLBAR_FILE = "inpage-toolbar.js";
const CAPTURE_GLASS_FILE = "glass-capture-vendor.js";
const GLASS_CONTROLS_FILE = "glass-controls.js";
const DESIGN_MD_FILE = "design-md.js";

const FIGMA_CAPTURE_CONCURRENCY_KEY = "proxyFetchConcurrency";
const FIGMA_CAPTURE_ALLOWED_CONCURRENCY = new Set([4, 6, 8, 10, 12, 16, 20]);
const FIGMA_CAPTURE_DEFAULT_CONCURRENCY = 8;
const FIGMA_CAPTURE_PROXY_SESSION_KEY = "figmaCaptureProxyAssetCacheV1";
const FIGMA_CAPTURE_PROXY_DIAG_KEY = "figmaCaptureProxyDiagnosticsV1";
const FIGMA_CAPTURE_PROXY_MAX_DIAG = 500;
const FIGMA_CAPTURE_FETCH_TIMEOUT_MS = 7000;
const FIGMA_CAPTURE_ASSET_MAX_BYTES = 20 * 1024 * 1024;
const FIGMA_CAPTURE_FRAME_CHUNK_SIZE = 256 * 1024;
const FIGMA_CAPTURE_MAX_FRAME_PAYLOAD = 80 * 1024 * 1024;
const FIGMA_CLIPBOARD_DOCUMENT = "clipboard.html";
const FIGMA_CLIPBOARD_READY_TIMEOUT_MS = 2500;
const FIGMA_CLIPBOARD_WRITE_TIMEOUT_MS = 16000;
const FIGMA_CLIPBOARD_PREFETCH_TIMEOUT_MS = 10000;
let figmaClipboardDocumentPromise = null;

function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForClipboardDocument() {
  const deadline = Date.now() + FIGMA_CLIPBOARD_READY_TIMEOUT_MS;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await withTimeout(
        chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_CLIPBOARD_PING" }),
        350,
        "剪贴板服务启动中",
      );
      if (result?.ready) return;
    } catch (error) {
      lastError = error;
    }
    await delay(100);
  }
  throw new Error(`剪贴板服务未就绪，请重载插件后重试${lastError ? `（${lastError.message}）` : ""}`);
}

async function ensureClipboardDocument() {
  if (!chrome.offscreen?.createDocument) throw new Error("当前浏览器不支持扩展剪贴板服务");
  if (!(chrome.offscreen.hasDocument && await chrome.offscreen.hasDocument()) && !figmaClipboardDocumentPromise) {
    figmaClipboardDocumentPromise = chrome.offscreen.createDocument({
        url: FIGMA_CLIPBOARD_DOCUMENT,
        reasons: ["CLIPBOARD"],
        justification: "Write copied page images and SVG content to the clipboard.",
      }).catch(error => {
        if (!chrome.offscreen.hasDocument && /single offscreen document|already exists/i.test(String(error?.message || error))) return;
        throw error;
      }).finally(() => { figmaClipboardDocumentPromise = null; });
  }
  if (figmaClipboardDocumentPromise) await figmaClipboardDocumentPromise;
  await waitForClipboardDocument();
}

const figmaProxyQueue = [];
const figmaProxyInFlight = new Map();
const figmaProxyMemCache = new Map();
let figmaProxyActive = 0;
let figmaProxyMaxConcurrency = FIGMA_CAPTURE_DEFAULT_CONCURRENCY;
let figmaProxySessionLoad = null;
let figmaProxyPersistTimer = null;
let figmaProxyDiagTimer = null;
const FIGMA_PROXY_SESSION_LIMIT = 6 * 1024 * 1024;
const FIGMA_PROXY_MEMORY_LIMIT = 12 * 1024 * 1024;
const FIGMA_PROXY_SINGLE_CACHE_LIMIT = 1024 * 1024;
let figmaProxyMemorySize = 0;
let figmaProxySessionSize = 0;
function cacheAsset(url, payload) {
  const cost = url.length * 2 + payload.base64.length * 2 + payload.contentType.length * 2;
  if (cost > FIGMA_PROXY_SINGLE_CACHE_LIMIT) return;
  if (!figmaProxyMemCache.has(url)) {
    while (figmaProxyMemorySize + cost > FIGMA_PROXY_MEMORY_LIMIT && figmaProxyMemCache.size) {
      const [key, value] = figmaProxyMemCache.entries().next().value;
      figmaProxyMemorySize -= key.length * 2 + value.base64.length * 2 + value.contentType.length * 2;
      figmaProxyMemCache.delete(key);
    }
    figmaProxyMemCache.set(url, payload);
    figmaProxyMemorySize += cost;
  }
  if (!Object.prototype.hasOwnProperty.call(figmaProxySessionCache, url)) {
    while (figmaProxySessionSize + cost > FIGMA_PROXY_SESSION_LIMIT) {
      const key = Object.keys(figmaProxySessionCache)[0];
      if (!key) break;
      const value = figmaProxySessionCache[key];
      figmaProxySessionSize -= key.length * 2 + value.base64.length * 2 + value.contentType.length * 2;
      delete figmaProxySessionCache[key];
    }
    figmaProxySessionCache[url] = payload;
    figmaProxySessionSize += cost;
  }
}
let figmaProxySessionCache = {};
let figmaProxyDiagnostics = [];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function injectScriptFile(tabId, file, target = {}) {
  await chrome.scripting.executeScript({
    target: { tabId, ...target },
    world: WORLD,
    files: [file],
  });
}

// Only explicit fixed-width captures attach a debugger. Current-window captures use the stable path.
const viewportCaptures = new Map();
chrome.debugger?.onDetach?.addListener(source => {
  const state = viewportCaptures.get(source.tabId);
  if (state && !state.native) state.detached = true;
});
function captureWidthValue(value) {
  if (value == null || value === "current") return null;
  if (!Number.isInteger(value) || value < 320 || value > 7680) throw new Error("请输入 320–7680 之间的整数宽度");
  return value;
}
async function validateCaptureViewport(tabId, waitForLayout = false) {
  const state = viewportCaptures.get(tabId);
  if (!state) return;
  const deadline = Date.now() + (waitForLayout ? 2000 : 0);
  let actual, stable = 0;
  do {
    if (state.detached) throw new Error("采集宽度设置已中断，请重新采集");
    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] }, world: WORLD, func: () => window.innerWidth,
    });
    actual = result;
    // Debugger emulation and browser zoom update the renderer asynchronously.
    // Wait for two matching measurements before starting; keep later checks strict.
    stable = actual === state.width ? stable + 1 : 0;
    if (stable >= (waitForLayout ? 2 : 1)) return;
    if (!waitForLayout || Date.now() >= deadline) break;
    await sleep(80);
  } while (true);
  let zoom = "未知";
  try { zoom = Math.round((await chrome.tabs.getZoom(tabId)) * 100) + "%"; } catch { /* Tab may be closed. */ }
  throw new Error(`采集宽度不匹配：设置 ${state.width}px，实际 ${actual ?? "未知"}px，浏览器缩放 ${zoom}。请刷新网页后重试，或使用当前窗口宽度`);
}
async function clearPageHover(target) {
  // The browser action can be clicked while the pointer is still over the page.
  // Move it outside the viewport before serializing so :hover-only SVG states
  // (for example GitHub's expandable card arrow) are not exported.
  try {
    // Chromium ignores negative coordinates in some versions, so use the
    // viewport corner. The captured card cannot be at this point after the
    // page has been laid out, which reliably clears its :hover state.
    await chrome.debugger.sendCommand(target, "Input.dispatchMouseEvent", {
      type: "mouseMoved", x: 0, y: 0,
    });
    await sleep(40);
  } catch { /* Input emulation is unavailable in some Chromium builds. */ }
}
async function withCaptureViewport(tabId, value, requestId, task) {
  const width = captureWidthValue(value);
  if (width === null) return task();
  const target = { tabId };
  const [{ result: original } = {}] = await chrome.scripting.executeScript({
    target: { tabId, frameIds: [0] }, world: WORLD,
    func: () => ({ width: innerWidth, height: innerHeight, x: scrollX, y: scrollY, url: location.href }),
  });
  if (!original?.height) throw new Error("无法读取当前页面尺寸，请刷新网页后重试");
  // A matching viewport already has the requested responsive breakpoints.
  // Keep width validation and the runner's scrollbar styling, without emulation.
  if (original.width === width && await chrome.tabs.getZoom(tabId) === 1) {
    viewportCaptures.set(tabId, {width, native: true});
    try {
      return { ...await task(), captureWidth: width };
    } finally {
      viewportCaptures.delete(tabId);
    }
  }
  let attached = false, result, failure, zoomChanged = false, originalZoom, originalZoomSettings;
  const restoreWarnings = [];
  const state = { width, detached: false };
  try {
    await reportPhase(tabId, requestId, "working", `正在调整采集宽度为 ${width}px…`);
    try { await chrome.debugger.attach(target, "1.3"); }
    catch (error) { throw new Error("无法设置采集宽度，可切换为当前窗口后重试。" + (error?.message || error)); }
    attached = true;
    viewportCaptures.set(tabId, state);
    originalZoom = await chrome.tabs.getZoom(tabId);
    if (Math.abs(originalZoom - 1) > 0.0001) {
      originalZoomSettings = await chrome.tabs.getZoomSettings(tabId);
      // CDP metrics are divided by desktop page zoom (1440 / 1.25 = 1152).
      // Scope the temporary reset to this tab so other same-site tabs keep their zoom.
      zoomChanged = true;
      await chrome.tabs.setZoomSettings(tabId, { mode: "automatic", scope: "per-tab" });
      await chrome.tabs.setZoom(tabId, 1);
    }
    await chrome.debugger.sendCommand(target, "Emulation.setDeviceMetricsOverride", {
      width, height: original.height, deviceScaleFactor: 0, mobile: false,
    });
    try { await chrome.debugger.sendCommand(target, "Emulation.setScrollbarsHidden", { hidden: true }); }
    catch { /* Older Chromium versions may not expose this experimental command. */ }
    await validateCaptureViewport(tabId, true);
    await clearPageHover(target);
    result = await task();
  } catch (error) { failure = error; }
  finally {
    let cleared = false, detached = !attached || state.detached;
    if (attached && !state.detached) {
      try { await chrome.debugger.sendCommand(target, "Emulation.setScrollbarsHidden", { hidden: false }); }
      catch { /* The metrics reset below still restores the main emulation state. */ }
      try { await chrome.debugger.sendCommand(target, "Emulation.clearDeviceMetricsOverride"); cleared = true; }
      catch (error) { console.warn("Viewport restore:", error); }
      try { await chrome.debugger.detach(target); detached = true; }
      catch (error) { console.warn("Viewport detach:", error); }
    }
    viewportCaptures.delete(tabId);
    if (!cleared && !detached) restoreWarnings.push("页面宽度未能恢复，请刷新网页");
    if (zoomChanged) {
      // Restore on success, cancellation, serialization errors and debugger interruption.
      try {
        await chrome.tabs.setZoomSettings(tabId, {
          mode: originalZoomSettings.mode, scope: originalZoomSettings.scope,
        });
        await chrome.tabs.setZoom(tabId, originalZoom);
      } catch (error) {
        console.warn("Capture zoom restore:", error);
        restoreWarnings.push(`请将浏览器缩放恢复为 ${Math.round(originalZoom * 100)}%`);
      }
    }
    if (cleared || detached) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId, frameIds: [0] }, world: WORLD,
          func: previous => { if (location.href === previous.url) window.scrollTo(previous.x, previous.y); },
          args: [original],
        });
      } catch { /* Tab navigation or closure is handled by the capture error. */ }
    }
  }
  if (failure) {
    if (restoreWarnings.length) throw new Error((failure?.message || failure) + "；" + restoreWarnings.join("；"));
    throw failure;
  }
  if (restoreWarnings.length && result) result.viewportWarning = restoreWarnings.join("；");
  return { ...result, captureWidth: width };
}

async function inspectFrames(tabId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    world: WORLD,
    func: () => {
      const viewportWidth = Math.max(0, window.innerWidth || 0);
      const viewportHeight = Math.max(0, window.innerHeight || 0);
      const documentWidth = Math.max(
        viewportWidth,
        document.documentElement?.scrollWidth || 0,
        document.body?.scrollWidth || 0
      );
      const documentHeight = Math.max(
        viewportHeight,
        document.documentElement?.scrollHeight || 0,
        document.body?.scrollHeight || 0
      );
      return {
        url: location.href,
        title: document.title || "",
        isTop: window === window.top,
        viewportWidth,
        viewportHeight,
        documentWidth,
        documentHeight,
      };
    },
  });

  return results
    .filter((item) => item?.result)
    .map((item) => ({
      frameId: item.frameId,
      documentId: item.documentId || null,
      ...item.result,
    }))
    .sort((a, b) => a.frameId - b.frameId);
}

function requireFrame(frames, requestedFrameId) {
  if (!Number.isInteger(requestedFrameId) || requestedFrameId === 0) {
    throw new Error("请明确选择需要采集的 iframe");
  }
  const selected = frames.find((frame) => frame.frameId === requestedFrameId);
  if (!selected) {
    throw new Error(`所选 iframe 已失效，请刷新采集目标后重试（frame ${requestedFrameId}）`);
  }
  return selected;
}

// Copy completion is independent of the lifetime of the capture toolbar.
const activeCaptures = new Map();
const cancelling = new Set();
const committing = new Set();
function checkActive(tabId) {
  if (cancelling.has(tabId)) throw new Error("已取消采集");
}
async function reportPhase(tabId, requestId, phase, text) {
  try { await chrome.tabs.sendMessage(tabId, { type: "FIGMA_CAPTURE_PROGRESS", requestId, phase, text }, { frameId: 0 }); }
  catch { /* The page may have navigated. Capture itself reports its result. */ }
}

async function ensureCapture(tabId, frameId = 0) {
  const [{ result: ready } = {}] = await chrome.scripting.executeScript({
    target: { tabId, frameIds: [frameId] }, world: WORLD,
    func: () => Boolean(window.figma?.serializeForDesign && window.figma?.selectElementForDesign && window.__webToFigmaSerializerVersion === "1.6.14"),
  });
  if (!ready) {
    // Release listeners from an older picker before replacing its module.
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId] }, world: WORLD,
      func: () => {
        window.figma?.cancelElementSelection?.();
        // Old UI fades out asynchronously; remove its host before a new picker starts.
        document.getElementById("__figma_capture_toolbar_host__")?.remove();
      },
    });
    await injectScriptFile(tabId, CAPTURE_FILE, { frameIds: [frameId] });
  }

}

async function runDirectCapture(tabId, frameId, enhanceSvg, selector, requestId, storeOnly = false, captureWidth = null, skipPreparation = false, initialPass = null) {
  checkActive(tabId);
  const target = { frameIds: [frameId] };
  await ensureCapture(tabId, frameId);
  if (enhanceSvg) {
    const [{ result: iconReady } = {}] = await chrome.scripting.executeScript({
      target: { tabId, ...target }, world: WORLD,
      func: () => window.__webToFigmaIconCompat?.version === "1.6.7" && window.__webToFigmaFontIcons?.version === "1.6.7",
    });
    if (!iconReady) {
      await injectScriptFile(tabId, "font-parser.js", target);
      await injectScriptFile(tabId, "font-icons.js", target);
      await injectScriptFile(tabId, ICON_COMPAT_FILE, target);
    }
  }
  await chrome.scripting.executeScript({
    target: { tabId, ...target }, world: WORLD,
    func: options => { window.__webToFigmaCaptureOptions = options; },
    args: [{ selector, enhanceSvg, storeOnly, requestId, captureWidth, skipPreparation, initialPass }],
  });
  const [{ result } = {}] = await chrome.scripting.executeScript({
    target: { tabId, ...target }, world: WORLD, files: [RUNNER_FILE],
  });
  if (!result?.success) throw new Error(result?.error || "采集未完成剪贴板写入或序列化");
  return result;
}

async function pickElement(tabId, frameId, requestId) {
  await ensureCapture(tabId, frameId);
  await reportPhase(tabId, requestId, "selecting", "点击选择元素，Esc 返回");
  const [{ result } = {}] = await chrome.scripting.executeScript({
    target: { tabId, frameIds: [frameId] }, world: WORLD,
    func: () => window.figma.selectElementForDesign(),
  });
  return result;
}

// Frame messages carry identity only. Payloads stay in extension-isolated worlds
// and are read in bounded chunks through chrome.scripting, never postMessage.
async function runCompleteCapture(tabId, enhanceSvg, requestId, captureWidth, requestedFrameId = null) {
  const token = crypto.randomUUID(), warnings = [], captured = [], attempted = [];
  const target = { tabId, allFrames: true };
  let discovered = [], topResult;
  try {
    // Prepare the outer page first, including lazy-created iframe elements.
    topResult = await runDirectCapture(tabId, 0, enhanceSvg, "body", requestId, false, captureWidth, false,
      requestedFrameId === null ? "auto" : "frame");
    if (!topResult.needsFrames) return {...topResult, mergedFrames: 0, partial: !!topResult.warnings?.length};
    checkActive(tabId);
    warnings.push(...(topResult.warnings || []));
    discovered = await chrome.scripting.executeScript({ target, world: WORLD, func: nonce => {
      const previous = window.__w2fFrames;
      if (previous?.cleanup) previous.cleanup();
      const state = { key: nonce + "-" + Math.random().toString(36).slice(2), edges: [], marks: [], token: nonce };
      const elements = root => [...root.querySelectorAll("iframe,frame"), ...[...root.querySelectorAll("*")].filter(e => e.shadowRoot).flatMap(e => elements(e.shadowRoot))];
      const onMessage = event => {
        if (event.data?.type !== "W2F_FRAME_IDENTITY" || event.data.token !== nonce || typeof event.data.key !== "string") return;
        const el = elements(document).find(e => e.contentWindow === event.source);
        if (!el || state.edges.some(e => e.key === event.data.key)) return;
        state.marks.push([el, el.getAttribute("aria-w2f-frameref")]);
        el.setAttribute("aria-w2f-frameref", event.data.key);
        const rect = el.getBoundingClientRect(), s = getComputedStyle(el);
        let shown = s.visibility !== "hidden" && s.visibility !== "collapse" && rect.width >= 8 && rect.height >= 8 && rect.right + scrollX > 0 && rect.bottom + scrollY > 0;
        for (let p = el; p; p = p.parentElement || p.getRootNode()?.host) if (getComputedStyle(p).display === "none" || getComputedStyle(p).opacity === "0") shown = false;
        state.edges.push({ key: event.data.key, parentKey: state.key, visible: shown, x: rect.x + scrollX + el.clientLeft, y: rect.y + scrollY + el.clientTop, width: el.clientWidth, height: el.clientHeight });
      };
      window.addEventListener("message", onMessage);
      state.elements = elements;
      state.cleanup = () => { window.removeEventListener("message", onMessage); for (const [el, value] of state.marks) { if (value === null) el.removeAttribute("aria-w2f-frameref"); else el.setAttribute("aria-w2f-frameref", value); } delete window.__w2fFrames; delete window.__w2fAssembly; delete window.__webToFigmaFramePayload; };
      window.__w2fFrames = state;
      return { key: state.key, isTop: window === top };
    }, args: [token] });
    await chrome.scripting.executeScript({ target, world: WORLD, func: nonce => {
      const s = window.__w2fFrames;
      if (s?.token === nonce && window !== top) parent.postMessage({ type: "W2F_FRAME_IDENTITY", token: nonce, key: s.key }, "*");
    }, args: [token] });
    // A task turn lets parent documents receive their child identity messages.
    await new Promise(resolve => setTimeout(resolve, 100));
    const graph = await chrome.scripting.executeScript({ target, world: WORLD, func: nonce => {
      const s = window.__w2fFrames;
      if (s?.token !== nonce) return null;
      const unknown = s.elements(document).filter(e => {
        const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        return !e.hasAttribute("aria-w2f-frameref") && r.width >= 8 && r.height >= 8 && r.right + scrollX > 0 && r.bottom + scrollY > 0 && c.visibility !== "hidden";
      }).length;
      return { key: s.key, edges: s.edges, unknown };
    }, args: [token] });
    const byKey = new Map(graph.filter(f => f.result).map(f => [f.result.key, f]));
    const topFrame = discovered.find(f => f.frameId === 0)?.result;
    if (!topFrame || !byKey.has(topFrame.key)) throw new Error("页面已变化，请重新采集");
    const ordered = [], visit = (key, depth) => {
      const f = byKey.get(key); if (!f) return;
      ordered.push({ ...f, depth });
      for (const edge of f.result.edges) if (edge.visible) visit(edge.key, depth + 1);
    };
    visit(topFrame.key, 0);
    let eligible = ordered;
    if (requestedFrameId !== null) {
      const requested = ordered.find(f => f.frameId === requestedFrameId);
      if (!requested) throw new Error("所选内嵌页面不可见或已失效，请重新选择");
      const keep = new Set([requested.result.key]);
      for (const f of [...ordered].reverse()) if (f.result.edges.some(e => keep.has(e.key))) keep.add(f.result.key);
      const descend = key => { const f = byKey.get(key); if (f) { keep.add(key); for (const e of f.result.edges) if (e.visible) descend(e.key); } };
      descend(requested.result.key); eligible = ordered.filter(f => keep.has(f.result.key));
    }
    if (eligible.length > 25) warnings.push("内嵌页面超过 24 个，本次只处理前 24 个");
    eligible = eligible.slice(0, 25);
    for (const f of eligible) if (f.result.unknown) warnings.push("部分可见内嵌页面无法访问或尚未就绪");
    const [{ result: initialized }] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, world: WORLD, func: () => {
      window.__w2fAssembly = { payloads: {}, chunks: [], total: 0 }; return true;
    } });
    if (!initialized) throw new Error("无法建立采集任务");
    // Capture every document once after identity binding. Top preparation has already run.
    const captureDeadline = Date.now() + 90000;
    for (const f of eligible) {
      if (Date.now() > captureDeadline) { warnings.push("达到本次采集时间上限，剩余内嵌区域未处理"); break; }
      checkActive(tabId);
      attempted.push(f.frameId);
      await reportPhase(tabId, requestId, "working", f.frameId ? "正在采集内嵌页面（" + (attempted.length - 1) + "/" + (eligible.length - 1) + "）…" : "正在采集主页面…");
      try {
        const result = await runDirectCapture(tabId, f.frameId, enhanceSvg, "body", requestId, true, f.frameId === 0 ? captureWidth : null, f.frameId === 0);
        const [{ result: sameDocument }] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [f.frameId] }, world: WORLD,
          func: (nonce, key) => window.__w2fFrames?.token === nonce && window.__w2fFrames?.key === key, args: [token, f.result.key] });
        if (!sameDocument) throw new Error("采集期间页面发生导航，请重试");
        warnings.push(...(result.warnings || []));
        if (result.length > FIGMA_CAPTURE_MAX_FRAME_PAYLOAD) throw new Error("内嵌数据超过 80 MB 限制");
        if (f.frameId === 0) {
          // The main payload is already in the same isolated world as the merger.
          // Only child documents need to cross the service worker in chunks.
          const [assembled] = await chrome.scripting.executeScript({
            target: {tabId, frameIds: [0]}, world: WORLD,
            func: (key, length) => {
              const data = window.__webToFigmaFramePayload;
              if (!data || data.length !== length) return false;
              const assembly = window.__w2fAssembly;
              assembly.payloads[key] = JSON.parse(data);
              assembly.total = length;
              delete window.__webToFigmaFramePayload;
              return true;
            },
            args: [f.result.key, result.length],
          });
          if (!assembled?.result) throw new Error("主页面数据不完整，请重新采集");
          captured.push(0);
          topResult = {...result, preparation: topResult.preparation};
          continue;
        }
        for (let offset = 0; offset < result.length; offset += FIGMA_CAPTURE_FRAME_CHUNK_SIZE) {
          checkActive(tabId);
          const [{ result: chunk }] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [f.frameId] }, world: WORLD,
            func: (start, size) => window.__webToFigmaFramePayload?.slice(start, start + size), args: [offset, FIGMA_CAPTURE_FRAME_CHUNK_SIZE] });
          if (typeof chunk !== "string") throw new Error("内嵌页面数据传输中断");
          await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, world: WORLD, func: value => {
            const s = window.__w2fAssembly; s.total += value.length;
            if (s.total > 120 * 1024 * 1024) throw new Error("合并数据超过 120 MB 限制");
            s.chunks.push(value);
          }, args: [chunk] });
        }
        await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, world: WORLD, func: (key, length) => {
          const s = window.__w2fAssembly, value = s.chunks.join(""); s.chunks = [];
          if (value.length !== length) throw new Error("内嵌数据不完整"); s.payloads[key] = JSON.parse(value);
        }, args: [f.result.key, result.length] });
        captured.push(f.frameId);
      } catch (error) {
        if (f.frameId === 0) throw error;
        warnings.push("内嵌页面 " + f.frameId + " 未完成：" + String(error.message || error));
        await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, world: WORLD, func: () => { if (window.__w2fAssembly) window.__w2fAssembly.chunks = []; } });
      }
    }
    checkActive(tabId);
    await reportPhase(tabId, requestId, "working", "正在合并内嵌页面…");
    const mergeResults = await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, world: WORLD,
      func: async (frames, rootKey, captureWarnings, topPreparation, requestId) => {
        try {
        const payloads = window.__w2fAssembly.payloads, root = payloads[rootKey], mergedFrames = [];
        if (!root?.root) throw new Error("主页面数据不可用");
        const walk = (node, fn) => { if (!node || typeof node !== "object") return; fn(node); for (const child of node.childNodes || []) walk(child, fn); for (const child of Object.values(node.pseudoElementNodes || {})) walk(child, fn); };
        for (const f of [...frames].reverse()) {
          const parentPayload = payloads[f.result.key]; if (!parentPayload?.root) continue;
          for (const edge of f.result.edges) {
            const child = payloads[edge.key]; if (!child?.root) continue;
            let host = null;
            walk(parentPayload.root, n => { if (String(n.tag).toLowerCase().match(/^(iframe|frame)$/) && n.attributes?.["aria-w2f-frameref"] === edge.key) host = n; });
            if (!host) { captureWarnings.push("一个内嵌区域无法准确关联，已保留原位置占位"); continue; }
            const prefix = "w2f-" + edge.key + "-", rename = new Map();
            parentPayload.assets ||= {};
            for (const [key, value] of Object.entries(child.assets || {})) {
              const next = prefix + key; rename.set(key, next);
              parentPayload.assets[next] = value && typeof value === "object" && value.url === key ? { ...value, url: next } : value;
            }
            const rewrite = value => {
              if (typeof value === "string") {
                if (rename.has(value)) return rename.get(value);
                if (!value.includes("url(")) return value;
                for (const [a, b] of rename) value = value.replaceAll('url("' + a + '")', 'url("' + b + '")').replaceAll("url('" + a + "')", "url('" + b + "')").replaceAll("url(" + a + ")", "url(" + b + ")");
                return value;
              }
              if (value && typeof value === "object") for (const k of Object.keys(value)) value[k] = rewrite(value[k]);
              return value;
            };
            rewrite(child.root);
            if (host.styles?.transform && host.styles.transform !== "none") captureWarnings.push("含 CSS 变换的内嵌区域需检查位置与裁剪");
            const dx = (host.rect?.x ?? edge.x) + (parseFloat(host.styles?.borderLeftWidth) || 0);
            const dy = (host.rect?.y ?? edge.y) + (parseFloat(host.styles?.borderTopWidth) || 0);
            walk(child.root, n => {
              if (n.id) n.id = prefix + n.id;
              if (n.selectionSourceId) n.selectionSourceId = prefix + n.selectionSourceId;
              if (n.rect) { n.rect.x += dx; n.rect.y += dy; if (n.rect.quad) for (const p of Object.values(n.rect.quad)) { p.x += dx; p.y += dy; } }
            });
            // Keep the exact iframe's box, clipping and borders; add its document inside.
            host.tag = "DIV"; host.childNodes = [child.root]; host.styles ||= {}; host.styles.overflowX = "hidden"; host.styles.overflowY = "hidden";
            parentPayload.fonts ||= {};
            for (const [family, font] of Object.entries(child.fonts || {})) {
              if (!parentPayload.fonts[family]) parentPayload.fonts[family] = font;
              else for (const field of ["faces", "usages"]) {
                const existing = parentPayload.fonts[family][field] ||= [];
                const keys = new Set(existing.map(v => JSON.stringify(v)));
                for (const value of font[field] || []) if (!keys.has(JSON.stringify(value))) { existing.push(value); keys.add(JSON.stringify(value)); }
              }
            }
            mergedFrames.push({ frameKey: edge.key, replacedIframeNode: true, x: dx, y: dy });
          }
        }
        walk(root.root, n => { if (n.attributes) delete n.attributes["aria-w2f-frameref"]; });
        root.diagnostics = { ...root.diagnostics, preparation: topPreparation, frameCapture: { merged: mergedFrames.length, frames: mergedFrames, warnings: [...new Set(captureWarnings)] } };
        const payload = JSON.stringify(root);
        const validation = await chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_VALIDATE_VIEWPORT", requestId, commit: true });
        if (!validation?.ok) throw new Error(validation?.error || "采集宽度校验失败");
        await window.figma.copyPayloadForDesign(payload);
        return { success: true, payloadBytes: new Blob([payload]).size, mergedFrames: mergedFrames.length, warnings: root.diagnostics.frameCapture.warnings };
        } catch (error) { return { success: false, error: String(error?.stack || error) }; }
      }, args: [eligible, topFrame.key, warnings, topResult.preparation, requestId] });
    const merged = mergeResults[0]?.result;
    if (!merged?.success) throw new Error("内嵌页面合并失败：" + (merged?.error || JSON.stringify(mergeResults[0]?.error || mergeResults)));
    return { ...topResult, ...merged, partial: !!merged.warnings?.length };
  } finally {
    if (topResult?.needsFrames || discovered.length) try { await chrome.scripting.executeScript({ target, world: WORLD, func: nonce => { if (window.__w2fFrames?.token === nonce) window.__w2fFrames.cleanup(); else delete window.__webToFigmaFramePayload; }, args: [token] }); } catch { /* Navigated documents release their own state. */ }
  }
}

async function pickElementAcrossFrames(tabId, requestedFrameId, requestId) {
  // The outer document owns the one prompt, even when only a child is selectable.
  const frames = requestedFrameId ? [{ frameId: 0 }, { frameId: requestedFrameId }] : await inspectFrames(tabId);
  const ready = await Promise.allSettled(frames.slice(0, 25).map(async frame => { await ensureCapture(tabId, frame.frameId); return frame.frameId; }));
  const ids = ready.filter(r => r.status === "fulfilled").map(r => r.value);
  if (!ids.length) throw new Error("当前页面无法启动元素选择");
  if (requestedFrameId && !ids.includes(requestedFrameId)) throw new Error("所选内嵌页面无法启动元素选择");
  checkActive(tabId);
  const promptFrameId = ids.includes(0) ? 0 : ids[0];
  await reportPhase(tabId, requestId, "selecting", "点击选择元素（支持内嵌页面），Esc 返回");
  checkActive(tabId);
  let timer;
  try {
    return await Promise.race([
      ...ids.map(async frameId => {
        const [{ result: selector } = {}] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [frameId] }, world: WORLD,
          func: options => window.figma.selectElementForDesign(options),
          args: [{ showToolbar: frameId === promptFrameId, promptOnly: Boolean(requestedFrameId && frameId !== requestedFrameId) }] });
        return selector ? { frameId, selector } : null;
      }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("元素选择已超时，请重新选择")), 120000); }),
    ]);
  } finally {
    clearTimeout(timer);
    await Promise.allSettled(ids.map(frameId => chrome.scripting.executeScript({ target: { tabId, frameIds: [frameId] }, world: WORLD,
      func: () => window.figma?.cancelElementSelection?.() })));
  }
}

async function getFramePlacement(tabId, frameId) {
  const token = `w2f-frame-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await chrome.scripting.executeScript({
    target: { tabId, frameIds: [0] },
    world: WORLD,
    func: (requestToken) => {
      let resolvePlacement;
      const promise = new Promise(resolve => { resolvePlacement = resolve; });
      window.__webToFigmaFramePlacement = { token: requestToken, value: null, promise };
      const onMessage = (event) => {
        if (
          event.data?.type !== "WEB_TO_FIGMA_FRAME_PLACEMENT" ||
          event.data?.token !== requestToken
        ) {
          return;
        }
        const frameElement = Array.from(document.querySelectorAll("iframe, frame")).find(
          (element) => element.contentWindow === event.source
        );
        if (frameElement) {
          const rect = frameElement.getBoundingClientRect();
          const style = getComputedStyle(frameElement);
          window.__webToFigmaFramePlacement.value = {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            borderLeft: parseFloat(style.borderLeftWidth) || 0,
            borderTop: parseFloat(style.borderTopWidth) || 0,
          };
        }
        window.removeEventListener("message", onMessage);
        clearTimeout(timer);
        resolvePlacement(window.__webToFigmaFramePlacement?.value || null);
      };
      window.addEventListener("message", onMessage);
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMessage);
        resolvePlacement(null);
      }, 3000);
    },
    args: [token],
  });

  await chrome.scripting.executeScript({
    target: { tabId, frameIds: [frameId] },
    world: WORLD,
    func: (requestToken) => {
      window.parent.postMessage(
        { type: "WEB_TO_FIGMA_FRAME_PLACEMENT", token: requestToken },
        "*"
      );
    },
    args: [token],
  });
  const [{ result } = {}] = await chrome.scripting.executeScript({
    target: { tabId, frameIds: [0] },
    world: WORLD,
    func: (requestToken) => {
      const state = window.__webToFigmaFramePlacement;
      return state?.token === requestToken ? state.promise : null;
    },
    args: [token],
  });
  if (!result) throw new Error("无法定位所选 iframe 在完整页面中的位置");
  return result;
}

async function transferFramePayloadToTop(tabId, frameId, payloadLength, framePlacement, elementOnly = false, enhanceSvg = false) {
  if (!Number.isFinite(payloadLength) || payloadLength <= 0) {
    throw new Error("iframe 返回了无效的载荷长度");
  }
  if (payloadLength > FIGMA_CAPTURE_MAX_FRAME_PAYLOAD) {
    throw new Error(
      `iframe 数据过大（${Math.round(payloadLength / 1024 / 1024)} MB），当前上限为 80 MB`
    );
  }

  await ensureCapture(tabId, 0);
  if (enhanceSvg && !elementOnly) {
    await injectScriptFile(tabId, "font-parser.js", { frameIds: [0] });
    await injectScriptFile(tabId, "font-icons.js", { frameIds: [0] });
    await injectScriptFile(tabId, ICON_COMPAT_FILE, { frameIds: [0] });
  }
  await chrome.scripting.executeScript({
    target: { tabId, frameIds: [0] },
    world: WORLD,
    func: () => {
      window.__webToFigmaTopPayloadChunks = [];
      window.__webToFigmaTopPayloadLength = 0;
    },
  });

  let transferredLength = 0;
  try {
    for (let offset = 0; offset < payloadLength; offset += FIGMA_CAPTURE_FRAME_CHUNK_SIZE) {
      const [{ result: chunk } = {}] = await chrome.scripting.executeScript({
        target: { tabId, frameIds: [frameId] },
        world: WORLD,
        func: (start, size) => {
          const payload = window.__webToFigmaFramePayload;
          return typeof payload === "string" ? payload.slice(start, start + size) : null;
        },
        args: [offset, FIGMA_CAPTURE_FRAME_CHUNK_SIZE],
      });
      if (typeof chunk !== "string") {
        throw new Error(`iframe 数据传输在 ${offset} 字节处中断`);
      }

      const [{ result: currentLength } = {}] = await chrome.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: WORLD,
        func: (payloadChunk) => {
          if (!Array.isArray(window.__webToFigmaTopPayloadChunks)) return null;
          window.__webToFigmaTopPayloadChunks.push(payloadChunk);
          window.__webToFigmaTopPayloadLength += payloadChunk.length;
          return window.__webToFigmaTopPayloadLength;
        },
        args: [chunk],
      });
      if (!Number.isFinite(currentLength)) {
        throw new Error(`顶层页面在接收 ${offset} 字节后中断`);
      }
      transferredLength = currentLength;
    }

    if (transferredLength !== payloadLength) {
      throw new Error(`iframe 数据传输不完整（${transferredLength}/${payloadLength} 字节）`);
    }

    const [{ result } = {}] = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      world: WORLD,
      func: async (expectedLength, placement, sourceFrameId, onlyElement, enhanceTopSvg) => {
        const framePayload = window.__webToFigmaTopPayloadChunks?.join("");
        delete window.__webToFigmaTopPayloadChunks;
        delete window.__webToFigmaTopPayloadLength;
        if (typeof framePayload !== "string" || framePayload.length !== expectedLength) {
          throw new Error("顶层页面接收到的 iframe 数据不完整");
        }
        if (!window.figma?.serializeForDesign || !window.figma?.copyPayloadForDesign) {
          throw new Error("顶层页面的序列化或剪贴板写入接口不可用");
        }

        const assertViewport = async () => {
          const validation = await chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_VALIDATE_VIEWPORT", commit: true });
          if (!validation?.ok) throw new Error(validation?.error || "采集宽度校验失败");
        };
        if (onlyElement) {
          await assertViewport();
          await window.figma.copyPayloadForDesign(framePayload);
          return { success: true, frameLength: framePayload.length, mergedLength: framePayload.length };
        }
        const originalToolbar = document.getElementById("__figma_capture_toolbar__");
        const previousToolbarDisplay = originalToolbar?.style.display || "";
        if (originalToolbar) originalToolbar.style.display = "none";
        let topPayload, topIconStats;
        const compat = enhanceTopSvg ? window.__webToFigmaIconCompat : null;
        try {
          if (compat?.begin) topIconStats = await compat.begin(document);
          topPayload = await window.figma.serializeForDesign("body");
        } finally {
          if (compat?.end) compat.end();
          if (originalToolbar) originalToolbar.style.display = previousToolbarDisplay;
        }
        if (typeof topPayload !== "string" || topPayload.length === 0) {
          throw new Error("完整页面顶层序列化返回空数据");
        }

        const top = JSON.parse(topPayload);
        const frame = JSON.parse(framePayload);
        if (!top?.root || !frame?.root) {
          throw new Error("顶层页面或 iframe 载荷结构无效");
        }

        const offsetX = placement.x + placement.borderLeft;
        const offsetY = placement.y + placement.borderTop;
        const framePrefix = `frame-${sourceFrameId}-`;
        const assetRename = new Map();
        const topAssets = top.assets && typeof top.assets === "object" ? top.assets : {};
        const frameAssets = frame.assets && typeof frame.assets === "object" ? frame.assets : {};

        for (const [key, value] of Object.entries(frameAssets)) {
          let mergedKey = key;
          if (Object.prototype.hasOwnProperty.call(topAssets, mergedKey)) {
            if (JSON.stringify(topAssets[mergedKey]) === JSON.stringify(value)) continue;
            let index = 1;
            do {
              mergedKey = `${framePrefix}asset-${index}-${key}`;
              index++;
            } while (Object.prototype.hasOwnProperty.call(topAssets, mergedKey));
            assetRename.set(key, mergedKey);
          }
          topAssets[mergedKey] = value;
        }

        const rewriteAssetString = (value) => {
          let next = value;
          for (const [oldKey, newKey] of assetRename) {
            if (next === oldKey) next = newKey;
            next = next
              .replaceAll(`url(\"${oldKey}\")`, `url(\"${newKey}\")`)
              .replaceAll(`url('${oldKey}')`, `url('${newKey}')`)
              .replaceAll(`url(${oldKey})`, `url(${newKey})`);
          }
          return next;
        };

        const shiftRect = (rect) => {
          if (!rect || typeof rect !== "object") return;
          if (Number.isFinite(rect.x)) rect.x += offsetX;
          if (Number.isFinite(rect.y)) rect.y += offsetY;
          if (rect.quad && typeof rect.quad === "object") {
            for (const point of Object.values(rect.quad)) {
              if (!point || typeof point !== "object") continue;
              if (Number.isFinite(point.x)) point.x += offsetX;
              if (Number.isFinite(point.y)) point.y += offsetY;
            }
          }
        };

        const rewriteNode = (node) => {
          if (!node || typeof node !== "object") return;
          if (typeof node.id === "string") node.id = `${framePrefix}${node.id}`;
          if (typeof node.selectionSourceId === "string") {
            node.selectionSourceId = `${framePrefix}${node.selectionSourceId}`;
          }
          shiftRect(node.rect);
          if (typeof node.placeholderUrl === "string") {
            node.placeholderUrl = assetRename.get(node.placeholderUrl) || node.placeholderUrl;
          }
          if (node.attributes && typeof node.attributes === "object") {
            for (const [key, value] of Object.entries(node.attributes)) {
              if (typeof value === "string") node.attributes[key] = rewriteAssetString(value);
            }
          }
          if (node.styles && typeof node.styles === "object") {
            for (const [key, value] of Object.entries(node.styles)) {
              if (typeof value === "string") node.styles[key] = rewriteAssetString(value);
            }
          }
          if (node.pseudoElementStyles && typeof node.pseudoElementStyles === "object") {
            for (const pseudo of Object.values(node.pseudoElementStyles)) {
              if (!pseudo || typeof pseudo !== "object") continue;
              for (const [key, value] of Object.entries(pseudo)) {
                if (typeof value === "string") pseudo[key] = rewriteAssetString(value);
              }
            }
          }
          for (const child of node.childNodes || []) rewriteNode(child);
        };
        rewriteNode(frame.root);

        let replacementCount = 0;
        let bestCandidate = null;
        let bestCandidateParent = null;
        let bestDistance = Number.POSITIVE_INFINITY;
        const walkTop = (node) => {
          if (!node || typeof node !== "object") return;
          const children = Array.isArray(node.childNodes) ? node.childNodes : [];
          for (const child of children) {
            if (child?.tag === "iframe" || child?.tag === "frame") {
              const rect = child.rect || {};
              const distance = Math.abs((rect.x || 0) - placement.x) + Math.abs((rect.y || 0) - placement.y);
              const sizeDistance = Math.abs((rect.width || 0) - placement.width) + Math.abs((rect.height || 0) - placement.height);
              const score = distance + sizeDistance;
              if (score < bestDistance) {
                bestDistance = score;
                bestCandidate = child;
                bestCandidateParent = node;
              }
            }
            walkTop(child);
          }
        };
        walkTop(top.root);
        if (bestCandidate && bestCandidateParent) {
          const index = bestCandidateParent.childNodes.indexOf(bestCandidate);
          if (index >= 0) {
            bestCandidateParent.childNodes.splice(index, 1, frame.root);
            replacementCount = 1;
          }
        }
        if (replacementCount === 0) {
          top.root.childNodes = Array.isArray(top.root.childNodes) ? top.root.childNodes : [];
          top.root.childNodes.push(frame.root);
        }

        top.assets = topAssets;
        const topFonts = Array.isArray(top.fonts) ? top.fonts : [];
        const frameFonts = Array.isArray(frame.fonts) ? frame.fonts : [];
        const fontKeys = new Set(topFonts.map((font) => JSON.stringify(font)));
        for (const font of frameFonts) {
          const key = JSON.stringify(font);
          if (!fontKeys.has(key)) {
            fontKeys.add(key);
            topFonts.push(font);
          }
        }
        top.fonts = topFonts;
        const right = offsetX + (frame.documentRect?.width || placement.width || 0);
        const bottom = offsetY + (frame.documentRect?.height || placement.height || 0);
        top.documentRect = top.documentRect || { x: 0, y: 0, width: 0, height: 0 };
        top.documentRect.width = Math.max(top.documentRect.width || 0, right);
        top.documentRect.height = Math.max(top.documentRect.height || 0, bottom);
        top.diagnostics = {
          ...(top.diagnostics || {}),
          topIconStats,
          frameIconStats: frame.diagnostics?.iconStats || null,
          mergedIframe: {
            frameId: sourceFrameId,
            replacedIframeNode: replacementCount === 1,
            x: offsetX,
            y: offsetY,
            sourceBytes: expectedLength,
          },
        };

        const mergedPayload = JSON.stringify(top);
        await assertViewport();
        await window.figma.copyPayloadForDesign(mergedPayload);
        return {
          success: true,
          frameLength: framePayload.length,
          mergedLength: mergedPayload.length,
          replacedIframeNode: replacementCount === 1,
        };
      },
      args: [payloadLength, framePlacement, frameId, elementOnly, enhanceSvg],
    });
    if (!result?.success || result.frameLength !== payloadLength) {
      throw new Error("完整页面与 iframe 合并写入 Figma 剪贴板失败");
    }
    return result;
  } finally {
    await Promise.allSettled([
      chrome.scripting.executeScript({
        target: { tabId, frameIds: [frameId] },
        world: WORLD,
        func: () => {
          delete window.__webToFigmaFramePayload;
          delete window.__webToFigmaFrameCaptureOptions;
        },
      }),
      chrome.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: WORLD,
        func: () => {
          delete window.__webToFigmaTopPayloadChunks;
          delete window.__webToFigmaTopPayloadLength;
          delete window.__webToFigmaFramePlacement;
        },
      }),
    ]);
  }
}

async function runIframeCapture(tabId, frameId, enhanceSvg, requestId, captureWidth = null) {
  const frames = await inspectFrames(tabId);
  const selectedFrame = requireFrame(frames, frameId);
  const target = { frameIds: [selectedFrame.frameId] };

  const metadata = await runDirectCapture(tabId, selectedFrame.frameId, enhanceSvg, "body", requestId, true, captureWidth);
  await reportPhase(tabId, requestId, "working", "正在合并完整页面…");
  const framePlacement = await getFramePlacement(tabId, selectedFrame.frameId);
  const transferResult = await transferFramePayloadToTop(
    tabId,
    selectedFrame.frameId,
    metadata.length,
    framePlacement, false, enhanceSvg
  );
  return {
    selectedFrame,
    frames,
    framePlacement,
    payloadBytes: transferResult.mergedLength,
    iframePayloadBytes: transferResult.frameLength,
    replacedIframeNode: transferResult.replacedIframeNode,
    svgEnhanced: Boolean(enhanceSvg),
  };
}

function normalizeConcurrency(value) {
  if (value === "infinite" || value === "∞") return Number.POSITIVE_INFINITY;
  const numeric = Number(value);
  return FIGMA_CAPTURE_ALLOWED_CONCURRENCY.has(numeric)
    ? numeric
    : FIGMA_CAPTURE_DEFAULT_CONCURRENCY;
}

function concurrencyLabel() {
  return Number.isFinite(figmaProxyMaxConcurrency)
    ? String(figmaProxyMaxConcurrency)
    : "infinite";
}

async function loadConcurrencyConfig() {
  try {
    const data = await chrome.storage.local.get({
      [FIGMA_CAPTURE_CONCURRENCY_KEY]: String(FIGMA_CAPTURE_DEFAULT_CONCURRENCY),
    });
    figmaProxyMaxConcurrency = normalizeConcurrency(data?.[FIGMA_CAPTURE_CONCURRENCY_KEY]);
  } catch {
    figmaProxyMaxConcurrency = FIGMA_CAPTURE_DEFAULT_CONCURRENCY;
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes?.[FIGMA_CAPTURE_CONCURRENCY_KEY]) return;
  figmaProxyMaxConcurrency = normalizeConcurrency(
    changes[FIGMA_CAPTURE_CONCURRENCY_KEY].newValue
  );
  pumpProxyQueue();
});

function pushDiag(entry) {
  figmaProxyDiagnostics.push({ ts: Date.now(), ...entry });
  if (figmaProxyDiagnostics.length > FIGMA_CAPTURE_PROXY_MAX_DIAG) {
    figmaProxyDiagnostics = figmaProxyDiagnostics.slice(-FIGMA_CAPTURE_PROXY_MAX_DIAG);
  }
  if (chrome?.storage?.session) {
    if (!figmaProxyDiagTimer) figmaProxyDiagTimer = setTimeout(() => {
      figmaProxyDiagTimer = null;
      chrome.storage.session.set({ [FIGMA_CAPTURE_PROXY_DIAG_KEY]: figmaProxyDiagnostics }).catch(() => {});
    }, 250);
  }
}

async function loadProxySession() {
  if (!figmaProxySessionLoad) figmaProxySessionLoad = (async () => {
    if (!chrome?.storage?.session) return;
    try {
      const data = await chrome.storage.session.get({
        [FIGMA_CAPTURE_PROXY_SESSION_KEY]: {}, [FIGMA_CAPTURE_PROXY_DIAG_KEY]: [],
      });
      for (const [url, payload] of Object.entries(data?.[FIGMA_CAPTURE_PROXY_SESSION_KEY] || {})) {
        if (typeof payload?.base64 === "string" && typeof payload?.contentType === "string") cacheAsset(url, payload);
      }
      const diag = data?.[FIGMA_CAPTURE_PROXY_DIAG_KEY];
      if (Array.isArray(diag)) figmaProxyDiagnostics = [...diag, ...figmaProxyDiagnostics].slice(-FIGMA_CAPTURE_PROXY_MAX_DIAG);
    } catch { /* The memory cache remains available if session storage is unavailable. */ }
  })();
  return figmaProxySessionLoad;
}

function persistProxySession() {
  if (!chrome?.storage?.session || figmaProxyPersistTimer) return;
  figmaProxyPersistTimer = setTimeout(() => {
    figmaProxyPersistTimer = null;
    chrome.storage.session.set({ [FIGMA_CAPTURE_PROXY_SESSION_KEY]: figmaProxySessionCache }).catch(() => {});
  }, 250);
}

function enqueueProxyTask(task, urgent = false, key = "") {
  return new Promise((resolve, reject) => {
    const item = { task, resolve, reject, urgent, key };
    if (urgent) figmaProxyQueue.unshift(item);
    else figmaProxyQueue.push(item);
    pumpProxyQueue();
  });
}

// 用户点击复制时，把已排队的同一素材提到队首
function promoteProxyTask(key) {
  const index = figmaProxyQueue.findIndex(item => item.key === key);
  if (index > 0) {
    const [item] = figmaProxyQueue.splice(index, 1);
    item.urgent = true;
    figmaProxyQueue.unshift(item);
  } else if (index === 0) {
    figmaProxyQueue[0].urgent = true;
  }
  pumpProxyQueue();
}

// 用户主动复制的请求允许额外占用 2 个并发位，避免被预览加载堵住
const FIGMA_PROXY_URGENT_EXTRA = 2;

function pumpProxyQueue() {
  while (figmaProxyQueue.length) {
    const limit = figmaProxyQueue[0].urgent ? figmaProxyMaxConcurrency + FIGMA_PROXY_URGENT_EXTRA : figmaProxyMaxConcurrency;
    if (figmaProxyActive >= limit) break;
    const item = figmaProxyQueue.shift();
    figmaProxyActive++;
    Promise.resolve()
      .then(item.task)
      .then(item.resolve, item.reject)
      .finally(() => {
        figmaProxyActive--;
        pumpProxyQueue();
      });
  }
}

// Service worker 里 fetch({referrer}) 对跨源地址会被浏览器忽略，防盗链图片会 403。
// 这里用 declarativeNetRequest 的临时会话规则给本次请求补上 Referer。
let figmaRefererRuleSeq = 1;
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
async function addRefererRule(url, source) {
  if (!chrome.declarativeNetRequest?.updateSessionRules) return 0;
  try {
    const target = new URL(url);
    const referer = target.origin === source.origin ? source.href.split("#")[0] : `${source.origin}/`;
    const id = figmaRefererRuleSeq++;
    if (figmaRefererRuleSeq > 1000000) figmaRefererRuleSeq = 1;
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [id],
      addRules: [{
        id,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [{ header: "Referer", operation: "set", value: referer }],
        },
        condition: {
          regexFilter: `^${escapeRegex(target.href.split("#")[0])}$`,
          resourceTypes: ["xmlhttprequest"],
          initiatorDomains: [chrome.runtime.id],
        },
      }],
    });
    return id;
  } catch {
    return 0;
  }
}
async function removeRefererRule(id) {
  if (!id) return;
  try { await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [id] }); } catch {}
}

function toBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  const chunk = 32768;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function readLimitedAsset(response) {
  const declaredSize = Number(response.headers.get("content-length")) || 0;
  if (declaredSize > FIGMA_CAPTURE_ASSET_MAX_BYTES) {
    await response.body?.cancel();
    throw new Error("图片超过 20 MB，无法复制");
  }
  if (!response.body?.getReader) {
    const body = await response.arrayBuffer();
    if (body.byteLength > FIGMA_CAPTURE_ASSET_MAX_BYTES) throw new Error("图片超过 20 MB，无法复制");
    return body;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > FIGMA_CAPTURE_ASSET_MAX_BYTES) {
        await reader.cancel();
        throw new Error("图片超过 20 MB，无法复制");
      }
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body.buffer;
}

// 兜底：有些站点只放行浏览器加载 <img> 的请求，扩展 fetch 会被直接断开（预览正常、复制失败）。
// 此时改为读取页面“已经加载好”的那份图片数据，不再重新请求。仅在用户点击复制且常规读取失败后使用。
const figmaDebuggerReads = new Map();
function debuggerFetchAsset(tabId, url) {
  const previous = figmaDebuggerReads.get(tabId) || Promise.resolve();
  const run = previous.catch(() => {}).then(() => debuggerFetchAssetNow(tabId, url));
  const tracked = run.finally(() => { if (figmaDebuggerReads.get(tabId) === tracked) figmaDebuggerReads.delete(tabId); });
  figmaDebuggerReads.set(tabId, tracked);
  return run;
}
async function debuggerFetchAssetNow(tabId, url) {
  if (!tabId) throw new Error("无法确定来源标签页");
  if (viewportCaptures.has(tabId) || activeCaptures.has(tabId)) throw new Error("页面正在采集，请稍后再试");
  const target = { tabId };
  try { await chrome.debugger.attach(target, "1.3"); }
  catch (error) { throw new Error("无法读取页面已加载的图片（可能已打开开发者工具）：" + (error?.message || error)); }
  try {
    const strip = value => String(value || "").split("#")[0];
    const wanted = strip(url);
    await chrome.debugger.sendCommand(target, "Page.enable");
    const { frameTree } = await chrome.debugger.sendCommand(target, "Page.getResourceTree");
    let hit = null;
    const walk = node => {
      if (!node || hit) return;
      for (const resource of node.resources || []) {
        if (strip(resource.url) === wanted) { hit = { frameId: node.frame.id, resource }; return; }
      }
      for (const child of node.childFrames || []) walk(child);
    };
    walk(frameTree);
    if (!hit) throw new Error("页面已加载资源中没有这张图片");
    if ((hit.resource.contentSize || 0) > FIGMA_CAPTURE_ASSET_MAX_BYTES) throw new Error("图片超过 20 MB，无法复制");
    const content = await chrome.debugger.sendCommand(target, "Page.getResourceContent", { frameId: hit.frameId, url: hit.resource.url });
    const base64 = content.base64Encoded ? content.content : toBase64(new TextEncoder().encode(content.content || "").buffer);
    if (!base64) throw new Error("页面没有保留这张图片的数据");
    return { ok: true, status: 200, contentType: hit.resource.mimeType || "application/octet-stream", base64, cacheHit: "page" };
  } finally {
    try { await chrome.debugger.detach(target); } catch { /* 标签页可能已关闭 */ }
  }
}

async function proxyFetchAsset(url, referrer, urgent = false) {
  await loadProxySession();
  const fromMemory = figmaProxyMemCache.get(url);
  if (fromMemory) {
    pushDiag({ url, phase: "proxy-cache-memory", ok: true, status: 200 });
    return { ok: true, status: 200, cacheHit: "memory", ...fromMemory };
  }
  const fromSession = figmaProxySessionCache[url];
  if (fromSession) {
    cacheAsset(url, fromSession);
    pushDiag({ url, phase: "proxy-cache-session", ok: true, status: 200 });
    return { ok: true, status: 200, cacheHit: "session", ...fromSession };
  }
  if (figmaProxyInFlight.has(url)) {
    if (urgent) promoteProxyTask(url);
    return figmaProxyInFlight.get(url);
  }

  const promise = enqueueProxyTask(async () => {
    try {
      let source;
      try {
        source = new URL(referrer);
        if (source.protocol !== "https:" && source.protocol !== "http:") source = null;
      } catch { source = null; }
      const attempt = async (withSource) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FIGMA_CAPTURE_FETCH_TIMEOUT_MS);
        let ruleId = 0;
        try {
          const options = withSource && source
            ? { referrer: source.href, referrerPolicy: "strict-origin-when-cross-origin" }
            : {};
          if (withSource && source) ruleId = await addRefererRule(url, source);
          const response = await fetch(url, { credentials: "omit", signal: controller.signal, ...options });
          const body = response.ok ? await readLimitedAsset(response) : null;
          return { response, body };
        } finally {
          clearTimeout(timer);
          await removeRefererRule(ruleId);
        }
      };
      const firstWithSource = Boolean(source);
      let fetched, retried = false;
      try {
        fetched = await attempt(firstWithSource);
      } catch (error) {
        if (!source) throw error;
        retried = true;
        try {
          fetched = await attempt(!firstWithSource);
        } catch (retryError) {
          throw new Error(`${error?.message || error}; 来源页重试失败：${retryError?.message || retryError}`);
        }
      }
      if (!fetched.response.ok && source && !retried && [401, 403].includes(fetched.response.status)) {
        fetched = await attempt(!firstWithSource);
      }
      const { response, body } = fetched;
      if (!response.ok) {
        pushDiag({
          url,
          phase: "proxy-fetch",
          ok: false,
          status: response.status,
          error: `HTTP_${response.status}`,
        });
        return { ok: false, status: response.status, error: `HTTP_${response.status}` };
      }
      const contentType = response.headers.get("content-type") || "application/octet-stream";
      const base64 = toBase64(body);
      const payload = { contentType, base64 };
      cacheAsset(url, payload);
      persistProxySession();
      pushDiag({
        url,
        phase: "proxy-fetch",
        ok: true,
        status: response.status,
        bytes: base64.length,
      });
      return {
        ok: true,
        status: response.status,
        contentType,
        base64,
        cacheHit: "miss",
      };
    } catch (error) {
      const message = (error?.name || "Error") + ": " + (error?.message || error);
      pushDiag({ url, phase: "proxy-fetch", ok: false, status: 0, error: message });
      return { ok: false, status: 0, error: message };
    }
  }, urgent, url).finally(() => {
    figmaProxyInFlight.delete(url);
  });

  figmaProxyInFlight.set(url, promise);
  return promise;
}

async function openToolbar(tabId) {
  const target = {tabId};
  // Reuse the live panel without re-evaluating the SDK or discarding edits.
  const [existing] = await chrome.scripting.executeScript({
    target, world: WORLD,
    func: () => {
      const toolbar = window.__webToFigmaToolbar;
      if (!toolbar?.root?.isConnected || toolbar.version !== chrome.runtime.getManifest().version) return false;
      toolbar.open();
      return true;
    },
  });
  if (existing?.result) return;
  const files = [DESIGN_MD_FILE, CAPTURE_GLASS_FILE, GLASS_CONTROLS_FILE, TOOLBAR_FILE];
  try {
    await chrome.scripting.executeScript({target, world: WORLD, files});
  } catch (error) {
    // Keep the capture UI available if an optional file cannot be loaded.
    console.warn("Retrying toolbar with optional modules isolated:", error);
    for (const file of files.slice(0, -1)) {
      await injectScriptFile(tabId, file).catch(reason => console.warn(file, reason));
    }
    await injectScriptFile(tabId, TOOLBAR_FILE);
  }
}

chrome.action.onClicked.addListener(tab => {
  if (tab?.id) openToolbar(tab.id).catch(error => console.error("Toolbar inject failed:", error));
});

// Inspector UI stays in frame 0. Each document owns its actual DOM selection and edits.
// This channel is extension-only: page postMessage is deliberately not used.
const inspectorFrameSessions = new Map();
async function handleInspectorFrames(msg, sender) {
  const tabId=sender.tab?.id, frameId=sender.frameId??0;
  if(!Number.isInteger(tabId))throw Error('Missing inspector tab');
  let session=inspectorFrameSessions.get(tabId);
  const deliver=(id,payload)=>chrome.tabs.sendMessage(tabId,{...payload,type:'W2F_INSPECTOR_DELIVERY'},{frameId:id}).catch(()=>null);
  if(msg.action==='start'){
    if(frameId!==0)throw Error('Inspector must start from the main panel');
    if(!session||session.token!==msg.token){session={token:msg.token,frames:new Set(),state:msg.state};inspectorFrameSessions.set(tabId,session);}
    session.state=msg.state;
    const found=await chrome.scripting.executeScript({target:{tabId,allFrames:true},world:WORLD,func:()=>({agent:!!window.__w2fInspectorFramesAgent,document:location.href})});
    const results=await Promise.allSettled(found.filter(f=>f.frameId!==0).map(async f=>{
      if(!f.result?.agent){
        await chrome.scripting.executeScript({target:{tabId,frameIds:[f.frameId]},world:WORLD,func:()=>{window.__w2fInspectorAgent=true;}});
        await chrome.scripting.executeScript({target:{tabId,frameIds:[f.frameId]},world:WORLD,files:[DESIGN_MD_FILE,TOOLBAR_FILE]});
      }
      if(inspectorFrameSessions.get(tabId)!==session)return;
      if(!session.frames.has(f.frameId)||!f.result?.agent){session.frames.add(f.frameId);await deliver(f.frameId,{token:session.token,action:'configure',state:session.state,reset:true});}
    }));
    const current=new Set(found.map(f=>f.frameId));for(const id of session.frames)if(!current.has(id))session.frames.delete(id);
    return {ok:true,frames:[...session.frames],unavailable:results.filter(r=>r.status==='rejected').length};
  }
  if(!session||msg.token!==session.token)return {ok:false};
  if(frameId!==0){
    if(!session.frames.has(frameId))return {ok:false};
    if(msg.action==='snapshot'||msg.action==='copy')return await deliver(0,{...msg,frameId})||{ok:true};
    return {ok:false};
  }
  if(msg.action==='stop'){
    inspectorFrameSessions.delete(tabId);
    await Promise.allSettled([...session.frames].map(id=>deliver(id,{token:session.token,action:'configure',state:{on:false}})));
  }else if(msg.action==='state'){
    session.state=msg.state;
    await Promise.allSettled([...session.frames].filter(id=>id!==msg.except).map(id=>deliver(id,{token:session.token,action:'configure',state:msg.state})));
  }else if(msg.action==='event'&&session.frames.has(msg.frameId))return await deliver(msg.frameId,{token:session.token,action:'event',event:msg.event})||{ok:false};
  return {ok:true};
}
chrome.tabs.onRemoved.addListener(tabId=>inspectorFrameSessions.delete(tabId));

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if(msg?.type==='W2F_INSPECTOR_FRAMES') {
    handleInspectorFrames(msg,_sender).then(sendResponse,error=>sendResponse({ok:false,error:String(error.message||error)}));return true;
  }
  if (!msg || typeof msg.type !== "string") return;

  if (msg.type === "FIGMA_CAPTURE_CLIPBOARD_WRITE_INTERNAL") return;

  if (msg.type === "FIGMA_CAPTURE_WRITE_CLIPBOARD") {
    (async () => {
      try {
        await withTimeout(ensureClipboardDocument(), FIGMA_CLIPBOARD_READY_TIMEOUT_MS + 500, "剪贴板服务启动超时，请重试");
        const clipboardMessage = typeof msg.url === "string" && /^https?:/i.test(msg.url)
          ? { type: "FIGMA_CAPTURE_CLIPBOARD_WRITE_INTERNAL", url: msg.url, referrer: _sender.tab?.url || msg.referrer }
          : msg;
        const result = await withTimeout(
          chrome.runtime.sendMessage({ ...clipboardMessage, type: "FIGMA_CAPTURE_CLIPBOARD_WRITE_INTERNAL" }),
          FIGMA_CLIPBOARD_WRITE_TIMEOUT_MS,
          "图片处理超时，请重试或下载原图",
        );
        if (!result?.ok) throw new Error(result?.error || "扩展剪贴板写入失败");
        sendResponse({ ok: true });
      } catch (error) {
        sendResponse({ ok: false, error: String(error?.message || error) });
      }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_PREFETCH_ASSET" && msg.url) {
    (async () => {
      try {
        await withTimeout(ensureClipboardDocument(), FIGMA_CLIPBOARD_READY_TIMEOUT_MS + 500, "剪贴板服务启动超时");
        const result = await withTimeout(chrome.runtime.sendMessage({
            type: "FIGMA_CAPTURE_CLIPBOARD_PREFETCH_INTERNAL",
            url: msg.url,
            referrer: _sender.tab?.url || msg.referrer,
          }), FIGMA_CLIPBOARD_PREFETCH_TIMEOUT_MS, "图片预热超时");
        sendResponse({ ok: Boolean(result?.ok), error: result?.error });
      } catch (error) {
        sendResponse({ ok: false, error: String(error?.message || error) });
      }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_PING") {
    sendResponse({ ok: true, version: chrome.runtime.getManifest().version });
    return false;
  }

  if (msg.type === "FIGMA_CAPTURE_INSPECT_FRAMES") {
    (async () => {
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const tab = _sender.tab || tabs?.[0];
        if (!tab?.id) throw new Error("没有可检查的当前页面");
        sendResponse({ ok: true, frames: await inspectFrames(tab.id) });
      } catch (error) {
        console.error("Frame inspection failed:", error);
        sendResponse({ ok: false, error: String(error) });
      }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_CANCEL") {
    const tabId = _sender.tab?.id;
    const ok = Boolean(tabId && _sender.frameId === 0 && msg.requestId &&
      activeCaptures.get(tabId) === msg.requestId && !committing.has(tabId));
    if (ok) {
      cancelling.add(tabId);
      void chrome.scripting.executeScript({
        target: {tabId, allFrames: true}, world: WORLD,
        func: id => {
          const job = window.__webToFigmaCaptureOptions;
          if (job?.requestId === id) job.controller?.abort();
        }, args: [msg.requestId],
      }).catch(() => {});
    }
    sendResponse({ok});
    return false;
  }
  if (msg.type === "FIGMA_CAPTURE_VALIDATE_VIEWPORT") {
    (async () => {
      try {
        if (!_sender.tab?.id || !activeCaptures.has(_sender.tab.id)) throw new Error("采集任务已结束，请重试");
        const id = _sender.tab.id;
        if (msg.requestId && activeCaptures.get(id) !== msg.requestId) throw new Error("采集任务已更新");
        checkActive(id);
        await validateCaptureViewport(id);
        checkActive(id);
        if (msg.commit) {
          committing.add(id);
          void reportPhase(id, activeCaptures.get(id), "committing", "正在写入剪贴板…");
        }
        sendResponse({ ok: true });
      } catch (error) { sendResponse({ ok: false, error: String(error) }); }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_STAGE") {
    const tabId = _sender.tab?.id;
    if (tabId && activeCaptures.get(tabId) === msg.requestId) {
      void reportPhase(tabId, msg.requestId, "working", msg.text);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === "FIGMA_CAPTURE_START") {
    (async () => {
      let tabId;
      let ownsLock = false;
      try {
        // Bind the job to its sending tab even when the user changes active tabs.
        tabId = _sender.tab?.id;
        if (!tabId) throw new Error("请在目标网页中打开采集面板");
        if (activeCaptures.has(tabId)) throw new Error("当前页面已有采集任务，请等待完成");
        const requestId = String(msg.requestId || crypto.randomUUID());
        activeCaptures.set(tabId, requestId);
        ownsLock = true;
        const frameId = msg.mode === "iframe" ? Number(msg.frameId) : 0;
        if (msg.mode === "iframe" && (!Number.isInteger(frameId) || frameId <= 0)) throw new Error("请明确选择需要采集的 iframe");
        const enhanceSvg = Boolean(msg.enhanceSvg);
        // Element selection always uses the page's current viewport and zoom.
        // Ignore fixed-width settings from both current and older toolbar messages.
        const captureWidth = msg.scope === "element" ? null : msg.captureWidth;
        const response = await withCaptureViewport(tabId, captureWidth, requestId, async () => {
        let result, mode;
        if (msg.scope === "element") {
          const picked = await pickElementAcrossFrames(tabId, frameId, requestId);
          if (!picked) return { ok: true, cancelled: true };
          const { selector, frameId: pickedFrameId } = picked;
          await reportPhase(tabId, requestId, "working", "正在采集所选元素…");
          result = await runDirectCapture(tabId, pickedFrameId, enhanceSvg, selector, requestId, pickedFrameId !== 0, captureWidth);
          if (pickedFrameId !== 0) {
            await reportPhase(tabId, requestId, "working", "正在传输所选元素…");
            const copied = await transferFramePayloadToTop(tabId, pickedFrameId, result.length, null, true);
            result.payloadBytes = copied.mergedLength;
          }
          mode = "element";
        } else if (msg.mode === "iframe") {
          result = await runCompleteCapture(tabId, enhanceSvg, requestId, captureWidth, frameId);
          mode = "iframe";
        } else {
          result = await runCompleteCapture(tabId, enhanceSvg, requestId, captureWidth);
          mode = enhanceSvg ? "top-enhanced" : "stable";
        }
        return { ok: true, mode, ...result };
        });
        sendResponse(response);
      } catch (error) {
        if (ownsLock && cancelling.has(tabId)) {
          sendResponse({ok: true, cancelled: true});
          return;
        }
        console.error("Capture failed:", error);
        sendResponse({ ok: false, error: String(error) });
      } finally {
        if (ownsLock) {
          activeCaptures.delete(tabId);
          cancelling.delete(tabId);
          committing.delete(tabId);
        }
      }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_FETCH_ASSET" && msg.url) {
    (async () => {
      try {
        if (msg.debuggerFallback) {
          try {
            const loaded = await debuggerFetchAsset(_sender.tab?.id, msg.url);
            pushDiag({ url: msg.url, phase: "page-resource", ok: true, status: 200 });
            sendResponse(loaded);
          } catch (error) {
            const message = String(error?.message || error);
            pushDiag({ url: msg.url, phase: "page-resource", ok: false, status: 0, error: message });
            sendResponse({ ok: false, status: 0, error: message });
          }
          return;
        }
        const result = await proxyFetchAsset(msg.url, _sender.tab?.url || msg.referrer, Boolean(msg.urgent));
        sendResponse({
          ...result,
          diagnostics: {
            phase: "proxy",
            cacheHit: result.cacheHit || null,
            queueDepth: figmaProxyQueue.length,
            activeRequests: figmaProxyActive,
            maxConcurrency: concurrencyLabel(),
          },
        });
      } catch (error) {
        sendResponse({ ok: false, status: 0, error: String(error?.message || error) });
      }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_DOWNLOAD_ASSET" && msg.url) {
    (async () => {
      try {
        const url = new URL(msg.url);
        if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("不支持此图片链接");
        const filename = String(msg.filename || "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim();
        const options = { url: url.href, saveAs: false };
        if (filename) options.filename = filename;
        const id = await chrome.downloads.download(options);
        sendResponse({ ok: true, id });
      } catch (error) {
        sendResponse({ ok: false, error: String(error?.message || error) });
      }
    })();
    return true;
  }

  if (msg.type === "FIGMA_CAPTURE_GET_DIAGNOSTICS") {
    (async () => {
      await loadProxySession();
      sendResponse({
        ok: true,
        diagnostics: {
          generatedAt: new Date().toISOString(),
          queueDepth: figmaProxyQueue.length,
          activeRequests: figmaProxyActive,
          inFlight: figmaProxyInFlight.size,
          maxConcurrency: concurrencyLabel(),
          failures: figmaProxyDiagnostics.filter((item) => item?.ok === false),
        },
      });
    })();
    return true;
  }
});

loadConcurrencyConfig();
