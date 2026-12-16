/* Icons: Lucide (https://lucide.dev, ISC), Copyright (c) Lucide Contributors.
Capture actions use Kubai Icons Line (MIT). See THIRD-PARTY-NOTICES.txt.
Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
*/
(() => {
  const ROOT_ID = "__figma_capture_toolbar__";
  const TOOLBAR_VERSION = "1.9.138";
  const inspectorAgent = window !== window.top && window.__w2fInspectorAgent === true;
  const STYLE_ID = "__figma_capture_toolbar_style__";
  const STORAGE_PROXY_KEY = "enableAssetProxyFetch";
  const STORAGE_ICON_KEY = "enableIconEnhancement";
  const STORAGE_CONCURRENCY_KEY = "proxyFetchConcurrency";
  const DEFAULT_CONCURRENCY = "8";
  const ALLOWED = new Set(["4", "6", "8", "10", "12", "16", "20", "infinite"]);
  const ASSET_MESSAGE_TIMEOUT_MS = 20000;
  const ASSET_ACTION_TIMEOUT_MS = 30000;
  const COPY_ACTION_TIMEOUT_MS = 19000;
  const COPY_IMAGE_READ_TIMEOUT_MS = 12000;
  const IMAGE_DECODE_TIMEOUT_MS = 5000;

  // ---- Icons: Lucide (ISC, https://lucide.dev) — one source of truth, one size system ----
  // Kubai Icons Line, shared by the panel, compact toolbar and glass buttons.
  const captureIcons = {
    "app-window": [
      "M3 10.4C3 8.171 3 6.757 3.879 5.879C4.757 5 6.171 5 8.4 5L15.6 5C17.829 5 19.243 5 20.121 5.879C21 6.757 21 8.171 21 10.4L21 13.6C21 15.829 21 17.243 20.121 18.121C19.243 19 17.829 19 15.6 19L8.4 19C6.171 19 4.757 19 3.879 18.121C3 17.243 3 15.829 3 13.6Z",
      "M4 9L20 9",
    ],
    "mouse-pointer-click": [
      "M12.216 14.79C11.508 13.019 11.184 12.21 11.697 11.697C12.21 11.184 13.019 11.508 14.79 12.216L17.859 13.444C20.049 14.32 20.982 14.693 20.922 15.497C20.861 16.301 19.883 16.531 17.587 17.071L17.587 17.071C17.424 17.109 17.3 17.139 17.219 17.219C17.139 17.3 17.109 17.424 17.071 17.587L17.071 17.587C16.531 19.883 16.301 20.861 15.497 20.922C14.693 20.982 14.32 20.049 13.444 17.859Z",
      "M10 5L10 2.75M6.464 6.464L4.873 4.873M5 10L2.75 10",
    ],
  };
  const LUCIDE = {
    radius: "<path d=\"M20.34 17.52a10 10 0 1 0-2.82 2.82\" /><circle cx=\"19\" cy=\"19\" r=\"2\" /><path d=\"m13.41 13.41 4.18 4.18\" /><circle cx=\"12\" cy=\"12\" r=\"2\" />",
    // Official Lucide SVGs; sources recorded in the v1.9.82 verification report.
    'scan-eye': "<path d=\"M3 7V5a2 2 0 0 1 2-2h2\" /><path d=\"M17 3h2a2 2 0 0 1 2 2v2\" /><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" /><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" /><circle cx=\"12\" cy=\"12\" r=\"1\" /><path d=\"M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0\" />",
    'align-start-vertical': "<rect width=\"9\" height=\"6\" x=\"6\" y=\"14\" rx=\"2\" /><rect width=\"16\" height=\"6\" x=\"6\" y=\"4\" rx=\"2\" /><path d=\"M2 2v20\" />",
    'align-end-vertical': "<rect width=\"16\" height=\"6\" x=\"2\" y=\"4\" rx=\"2\" /><rect width=\"9\" height=\"6\" x=\"9\" y=\"14\" rx=\"2\" /><path d=\"M22 22V2\" />",
    'align-center-vertical': "<path d=\"M12 2v20\" /><path d=\"M8 10H4a2 2 0 0 1-2-2V6c0-1.1.9-2 2-2h4\" /><path d=\"M16 10h4a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-4\" /><path d=\"M8 20H7a2 2 0 0 1-2-2v-2c0-1.1.9-2 2-2h1\" /><path d=\"M16 14h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1\" />",
    'align-start-horizontal': "<rect width=\"6\" height=\"16\" x=\"4\" y=\"6\" rx=\"2\" /><rect width=\"6\" height=\"9\" x=\"14\" y=\"6\" rx=\"2\" /><path d=\"M22 2H2\" />",
    'align-end-horizontal': "<rect width=\"6\" height=\"16\" x=\"4\" y=\"2\" rx=\"2\" /><rect width=\"6\" height=\"9\" x=\"14\" y=\"9\" rx=\"2\" /><path d=\"M22 22H2\" />",
    'align-center-horizontal': "<path d=\"M2 12h20\" /><path d=\"M10 16v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4\" /><path d=\"M10 8V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v4\" /><path d=\"M20 16v1a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-1\" /><path d=\"M14 8V7c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v1\" />",
    'sliders-horizontal': "<path d=\"M10 5H3\" /><path d=\"M12 19H3\" /><path d=\"M14 3v4\" /><path d=\"M16 17v4\" /><path d=\"M21 12h-9\" /><path d=\"M21 19h-5\" /><path d=\"M21 5h-7\" /><path d=\"M8 10v4\" /><path d=\"M8 12H3\" />",
    'plus': "<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />",
    'pipette': "<path d=\"m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12\" /><path d=\"m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z\" /><path d=\"m2 22 .414-.414\" />",
    'panel-left': "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M9 3v18\" />",
    'panel-right': "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M15 3v18\" />",
    'panel-top': "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M3 9h18\" />",
    'panel-bottom': "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M3 15h18\" />",
    'square-dashed': "<path d=\"M5 3a2 2 0 0 0-2 2\" /><path d=\"M19 3a2 2 0 0 1 2 2\" /><path d=\"M21 19a2 2 0 0 1-2 2\" /><path d=\"M5 21a2 2 0 0 1-2-2\" /><path d=\"M9 3h1\" /><path d=\"M9 21h1\" /><path d=\"M14 3h1\" /><path d=\"M14 21h1\" /><path d=\"M3 9v1\" /><path d=\"M21 9v1\" /><path d=\"M3 14v1\" /><path d=\"M21 14v1\" />",
    'move-horizontal': "<path d=\"m18 8 4 4-4 4\" /><path d=\"M2 12h20\" /><path d=\"m6 8-4 4 4 4\" />",
    'move-vertical': "<path d=\"M12 2v20\" /><path d=\"m8 18 4 4 4-4\" /><path d=\"m8 6 4-4 4 4\" />",
    'arrow-up': "<path d=\"m5 12 7-7 7 7\" /><path d=\"M12 19V5\" />",
    'arrow-down': "<path d=\"M12 5v14\" /><path d=\"m19 12-7 7-7-7\" />",
    'grip-vertical': "<circle cx=\"9\" cy=\"12\" r=\"1\" /><circle cx=\"9\" cy=\"5\" r=\"1\" /><circle cx=\"9\" cy=\"19\" r=\"1\" /><circle cx=\"15\" cy=\"12\" r=\"1\" /><circle cx=\"15\" cy=\"5\" r=\"1\" /><circle cx=\"15\" cy=\"19\" r=\"1\" />",
    'arrow-up-down': "<path d=\"m21 16-4 4-4-4\" /><path d=\"M17 20V4\" /><path d=\"m3 8 4-4 4 4\" /><path d=\"M7 4v16\" />",
    'arrow-left-right': "<path d=\"M8 3 4 7l4 4\" /><path d=\"M4 7h16\" /><path d=\"m16 21 4-4-4-4\" /><path d=\"M20 17H4\" />",
    'bold': "<path d=\"M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8\" />",
    'blend': "<circle cx=\"15\" cy=\"9\" r=\"7\" /><circle cx=\"9\" cy=\"15\" r=\"7\" />",
    'flip-horizontal-2': "<path d=\"m3 7 5 5-5 5V7\" /><path d=\"m21 7-5 5 5 5V7\" /><path d=\"M12 20v2\" /><path d=\"M12 14v2\" /><path d=\"M12 8v2\" /><path d=\"M12 2v2\" />",
    'flip-vertical-2': "<path d=\"m17 3-5 5-5-5h10\" /><path d=\"m17 21-5-5-5 5h10\" /><path d=\"M4 12H2\" /><path d=\"M10 12H8\" /><path d=\"M16 12h-2\" /><path d=\"M22 12h-2\" />",
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'rotate-cw': '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'loader-circle': '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    'settings': '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'circle-help': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    'square-pen': '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>',
    'sparkles': '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
    'type': '<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>',
    'palette': '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
    'house': '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'scan': '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect width="8" height="8" x="8" y="8" rx="1"/>',
    'copy': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'download': '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'circle-x': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    'minus': '<path d="M5 12h14"/>',
  };
  // Every glyph in the panel goes through here so stroke width and class stay consistent.
  function ic(name, opts) {
    const o = opts || {};
    const cls = ['w2f-ic', o.sm ? 'w2f-ic--sm' : '', o.lg ? 'w2f-ic--lg' : '', o.cls || ''].filter(Boolean).join(' ');
    const glyph = captureIcons[name]?.map(d => `<path d="${d}"/>`).join("") || LUCIDE[name] || "";
    const attrs = o.attrs ? ' ' + o.attrs : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + cls + '" aria-hidden="true"' + attrs + '>' + glyph + '</svg>';
  }

  // Copy feedback: three ticks pop in one after another, then the label comes back.
  function ticksHtml() {
    let out = '<span class="w2f-ticks">';
    for (let i = 0; i < 3; i++) {
      out += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="w2f-tick" style="--i:' + i + '" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    }
    return out + '</span>';
  }
  // Keep the live GlassLayer and its canvas mounted when swapping a label.
  // Restoring innerHTML here would duplicate a stale copy of the renderer.
  const savedLabels = new WeakMap();
  function labelNodes(el) {
    return Array.from(el.childNodes).filter(node => !node.classList?.contains('w2f-surface-renderer'));
  }
  function showFeedback(el, html) {
    const nodes = labelNodes(el);
    if (!savedLabels.has(el)) savedLabels.set(el, nodes);
    for (const node of nodes) node.remove();
    el.insertAdjacentHTML('beforeend', html);
  }
  function restoreLabel(el) {
    const saved = savedLabels.get(el);
    if (!saved) return;
    for (const node of labelNodes(el)) node.remove();
    el.append(...saved);
    savedLabels.delete(el);
  }
  function flashCopied(el, opts) {
    if (!el) return;
    const o = opts || {};
    const cls = o.cls || 'is-ok';
    clearTimeout(el.__w2fTimer);
    showFeedback(el, o.html || (o.icon ? ic('check', { sm: !!o.sm }) : ticksHtml()));
    el.classList.remove('is-bad');
    el.classList.add(cls);
    el.__w2fTimer = setTimeout(function () {
      restoreLabel(el);
      el.classList.remove(cls);
    }, o.hold || 1300);
  }
  // Mark-only feedback for colour swatches: never swap the content, otherwise the
  // swatch colour disappears behind a check mark.
  function flashMark(el, opts) {
    if (!el) return;
    const o = opts || {};
    const cls = o.cls || 'is-ok';
    el.classList.remove('is-bad');
    el.classList.add(cls);
    clearTimeout(el.__w2fMarkTimer);
    el.__w2fMarkTimer = setTimeout(function () { el.classList.remove(cls); }, o.hold || 1200);
  }
  function flashFailed(el, hold) {
    if (!el) return;
    restoreLabel(el);
    el.classList.remove('is-ok');
    clearTimeout(el.__w2fTimer);
    el.classList.add('is-bad');
    el.__w2fTimer = setTimeout(function () { el.classList.remove('is-bad'); }, hold || 1300);
  }

  function normalize(value) {
    const str = String(value ?? "");
    return ALLOWED.has(str) ? str : DEFAULT_CONCURRENCY;
  }

  // A repeated extension click reopens the current panel without losing its task.
  if (window.__webToFigmaToolbar?.root?.isConnected && window.__webToFigmaToolbar.version === TOOLBAR_VERSION) {
    window.__webToFigmaToolbar.open();
    return;
  }
  window.__webToFigmaToolbar?.dispose?.();
  const lifecycle = new AbortController();
  // Let the newly selected tab paint before the first batch of DOM reads.
  function afterPaint(task) {
    requestAnimationFrame(() => {
      if (!lifecycle.signal.aborted) setTimeout(task, 0);
    });
  }
  const yieldUI = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));
  const loadingStyles = `
    [data-w2f-loading]::before {
      content:"";display:inline-block;vertical-align:-2px;width:11px;height:11px;
      margin-right:7px;border:2px solid #cbd1dd;border-top-color:#38598f;
      border-radius:50%;animation:w2f-loading .8s linear infinite;
    }
    @keyframes w2f-loading { to { transform:rotate(1turn) } }
    @media(prefers-reduced-motion:reduce){ [data-w2f-loading]::before{animation:none} }
  `;
  function loadingState(node, busy) {
    node.setAttribute("role", "status");
    node.toggleAttribute("data-w2f-loading", busy);
  }

  function removeExisting() {
    document.getElementById(ROOT_ID)?.remove();
    document.getElementById(STYLE_ID)?.remove();
    document.getElementById(STYLE_ID + "-ui")?.remove();
    document.getElementById(STYLE_ID + "-ds")?.remove();
  }

  function frameName(frame) {
    if (!frame) return "所选内嵌页面";
    if (frame?.title?.trim()) return frame.title.trim();
    try { return new URL(frame.url).hostname || `内嵌页面 ${frame.frameId}`; }
    catch { return `内嵌页面 ${frame.frameId}`; }
  }
  function shortFrameLabel(frame) { return `主页面 + ${frameName(frame)}`; }

  function createStyle() {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* ---------- tokens: Interfere Design System (command) · neutral gray ramp ---------- */
      #${ROOT_ID}{--bg:#ffffff;--bg-subtle:#f9f9f9;--fg:#202020;--fg-2:#3d3d3d;--muted:#f0f0f0;--muted-fg:#646464;--faint:#8d8d8d;--border:#e8e8e8;--border-2:#d9d9d9;--primary:#0a0a0a;--primary-hover:#262626;--primary-fg:#ffffff;--accent:#0090ff;--accent-fg:#0d74ce;--success:#218358;--danger:#d13415;--warn:#cc4e00;--info:#0d74ce;--shadow-sm:0 1px 2px rgba(0,0,0,.06);--shadow-md:0 0 0 1px rgba(0,0,0,.04),0 16px 40px -16px rgba(0,0,0,.24),0 2px 8px -2px rgba(0,0,0,.08);--ring:0 0 0 2px #ffffff,0 0 0 4px rgba(0,144,255,.55);--r:12px;--r-sm:6px;--r-xs:4px;--h:32px;--h-sm:28px;--h-lg:36px;--font:"Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--fs:"ss03" 1;font-feature-settings:var(--fs);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
      #${ROOT_ID}{position:fixed;top:16px;right:16px;left:auto;bottom:auto;margin:0;padding:0;width:336px;height:auto;z-index:2147483647;border:1px solid var(--border);border-radius:12px;background:var(--bg);box-shadow:var(--shadow-md);font-family:var(--font);font-size:13px;line-height:20px;color:var(--fg);overflow:visible}
      #${ROOT_ID} *{box-sizing:border-box}
      #${ROOT_ID}{max-width:calc(100vw - 24px);max-height:calc(100vh - 32px)}
      #${ROOT_ID} .body{max-height:calc(100vh - 140px);overflow-y:auto;overflow-x:hidden}
      /* ---------- icon system: 16px default, 14 small, 20 large ---------- */
      #${ROOT_ID} .w2f-ic{display:block;width:16px;height:16px;flex:none;stroke-width:2}
      #${ROOT_ID} .w2f-ic--sm{width:14px;height:14px}
      #${ROOT_ID} .w2f-ic--lg{width:20px;height:20px}
      /* ---------- action row ---------- */
      #${ROOT_ID} .scope-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      #${ROOT_ID} .scope-actions .element-action{background:var(--bg);color:var(--fg);border-color:var(--border);font-weight:500}
      #${ROOT_ID} .scope-actions .element-action:hover{background:var(--muted)}
      /* ---------- compact capture bar ---------- */
      #${ROOT_ID} .session{display:none}
      #${ROOT_ID}.compact{position:fixed!important;top:16px!important;left:50vw!important;right:auto!important;bottom:auto!important;margin:0!important;transform:translateX(-50%)!important;box-sizing:border-box!important;height:auto!important;width:max-content;max-width:calc(100vw - 24px);border-color:#dadde5;background:#fafafd;color:#222531;border-radius:12px;box-shadow:0 12px 32px -8px rgba(0,0,0,.45)}
      #${ROOT_ID}.compact>.bar,#${ROOT_ID}.compact>.body,#${ROOT_ID}.compact>.footer{display:none}
      #${ROOT_ID}.compact .session{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;min-height:48px;font-size:13px}
      /* All capture states share one top-center anchor, independent of docking. */
      #${ROOT_ID}.compact[data-state="working"]{width:350px}
      #${ROOT_ID}.compact[data-state="working"] .session{flex-wrap:nowrap;justify-content:center}
      #${ROOT_ID}.compact[data-state="working"] .session-message{flex:1;max-width:100%}
      #${ROOT_ID} .session-message{display:flex;align-items:center;gap:8px;min-width:0;padding:4px 8px;border-radius:var(--r-sm);font-size:12px;line-height:20px;color:#343947}
      #${ROOT_ID}[data-state="success"] .session-message{background:rgba(74,222,128,.10);color:#125438}
      #${ROOT_ID} .session-text{max-width:min(380px,65vw);overflow-wrap:anywhere}
      #${ROOT_ID}.compact[data-state="working"] .session-text{max-width:none;min-width:0}
      #${ROOT_ID} .session > .session-figma-link{display:inline-flex;align-items:center;gap:4px;margin-left:0;height:28px;padding:0 8px;border:0;border-radius:var(--r-sm);background:transparent;color:#125438;font:600 12px/20px var(--font);cursor:pointer;vertical-align:middle;white-space:nowrap}
      #${ROOT_ID} .session > .session-figma-link:hover{background:rgba(255,255,255,.10);text-decoration:underline;text-underline-offset:3px}
      #${ROOT_ID} .session-icon{width:16px;height:16px;flex:none}
      #${ROOT_ID}[data-state="working"] .session-icon{animation:figma-spin .8s linear infinite}
      #${ROOT_ID}[data-state="success"] .session-icon{color:#18794e}
      #${ROOT_ID}[data-state="error"] .session-icon{color:#a12719}
      #${ROOT_ID} .session-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border-left:1px solid #dfe2ea;padding-left:8px}
      #${ROOT_ID} .session button{border:0;border-radius:var(--r-sm);height:28px;padding:0 8px;color:#222531;background:transparent;cursor:pointer;font:inherit;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;transition:background-color .15s ease,color .15s ease}
      #${ROOT_ID} .action-icon{display:block;width:16px;height:16px;flex:none}
      #${ROOT_ID} .session button:hover{background:#dfe2ea}
      #${ROOT_ID} .session button[data-action="settings"],#${ROOT_ID} .session .icon-button{color:#444958}
      #${ROOT_ID} .session button[data-action="settings"]:hover,#${ROOT_ID} .session .icon-button:hover{color:#222531}
      #${ROOT_ID} .session .icon-button{width:28px;height:28px;padding:0;justify-content:center;flex:0 0 28px}
      #${ROOT_ID} .icon-button svg{display:block;width:16px;height:16px;flex:none}
      @media(max-width:640px){#${ROOT_ID}.compact .session{gap:6px}#${ROOT_ID} .session-actions{border-left:0;border-top:1px solid #dfe2ea;padding:8px 0 0;width:100%;justify-content:flex-end}#${ROOT_ID} .session-message{max-width:100%}}
      #${ROOT_ID}[data-state="warning"] .session-message{background:#fff1d8;color:#794100}
      #${ROOT_ID}[data-state="error"] .session-message{background:#ffefee;color:#9a2416}
      #${ROOT_ID}.compact .session{justify-content:center}
      #${ROOT_ID}.compact .session > .session-figma-link{color:#164ca0;font-weight:600;padding-inline:12px}
      #${ROOT_ID}.compact .session button:focus-visible{outline:2px solid #2863d4;outline-offset:1px}
      #${ROOT_ID} .session button:disabled{opacity:.5;cursor:wait}
      #${ROOT_ID} .session [hidden]{display:none!important}
      /* ---------- header ---------- */
      #${ROOT_ID} .bar{display:flex;align-items:center;justify-content:space-between;gap:6px;height:44px;padding:0 8px 0 12px;border-bottom:1px solid var(--border);background:var(--bg);border-radius:12px 12px 0 0}
      #${ROOT_ID} .title{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px;line-height:20px;font-weight:600;letter-spacing:-.01em;color:var(--fg)}
      #${ROOT_ID} .title-logo{width:24px;height:24px;flex:0 0 24px;display:block;object-fit:contain}
      #${ROOT_ID} .close{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;background:transparent;cursor:pointer;color:var(--muted-fg);border-radius:var(--r-sm);transition:color .15s ease,background-color .15s ease}
      #${ROOT_ID} .close:hover{background:var(--muted);color:var(--fg)}
      #${ROOT_ID} .close svg{width:16px;height:16px}
      /* ---------- body ---------- */
      #${ROOT_ID} .body{padding:16px;display:grid;gap:16px}
      #${ROOT_ID} .capture-options{display:grid;gap:12px;padding-top:16px;border-top:1px solid var(--border)}
      #${ROOT_ID} .capture-actions{display:grid;gap:12px;padding-top:16px;border-top:1px solid var(--border)}
      #${ROOT_ID} .row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:28px;margin:0;font-size:13px;line-height:20px;color:var(--fg)}
      #${ROOT_ID} .target-field{display:grid;gap:8px;padding-bottom:0}
      #${ROOT_ID} .field-label{font-size:12px;font-weight:600;line-height:20px;color:var(--fg)}
      #${ROOT_ID} .field-label[for="figmaCustomWidth"]{font-size:13px;font-weight:400}
      #${ROOT_ID} .target-control{display:grid;grid-template-columns:minmax(0,1fr) 36px;align-items:start;gap:8px;min-width:0}
      #${ROOT_ID} .select-shell{position:relative;min-width:0}
      #${ROOT_ID} .concurrency-select{width:112px}
      #${ROOT_ID} .select-trigger{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:36px;padding:0 10px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--fg);font:400 13px/20px var(--font);text-align:left;cursor:pointer;transition:border-color .15s ease,box-shadow .15s ease,background-color .15s ease}
      #${ROOT_ID} .select-trigger:hover{background:var(--bg-subtle);border-color:var(--border-2)}
      #${ROOT_ID} .select-trigger[aria-expanded="true"]{border-color:var(--border-2);box-shadow:var(--shadow-sm)}
      #${ROOT_ID} .select-value{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #${ROOT_ID} .select-chevron{width:16px;height:16px;flex:0 0 16px;color:var(--muted-fg);transition:transform .2s cubic-bezier(.25,1,.5,1)}
      #${ROOT_ID} .select-trigger[aria-expanded="true"] .select-chevron{transform:rotate(180deg)}
      #${ROOT_ID} .select-content{position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:10;max-height:224px;overflow:auto;padding:4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);box-shadow:0 8px 24px -8px rgba(0,0,0,.2),0 2px 6px -2px rgba(0,0,0,.08)}
      #${ROOT_ID} .select-content[data-side="top"]{top:auto;bottom:calc(100% + 4px)}
      #${ROOT_ID} .select-item{display:flex;align-items:center;width:100%;min-height:30px;padding:4px 8px;border:0;border-radius:var(--r-xs);background:transparent;color:var(--fg);font:400 13px/18px var(--font);text-align:left;cursor:pointer}
      #${ROOT_ID} .select-item:hover{background:var(--muted)}
      #${ROOT_ID} .select-item[aria-selected="true"]{background:var(--muted);font-weight:500}
      /* ---------- secondary icon button ---------- */
      #${ROOT_ID} .refresh{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--fg);cursor:pointer;transition:background-color .15s ease,color .15s ease,border-color .15s ease}
      #${ROOT_ID} .refresh-wrap{position:relative;width:36px;height:36px}
      #${ROOT_ID} .refresh:hover{background:var(--muted);border-color:var(--border-2)}
      #${ROOT_ID} .refresh:disabled{opacity:.5;cursor:not-allowed}
      #${ROOT_ID} .refresh svg{width:16px;height:16px}
      #${ROOT_ID} .refresh.loading svg{animation:figma-spin .8s linear infinite}
      @keyframes figma-spin{to{transform:rotate(360deg)}}
      /* ---------- tooltip (shared) ---------- */
      #${ROOT_ID} .refresh-tooltip{position:absolute;top:calc(100% + 8px);right:0;z-index:20;width:max-content;max-width:min(240px,calc(100vw - 56px));padding:6px 9px;background:var(--bg);color:var(--fg-2);border:1px solid var(--border);border-radius:8px;box-shadow:0 4px 12px -4px rgba(0,0,0,.16);font:400 12px/17px var(--font);white-space:normal;visibility:hidden;opacity:0;transition:opacity .12s ease}
      #${ROOT_ID} .refresh-tooltip::before{content:"";position:absolute;right:12px;top:-4px;width:6px;height:6px;background:var(--bg);border-left:1px solid var(--border);border-top:1px solid var(--border);transform:rotate(45deg)}
      #${ROOT_ID} .refresh-wrap::after{content:"";position:absolute;top:100%;left:0;right:0;height:8px}
      #${ROOT_ID} .refresh-wrap:not([data-tooltip-dismissed]):has(button:not(:disabled):is(:hover,:focus-visible)) .refresh-tooltip{visibility:visible;opacity:1}
      #${ROOT_ID}[data-settings-open="true"] .refresh-tooltip{visibility:hidden!important;opacity:0!important}
      /* ---------- switch ---------- */
      #${ROOT_ID} .switch{position:relative;display:inline-flex;width:36px;height:20px;flex-shrink:0}
      #${ROOT_ID} .switch input{position:absolute;opacity:0;width:1px;height:1px}
      #${ROOT_ID} .slider{width:36px;height:20px;border-radius:999px;background:var(--border-2);position:relative;transition:background-color .2s cubic-bezier(.25,1,.5,1);cursor:pointer}
      #${ROOT_ID} .slider:after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:transform .2s cubic-bezier(.25,1,.5,1)}
      #${ROOT_ID} .switch input:checked + .slider{background:var(--primary)}
      #${ROOT_ID} .switch input:checked + .slider:after{transform:translateX(16px)}
      #${ROOT_ID} .switch input:disabled + .slider{opacity:.5;cursor:not-allowed}
      /* ---------- hints ---------- */
      #${ROOT_ID} .hint{margin:0;font-size:12px;line-height:18px;color:var(--muted-fg)}
      #${ROOT_ID} .hint.success{color:var(--success)}
      #${ROOT_ID} .hint.error{color:var(--danger)}
      #${ROOT_ID} .mode-note{padding:0;border:0;background:transparent}
      /* ---------- width ---------- */
      #${ROOT_ID} .width-settings{display:grid;gap:8px}
      #${ROOT_ID} .width-select{width:152px;flex-shrink:0}
      #${ROOT_ID} .custom-width{display:flex;justify-content:flex-end}
      #${ROOT_ID} .width-input-wrap{width:152px;height:36px;display:flex;align-items:center;gap:4px;padding-right:10px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--muted-fg);font-size:12px;transition:border-color .15s ease,box-shadow .15s ease}
      #${ROOT_ID} .width-input{width:100%;min-width:0;height:34px;border:0;border-radius:var(--r-sm);background:transparent;padding:0 10px;color:var(--fg);font:400 13px/20px var(--font)}
      #${ROOT_ID} .width-input::placeholder{color:var(--faint)}
      #${ROOT_ID} .width-input:focus{outline:none}
      #${ROOT_ID} .width-input-wrap:focus-within{border-color:var(--border-2);box-shadow:var(--ring)}
      #${ROOT_ID} .width-input-wrap:has([aria-invalid="true"]){border-color:var(--danger)}
      #${ROOT_ID} .width-input:disabled{opacity:.5;cursor:wait}
      /* ---------- primary button ---------- */
      #${ROOT_ID} .capture{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:100%;height:36px;padding:0 12px;border:1px solid transparent;border-radius:var(--r-sm);background:var(--primary);color:var(--primary-fg);font:500 13px/20px var(--font);cursor:pointer;transition:background-color .15s ease,opacity .15s ease,box-shadow .15s ease}
      #${ROOT_ID} .capture:hover{background:#262626}
      #${ROOT_ID} .capture:disabled{opacity:.5;cursor:not-allowed}
      #${ROOT_ID} .capture .button-spinner{width:16px;height:16px;animation:figma-spin .8s linear infinite}
      #${ROOT_ID} .capture .button-spinner.hidden{display:none!important}
      #${ROOT_ID} .hidden{display:none!important}
      /* ---------- focus: one ring everywhere ---------- */
      #${ROOT_ID} :is(button,a,input,select,textarea):focus-visible,#${ROOT_ID} .switch input:focus-visible + .slider{outline:none;box-shadow:var(--ring)}
      #${ROOT_ID} .width-input:focus-visible{box-shadow:none}
      @media (prefers-reduced-motion:reduce){#${ROOT_ID} *{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
      #${ROOT_ID} .footer{padding:9px 12px;border-top:1px solid var(--border);border-radius:0 0 12px 12px;background:var(--bg-subtle);font-size:12px;color:var(--muted-fg)}

      #${ROOT_ID} .target-control{grid-template-columns:1fr}
      #${ROOT_ID} .body{gap:16px;padding:16px;max-height:calc(100vh - 82px)}
      #${ROOT_ID} .target-field,#${ROOT_ID} .width-settings{gap:10px}
      #${ROOT_ID} .iframe-row{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--muted-fg)}
      #${ROOT_ID} .refresh-wrap{width:auto;height:30px}
      #${ROOT_ID} .refresh{width:auto;height:30px;padding:0 8px;gap:5px;font:inherit}
      #${ROOT_ID} .refresh-tooltip{display:block;pointer-events:none}
      #${ROOT_ID} .width-presets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;padding:2px;background:var(--muted);border-radius:8px}
      #${ROOT_ID} .width-presets button{height:28px;padding:0;border:0;border-radius:var(--r-sm);background:transparent;color:var(--muted-fg);font:400 12px/20px var(--font);cursor:pointer;transition:background-color .15s ease,color .15s ease}
      #${ROOT_ID} .width-presets button:hover{color:var(--fg)}
      #${ROOT_ID} .width-presets button[aria-pressed="true"]{background:var(--bg);color:var(--fg);font-weight:600;box-shadow:var(--shadow-sm)}
      #${ROOT_ID} .custom-width{justify-content:space-between;align-items:center;font-size:12px;color:var(--muted-fg)}
      #${ROOT_ID} .width-input-wrap{width:140px;height:32px}
      #${ROOT_ID} .width-input{height:30px}
      #${ROOT_ID} .capture-actions{padding-top:14px;gap:12px}
      #${ROOT_ID} .scope-actions{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 36px 36px;align-items:center;gap:8px}
      #${ROOT_ID} .scope-actions .capture{padding:0 8px;height:36px;gap:6px}
      #${ROOT_ID} .scope-actions .action-icon{width:16px;height:16px;flex-basis:16px}
      /* ---------- settings ---------- */
      #${ROOT_ID} .settings-wrap{position:relative}
      #${ROOT_ID} .settings-button{height:36px;width:36px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--muted-fg);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .15s ease,color .15s ease,border-color .15s ease}
      #${ROOT_ID} .settings-button svg{width:16px;height:16px}
      #${ROOT_ID} .settings-button:hover,#${ROOT_ID} .settings-button[aria-expanded="true"]{background:var(--muted);border-color:var(--border-2);color:var(--fg)}
      #${ROOT_ID} .settings-tooltip{position:absolute;right:0;bottom:calc(100% + 8px);white-space:nowrap;padding:6px 9px;background:var(--bg);color:var(--fg-2);border:1px solid var(--border);border-radius:8px;box-shadow:0 4px 12px -4px rgba(0,0,0,.16);font:400 12px/17px var(--font);visibility:hidden;opacity:0;pointer-events:none;z-index:30;transition:opacity .12s ease .25s}
      #${ROOT_ID} .settings-tooltip:after{content:'';position:absolute;right:12px;bottom:-4px;width:6px;height:6px;background:var(--bg);border-right:1px solid var(--border);border-bottom:1px solid var(--border);transform:rotate(45deg)}
      #${ROOT_ID} .settings-wrap:has(.settings-button[aria-expanded="false"]:is(:hover,:focus-visible)) .settings-tooltip{visibility:visible;opacity:1}
      #${ROOT_ID} .settings-panel{z-index:25;padding:16px;border:1px solid var(--border);border-radius:var(--r);background:var(--bg);box-shadow:0 12px 32px -10px rgba(0,0,0,.24);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
      #${ROOT_ID} .settings-panel h2{font-size:13px;line-height:20px;font-weight:600;margin:0 0 14px;color:var(--fg)}
      #${ROOT_ID} .settings-panel .capture-options{padding:0;border:0;gap:14px;grid-template-columns:minmax(0,1fr);overflow:clip;overflow-clip-margin:12px}
      #${ROOT_ID} .settings-panel .row{font-size:13px}
      #${ROOT_ID} .settings-version{margin:14px 0 0;padding-top:10px;border-top:1px solid var(--border);color:var(--faint);font-size:11px;line-height:18px;font-variant-numeric:tabular-nums}
      #${ROOT_ID} #figmaStatus{padding:10px 12px;border-radius:8px;background:var(--muted);color:var(--fg-2);display:grid;gap:4px;overflow-wrap:anywhere;font-size:12px;line-height:18px}
      #${ROOT_ID} #figmaStatus.success{grid-template-columns:minmax(0,1fr) auto;align-items:center}
      /* ---------- scope header ---------- */
      #${ROOT_ID} .scope-header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      #${ROOT_ID} .scope-tools{display:flex;align-items:center;gap:8px;margin-left:auto;font-size:12px;color:var(--muted-fg)}
      #${ROOT_ID} .scope-tools .refresh{min-width:80px;justify-content:center;border:0;background:transparent;padding:0;gap:5px;color:var(--muted-fg);height:28px;font-size:12px}
      #${ROOT_ID} .scope-tools .refresh svg{width:14px;height:14px;color:var(--fg)}
      #${ROOT_ID} .scope-tools .refresh-tooltip{right:auto;left:0;max-width:min(180px,calc(100vw - 56px))}
      #${ROOT_ID} .scope-tools .refresh-tooltip::before{left:auto;right:12px}
      #${ROOT_ID} #figmaModeHint.scan-result{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;padding:10px 12px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;color:var(--fg-2);font-size:12px;line-height:18px}
      #${ROOT_ID} #figmaModeHint.scan-result strong{color:var(--fg);font-weight:600}
      #${ROOT_ID} #figmaModeHint.scan-result span{grid-column:1 / -1;color:var(--muted-fg);font-size:11px}
      #${ROOT_ID} #figmaModeHint.scan-result button{height:24px;padding:0 8px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--fg);font:500 12px/18px var(--font);cursor:pointer;white-space:nowrap}
      #${ROOT_ID} #figmaModeHint.scan-result button:hover{background:var(--muted)}
      #${ROOT_ID} #figmaStatus strong{font-weight:600}
      #${ROOT_ID} #figmaStatus .status-action{grid-column:2;grid-row:1 / span 2;height:26px;padding:0 9px;border:1px solid #bfe4d1;border-radius:var(--r-sm);background:var(--bg);color:#18794e;font:500 12px/18px var(--font);cursor:pointer;white-space:nowrap}
      #${ROOT_ID} #figmaStatus .status-action:hover{background:#f0f8f4}
      #${ROOT_ID} #figmaStatus.success{background:#f0f8f4;color:#18794e;border:1px solid #dcf2e4}
      #${ROOT_ID} #figmaStatus.error{background:#fdf3f1;color:#d13415;border:1px solid #f3d3cb}
      #${ROOT_ID}.compact>.settings-panel{display:none}
      #${ROOT_ID} .setting-name{display:inline-flex;align-items:center;gap:4px;min-width:0}
      #${ROOT_ID} .setting-help{display:inline-flex;align-items:center;justify-content:center;flex:none;width:18px;height:18px;padding:0;border:0;border-radius:var(--r-xs);background:transparent;color:var(--faint);cursor:help}
      #${ROOT_ID} .setting-help:hover,#${ROOT_ID} .setting-help:focus-visible{color:var(--fg-2);background:var(--muted)}
      #${ROOT_ID} .setting-help svg{width:14px;height:14px;flex:none;display:block}
      #${ROOT_ID} .setting-help-tooltip::before{content:"";position:absolute;left:var(--arrow-x,12px);top:-4px;width:6px;height:6px;background:var(--bg);border-left:1px solid var(--border);border-top:1px solid var(--border);transform:rotate(45deg)}
      #${ROOT_ID} .setting-help-tooltip.above::before{top:auto;bottom:-4px;border:0;border-right:1px solid var(--border);border-bottom:1px solid var(--border)}
      #${ROOT_ID} .setting-help-tooltip{position:fixed;z-index:50;width:max-content;max-width:min(220px,calc(100vw - 16px));padding:6px 9px;background:var(--bg);color:var(--fg-2);border:1px solid var(--border);border-radius:8px;box-shadow:0 4px 12px -4px rgba(0,0,0,.16);font:400 12px/17px var(--font);pointer-events:none}
      #${ROOT_ID} .settings-panel .switch{width:40px;height:28px;align-items:center;justify-content:center;cursor:pointer}
      #${ROOT_ID} .settings-panel .switch input{inset:0;width:100%;height:100%;margin:0;z-index:1;cursor:pointer}
      #${ROOT_ID} .settings-panel .switch .slider{pointer-events:none;flex:none}
    `;
    return style;
  }

  function createToolbar() {
    const logoUrl = chrome.runtime.getURL("logo/icon48.png");
    const root = document.createElement("section");
    root.id = ROOT_ID;
    // A manual popover places the toolbar in the browser Top Layer, above page
    // dialogs/popovers and arbitrary z-index values. The CSS fallback remains
    // active for browsers without the Popover API.
    root.setAttribute("popover", "manual");
    root.setAttribute("data-figma-capture-ignore", "1");
    root.setAttribute("data-h2d-ignore", "true");
    root.innerHTML = `
      <div class="bar" data-figma-capture-ignore="1">
        <div class="title" data-figma-capture-ignore="1"><img class="title-logo" src="${logoUrl}" alt="" data-figma-capture-ignore="1"><span data-figma-capture-ignore="1">Web to Figma</span></div>
        <button class="close" type="button" title="关闭" aria-label="关闭" data-figma-capture-ignore="1">${ic('x',{attrs:'data-figma-capture-ignore="1"'})}</button>
      </div>
      <div class="body" data-figma-capture-ignore="1">
        <div class="target-field" data-figma-capture-ignore="1">
          <label class="field-label" for="figmaCaptureTargetTrigger" data-figma-capture-ignore="1">采集范围</label>
          <div class="target-control" data-figma-capture-ignore="1">
            <div class="select-shell" data-figma-capture-ignore="1">
              <button class="select-trigger" id="figmaCaptureTargetTrigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="figmaCaptureTargetContent" data-figma-capture-ignore="1"><span class="select-value" id="figmaCaptureTargetValue" data-figma-capture-ignore="1">完整页面（自动含内嵌）</span>${ic('chevron-down',{cls:'select-chevron'})}</button>
              <div class="select-content hidden" id="figmaCaptureTargetContent" role="listbox" tabindex="-1" data-figma-capture-ignore="1"><button class="select-item" type="button" role="option" data-value="stable" aria-selected="true" data-figma-capture-ignore="1">完整页面（自动含内嵌）</button></div>
              <input id="figmaCaptureTarget" type="hidden" value="stable" data-figma-capture-ignore="1">
            </div>
            <div class="refresh-wrap"><button class="refresh" id="figmaRefreshTarget" type="button" aria-label="查找内嵌页面" aria-describedby="figmaRefreshTooltip" data-figma-capture-ignore="1">${ic('rotate-cw')}</button><span class="refresh-tooltip" id="figmaRefreshTooltip" role="tooltip">如需补充内嵌页面，可点击“查找”。</span></div>
          </div>
          <p class="hint mode-note" id="figmaModeHint" data-figma-capture-ignore="1">如需补充内嵌页面，可点击“查找”。</p>
        </div>
        <div class="width-settings">
          <div class="row"><label for="figmaCaptureWidthTrigger">采集宽度</label><div class="select-shell width-select"><button class="select-trigger" id="figmaCaptureWidthTrigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="figmaCaptureWidthContent" aria-describedby="figmaWidthHint"><span class="select-value" id="figmaCaptureWidthValue">当前窗口</span>${ic('chevron-down',{cls:'select-chevron'})}</button><div class="select-content hidden" id="figmaCaptureWidthContent" role="listbox" tabindex="-1"></div><input id="figmaCaptureWidth" type="hidden" value="current"></div></div>
          <div class="custom-width hidden" id="figmaCustomWidthRow"><div class="width-input-wrap"><input class="width-input" id="figmaCustomWidth" type="text" inputmode="numeric" placeholder="请输入宽度" autocomplete="off" aria-label="自定义采集宽度" aria-describedby="figmaWidthHint" aria-invalid="false"><span>px</span></div></div>
          <p class="hint" id="figmaWidthHint" aria-live="polite">保持当前页面排版，高度随内容自动确定。</p>
        </div>
        <div class="capture-options" role="group" aria-label="采集选项">
        <label class="row" id="figmaSvgRow" data-figma-capture-ignore="1"><span data-figma-capture-ignore="1">icon 增强模式</span><span class="switch" data-figma-capture-ignore="1"><input id="figmaSvgToggle" type="checkbox" checked aria-label="icon 增强模式" data-figma-capture-ignore="1"><span class="slider" data-figma-capture-ignore="1"></span></span></label>
        <label class="row" data-figma-capture-ignore="1"><span data-figma-capture-ignore="1">跨域图片代理模式</span><span class="switch" data-figma-capture-ignore="1"><input id="figmaProxyToggle" type="checkbox" data-figma-capture-ignore="1"><span class="slider" data-figma-capture-ignore="1"></span></span></label>
        <label class="row" id="figmaConcurrencyRow" data-figma-capture-ignore="1"><span data-figma-capture-ignore="1">图片采集并发</span><div class="select-shell concurrency-select" data-figma-capture-ignore="1"><button class="select-trigger" id="figmaConcurrencyTrigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="figmaConcurrencyContent" data-figma-capture-ignore="1"><span class="select-value" id="figmaConcurrencyValue" data-figma-capture-ignore="1">8</span>${ic('chevron-down',{cls:'select-chevron'})}</button><div class="select-content hidden" id="figmaConcurrencyContent" role="listbox" tabindex="-1" data-figma-capture-ignore="1"></div><input id="figmaProxyConcurrency" type="hidden" value="8" data-figma-capture-ignore="1"></div></label>
        </div>
        <div class="capture-actions">
        <p class="hint hidden" id="figmaStatus" aria-live="polite" data-figma-capture-ignore="1"></p>
        <div class="scope-actions"><button class="capture" id="figmaCaptureBtn" type="button" data-figma-capture-ignore="1">${ic('loader-circle',{cls:'button-spinner hidden'})}${ic('app-window',{cls:'action-icon'})}<span class="button-label" data-figma-capture-ignore="1">使用稳定模式采集</span></button><button class="capture element-action" id="figmaSelectElement" type="button" title="在所选页面中选择一个元素，只复制该区域">${ic('mouse-pointer-click',{cls:'action-icon'})}<span>选择元素</span></button></div>
      </div>
      </div>
      <div class="footer" data-figma-capture-ignore="1">v${TOOLBAR_VERSION} · 采集结果可粘贴到 Figma</div>
      <div class="session">
        <div class="session-message" role="status" aria-live="polite" aria-atomic="true"><svg class="session-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg><span class="session-text"></span></div>
        <div class="session-actions" role="group" aria-label="采集操作"><button data-action="page" type="button">${ic('app-window',{cls:'action-icon'})}<span class="action-label">采集整页</span></button><button data-action="element" type="button">${ic('mouse-pointer-click',{cls:'action-icon'})}<span class="action-label">选择元素</span></button><button data-action="settings" type="button">返回面板</button><button class="icon-button" data-action="close" type="button" aria-label="关闭采集工具条" title="关闭">${ic('x')}</button></div>
      </div>
    `;
    return root;
  }

  removeExisting();
  // Keep the public host ID for capture exclusion and the internal ID for scoped styles.
  const toolbarShell = document.createElement("w2f-toolbar");
  toolbarShell.id = ROOT_ID;
  toolbarShell.setAttribute("data-figma-capture-ignore", "1");
  toolbarShell.setAttribute("data-h2d-ignore", "true");
  toolbarShell.style.cssText = "all:initial;display:contents";
  const toolbarUI = toolbarShell.attachShadow({mode: "open"});
  const root = createToolbar();
  toolbarUI.append(createStyle(), root);
  document.documentElement.appendChild(toolbarShell);

  function uiActiveElement() {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return active;
  }
  if (inspectorAgent) { root.style.setProperty("visibility", "hidden", "important"); root.style.setProperty("pointer-events", "none", "important"); }

  const supportsToolbarPopover = typeof root.showPopover === "function" && typeof root.hidePopover === "function";
  let promotingToolbar = false;
  let promotionQueued = false;
  function toolbarHost() {
    const modals = [...document.querySelectorAll("dialog:modal")];
    return document.activeElement?.closest?.("dialog:modal") || modals[modals.length - 1] || document.documentElement;
  }
  function showToolbarTopLayer() {
    if (!supportsToolbarPopover || lifecycle.signal.aborted || root.style.display === "none") return;
    try {
      const host = toolbarHost();
      if (toolbarShell.parentElement !== host) {
        if (root.matches(":popover-open")) root.hidePopover();
        host.appendChild(toolbarShell);
      }
      if (!root.hasAttribute("popover")) root.setAttribute("popover", "manual");
      if (!root.matches(":popover-open")) root.showPopover();
    } catch (_) {
      // Closed popovers are hidden by the browser, so remove the attribute to
      // actually restore the fixed/z-index fallback if the API rejects a call.
      root.removeAttribute("popover");
    }
  }
  function promoteToolbar() {
    if (!supportsToolbarPopover || promotingToolbar || lifecycle.signal.aborted || root.style.display === "none") return;
    // Modal dialogs make the rest of the document inert. Hosting the toolbar
    // inside the active modal keeps it clickable as well as visible.
    const host = toolbarHost();
    const hostChanged = toolbarShell.parentElement !== host;
    const externalTopLayer = document.querySelector("dialog[open]:not(#" + ROOT_ID + "), [popover]:popover-open:not(#" + ROOT_ID + ")");
    if (!externalTopLayer && !hostChanged) return;
    promotingToolbar = true;
    try {
      // Re-showing moves an already-open popover to the top of the Top Layer.
      if (root.matches(":popover-open")) root.hidePopover();
      if (hostChanged) host.appendChild(toolbarShell);
      showToolbarTopLayer();
    } catch (_) {
      root.removeAttribute("popover");
    } finally {
      promotingToolbar = false;
    }
  }
  function queueToolbarPromotion() {
    if (promotionQueued) return;
    promotionQueued = true;
    queueMicrotask(() => {
      promotionQueued = false;
      promoteToolbar();
    });
  }
  showToolbarTopLayer();
  const isTopLayerCandidate = node => {
    if (!(node instanceof Element) || node === root || root.contains(node)) return false;
    return node.matches("dialog, [popover]") || !!node.querySelector?.("dialog, [popover]");
  };
  const topLayerObserver = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.target === root || root.contains(mutation.target)) continue;
      if (mutation.type === "attributes" && (mutation.attributeName === "open" || mutation.attributeName === "popover")) {
        if (isTopLayerCandidate(mutation.target)) {
          queueToolbarPromotion();
          return;
        }
      }
      if (mutation.type === "childList" && (mutation.addedNodes.length || mutation.removedNodes.length)) {
        if ([...mutation.addedNodes, ...mutation.removedNodes].some(isTopLayerCandidate)) {
          queueToolbarPromotion();
          return;
        }
      }
    }
  });
  topLayerObserver.observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ["open", "popover"]});
  document.addEventListener("toggle", event => {
    if (!event.composedPath().includes(toolbarShell)) queueToolbarPromotion();
  }, {capture: true, signal: lifecycle.signal});

function annotateSettings(container, host, signal) {
  const descriptions = {
    'icon 增强模式': '默认开启，增强 SVG 和字体图标兼容；如遇采集异常可暂时关闭。',
    '跨域图片代理模式': '图片缺失时开启，由插件尝试加载。',
    '图片采集并发': '同时加载的图片数，过高可能导致失败。'
  };
  const tip = document.createElement('div');
  tip.className = 'setting-help-tooltip hidden';
  tip.id = 'figmaSettingHelpTooltip';
  tip.setAttribute('role', 'tooltip');
  host.appendChild(tip);
  let active = null;
  const hide = () => { tip.classList.add('hidden'); active?.removeAttribute('aria-describedby'); active = null; };
  container.querySelectorAll('.row').forEach(original => {
    const nameNode = original.firstElementChild;
    const name = nameNode?.textContent.trim();
    if (!descriptions[name]) return;
    let row = original;
    if (original.tagName === 'LABEL') {
      row = document.createElement('div');
      for (const attr of original.attributes) if (attr.name !== 'for') row.setAttribute(attr.name, attr.value);
      row.append(...original.childNodes);
      original.replaceWith(row);
    }
    nameNode.classList.add('setting-name');
    const help = document.createElement('button');
    help.type = 'button';
    help.className = 'setting-help';
    help.setAttribute('aria-label', name + '说明');
    help.innerHTML = '' + ic('circle-help',{sm:true}) + '';
    nameNode.appendChild(help);
    const show = () => {
      hide(); active = help;
      tip.textContent = descriptions[name];
      help.setAttribute('aria-describedby', tip.id);
      tip.classList.remove('hidden');
      const r = help.getBoundingClientRect(), t = tip.getBoundingClientRect();
      const left = Math.max(8, Math.min(r.left - 12, window.innerWidth - t.width - 8));
      const below = r.bottom + 8 + t.height < window.innerHeight;
      tip.style.left = left + 'px';
      tip.style.top = (below ? r.bottom + 8 : Math.max(8, r.top - t.height - 8)) + 'px';
      tip.classList.toggle('above', !below);
      tip.style.setProperty('--arrow-x', Math.max(8, Math.min(t.width - 14, Math.round(r.left + r.width / 2 - left - 3))) + 'px');
    };
    help.addEventListener('pointerenter', show);
    help.addEventListener('pointerleave', hide);
    help.addEventListener('focus', show);
    help.addEventListener('blur', hide);
    row.querySelectorAll('input, .select-trigger, select').forEach(input => input.setAttribute('aria-label', name));
    const input = row.querySelector('input[type="checkbox"]');
    if (input) {
      const oldSwitch = input.parentElement;
      const label = document.createElement('label');
      label.className = oldSwitch.className;
      label.append(...oldSwitch.childNodes);
      oldSwitch.replaceWith(label);
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); }, signal ? {signal} : undefined);
  document.addEventListener('pointerdown', e => { if (!e.composedPath().some(node => node instanceof Element && node.matches(".setting-help"))) hide(); }, signal ? {signal} : undefined);
  window.addEventListener('resize', hide, signal ? {signal} : undefined);
  container.addEventListener('scroll', hide);
  return hide;
}

  const settingsWrap = document.createElement("div");
  settingsWrap.className = "settings-wrap";
  settingsWrap.innerHTML = `<button class="settings-button" type="button" aria-label="设置" aria-haspopup="dialog" aria-expanded="false" aria-controls="figmaSettingsPanel" aria-describedby="figmaSettingsTip">${ic('settings')}</button><span class="settings-tooltip" id="figmaSettingsTip" role="tooltip">设置</span>`;
  root.querySelector('.scope-actions').appendChild(settingsWrap);
  const settingsPanel = document.createElement('section');
  settingsPanel.id = 'figmaSettingsPanel';
  settingsPanel.className = 'settings-panel hidden';
  settingsPanel.setAttribute('role', 'dialog');
  settingsPanel.setAttribute('aria-labelledby', 'figmaSettingsTitle');
  settingsPanel.innerHTML = `<h2 id="figmaSettingsTitle" tabindex="-1">设置</h2>`;
  settingsPanel.appendChild(root.querySelector('.capture-options'));
  const version = document.createElement('p');
  version.className = 'settings-version';
  version.textContent = '版本 v' + chrome.runtime.getManifest().version;
  settingsPanel.appendChild(version);
  root.appendChild(settingsPanel);
  const hideSettingHelp = annotateSettings(settingsPanel, root, lifecycle.signal);
  root.querySelector('.footer').remove();
  const widthSettings = root.querySelector('.width-settings');
  const legacyWidth = widthSettings.querySelector('.row');
  legacyWidth.classList.add('hidden');
  const widthTitle = document.createElement('div');
  widthTitle.className = 'field-label';
  const presets = document.createElement('div');
  presets.className = 'width-presets';
  presets.setAttribute('role', 'group');
  presets.setAttribute('aria-label', '导出宽度');
  const narrowWidths = matchMedia("(max-width: 365px)");
  for (const width of ["current", "1920", "1440", "1280"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.width = width;
    button.setAttribute("aria-pressed", String(width === "1920"));
    button.setAttribute("aria-label", width === "current" ? "当前窗口" : width + "px");
    presets.append(button);
  }
  function labelWidths() {
    widthTitle.textContent = narrowWidths.matches ? "导出宽度（px）" : "导出宽度";
    for (const button of presets.querySelectorAll("button[data-width]")) {
      const width = button.dataset.width;
      button.textContent = narrowWidths.matches ?
        (width === "current" ? "当前" : width) : button.getAttribute("aria-label");
    }
    glassControls?.refresh();
  }
  narrowWidths.addEventListener("change", labelWidths, {signal: lifecycle.signal});
  widthSettings.prepend(widthTitle, presets);
  const customLabel = document.createElement('label');
  customLabel.htmlFor = 'figmaCustomWidth';
  customLabel.className = 'field-label';customLabel.textContent = '自定义宽度';
  root.querySelector('#figmaCustomWidthRow').prepend(customLabel);
  const scopeHeader = document.createElement('div');
  scopeHeader.className = 'scope-header';
  const scopeTitle = root.querySelector('.target-field > .field-label');
  scopeTitle.before(scopeHeader);
  scopeHeader.append(scopeTitle);
  const scopeTools = document.createElement('div');
  scopeTools.className = 'scope-tools';
  scopeHeader.append(scopeTools);
  const scanWrap = root.querySelector('.refresh-wrap');
  scopeTools.append(scanWrap);
  const scanButton = scanWrap.querySelector('button');
  scanButton.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect width="8" height="8" x="8" y="8" rx="1"/></svg>' + '<span class="scan-label">扫描页面</span>';
  scanButton.setAttribute('aria-label', '扫描页面');
  scanWrap.querySelector('[role="tooltip"]').textContent = '查找页面中的内嵌页面，补充可采集范围。';

  const targetSelect = root.querySelector("#figmaCaptureTarget");
  const targetTrigger = root.querySelector("#figmaCaptureTargetTrigger");
  const targetValue = root.querySelector("#figmaCaptureTargetValue");
  const targetContent = root.querySelector("#figmaCaptureTargetContent");
  const refreshButton = root.querySelector("#figmaRefreshTarget");
  const modeHint = root.querySelector("#figmaModeHint");
  modeHint.setAttribute('aria-live', 'polite');
  const svgToggle = root.querySelector("#figmaSvgToggle");
  const proxyToggle = root.querySelector("#figmaProxyToggle");
  const concurrency = root.querySelector("#figmaProxyConcurrency");
  const concurrencyTrigger = root.querySelector("#figmaConcurrencyTrigger");
  const concurrencyValue = root.querySelector("#figmaConcurrencyValue");
  const concurrencyContent = root.querySelector("#figmaConcurrencyContent");
  const concurrencyRow = root.querySelector("#figmaConcurrencyRow");
  const status = root.querySelector("#figmaStatus");
  const captureButton = root.querySelector("#figmaCaptureBtn");
  const captureButtonLabel = root.querySelector(".button-label");
  const captureButtonSpinner = root.querySelector(".button-spinner");
  let glassCapture = null;
  let glassControls = null;
  const widthInput = root.querySelector("#figmaCaptureWidth");
  const widthTrigger = root.querySelector("#figmaCaptureWidthTrigger");
  const widthValue = root.querySelector("#figmaCaptureWidthValue");
  const widthContent = root.querySelector("#figmaCaptureWidthContent");
  const customWidth = root.querySelector("#figmaCustomWidth");
  const customWidthRow = root.querySelector("#figmaCustomWidthRow");
  const widthHint = root.querySelector("#figmaWidthHint");
  labelWidths();
  let pageFeedback = null;
  let availableFrames = [];
  function setPageFeedback(text, kind = "") {
    pageFeedback = text ? { text, kind } : null;
    syncModeUI();
  }
  function getCaptureWidth() {
    if (widthInput.value === "current") return null;
    const value = widthInput.value === "custom" ? customWidth.value.trim() : widthInput.value;
    if (!/^\d+$/.test(value) || Number(value) < 320 || Number(value) > 7680) return NaN;
    return Number(value);
  }
  function updateWidthUI() {
    const width = getCaptureWidth(), invalid = Number.isNaN(width);
    customWidthRow.classList.remove("hidden");
    for (const button of presets.querySelectorAll("button")) { button.setAttribute("aria-pressed", String(button.dataset.width === widthInput.value)); button.disabled = captureBusy; }
    customWidth.setAttribute("aria-invalid", String(widthInput.value === "custom" && invalid && customWidth.value.trim() !== ""));
    widthHint.classList.toggle("error", invalid && customWidth.value.trim() !== "");
    widthHint.textContent = invalid ? "请输入 320–7680 的整数" : "";
    widthHint.classList.toggle("hidden", !invalid);
    captureButton.disabled = captureBusy || invalid;
    glassCapture?.update(captureButtonLabel.textContent, invalid || (captureBusy && !inlineCapture));
    selectElementButton.disabled = captureBusy;
    for (const button of root.querySelectorAll('[data-action="page"]')) button.disabled = captureBusy || invalid;
    for (const button of root.querySelectorAll('[data-action="element"]')) button.disabled = captureBusy;
    glassControls?.refresh();
  }

  const pasteKeys = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘V" : "Ctrl+V";
  function pasteAction(className) {
    const action = document.createElement("button");
    action.type = "button";
    action.className = className;
    action.textContent = "去 Figma";
    action.title = "打开 Figma 后按 " + pasteKeys + " 粘贴";
    action.addEventListener("click", () => window.location.assign("figma://"));
    return action;
  }
  function setStatus(text, kind = "", {copied = kind === "success"} = {}) {
    status.classList.remove("success", "error", "warning", "working");
    if (kind) status.classList.add(kind);
    status.replaceChildren();
    if (text) {
      const detail = document.createElement('span');
      detail.textContent = text;
      status.append(detail);
      if (copied) status.append(pasteAction("status-action"));
    }
    status.classList.toggle("hidden", !text);
  }

  function setButtonLabel(text) {
    captureButtonLabel.textContent = text;
    const invalid = Number.isNaN(getCaptureWidth());
    glassCapture?.update(text, invalid || (captureBusy && !inlineCapture));
  }

  let captureBusy = false;
  let inlineCapture = false;
  let currentRequestId = null;
  let keepAliveTimer = null;
  let lastScope = "page";
  const selectElementButton = root.querySelector("#figmaSelectElement");
  const sessionText = root.querySelector(".session-text");
  const sessionIconPath = root.querySelector(".session-icon path");
  function setCaptureBusy(busy) {
    captureBusy = busy;
    clearInterval(keepAliveTimer);
    keepAliveTimer = busy ? setInterval(() => {
      chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_PING" }).catch(() => {});
    }, 20000) : null;
    // Keep the live status outside the busy region for screen readers.
    root.toggleAttribute("data-capturing", busy);
    root.querySelector(".scope-actions").setAttribute("aria-busy", String(busy));
    settingsButton.disabled = busy;
    if (busy) setSettingsOpen(false);
    for (const control of [captureButton, selectElementButton, targetTrigger, refreshButton, svgToggle, proxyToggle, concurrencyTrigger, widthTrigger, customWidth, root.querySelector(".close")]) control.disabled = busy;
    captureButtonSpinner.classList.toggle("hidden", !busy || !inlineCapture);
    captureButton.querySelector(".action-icon").classList.toggle("hidden", busy && inlineCapture);
    targetController.setOpen(false);
    concurrencyController.setOpen(false);
    widthController.setOpen(false);
    updateWidthUI();
  }
  function showSession(state, text) {
    root.style.display = state === "selecting" ? "none" : "";
    if (state !== "selecting") showToolbarTopLayer();
    root.classList.add("compact");
    root.dataset.state = state;
    root.querySelector('.session-figma-link')?.remove();
    sessionText.textContent = text;
    if (state === "success" || state === "warning") {
      root.querySelector(".session-message").after(pasteAction("session-figma-link"));
    }
    const statusIcons = {
      working: "M21 12a9 9 0 1 1-6.219-8.56",
      success: "M20 6 9 17l-5-5",
      warning: "M12 8v5m0 3h.01M12 3 2 21h20Z",
      error: "m6 6 12 12M18 6 6 18",
      idle: "m9 14-5-5 5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
    };
    sessionIconPath.setAttribute("d", statusIcons[state] || statusIcons.idle);
    for (const button of root.querySelectorAll(".session-actions button")) button.hidden = state === "working" || state === "selecting";
    root.querySelector(".session-actions").hidden = state === "working" || state === "selecting";
    const retry = root.querySelector('[data-action="page"]');
    const retryPage = state === "error" && lastScope === "page";
    retry.querySelector(".action-label").textContent = retryPage ? "重试采集" : "采集整页";
    root.querySelector('[data-action="element"] .action-label').textContent =
      state === "error" && !retryPage ? "重新选择" : "选择元素";
  }
  function openSettings() {
    if (captureBusy) return;
    root.style.display = "";
    root.classList.remove("compact");
    showToolbarTopLayer();
    syncModeUI();
  }
  // Keep one stable cancel target as the stage changes. Only the stage is live.
  let progressTimer, startedAt, stopping, committing;
  const elapsed = document.createElement("span");
  elapsed.className = "capture-elapsed";
  elapsed.setAttribute("aria-hidden", "true");
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "capture-cancel";
  cancel.textContent = "取消采集";
  cancel.title = "取消采集 (Esc)";
  cancel.setAttribute("aria-keyshortcuts", "Escape");
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || event.repeat ||
        !captureBusy || !cancel.isConnected || cancel.disabled) return;
    event.preventDefault();
    cancel.click();
  }, {signal: lifecycle.signal});
  cancel.onclick = async () => {
    const requestId = currentRequestId;
    if (!requestId || stopping) return;
    cancel.disabled = true;
    const result = await chrome.runtime.sendMessage({type:"FIGMA_CAPTURE_CANCEL", requestId}).catch(() => null);
    if (requestId !== currentRequestId) return;
    if (!result?.ok) { cancel.disabled = false; return; }
    updateProgress("正在停止采集…");
    stopping = true;
  };
  function updateProgress(text, phase = "working") {
    if (stopping || committing) return;
    committing = phase === "committing";
    if (committing) phase = "working";
    if (inlineCapture) {
      if (!status.classList.contains("working")) setStatus(text, "working");
      else status.firstElementChild.textContent = text;
    } else if (phase === "working" && root.dataset.state === "working" && root.classList.contains("compact")) {
      sessionText.textContent = text;
    } else showSession(phase, text);
    const container = inlineCapture ? status : root.querySelector(".session");
    if (phase === "selecting") {
      elapsed.remove();
      cancel.remove();
    } else {
      if (root.dataset.state === "working" && !inlineCapture && !elapsed.isConnected && lastScope === "element") {
        startedAt = performance.now();
        elapsed.textContent = "";
      }
      if (elapsed.parentElement !== container) container.append(elapsed);
      if (committing) cancel.remove();
      else if (cancel.parentElement !== container) container.append(cancel);
    }
  }
  function stopProgress() {
    clearInterval(progressTimer);
    clearInterval(keepAliveTimer);
    elapsed.remove();
    cancel.remove();
  }
  lifecycle.signal.addEventListener("abort", stopProgress, {once:true});
  const onProgress = message => {
    if (message?.type !== "FIGMA_CAPTURE_PROGRESS" || !captureBusy || message.requestId !== currentRequestId) return;
    updateProgress(message.text, message.phase);
  };
  chrome.runtime.onMessage.addListener(onProgress);
  window.__webToFigmaToolbar = {
    version: TOOLBAR_VERSION,
    root, open: openSettings,
    dispose() { lifecycle.abort(); topLayerObserver.disconnect(); if (supportsToolbarPopover && root.matches(":popover-open")) { try { root.hidePopover(); } catch (_) {} } chrome.runtime.onMessage.removeListener(onProgress); removeExisting(); },
  };
  function closeToolbar() {
    if (captureBusy) return;
    window.__webToFigmaToolbar.dispose();
    delete window.__webToFigmaToolbar;
  }

  function createSelectController({ trigger, valueNode, content, input, items, onChange }) {
    function setOpen(open) {
      trigger.setAttribute("aria-expanded", String(open));
      if (open) {
        content.classList.remove("hidden");
        content.style.maxHeight = "224px";
        const triggerRect = trigger.getBoundingClientRect();
        const desiredHeight = Math.min(224, content.scrollHeight || 224);
        // Fixed positioning keeps the menu out of the scrollable settings body.
        content.style.position = "fixed";
        content.style.left = triggerRect.left + "px";
        content.style.right = "auto";
        content.style.width = triggerRect.width + "px";
        const spaceBelow = Math.max(0, window.innerHeight - triggerRect.bottom - 12);
        const spaceAbove = Math.max(0, triggerRect.top - 12);
        const side = spaceBelow < desiredHeight && spaceAbove > spaceBelow ? "top" : "bottom";
        const availableHeight = side === "top" ? spaceAbove : spaceBelow;
        content.dataset.side = side;
        content.style.maxHeight = `${Math.max(0, Math.min(224, availableHeight))}px`;
        content.style.top = side === "top" ? "auto" : triggerRect.bottom + 4 + "px";
        content.style.bottom = side === "top" ? window.innerHeight - triggerRect.top + 4 + "px" : "auto";
      } else {
        content.classList.add("hidden");
      }
      if (open) content.querySelector('[aria-selected="true"]')?.focus();
    }

    function select(value, label, emitChange = true) {
      input.value = value;
      valueNode.textContent = label;
      for (const item of content.querySelectorAll(".select-item")) {
        item.setAttribute("aria-selected", String(item.dataset.value === value));
      }
      setOpen(false);
      if (emitChange) onChange?.(value);
    }

    function replace(nextItems, previousValue = input.value) {
      content.replaceChildren();
      for (const itemData of nextItems) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "select-item";
        item.setAttribute("role", "option");
        item.dataset.value = itemData.value;
        item.textContent = itemData.label;
        item.title = itemData.description || itemData.label;
        item.addEventListener("click", () => select(itemData.value, itemData.label));
        content.appendChild(item);
      }
      const next = nextItems.find((item) => item.value === previousValue) || nextItems[0];
      if (next) select(next.value, next.label, false);
    }

    trigger.addEventListener("click", () => {
      setOpen(trigger.getAttribute("aria-expanded") !== "true");
    });
    trigger.addEventListener("keydown", (event) => {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    });
    content.addEventListener("keydown", (event) => {
      const optionNodes = Array.from(content.querySelectorAll(".select-item"));
      const current = optionNodes.indexOf(uiActiveElement());
      if (event.key === "ArrowDown") {
        event.preventDefault();
        optionNodes[(current + 1 + optionNodes.length) % optionNodes.length]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        optionNodes[(current - 1 + optionNodes.length) % optionNodes.length]?.focus();
      } else if (event.key === "Escape" || event.key === "Tab") {
        setOpen(false);
        if (event.key === "Escape") trigger.focus();
      }
    });

    replace(items);
    return { setOpen, select, replace };
  }

  function clearCaptureResult() {
    if (captureBusy || status.classList.contains("hidden")) return;
    setStatus("");
    glassCapture?.reset();
  }
  const targetController = createSelectController({
    trigger: targetTrigger,
    valueNode: targetValue,
    content: targetContent,
    input: targetSelect,
    items: [{ value: "stable", label: "完整页面（自动含内嵌）" }],
    onChange: () => { clearCaptureResult(); pageFeedback = null; syncModeUI(); },
  });

  const concurrencyController = createSelectController({
    trigger: concurrencyTrigger,
    valueNode: concurrencyValue,
    content: concurrencyContent,
    input: concurrency,
    items: ["4", "6", "8", "10", "12", "16", "20", "infinite"].map((value) => ({
      value,
      label: value === "infinite" ? "无限" : value,
    })),
    onChange: (value) => {
      chrome.storage.local.set({ [STORAGE_CONCURRENCY_KEY]: normalize(value) });
    },
  });

  const widthController = createSelectController({
    trigger: widthTrigger, valueNode: widthValue, content: widthContent, input: widthInput,
    items: [
      { value: "current", label: "当前窗口" }, { value: "1280", label: "1280 px" },
      { value: "1440", label: "1440 px" }, { value: "1920", label: "1920 px" },
      { value: "custom", label: "自定义宽度" },
    ],
    onChange: () => { updateWidthUI(); if (widthInput.value === "custom") customWidth.focus(); },
  });
  widthController.select("1920", "1920 px", false);
  customWidth.addEventListener("input", () => {
    clearCaptureResult();
    widthInput.value = customWidth.value.trim() ? "custom" : "1920";
    updateWidthUI();
  });
  presets.addEventListener("click", event => {
    const button = event.target.closest('button[data-width]');
    if (!button || captureBusy) return;
    clearCaptureResult();
    customWidth.value = '';
    widthController.select(button.dataset.width, button.dataset.width === 'current' ? '当前窗口' : button.dataset.width + ' px', false);
    updateWidthUI();
  });

  function replaceTargetItems(frames, previousValue) {
    availableFrames = frames;
    targetController.replace(
      [
        { value: "stable", label: "完整页面（自动含内嵌）" },
        ...frames.map((frame) => ({
          value: `frame:${frame.frameId}`,
          label: shortFrameLabel(frame),
          description: frame.url || shortFrameLabel(frame),
        })),
      ],
      previousValue
    );
  }

  function syncModeUI() {
    const iframeMode = targetSelect.value.startsWith("frame:");
    const frame = availableFrames.find(item => item.frameId === Number(targetSelect.value.slice(6)));
    const name = frame ? frameName(frame) : "所选内嵌页面";
    modeHint.textContent = pageFeedback?.text || (iframeMode
      ? `同时采集主页面和「${name}」，保留原来的页面位置。`
      : "如需补充内嵌页面，可点击“查找”。");
    glassControls?.refresh();
    modeHint.classList.toggle("error", pageFeedback?.kind === "error");
    modeHint.classList.toggle("hidden", !pageFeedback && !iframeMode);
    modeHint.classList.toggle('scan-result', pageFeedback?.kind === 'found');
    if (pageFeedback?.kind === 'found') {
      modeHint.replaceChildren();
      const summary = document.createElement('strong');
      summary.textContent = `发现 ${availableFrames.length} 个内嵌页面`;
      const action = document.createElement('button');
      action.type = 'button';
      action.textContent = '查看并选择';
      action.addEventListener('click', () => {
        if (!glassControls?.openSelect(targetTrigger)) targetController.setOpen(true);
      });
      const detail = document.createElement('span');
      detail.textContent = iframeMode ? `当前：主页面 +「${name}」` : '自动采集主页面及可访问的可见内嵌页面。';
      modeHint.append(summary, action, detail);
    }
    setButtonLabel("采集整页");
  }

  let scanId = 0;
  function setScanning(busy) {
    refreshButton.disabled = targetTrigger.disabled = busy || captureBusy;
    refreshButton.setAttribute("aria-busy", String(busy));
    refreshButton.classList.toggle("loading", busy);
    refreshButton.querySelector(":scope > .scan-label").textContent = busy ? "扫描中…" : "扫描页面";
    glassControls?.refresh();
  }
  async function refreshFrames() {
    if (captureBusy || refreshButton.disabled) return;
    const previous = targetSelect.value;
    const id = ++scanId;
    setScanning(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_INSPECT_FRAMES" });
      if (id !== scanId || lifecycle.signal.aborted) return;
      if (!response?.ok) throw new Error(response?.error || "后台未返回结果");
      const frames = (response.frames || []).filter(frame => frame.frameId !== 0);
      replaceTargetItems(frames, previous);
      if (!frames.length) setPageFeedback("未找到内嵌页面，继续采集主页面即可。");
      else setPageFeedback(`发现 ${frames.length} 个内嵌页面`, 'found');
    } catch (error) {
      if (id !== scanId || lifecycle.signal.aborted) return;
      console.warn("Frame discovery:", error);
      setPageFeedback("查找失败，请重试。当前选择保持不变。", "error");
    } finally {
      if (id === scanId && !lifecycle.signal.aborted) setScanning(false);
    }
  }

  const settingsButton = settingsWrap.querySelector('button');
  function setSettingsOpen(open, restoreFocus = false) {
    root.dataset.settingsOpen = String(open);
    if(open)root.dataset.view='settings';else if(root.dataset.view==='settings')root.dataset.view='home';
    if (open) root.querySelector('.refresh-wrap')?.setAttribute('data-tooltip-dismissed', '');
    hideSettingHelp();
    settingsPanel.classList.toggle('hidden', !open);
    settingsButton.setAttribute('aria-expanded', String(open));
    if (open) {
      targetController.setOpen(false);
      widthController.setOpen(false);
      settingsPanel.querySelector('h2')?.focus({ preventScroll: true });
    } else {
      concurrencyController.setOpen(false);
      if (restoreFocus) settingsButton.focus();
    }
  }
  settingsButton.addEventListener('click', () => {
    const opening = settingsButton.getAttribute('aria-expanded') !== 'true';
    const refreshWrap = root.querySelector('.refresh-wrap');
    if (opening) refreshWrap?.setAttribute('data-tooltip-dismissed', '');
    setSettingsOpen(opening);
  });
  // Remember the open menu before the SDK's key handler starts closing it.
  let menuEscape;
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || root.dataset.view !== "settings") return;
    const shadow = concurrencyTrigger.previousElementSibling?.shadowRoot;
    if (shadow?.querySelector("[data-glass-popup][data-open], button[aria-expanded=true]")) menuEscape = event;
    if (!concurrencyContent.classList.contains("hidden")) {
      menuEscape = event;
      concurrencyController.setOpen(false);
      concurrencyTrigger.focus({preventScroll: true});
    }
  }, {capture: true, signal: lifecycle.signal});
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !settingsPanel.classList.contains('hidden')) {
      if (event.defaultPrevented || event === menuEscape || event.repeat) return;
      setSettingsOpen(false, true);
    }
  }, { signal: lifecycle.signal });
  window.addEventListener('resize', () => concurrencyController.setOpen(false), { signal: lifecycle.signal });
  root.querySelector('.body').addEventListener('scroll', () => setSettingsOpen(false), { signal: lifecycle.signal });
  settingsPanel.addEventListener('scroll', () => concurrencyController.setOpen(false), { signal: lifecycle.signal });
  root.querySelector(".close").addEventListener("click", closeToolbar);
  document.addEventListener("pointerdown", (event) => {
    const shell = event.composedPath().find(node => node instanceof Element && node.matches(".select-shell"));
    if (!shell || !root.contains(shell)) {
      targetController.setOpen(false);
      concurrencyController.setOpen(false);
      widthController.setOpen(false);
      return;
    }
    if (!shell.contains(targetTrigger)) targetController.setOpen(false);
    if (!shell.contains(concurrencyTrigger)) concurrencyController.setOpen(false);
    if (!shell.contains(widthTrigger)) widthController.setOpen(false);
  }, { signal: lifecycle.signal });
  window.addEventListener("resize", () => { targetController.setOpen(false); concurrencyController.setOpen(false); widthController.setOpen(false); }, { signal: lifecycle.signal });
  root.querySelector(".body").addEventListener("scroll", () => { targetController.setOpen(false); concurrencyController.setOpen(false); widthController.setOpen(false); }, { signal: lifecycle.signal });
  const refreshWrap = root.querySelector(".refresh-wrap");
  for (const eventName of ["pointerenter", "focusin"]) {
    refreshWrap.addEventListener(eventName, () => refreshWrap.removeAttribute("data-tooltip-dismissed"), { signal: lifecycle.signal });
  }
  for (const eventName of ["pointerleave", "focusout"]) {
    refreshWrap.addEventListener(eventName, () => refreshWrap.setAttribute("data-tooltip-dismissed", ""), { signal: lifecycle.signal });
  }
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") refreshWrap.setAttribute("data-tooltip-dismissed", "");
  }, { signal: lifecycle.signal });
  refreshButton.addEventListener("click", () => {
    refreshWrap.setAttribute("data-tooltip-dismissed", "");
    refreshFrames(true);
  });

  chrome.storage.local.get(
    {
      [STORAGE_PROXY_KEY]: false,
      [STORAGE_ICON_KEY]: true,
      [STORAGE_CONCURRENCY_KEY]: DEFAULT_CONCURRENCY,
    },
    (values) => {
      proxyToggle.checked = Boolean(values[STORAGE_PROXY_KEY]);
      svgToggle.checked = values[STORAGE_ICON_KEY] !== false;
      const storedConcurrency = normalize(values[STORAGE_CONCURRENCY_KEY]);
      concurrencyController.select(
        storedConcurrency,
        storedConcurrency === "infinite" ? "无限" : storedConcurrency,
        false
      );
      concurrencyRow.classList.toggle("hidden", !proxyToggle.checked);
      syncModeUI();
    }
  );

  proxyToggle.addEventListener("change", () => {
    concurrencyRow.classList.toggle("hidden", !proxyToggle.checked);
    chrome.storage.local.set({ [STORAGE_PROXY_KEY]: proxyToggle.checked });
  });
  svgToggle.addEventListener("change", () => {
    chrome.storage.local.set({ [STORAGE_ICON_KEY]: svgToggle.checked });
    syncModeUI();
  });

  async function startCapture(scope = "page", {inlineStatus = false} = {}) {
    if (captureBusy) return false;
    const captureWidth = scope === "element" ? null : getCaptureWidth();
    if (Number.isNaN(captureWidth)) { customWidth.focus(); updateWidthUI(); return false; }
    if (root.dispatchEvent(new CustomEvent('w2f-before-capture',{cancelable:true})) === false) return false;
    // Frame discovery is optional. A late reply must not change an active job.
    if (refreshButton.disabled) { ++scanId; setScanning(false); }
    const fromPanel = !root.classList.contains("compact");
    inlineCapture = inlineStatus;
    lastScope = scope;
    currentRequestId = crypto.randomUUID?.() || `capture-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const iframeMode = targetSelect.value.startsWith("frame:");
    const message = {
      type: "FIGMA_CAPTURE_START", requestId: currentRequestId, scope,
      mode: iframeMode ? "iframe" : "stable",
      frameId: iframeMode ? Number(targetSelect.value.slice(6)) : 0,
      enhanceSvg: svgToggle.checked, captureWidth,
    };
    setCaptureBusy(true);
    if (!inlineStatus) setStatus("");
    const progress = scope === "element" ? "正在准备元素选择…" : "正在准备采集…";
    stopping = committing = false;
    startedAt = performance.now();
    cancel.disabled = false;
    elapsed.textContent = "";
    progressTimer = setInterval(() => {
      const seconds = Math.floor((performance.now() - startedAt) / 1000);
      if (seconds && elapsed.isConnected) elapsed.textContent = seconds + " 秒";
    }, 1000);
    updateProgress(progress);
    if (inlineStatus) {
      const body = root.querySelector(".body");
      body.scrollTop = body.scrollHeight;
    }
    try {
      const response = await chrome.runtime.sendMessage(message);
      if (!response?.ok) throw new Error(response?.error || "后台未返回结果，请刷新网页重试");
      if (response.cancelled) {
        const message = stopping || scope === "page" ? "已取消采集，剪贴板保持原内容" : "已退出选择，剪贴板保持原内容";
        const text = response.viewportWarning ? message + "，" + response.viewportWarning : message;
        if (scope === "element" && fromPanel && !response.viewportWarning) {
          root.style.display = "";
          root.classList.remove("compact");
          showToolbarTopLayer();
          setStatus(stopping ? text : "");
        } else {
          if (!inlineStatus) showSession("idle", text);
          else glassCapture?.reset();
          setStatus(inlineStatus ? text : "");
        }
      } else {
        const label = response.mode === "element" ? "所选元素" : "页面";
        const warnings = new Set(response.warnings || []);
        if (warnings.has("部分资源未采集")) warnings.delete("部分图片未加载");
        if (response.viewportWarning) warnings.add(response.viewportWarning);
        const kind = warnings.size ? "warning" : "success";
        const text = label + "已复制 · " + pasteKeys + " 粘贴" +
          (warnings.size ? "\n" + [...warnings].join("，") : "");
        if (!inlineStatus) showSession(kind, text);
        setStatus(inlineStatus ? text : "", kind, {copied: true});
      }
      return !response.cancelled;
    } catch (error) {
      const text = error?.message || String(error);
      if (!inlineStatus) showSession("error", "采集失败：" + text);
      setStatus(inlineStatus ? "采集失败：" + text : "", "error");
      return false;
    } finally {
      stopProgress();
      inlineCapture = false;
      setCaptureBusy(false);
      currentRequestId = null;
      root.dispatchEvent(new CustomEvent('w2f-after-capture'));
    }
  }
  captureButton.addEventListener("click", () => startCapture("page", {inlineStatus: true}));
  selectElementButton.addEventListener("click", () => startCapture("element"));
  root.querySelector('[data-action="page"]').addEventListener("click", () => startCapture("page"));
  root.querySelector('[data-action="element"]').addEventListener("click", () => startCapture("element"));
  root.querySelector('[data-action="settings"]').addEventListener("click", openSettings);
  root.querySelector('[data-action="close"]').addEventListener("click", closeToolbar);

  const assetBrowser = installPageAssets(root, lifecycle.signal, () => captureBusy, closeToolbar);
  const settingsHeader=document.createElement('header');settingsHeader.className='feature-header';
  settingsHeader.append(settingsPanel.querySelector('h2'));
  const settingsClose=root.querySelector('.bar .close').cloneNode(true);settingsClose.setAttribute('aria-label','关闭插件');settingsClose.onclick=closeToolbar;settingsHeader.append(settingsClose);settingsPanel.before(settingsHeader);
  const nav = document.createElement('nav');
  nav.className = 'feature-nav';
  nav.setAttribute('aria-label', '功能导航');
  const home = document.createElement('button');
  home.type = 'button'; home.className = 'home-button'; home.setAttribute('aria-label','采集主页'); home.title='采集主页';
  home.innerHTML = ic('house');
  assetBrowser.entry.title = '页面素材';
  settingsButton.title = '设置';
  settingsButton.removeAttribute('aria-describedby');
  settingsWrap.querySelector('.settings-tooltip').remove();
  nav.append(home, assetBrowser.entry, settingsWrap);
  root.append(nav);
  root.dataset.view = 'home';
  const navStyle = document.createElement('style');
  navStyle.textContent = `
    #${ROOT_ID}:not(.compact){box-sizing:border-box;right:12px;max-width:calc(100vw - 80px)}
    #${ROOT_ID} .scope-actions{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}
    #${ROOT_ID} .feature-nav{position:fixed;display:flex;flex-direction:column;gap:8px;padding:0;z-index:2147483647}
    #${ROOT_ID} .feature-nav .settings-wrap{display:contents}
    #${ROOT_ID} .feature-nav button{width:36px!important;height:36px!important;min-width:36px;padding:0!important;display:grid!important;place-items:center;border:1px solid var(--border)!important;border-radius:10px!important;background:var(--bg)!important;color:var(--muted-fg)!important;box-shadow:var(--shadow-sm),0 4px 12px -8px rgba(0,0,0,.2);cursor:pointer;transition:background-color .15s ease,color .15s ease,border-color .15s ease}
    #${ROOT_ID} .feature-nav button svg{width:16px!important;height:16px!important;stroke-width:2!important}
    #${ROOT_ID} .feature-nav button:hover{background:var(--muted)!important;color:var(--fg)!important;border-color:var(--border-2)!important}
    #${ROOT_ID} .feature-nav button[aria-current="page"]{background:var(--primary)!important;color:var(--primary-fg)!important;border-color:var(--primary)!important;box-shadow:0 4px 12px -6px rgba(0,0,0,.45)}
    #${ROOT_ID} .feature-nav button:focus-visible{outline:none!important;box-shadow:var(--ring)!important}
    #${ROOT_ID} .feature-nav button:disabled{opacity:.4;cursor:default}
    #${ROOT_ID} .feature-nav .inspect-button{position:relative;isolation:isolate;overflow:visible!important}
    #${ROOT_ID} .inspect-button .inspect-new[hidden],#${ROOT_ID} .inspect-button .inspect-glow[hidden]{display:none!important}
    #${ROOT_ID} .inspect-new{position:absolute;left:-1px;top:-5px;z-index:2;display:block;padding:1px 3px;border-radius:4px;background:var(--accent,#0090ff);color:#fff;font:600 7px/10px var(--font);letter-spacing:.3px;pointer-events:none;box-shadow:0 1px 3px rgba(0,144,255,.35)}
    @property --w2f-inspect-angle{syntax:"<angle>";inherits:false;initial-value:0deg}
    #${ROOT_ID} .feature-nav button .inspect-glow{position:absolute;inset:-1px;border-radius:10px;padding:1.6px;pointer-events:none;background:conic-gradient(from var(--w2f-inspect-angle),transparent 0deg 180deg,#0090ff00 200deg,#0090ff66 235deg,#0090ff 270deg,#7cc4ff 300deg,#e8f3ff 315deg,rgba(0,144,255,.30) 330deg,transparent 355deg);mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude;animation:w2f-inspect-orbit 2.8s linear infinite}
    @keyframes w2f-inspect-orbit{to{--w2f-inspect-angle:360deg}}
    @media(prefers-reduced-motion:reduce){#${ROOT_ID} .feature-nav button .inspect-glow{animation:none;--w2f-inspect-angle:35deg}}


    #${ROOT_ID}[data-view="settings"]>.body{display:none}
    #${ROOT_ID}[data-view="settings"]>.settings-panel{position:relative!important;width:auto!important;max-height:calc(100vh - 96px)!important;border:0;border-radius:0 0 12px 12px;box-shadow:none;padding:20px 16px}
    #${ROOT_ID}[data-view="assets"]>.bar,#${ROOT_ID}[data-view="assets"]>.body,#${ROOT_ID}[data-view="assets"]>.settings-panel{display:none!important}
    #${ROOT_ID}[data-view="assets"]:not(.compact){border-color:transparent;box-shadow:none;background:transparent}
    #${ROOT_ID}.compact>.feature-nav{display:none}
  `;
  navStyle.textContent+=`
    #${ROOT_ID}[data-view="settings"]:not(.compact),#${ROOT_ID}[data-view="assets"]:not(.compact){height:var(--feature-height);max-height:calc(100vh - 32px)}
    #${ROOT_ID}[data-view="settings"]>.settings-panel{max-height:calc(var(--feature-height) - 60px)!important}
  `;
  navStyle.textContent+=`
    #${ROOT_ID} .feature-header{display:none;height:56px;padding:12px 16px;align-items:center;gap:8px}
    #${ROOT_ID} .feature-header h2{flex:1;margin:0;font-size:15px;font-weight:600;line-height:24px}
    #${ROOT_ID}[data-view="settings"]>.bar{display:none}
    #${ROOT_ID}[data-view="settings"]>.feature-header{display:flex}
    #${ROOT_ID}[data-view="settings"]>.settings-panel{padding:12px 16px;max-height:calc(var(--feature-height) - 58px)!important}
    #${ROOT_ID}.compact>.feature-header{display:none!important}
  `;
  navStyle.textContent+=`
    #${ROOT_ID}[data-view="settings"]:not(.compact){height:auto;max-height:calc(100vh - 32px)}
    #${ROOT_ID}[data-view="settings"]>.settings-panel{max-height:calc(100vh - 90px)!important;padding-bottom:16px}
    #${ROOT_ID}[data-view="assets"]:not(.compact){height:min(calc(var(--feature-height) + 200px),calc(100vh - 32px))}
    #${ROOT_ID} .settings-panel .switch:not([data-w2f-glass-original]){all:unset!important;box-sizing:border-box!important;position:relative!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;width:40px!important;height:28px!important;flex:none!important;cursor:pointer!important}
    #${ROOT_ID} .settings-panel .switch input{all:unset!important;box-sizing:border-box!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;opacity:0!important;z-index:1!important;cursor:pointer!important;appearance:none!important}
    #${ROOT_ID} .settings-panel .switch .slider{all:unset!important;display:block!important;position:relative!important;box-sizing:border-box!important;flex:none!important;width:32px!important;height:18px!important;border-radius:999px!important;background:#e8e8e8!important;pointer-events:none!important;transition:background-color .2s!important}
    #${ROOT_ID} .settings-panel .switch .slider::before{content:none!important}
    #${ROOT_ID} .settings-panel .switch .slider::after{all:unset!important;content:""!important;position:absolute!important;left:2px!important;top:2px!important;width:14px!important;height:14px!important;border-radius:50%!important;background:#fff!important;box-shadow:0 1px 2px #18181b29!important;transform:translateX(0)!important;transition:transform .2s!important}
    #${ROOT_ID} .settings-panel .switch input:checked + .slider{background:#202020!important}
    #${ROOT_ID} .settings-panel .switch input:checked + .slider::after{transform:translateX(14px)!important}
    #${ROOT_ID} .settings-panel .switch input:focus-visible + .slider{outline:2px solid #0090ff!important;outline-offset:3px!important}
    #${ROOT_ID} .settings-panel .switch input:disabled + .slider{opacity:.5!important}
  `;
  navStyle.textContent+=`
    #${ROOT_ID}[data-view="settings"]>.bar{display:flex}
    #${ROOT_ID}[data-view="settings"]>.feature-header{display:none}
    #${ROOT_ID}[data-view="settings"]>.settings-panel{max-height:calc(100vh - 79px)!important}
  `;
  root.append(navStyle);
  // ---------- 页面概览：分析当前网页的站点信息 / 布局 / 排版 / 调色板 ----------
  const overviewBtn=document.createElement('button');
  overviewBtn.type='button';overviewBtn.className='overview-button';overviewBtn.setAttribute('aria-label','页面概览');overviewBtn.title='页面概览';
  overviewBtn.innerHTML=ic('info');
  settingsWrap.before(overviewBtn);
  const ovPanel=document.createElement('div');ovPanel.className='overview-panel';
  root.querySelector('.body').after(ovPanel);
  navStyle.textContent+=`
    #${ROOT_ID}[data-view="overview"]>.body,#${ROOT_ID}[data-view="overview"]>.settings-panel{display:none!important}
    #${ROOT_ID}[data-view="overview"]>.overview-panel{display:block}
    #${ROOT_ID}[data-view="overview"]:not(.compact){height:auto}
    #${ROOT_ID} .overview-panel{display:none;box-sizing:border-box;overflow:auto;padding:12px 16px 16px;height:calc(min(var(--feature-height,480px) + 200px,100vh - 32px) - 50px);color:#202020;font:13px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
    #${ROOT_ID} .overview-panel *{box-sizing:border-box}
    #${ROOT_ID} .ov-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}
    #${ROOT_ID} .ov-head b{font-size:14px;font-weight:600}
    #${ROOT_ID} .ov-head-actions{display:flex;gap:12px;align-items:center}
    #${ROOT_ID} .ov-link{border:0;background:none;padding:0;color:#0090ff;font:inherit;font-size:12px;cursor:pointer}
    #${ROOT_ID} .ov-link:hover{text-decoration:underline}
    #${ROOT_ID} .ov-loading{padding:40px 0;text-align:center;font-size:12px;color:#646464}
    #${ROOT_ID} .ov-card{margin:0 0 10px;padding:12px;border:1px solid #e8e8e8;border-radius:12px;background:#fff}
    #${ROOT_ID} .ov-card-h{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;font-size:12px;color:#646464}
    #${ROOT_ID} .ov-site{display:flex;align-items:center;gap:12px}
    #${ROOT_ID} .ov-fav{flex:none;width:44px;height:44px;border-radius:10px;background:#f0f0f0;display:grid;place-items:center;overflow:hidden;font-weight:600;color:#646464}
    #${ROOT_ID} .ov-fav img{width:28px;height:28px;object-fit:contain}
    #${ROOT_ID} .ov-site-t{min-width:0}
    #${ROOT_ID} .ov-site-t b{display:block;font-size:14px;line-height:20px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-site-t span{display:block;font-size:12px;line-height:16px;color:#646464;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px}
    #${ROOT_ID} .ov-stat{padding:7px 9px;border-radius:8px;background:#f0f0f0;min-width:0}
    #${ROOT_ID} .ov-stat span{display:block;font-size:11px;line-height:15px;color:#646464}
    #${ROOT_ID} .ov-stat b{display:block;font-size:13px;line-height:18px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    #${ROOT_ID} .ov-two b{display:block;font-size:13px;font-weight:600}
    #${ROOT_ID} .ov-two span{display:block;font-size:11px;line-height:15px;color:#646464;word-break:break-word}
    #${ROOT_ID} .ov-sample{margin:10px 0;font-size:14px;line-height:20px;font-weight:600;word-break:break-all}
    #${ROOT_ID} .ov-big{padding:8px 0;border-top:1px solid #e8e8e8;font-size:28px;line-height:36px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-font{display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid #e8e8e8}
    #${ROOT_ID} .ov-font:nth-of-type(n+4){display:none}
    #${ROOT_ID} .ov-fonts.ov-all .ov-font{display:flex}
    #${ROOT_ID} .ov-aa{flex:none;width:32px;font-size:20px;font-weight:600;line-height:28px}
    #${ROOT_ID} .ov-font div:last-child{min-width:0}
    #${ROOT_ID} .ov-font b{display:block;font-size:13px;font-weight:500;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-font span{display:block;font-size:11px;line-height:15px;color:#646464}
    #${ROOT_ID} .ov-pal{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    #${ROOT_ID} .ov-sw{height:56px;padding:8px 10px;border:1px solid #0000001a;border-radius:8px;text-align:left;font:inherit;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end}
    #${ROOT_ID} .ov-sw b{font-size:12px;line-height:16px;font-weight:600}
    #${ROOT_ID} .ov-sw span{font-size:11px;line-height:14px;opacity:.75}
    #${ROOT_ID} .ov-sw:hover{box-shadow:0 0 0 2px #2563eb55}
    #${ROOT_ID} .ov-empty{font-size:12px;color:#8d8d8d}
  `;
  const OV_SKIP=new Set(['SCRIPT','STYLE','NOSCRIPT','LINK','META','TEMPLATE','HEAD','TITLE','BR','WBR']);
  const ovEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ovHex=c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  function ovColor(v){
    const m=/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.%]+))?\s*\)$/.exec(v||'');
    if(!m)return null;
    const a=m[4]===undefined?1:(m[4].endsWith('%')?parseFloat(m[4])/100:parseFloat(m[4]));
    if(!(a>=0.5))return null;
    return [Math.round(+m[1]),Math.round(+m[2]),Math.round(+m[3])];
  }
  const ovFamily=ff=>((ff||'').split(',')[0]||'').trim().replace(/^["']|["']$/g,'')||'sans-serif';
  const ovLum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]);};
  const ovRatio=(a,b)=>{const x=ovLum(a),y=ovLum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
  const ovMix=(c,t,k)=>c.map((v,i)=>Math.round(v+(t[i]-v)*k));
  const ovChroma=c=>Math.max(...c)-Math.min(...c);
  function ovHue(c){const [r,g,b]=c.map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;return h<0?h+360:h;}
  const ovHueDiff=(a,b)=>{const d=Math.abs(ovHue(a)-ovHue(b));return Math.min(d,360-d);};
  const ovTop=(map,n)=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,n);
  const ovInc=(m,k,w=1)=>m.set(k,(m.get(k)||0)+w);
  const ovBytes=n=>n>=1048576?(n/1048576).toFixed(2)+' MB':n>=1024?Math.round(n/1024)+' kb':n+' B';
  const OV_EASE={'ease':[.25,.1,.25,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1],'linear':null};
  function ovEase(s){
    if(s in OV_EASE)return {name:s,bez:OV_EASE[s]};
    const m=/cubic-bezier\(([^)]+)\)/.exec(s);
    if(m){const n=m[1].split(',').map(Number);if(n.length===4&&n.every(x=>!isNaN(x))){const std=n[0]===.4&&n[1]===0&&n[2]===.2&&n[3]===1;return {name:std?'standard':'cubic-bezier',bez:n};}}
    return {name:s.slice(0,16),bez:null};
  }
  const OV_PROP={'background-color':'Background','background':'Background','border-color':'Border','border':'Border','color':'Color','opacity':'Opacity','transform':'Transform','box-shadow':'Shadow','all':'All','fill':'Fill','stroke':'Stroke','filter':'Filter','outline-color':'Outline','width':'Size','height':'Size'};
  const OV_LIBS=[['Lucide',/lucide/i],['Font Awesome',/(^|\s)fa[srlbd]?(\s|$)|(^|\s)fa-/],['Material Icons',/material-(icons|symbols)/],['Bootstrap Icons',/(^|\s)bi(\s|-)/],['Remix Icon',/(^|\s)ri-/],['Tabler',/tabler/i],['Feather',/feather/i],['Heroicons',/heroicon/i],['Ant Design',/anticon/],['Phosphor',/(^|\s)ph(-|\s)|phosphor/],['Iconify',/iconify/i],['Ionicons',/ionicon/i]];
  function ovBakeIcon(svg){
    const c=svg.cloneNode(true);
    const o=[svg,...svg.querySelectorAll('*')],k=[c,...c.querySelectorAll('*')];
    for(let i=0;i<k.length&&i<o.length;i++){
      const cs=getComputedStyle(o[i]),n=k[i];
      for(const a of [...n.attributes])if(/^on/i.test(a.name)||a.name==='id'||a.name==='class'||a.name==='style')n.removeAttribute(a.name);
      n.style.fill=cs.fill;n.style.stroke=cs.stroke;n.style.strokeWidth=cs.strokeWidth;n.style.strokeLinecap=cs.strokeLinecap;n.style.strokeLinejoin=cs.strokeLinejoin;n.style.opacity=cs.opacity;
    }
    c.querySelectorAll('script,foreignObject,style').forEach(n=>n.remove());
    if(!c.getAttribute('viewBox')){const r=svg.getBoundingClientRect();c.setAttribute('viewBox','0 0 '+Math.round(r.width)+' '+Math.round(r.height));}
    c.setAttribute('width','28');c.setAttribute('height','28');c.style.width='28px';c.style.height='28px';c.style.display='block';
    return c;
  }
  const ovOwn=sh=>!!(sh.ownerNode&&(root.contains(sh.ownerNode)||sh.ownerNode.id===STYLE_ID));
  // Overview and design docs can subscribe to the same in-flight DOM walk.
  // Never reuse finished measurements after a resize or a manual refresh.
  let pendingAnalysis;
  function pageAnalysis() {
    const key = JSON.stringify([location.href, innerWidth, innerHeight]);
    if (pendingAnalysis?.key === key) return pendingAnalysis.promise;
    const promise = analyzePage().finally(() => {
      if (pendingAnalysis?.promise === promise) pendingAnalysis = null;
    });
    pendingAnalysis = {key, promise};
    return promise;
  }
  async function analyzePage(){
    const styleCache=new WeakMap();const readStyle=el=>{let cs=styleCache.get(el);if(!cs){cs=getComputedStyle(el);styleCache.set(el,cs);}return cs;};
    let sliceStart=performance.now();
    const vw=document.documentElement.clientWidth||innerWidth,vh=innerHeight,vArea=Math.max(vw*vh,1);
    const colors=new Map(),fonts=new Map(),styles=new Map(),widths=new Map();
    const spacing=new Map(),gaps=new Map(),cardPad=new Map(),trDur=new Map(),trEase=new Map(),trProps=new Map(),contrast=new Map(),bgCache=new Map();
    let boxes=0,bordered=0,gridish=0,bigGrid=0,maxCols=0,sidebar=false,head=null,visited=0,trCount=0,animCount=0;
    const addColor=(c,role,w)=>{
      if(!c||!(w>0))return;
      const k=ovHex(c);let e=colors.get(k);
      if(!e){e={hex:k,rgb:c,w:0,roles:new Set()};colors.set(k,e);}
      e.w+=w;e.roles.add(role);
    };
    const effBg=el=>{
      let n=el,res=null;const chain=[];
      while(n&&n.nodeType===1){
        if(bgCache.has(n)){res=bgCache.get(n);break;}
        chain.push(n);
        const c=ovColor(readStyle(n).backgroundColor);
        if(c){res=c;break;}
        n=n.parentElement;
      }
      if(!res)res=[255,255,255];
      for(const x of chain)bgCache.set(x,res);
      return res;
    };
    const px=v=>Math.round(parseFloat(v));
    const visit=el=>{
      const cs=readStyle(el);
      if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0')return;
      const r=el.getBoundingClientRect();
      if(r.width<1||r.height<1)return;
      const area=r.width*r.height,isBox=area>400,bgc=ovColor(cs.backgroundColor);
      if(isBox)boxes++;
      addColor(bgc,'背景',Math.min(area,vArea*3)/vArea*100);
      if(isBox){
        let bc=null;
        for(const s of ['Top','Right','Bottom','Left']){
          if(parseFloat(cs['border'+s+'Width'])>0&&cs['border'+s+'Style']!=='none'){bc=ovColor(cs['border'+s+'Color']);if(bc)break;}
        }
        if(bc){bordered++;addColor(bc,'边框',2);}
        const d=cs.display;
        if(d==='grid'||d==='inline-grid'){
          gridish++;
          const cols=cs.gridTemplateColumns.split(/\s+/).filter(t=>/^[\d.]+px$/.test(t)).length;
          if(cols>maxCols)maxCols=cols;
          if(r.width>vw*0.4&&el.children.length>=3)bigGrid++;
        }
        else if(d.includes('flex')&&cs.flexDirection.startsWith('row')&&el.children.length>=3&&r.width>200)gridish++;
        if(r.left<=8&&r.width>=160&&r.width<=380&&r.height>=vh*0.6&&r.right<vw*0.4)sidebar=true;
        if(r.width>=360&&r.width<=vw*0.92&&r.height>=120&&el.children.length>=1&&Math.abs(r.left-(vw-r.right))<=6){
          const k=Math.round(r.width/10)*10;widths.set(k,(widths.get(k)||0)+Math.min(r.height,2000));
        }
        for(const p of [cs.paddingTop,cs.paddingRight,cs.paddingBottom,cs.paddingLeft,cs.marginTop,cs.marginBottom]){const v=px(p);if(v>=1&&v<=96)ovInc(spacing,v);}
        if(d.includes('flex')||d.includes('grid')){for(const p of [cs.rowGap,cs.columnGap]){const v=px(p);if(v>=1&&v<=96)ovInc(gaps,v);}}
        if(area>3000&&(bc||bgc)&&parseFloat(cs.borderTopLeftRadius)>0){const v=px(cs.paddingTop);if(v>=2&&v<=64)ovInc(cardPad,v);}
      }
      const td=cs.transitionDuration;
      if(td&&td!=='0s'){
        const mx=Math.max(...td.split(',').map(s=>{s=s.trim();return s.endsWith('ms')?parseFloat(s):parseFloat(s)*1000;}));
        if(mx>0){
          trCount++;ovInc(trDur,Math.round(mx));
          for(const e of cs.transitionTimingFunction.split(/,(?![^(]*\))/))ovInc(trEase,e.trim());
          for(const p of cs.transitionProperty.split(','))ovInc(trProps,p.trim());
        }
      }
      if(cs.animationName&&cs.animationName!=='none'&&parseFloat(cs.animationDuration)>0)animCount++;
      let chars=0,txt='';
      for(const n of el.childNodes)if(n.nodeType===3){const t=n.nodeValue.trim();chars+=t.length;if(!txt)txt=t;}
      if(chars>0){
        const size=parseFloat(cs.fontSize)||0,weight=parseInt(cs.fontWeight)||400,family=ovFamily(cs.fontFamily),italic=cs.fontStyle==='italic';
        const lh=cs.lineHeight==='normal'?null:parseFloat(cs.lineHeight);
        const ls=cs.letterSpacing==='normal'?0:Math.round((parseFloat(cs.letterSpacing)||0)/Math.max(size,1)*1000)/1000;
        const fg=ovColor(cs.color);
        addColor(fg,'文字',chars);
        if(fg){
          const bg=effBg(el),ratio=ovRatio(fg,bg),large=size>=24||(size>=18.66&&weight>=700),key=ovHex(fg)+'|'+ovHex(bg)+'|'+(large?1:0);
          let e=contrast.get(key);
          if(!e){e={fg,bg,ratio,large,need:large?3:4.5,sample:txt.slice(0,22),n:0};contrast.set(key,e);}
          e.n+=chars;
        }
        let f=fonts.get(family);if(!f){f={family,chars:0,weights:new Set(),variants:new Set()};fonts.set(family,f);}
        f.chars+=chars;f.weights.add(weight);f.variants.add(size+'|'+weight+'|'+italic);
        const hm=/^H([1-6])$/.exec(el.tagName),key=[family,size,weight,lh,ls].join('|');
        let s=styles.get(key);if(!s){s={family,size,weight,lh,ls,chars:0,body:0};styles.set(key,s);}
        s.chars+=chars;if(!hm)s.body+=chars;
        if(hm){const lv=+hm[1];if(!head||lv<head.lv||(lv===head.lv&&size>head.size))head={lv,family,size,weight,lh,ls};}
      }
    };
    for(const el of [document.documentElement,document.body])if(el)visit(el);
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT,{acceptNode:n=>(n.id===ROOT_ID||OV_SKIP.has(n.tagName)||n instanceof SVGElement)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    while(walker.nextNode()){
      if(++visited>6000)break;
      visit(walker.currentNode);
      if(performance.now()-sliceStart>8){await yieldUI();if(lifecycle.signal.aborted)throw Error("分析已取消");sliceStart=performance.now();}
    }
    // ---- 排版 ----
    const all=[...styles.values()];
    const body=all.slice().sort((a,b)=>b.body-a.body)[0]||null;
    if(!head){head=all.filter(s=>s.chars>=2&&s!==body).sort((a,b)=>b.size-a.size)[0]||body;}
    const fontList=[...fonts.values()].sort((a,b)=>b.chars-a.chars).map(f=>({family:f.family,weights:f.weights.size,variants:f.variants.size}));
    // ---- 颜色 ----
    const sorted=[...colors.values()].sort((a,b)=>b.w-a.w),kept=[];
    for(const c of sorted){
      const near=kept.find(k=>Math.abs(k.rgb[0]-c.rgb[0])+Math.abs(k.rgb[1]-c.rgb[1])+Math.abs(k.rgb[2]-c.rgb[2])<=24);
      if(near){c.roles.forEach(x=>near.roles.add(x));near.w+=c.w;}else kept.push(c);
    }
    const chrom=kept.filter(c=>ovChroma(c.rgb)>=40);
    const main=chrom[0]||null;
    const sec=main?chrom.find(c=>c!==main&&ovHueDiff(c.rgb,main.rgb)>=30):null;
    const third=main?chrom.find(c=>c!==main&&c!==sec&&ovHueDiff(c.rgb,main.rgb)>=30&&(!sec||ovHueDiff(c.rgb,sec.rgb)>=30)):null;
    const neutral=kept.find(c=>ovChroma(c.rgb)<40&&ovLum(c.rgb)<0.9&&c.roles.has('文字'))||kept.find(c=>ovChroma(c.rgb)<40&&ovLum(c.rgb)<0.9)||null;
    const roles=[['主色',main],['辅色',sec],['第三色',third],['中性色',neutral]].filter(x=>x[1]).map(([name,c])=>({
      name,hex:c.hex,rgb:c.rgb,
      tints:[0.88,0.72,0.52,0.32,0.14].map(k=>ovHex(ovMix(c.rgb,[255,255,255],k))),
      shades:[0.2,0.4,0.58,0.74,0.88].map(k=>ovHex(ovMix(c.rgb,[0,0,0],k)))
    }));
    const palette=[...kept.filter(c=>ovChroma(c.rgb)>=40),...kept.filter(c=>ovChroma(c.rgb)<40)].slice(0,40).map(c=>({hex:c.hex,roles:[...c.roles]}));
    // ---- 布局 ----
    const bRatio=bordered/Math.max(boxes,1),gRatio=gridish/Math.max(boxes,1);
    const layout=sidebar?'Sidebar':bigGrid>=2?'Grid':'Stack';
    let width=vw+'px 通栏';
    if(widths.size){
      const max=Math.max(...widths.values());
      width=Math.max(...[...widths].filter(([,v])=>v>=max*0.4).map(([k])=>k))+'px';
    }
    const border=bRatio<0.02?'Open':bRatio<0.08?'Subtle':bRatio<0.2?'Defined':'Boxed';
    let grid=gridish===0?'None':gRatio<0.06?'Subtle':gRatio<0.15?'Moderate':'Strong';
    if(grid!=='None'&&maxCols>=2)grid+=' • '+maxCols+'列';
    // ---- 图标 ----
    const svgs=[...document.querySelectorAll('svg')].filter(s=>!s.closest('#'+ROOT_ID));
    const icons=[];
    for(const s of svgs){
      if(icons.length>=400)break;
      const r=s.getBoundingClientRect();
      if(r.width>=10&&r.width<=48&&r.height>=10&&r.height<=48&&getComputedStyle(s).display!=='none')icons.push({s,w:Math.round(r.width)});
    }
    let lineN=0,fillN=0;const sizes=new Map(),strokes=new Map();
    for(const {s,w} of icons.slice(0,200)){
      ovInc(sizes,w);
      const shape=s.querySelector('path,circle,rect,line,polyline,polygon');
      if(shape){const c=getComputedStyle(shape);if(c.stroke!=='none'&&c.fill==='none'){lineN++;const sw=Math.round(parseFloat(c.strokeWidth)*10)/10;if(sw>0)ovInc(strokes,sw);}else fillN++;}
    }
    let libText=icons.slice(0,200).map(x=>(x.s.getAttribute('class')||'')+' '+(x.s.getAttribute('data-lucide')?'lucide':'')).join(' ');
    libText+=' '+[...document.querySelectorAll('i[class],span[class*="icon"],svg[class]')].slice(0,400).filter(e=>!e.closest('#'+ROOT_ID)).map(e=>e.getAttribute('class')).join(' ');
    let lib=(OV_LIBS.find(([,re])=>re.test(libText))||[])[0];
    if(!lib&&icons.some(x=>x.s.getAttribute('data-slot')==='icon'))lib='Heroicons';
    if(!lib)lib=icons.length?'自定义 SVG':'—';
    const iconPrev=[],seen=new Set();let lightN=0;
    for(const {s} of icons){
      if(iconPrev.length>=6)break;
      const html=s.innerHTML;
      if(!html||html.includes('url(#')||seen.has(html))continue;
      seen.add(html);
      try{
        const c=ovBakeIcon(s);iconPrev.push(c);
        const sh=s.querySelector('path,circle,rect,line,polyline,polygon'),cs=sh&&getComputedStyle(sh),col=cs&&ovColor(cs.stroke!=='none'?cs.stroke:cs.fill);
        if(col&&ovLum(col)>0.7)lightN++;
      }catch{}
    }
    const icon={
      total:icons.length,lib,style:icons.length?(lineN>=fillN?'线性':'填充'):'—',
      size:sizes.size?ovTop(sizes,1)[0][0]+'px':'—',stroke:strokes.size?ovTop(strokes,1)[0][0]+'px':'—',
      nodes:iconPrev,dark:iconPrev.length>0&&lightN>iconPrev.length/2
    };
    // ---- 间距 ----
    const sv=[...spacing.values()].reduce((a,b)=>a+b,0)||1;
    let base=1,basePct=0;
    for(const b of [8,4,2]){let ok=0;for(const [v,n] of spacing)if(v%b===0)ok+=n;if(ok/sv>=0.9){base=b;basePct=Math.round(ok/sv*100);break;}}
    if(base===1)basePct=100;
    const scale=ovTop(spacing,6).map(x=>x[0]).sort((a,b)=>a-b);
    const gapList=ovTop(gaps,3).map(x=>x[0]).sort((a,b)=>a-b);
    const padList=ovTop(cardPad,3).map(x=>x[0]).sort((a,b)=>a-b);
    // ---- 动效 ----
    const durTop=ovTop(trDur,1)[0];
    const easeAgg=new Map();for(const [k,n] of trEase){const e=ovEase(k);const key=e.name+'|'+(e.bez||'');const o=easeAgg.get(key)||{e,n:0};o.n+=n;easeAgg.set(key,o);}
    const easeList=[...easeAgg.values()].sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.e);
    const propAgg=new Map();for(const [k,n] of trProps){const nm=OV_PROP[k];if(nm)ovInc(propAgg,nm,n);}
    const props=ovTop(propAgg,5).map(x=>x[0]);
    const trRatio=trCount/Math.max(visited,1);
    const level=trCount===0&&animCount===0?'None':(trRatio<0.02&&animCount<5)?'Subtle':(trRatio<0.08&&animCount<15)?'Moderate':'Rich';
    let reduced=false;
    try{
      const scan=l=>{for(const r of l){if(r.media&&/prefers-reduced-motion/.test(r.media.mediaText||''))return true;if(r.cssRules&&r.cssRules.length&&scan(r.cssRules))return true;}return false;};
      for(const sh of document.styleSheets){if(ovOwn(sh))continue;try{if(scan(sh.cssRules)){reduced=true;break;}}catch{}}
    }catch{}
    const motion={level,duration:durTop?durTop[0]:0,easing:easeList,props,reduced,trCount,animCount};
    // ---- 对比度 ----
    const cList=[...contrast.values()].map(e=>({...e,pass:e.ratio>=e.need,fgHex:ovHex(e.fg),bgHex:ovHex(e.bg)})).sort((a,b)=>(a.pass-b.pass)||(b.n-a.n));
    const cPass=cList.filter(x=>x.pass).length;
    // ---- 体积 / CSS ----
    const nav=performance.getEntriesByType('navigation')[0],resList=performance.getEntriesByType('resource');
    const size=e=>e.transferSize>0?e.transferSize:(e.encodedBodySize||0);
    const cat={doc:0,script:0,css:0,img:0,xhr:0,other:0};let hidden=0,cssBytes=0;
    if(nav)cat.doc+=size(nav);
    for(const e of resList){
      if(/^(chrome|moz)-extension:/.test(e.name)||e.responseStatus>=400)continue;
      const sz=size(e);
      if(!sz){if(!e.decodedBodySize)hidden++;continue;}
      const p=e.name.split('?')[0].toLowerCase();
      let k;
      if(/\.css$/.test(p))k='css';else if(/\.(m?js)$/.test(p))k='script';else if(/\.(png|jpe?g|gif|webp|avif|svg|ico|bmp)$/.test(p))k='img';
      else if(/\.(woff2?|ttf|otf|eot)$/.test(p))k='other';
      else k={script:'script',img:'img',image:'img',fetch:'xhr',xmlhttprequest:'xhr',css:'img',link:'other'}[e.initiatorType]||'other';
      cat[k]+=sz;if(k==='css')cssBytes+=sz;
    }
    const totalBytes=Object.values(cat).reduce((a,b)=>a+b,0);
    let rules=0,sheets=0,inline=0;
    const countRules=l=>{let n=0;for(const r of l){n++;if(r.cssRules&&r.cssRules.length)n+=countRules(r.cssRules);}return n;};
    for(const sh of document.styleSheets){
      if(ovOwn(sh))continue;
      sheets++;
      try{rules+=countRules(sh.cssRules);}catch{}
      if(sh.ownerNode&&sh.ownerNode.tagName==='STYLE')inline+=(sh.ownerNode.textContent||'').length;
    }
    try{for(const sh of document.adoptedStyleSheets||[]){sheets++;try{rules+=countRules(sh.cssRules);}catch{}}}catch{}
    const loadMs=nav?Math.round(nav.loadEventEnd>0?nav.loadEventEnd:(nav.domContentLoadedEventEnd||0)):0;
    const stats={
      total:totalBytes,cat,hidden,rules,sheets,cssBytes:cssBytes+inline,loadMs,
      imgs:[...document.querySelectorAll('img')].filter(i=>!i.closest('#'+ROOT_ID)).length,svgs:svgs.length,videos:document.querySelectorAll('video').length
    };
    const iconLink=document.querySelector('link[rel~="icon"]')?.href||location.origin+'/favicon.ico';
    return {host:location.hostname,title:document.title,icon:iconLink,layout,width,border,grid,head,body,fontList,roles,palette,iconInfo:icon,spacing:{base,basePct,scale,gapList,padList},motion,contrast:{list:cList,pass:cPass},stats,truncated:visited>6000};
  }
  const contrastRow=e=>`<div class="ov-crow"><span class="ov-csample" style="color:${e.fgHex};background:${e.bgHex}">Aa</span><div class="ov-ctext"><b>${ovEsc(e.sample||'—')}</b><span>${e.fgHex} / ${e.bgHex}${e.large?' · 大字':''}</span></div><div class="ov-cres ${e.pass?'ov-yes':'ov-no'}">${e.ratio.toFixed(2)}<em>需 ${e.need}</em></div></div>`;
  function appendContrastRows(list){
    const rows=ovData.contrast.list;
    const start=list.querySelectorAll('.ov-crow').length;
    const end=Math.min(start+40,rows.length);
    list.querySelector('.ov-next')?.remove();
    list.insertAdjacentHTML('beforeend',rows.slice(start,end).map(contrastRow).join(''));
    if(end<rows.length){
      const next=document.createElement('button');
      next.type='button';
      next.className='ov-link ov-next';
      next.textContent=`加载更多（剩余 ${rows.length-end} 项）`;
      list.append(next);
    }
  }
  function ovHtml(d){
    const fmt=s=>{
      if(!s)return '—';
      const ls=s.ls?` / ${s.ls}em`:'';
      return `${ovEsc(s.family)} · ${Math.round(s.size)}px / ${s.weight} / ${s.lh?(s.lh/s.size).toFixed(2):'normal'}${ls}`;
    };
    const ff=s=>s?`font-family:${ovEsc(JSON.stringify(s.family))},sans-serif`:'';
    const stat=(k,v,cls='')=>`<div class="ov-stat ${cls}"><span>${k}</span><b>${ovEsc(v)}</b></div>`;
    const tile=(v,bar=true)=>`<div class="ov-tile"><b>${v}px</b>${bar?`<div class="ov-bar" style="width:${Math.max(8,Math.min(100,v*3))}%"></div>`:''}</div>`;
    const fonts=d.fontList.map(f=>`<div class="ov-font"><div class="ov-aa" style="font-family:${ovEsc(JSON.stringify(f.family))},sans-serif">Aa</div><div><b>${ovEsc(f.family)}</b><span>${f.weights} 种字重 · ${f.variants} 种样式</span></div></div>`).join('');
    const lum=c=>ovLum(c)>0.45?'#202020':'#fff';
    const roles=d.roles.map(r=>`
      <div class="ov-role"><button type="button" class="ov-rsw" data-hex="${r.hex}" style="background:${r.hex};color:${lum(r.rgb)}" title="点击复制 ${r.hex}"><b>${r.name}</b><span class="ov-hex">${r.hex}</span></button>
      <div class="ov-ramps"><div>${r.tints.map(h=>`<i data-hex="${h}" style="background:${h}" title="${h}"></i>`).join('')}</div><div>${r.shades.map(h=>`<i data-hex="${h}" style="background:${h}" title="${h}"></i>`).join('')}</div></div></div>`).join('');
    const cols=d.palette.map(c=>`<button type="button" class="ov-col" data-hex="${c.hex}" style="background:${c.hex}" title="${c.hex} · ${c.roles.join(' / ')}"></button>`).join('');
    const sp=d.spacing,spA=sp.scale.filter(v=>v>=4)[0]||sp.scale[0]||8,spB=sp.scale.filter(v=>v>=4)[1]||spA*2;
    const m=d.motion,curve=e=>{
      const b=e.bez,path=b?`M4,46 C${4+b[0]*92},${46-b[1]*40} ${4+b[2]*92},${46-b[3]*40} 96,6`:'M4,46 L96,6';
      return `<div class="ov-curve"><b>${ovEsc(e.name)}</b><svg viewBox="0 0 100 52" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="#8d8d8d" stroke-width="2.5" vector-effect="non-scaling-stroke"/><path d="${path}" fill="none" stroke="#38bdf8" stroke-width="2.5" pathLength="100" stroke-dasharray="30 100" stroke-dashoffset="-70" vector-effect="non-scaling-stroke"/></svg></div>`;
    };
    const c=d.contrast,st=d.stats,catDef=[['doc','文档','#f87171'],['script','脚本','#a78bfa'],['css','样式表','#2dd4bf'],['img','图片','#f59e0b'],['xhr','Fetch/XHR','#60a5fa'],['other','其他','#4ade80']];
    const motionText=m.level==='None'?'没有检测到过渡或动画。':`本页面的动效表现为 ${m.level}。时长主要集中在 ${m.duration}ms 左右。主要缓动曲线为 ${m.easing.map(e=>e.name)[0]||'—'}。${m.props.length?'悬停主要改变 '+m.props.join('、')+'。':''}`;
    return `
      <div class="ov-card"><div class="ov-site"><div class="ov-fav"><img alt="" src="${ovEsc(d.icon)}"></div><div class="ov-site-t"><b>@${ovEsc(d.host)}</b><span>${ovEsc(d.title||'')}</span></div></div></div>
      <div class="ov-card"><div class="ov-card-h"><span>概览</span><span>${d.layout}</span></div><div class="ov-stats">${stat('布局',d.layout)}${stat('内容宽度',d.width)}${stat('边框',d.border)}${stat('网格',d.grid)}</div></div>
      <div class="ov-card"><div class="ov-card-h"><span>排版</span>${d.fontList.length>3?'<button type="button" class="ov-link ov-more" aria-expanded="false">查看全部 ›</button>':''}</div>
        <div class="ov-two"><div><b>标题体系</b><span>${fmt(d.head)}</span></div><div><b>正文体系</b><span>${fmt(d.body)}</span></div></div>
        <div class="ov-sample" style="${ff(d.head)}">AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz 0123456789</div>
        <div class="ov-big" style="${ff(d.head)}">${ovEsc(d.head?d.head.family:'—')}</div>
        <div class="ov-fonts ov-toggle">${fonts||'<div class="ov-empty">页面上没有检测到文字</div>'}</div></div>
      <div class="ov-card"><div class="ov-card-h"><span>调色板</span><span>点击色块复制</span></div>${roles?`<div class="ov-roles">${roles}</div>`:'<div class="ov-empty">没有检测到主要颜色</div>'}</div>
      <div class="ov-card"><div class="ov-card-h"><span>颜色</span>${d.palette.length>14?'<button type="button" class="ov-link ov-more" aria-expanded="false">查看全部 ›</button>':''}</div>${cols?`<div class="ov-cols ov-toggle">${cols}</div>`:'<div class="ov-empty">没有检测到颜色</div>'}</div>
      <div class="ov-card"><div class="ov-card-h"><span>图标</span><span>${ovEsc(d.iconInfo.lib)}${d.iconInfo.total?' '+d.iconInfo.style:''}</span></div>
        ${d.iconInfo.nodes.length?`<div class="ov-icons${d.iconInfo.dark?' ov-dark':''}"></div>`:''}
        <div class="ov-stats">${stat('图标库',d.iconInfo.lib)}${stat('样式',d.iconInfo.style)}${stat('尺寸',d.iconInfo.size)}${stat('描边',d.iconInfo.stroke)}</div>
        <div class="ov-note">${d.iconInfo.total?`显示 ${d.iconInfo.total} 个图标中的 ${d.iconInfo.nodes.length} 个`:'没有检测到 SVG 图标'}</div></div>
      <div class="ov-card"><div class="ov-card-h"><span>间距</span><span>${sp.base}px 基准</span></div>
        <div class="ov-spprev"><div class="ov-sp-eye">眉题</div><div class="ov-sp-gap" style="height:${Math.min(spA,32)}px"><em>${spA}px</em></div><div class="ov-sp-title">标题区块</div><div class="ov-sp-gap" style="height:${Math.min(spB,32)}px"><em>${spB}px</em></div><div class="ov-sp-desc">描述文案反映实测的节奏。</div></div>
        <div class="ov-note ov-left">${sp.basePct}% 的间距值是 ${sp.base}px 的倍数</div>
        ${sp.scale.length?`<div class="ov-sub">比例</div><div class="ov-tiles">${sp.scale.map(v=>tile(v)).join('')}</div>`:''}
        ${sp.gapList.length?`<div class="ov-sub">间隙</div><div class="ov-tiles">${sp.gapList.map(v=>tile(v)).join('')}</div>`:''}
        ${sp.padList.length?`<div class="ov-sub">卡片内边距</div><div class="ov-tiles">${sp.padList.map(v=>tile(v)).join('')}</div>`:''}</div>
      <div class="ov-card"><div class="ov-card-h"><span>动效</span><span>${m.level}</span></div>
        <div class="ov-p">${ovEsc(motionText)}</div>
        ${m.level==='None'?'':`<div class="ov-stats">${stat('动效程度',m.level)}${stat('时长',m.duration+'ms')}</div>
        ${m.easing.length?`<div class="ov-sub">缓动曲线</div><div class="ov-curves">${m.easing.map(curve).join('')}</div>`:''}
        ${m.props.length?`<div class="ov-sub">悬停模式</div><div class="ov-tags">${m.props.map(p=>`<span>${p}</span>`).join('')}</div>`:''}`}
        <div class="ov-rm ${m.reduced?'ov-yes':''}">${m.reduced?'已遵循 prefers-reduced-motion。':'未检测到对 prefers-reduced-motion 的适配。'}</div></div>
      <div class="ov-card"><div class="ov-card-h"><span>对比度检查</span>${c.list.length>3?'<button type="button" class="ov-link ov-more" aria-expanded="false">查看全部 ›</button>':''}</div>
        <div class="ov-p">按 WCAG 2.0 对比度（正文 4.5:1，大字 3:1）检查文字与背景。</div>
        <div class="ov-stats ov-stats3"><div class="ov-stat ov-lg ov-pass"><b>${c.pass}</b><span>通过</span></div><div class="ov-stat ov-lg ov-fail"><b>${c.list.length-c.pass}</b><span>未通过</span></div><div class="ov-stat ov-lg"><b>${c.list.length}</b><span>总计</span></div></div>
        ${c.list.length?`<div class="ov-clist ov-toggle">${c.list.slice(0,3).map(contrastRow).join('')}</div>`:''}</div>
      <div class="ov-card"><div class="ov-card-h"><span>页面体积</span></div>
        <div class="ov-bigv">${ovBytes(st.total)}</div>
        <div class="ov-sizebox"><div class="ov-sizebar">${catDef.filter(x=>st.cat[x[0]]>0).map(([k,,col])=>`<i style="flex:${st.cat[k]};background:${col}"></i>`).join('')||'<i style="flex:1;background:#e8e8e8"></i>'}</div>
        <div class="ov-legend">${catDef.map(([k,n,col])=>`<span><i style="background:${col}"></i>${n}${st.cat[k]?' '+ovBytes(st.cat[k]):''}</span>`).join('')}</div></div>
        ${st.hidden?`<div class="ov-note">${st.hidden} 个跨源资源已隐藏</div>`:''}</div>
      <div class="ov-card"><div class="ov-card-h"><span>CSS 信息</span></div>
        <div class="ov-stats">${stat('样式规则',String(st.rules),'ov-lg')}${stat('CSS 文件',ovBytes(st.cssBytes),'ov-lg')}${stat('样式表',String(st.sheets),'ov-lg')}${stat('加载时间',st.loadMs?st.loadMs+'ms':'—','ov-lg')}</div>
        <div class="ov-note">${st.imgs} 张图片 · ${st.svgs} 个 SVG · ${st.videos} 个视频</div></div>
      ${d.truncated?'<div class="ov-note">页面元素较多，仅分析了前 6000 个。</div>':''}`;
  }
  navStyle.textContent+=`
    #${ROOT_ID} .ov-two b{margin-bottom:2px}
    #${ROOT_ID} .ov-roles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    #${ROOT_ID} .ov-role{min-width:0}
    #${ROOT_ID} .ov-rsw{width:100%;height:64px;padding:8px 10px;border:1px solid #0000001a;border-radius:10px;font:inherit;cursor:pointer;display:flex;align-items:flex-end;justify-content:space-between;gap:6px}
    #${ROOT_ID} .ov-rsw b{font-size:12px;line-height:16px;font-weight:600}
    #${ROOT_ID} .ov-rsw span{font-size:11px;line-height:16px;opacity:.85}
    #${ROOT_ID} .ov-rsw:hover{box-shadow:0 0 0 2px #2563eb55}
    #${ROOT_ID} .ov-ramps{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
    #${ROOT_ID} .ov-ramps>div{display:flex;height:16px;border-radius:5px;overflow:hidden;border:1px solid #0000001a}
    #${ROOT_ID} .ov-ramps i{flex:1;cursor:pointer;display:block}
    #${ROOT_ID} .ov-cols{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
    #${ROOT_ID} .ov-col{aspect-ratio:1/1;border:1px solid #0000001f;border-radius:6px;padding:0;cursor:pointer}
    #${ROOT_ID} .ov-col:hover{box-shadow:0 0 0 2px #2563eb55}
    #${ROOT_ID} .ov-cols:not(.ov-all) .ov-col:nth-child(n+15){display:none}
    #${ROOT_ID} .ov-icons{display:flex;justify-content:space-around;align-items:center;padding:14px 8px;margin:0 0 8px;border:1px solid #e8e8e8;border-radius:10px;background:#f9f9f9;color:#202020}
    #${ROOT_ID} .ov-icons.ov-dark{background:#262626}
    #${ROOT_ID} .ov-stats{margin-bottom:0}
    #${ROOT_ID} .ov-stats3{grid-template-columns:repeat(3,1fr)}
    #${ROOT_ID} .ov-stat.ov-lg b{font-size:18px;line-height:24px}
    #${ROOT_ID} .ov-stat.ov-lg{padding:8px 10px}
    #${ROOT_ID} .ov-stats3 .ov-stat.ov-lg b{order:0}
    #${ROOT_ID} .ov-stats3 .ov-stat.ov-lg span{order:1}
    #${ROOT_ID} .ov-stats3 .ov-stat{display:flex;flex-direction:column}
    #${ROOT_ID} .ov-stat.ov-pass{background:#f0f8f4}#${ROOT_ID} .ov-stat.ov-pass b{color:#218358}
    #${ROOT_ID} .ov-stat.ov-fail{background:#fdf3f1}#${ROOT_ID} .ov-stat.ov-fail b{color:#d13415}
    #${ROOT_ID} .ov-note{margin-top:8px;font-size:12px;line-height:16px;color:#646464;text-align:center}
    #${ROOT_ID} .ov-note.ov-left{text-align:left}
    #${ROOT_ID} .ov-p{margin:0 0 8px;font-size:12px;line-height:18px;color:#646464}
    #${ROOT_ID} .ov-sub{margin:10px 0 6px;font-size:12px;font-weight:600;color:#646464}
    #${ROOT_ID} .ov-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
    #${ROOT_ID} .ov-tile{padding:6px 8px;border:1px solid #e8e8e8;border-radius:8px;min-width:0}
    #${ROOT_ID} .ov-tile b{display:block;font-size:12px;line-height:16px;font-weight:600}
    #${ROOT_ID} .ov-bar{position:relative;height:7px;margin-top:5px;border-left:1.5px solid #646464;border-right:1.5px solid #646464}
    #${ROOT_ID} .ov-bar::after{content:"";position:absolute;left:0;right:0;top:50%;height:1.5px;margin-top:-.75px;background:#646464}
    #${ROOT_ID} .ov-spprev{position:relative;padding:10px 10px 10px 58px;border:1px solid #e8e8e8;border-radius:10px;background:#f9f9f9}
    #${ROOT_ID} .ov-sp-eye{font-size:11px;line-height:14px;color:#646464}
    #${ROOT_ID} .ov-sp-title{font-size:16px;line-height:22px;font-weight:600}
    #${ROOT_ID} .ov-sp-desc{font-size:12px;line-height:16px;color:#646464}
    #${ROOT_ID} .ov-sp-gap{position:relative}
    #${ROOT_ID} .ov-sp-gap em{position:absolute;left:-50px;top:50%;transform:translateY(-50%);padding:0 5px;border:1px solid #d9d9d9;border-radius:5px;background:#fff;font-style:normal;font-size:10px;line-height:16px;color:#3d3d3d}
    #${ROOT_ID} .ov-curves{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    #${ROOT_ID} .ov-curve{padding:8px 10px;border:1px solid #e8e8e8;border-radius:10px;min-width:0}
    #${ROOT_ID} .ov-curve b{display:block;font-size:12px;line-height:16px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-curve svg{display:block;width:100%;height:52px;margin-top:4px}
    #${ROOT_ID} .ov-tags{display:flex;flex-wrap:wrap;gap:6px}
    #${ROOT_ID} .ov-tags span{padding:2px 8px;border-radius:6px;background:#f0f0f0;font-size:12px;line-height:18px}
    #${ROOT_ID} .ov-rm{margin-top:10px;font-size:12px;line-height:16px;color:#8d8d8d;text-align:center}
    #${ROOT_ID} .ov-rm.ov-yes{color:#218358}
    #${ROOT_ID} .ov-clist{margin-top:8px}
    #${ROOT_ID} .ov-clist:not(.ov-all) .ov-crow:nth-child(n+4),#${ROOT_ID} .ov-clist:not(.ov-all) .ov-next{display:none}
    #${ROOT_ID} .ov-clist .ov-next{display:flex;margin:10px auto 0;min-height:28px;padding-inline:12px}
    #${ROOT_ID} .ov-crow{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #e8e8e8}
    #${ROOT_ID} .ov-csample{flex:none;width:34px;height:28px;border-radius:6px;border:1px solid #0000001a;display:grid;place-items:center;font-weight:600;font-size:13px}
    #${ROOT_ID} .ov-ctext{flex:1;min-width:0}
    #${ROOT_ID} .ov-ctext b{display:block;font-size:12px;line-height:16px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #${ROOT_ID} .ov-ctext span{display:block;font-size:11px;line-height:14px;color:#646464}
    #${ROOT_ID} .ov-cres{flex:none;text-align:right;font-size:13px;font-weight:600;line-height:16px}
    #${ROOT_ID} .ov-cres em{display:block;font-style:normal;font-size:10px;font-weight:400;color:#646464}
    #${ROOT_ID} .ov-cres.ov-yes{color:#218358}#${ROOT_ID} .ov-cres.ov-no{color:#d13415}
    #${ROOT_ID} .ov-bigv{margin:0 0 8px;font-size:24px;line-height:30px;font-weight:700}
    #${ROOT_ID} .ov-sizebox{padding:10px;border:1px solid #e8e8e8;border-radius:10px;background:#f9f9f9}
    #${ROOT_ID} .ov-sizebar{display:flex;height:12px;border-radius:6px;overflow:hidden;gap:1px}
    #${ROOT_ID} .ov-sizebar i{display:block;min-width:3px}
    #${ROOT_ID} .ov-legend{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:10px;font-size:11px;line-height:16px;color:#4f4f4f}
    #${ROOT_ID} .ov-legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}
  `;
  let ovKey='';
  let ovData=null,ovToken=0;
  const ovHeadHtml='<div class="ov-head"><b>概览</b><span class="ov-head-actions"><button type="button" class="ov-link ov-refresh">重新分析</button></span></div>';
  function renderOverview(force){
    const key=location.href;
    if(!force&&ovKey===key&&ovPanel.dataset.ready==='1')return;
    if(ovPanel.dataset.ready==='0' && ovKey===key)return;
    ovKey=key;
    const token=++ovToken;ovPanel.dataset.ready='0';
    const headHtml=ovHeadHtml;
    ovPanel.innerHTML=headHtml+'<div class="ov-loading">正在分析页面…</div>';
    loadingState(ovPanel.querySelector('.ov-loading'),true);
    ovPanel.querySelector('.ov-refresh').disabled=true;
    afterPaint(async()=>{
      if(token!==ovToken||lifecycle.signal.aborted)return;let d;
      try{d=await pageAnalysis();if(token!==ovToken||lifecycle.signal.aborted)return;}catch(e){if(token!==ovToken||lifecycle.signal.aborted)return;ovPanel.dataset.ready='error';ovPanel.innerHTML=headHtml+'<div class="ov-loading">分析失败：'+ovEsc(e&&e.message||e)+'</div>';return;}
      ovData=d;
      ovKey=key;ovPanel.innerHTML=headHtml+ovHtml(d);ovPanel.dataset.ready='1';
      const strip=ovPanel.querySelector('.ov-icons');
      if(strip)for(const n of d.iconInfo.nodes)strip.append(n);
      const img=ovPanel.querySelector('.ov-fav img');
      if(img)img.addEventListener('error',()=>{img.remove();ovPanel.querySelector('.ov-fav').textContent=(d.host||'?')[0].toUpperCase();},{once:true});
    });
  }
  ovPanel.addEventListener('click',async e=>{
    if(e.target.closest('.ov-refresh')){renderOverview(true);return;}
    const more=e.target.closest('.ov-more');
    if(more){
      const list=more.closest('.ov-card').querySelector('.ov-toggle');
      if(!list)return;
      const open=list.classList.toggle('ov-all');
      if(open&&list.matches('.ov-clist')&&list.childElementCount===3)appendContrastRows(list);
      more.setAttribute('aria-expanded',String(open));
      more.textContent=open?'收起':'查看全部 ›';
      return;
    }
    const next=e.target.closest('.ov-next');
    if(next){appendContrastRows(next.parentElement);return;}
    const sw=e.target.closest('[data-hex]');
    if(sw){
      const hex=sw.dataset.hex;
      try{await navigator.clipboard.writeText(hex);}catch{const t=document.createElement('textarea');t.value=hex;document.body.append(t);t.select();try{document.execCommand('copy');}catch{}t.remove();}
      const l=sw.querySelector('.ov-hex');
      if(l)flashCopied(l,{hold:1400});
      else flashMark(sw,{hold:1300});
    }
  });
  // ---------- DESIGN.md / SKILL.md 独立 TAB ----------
  const designBtn=document.createElement('button');
  designBtn.type='button';designBtn.className='design-button';designBtn.setAttribute('aria-label','DESIGN.md');designBtn.title='生成 DESIGN.md / SKILL.md';
  designBtn.innerHTML=ic('sparkles');
  assetBrowser.entry.after(designBtn);
  const dmPanel=document.createElement('div');dmPanel.className='design-panel';
  dmPanel.innerHTML=`
    <div class="dm-head">
      <div class="dm-tabs" role="tablist"><button type="button" role="tab" class="dm-tab" data-tab="design" aria-selected="true">DESIGN.md</button><button type="button" role="tab" class="dm-tab" data-tab="skill" aria-selected="false">SKILL.md</button></div>
      <span class="dm-sp"></span>
      <button type="button" class="dm-icon" data-act="copy" aria-label="复制" title="复制">${ic('copy')}</button>
      <button type="button" class="dm-icon" data-act="download" aria-label="下载" title="下载">${ic('download')}</button>
    </div>
    <div class="dm-body"><div class="dm-state"></div><textarea class="dm-text" spellcheck="false" readonly aria-label="文档内容"></textarea></div>
    <div class="dm-foot"><span class="dm-meta"></span><button type="button" class="ov-link dm-regen">重新生成</button></div>`;
  root.querySelector('.body').after(dmPanel);
  navStyle.textContent+=`
    #${ROOT_ID}[data-view="design"]>.body,#${ROOT_ID}[data-view="design"]>.settings-panel,#${ROOT_ID}[data-view="design"]>.overview-panel{display:none!important}
    #${ROOT_ID}[data-view="design"]>.design-panel{display:flex}
    #${ROOT_ID}[data-view="design"]:not(.compact){height:min(calc(var(--feature-height,480px) + 200px),calc(100vh - 32px))}
    #${ROOT_ID} .design-panel{display:none;flex-direction:column;box-sizing:border-box;height:calc(min(var(--feature-height,480px) + 200px,100vh - 32px) - 50px);padding:10px 12px 12px;gap:8px;color:#202020;font:13px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
    #${ROOT_ID} .design-panel *{box-sizing:border-box}
    #${ROOT_ID} .dm-head{display:flex;align-items:center;gap:4px;flex:none}
    #${ROOT_ID} .dm-sp{flex:1}
    #${ROOT_ID} .dm-tabs{display:flex;gap:2px;padding:3px;background:#f0f0f0;border-radius:10px}
    #${ROOT_ID} .dm-tab{border:0;background:transparent;padding:5px 12px;border-radius:8px;font:inherit;font-weight:500;color:#646464;cursor:pointer}
    #${ROOT_ID} .dm-tab[aria-selected="true"]{background:#fff;color:#202020;box-shadow:0 1px 2px #0f172a1a}
    #${ROOT_ID} .dm-icon{width:32px;height:32px;display:grid;place-items:center;border:0;border-radius:8px;background:transparent;color:#4f4f4f;padding:0;cursor:pointer}
    #${ROOT_ID} .dm-icon svg{width:18px;height:18px}
    #${ROOT_ID} .dm-icon:hover{background:#f0f0f0;color:#202020}
    #${ROOT_ID} .dm-icon.ok{color:#218358}
    #${ROOT_ID} .dm-icon:focus-visible,#${ROOT_ID} .dm-tab:focus-visible{outline:2px solid #0090ff;outline-offset:2px}
    #${ROOT_ID} .dm-body{position:relative;flex:1;min-height:0;display:flex;border:1px solid #e8e8e8;border-radius:10px;background:#f9f9f9;overflow:hidden}
    #${ROOT_ID} .dm-text{flex:1;width:100%;height:100%;border:0;outline:0;resize:none;padding:14px;background:transparent;color:#262626;font:12px/1.65 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;overflow:auto}
    #${ROOT_ID} .dm-state{display:none;position:absolute;inset:0;place-items:center;text-align:center;padding:24px;color:#646464;font-size:12px;background:#f9f9f9;z-index:1}
    #${ROOT_ID} .dm-body.dm-busy .dm-state,#${ROOT_ID} .dm-body.dm-err .dm-state{display:grid}
    #${ROOT_ID} .dm-body.dm-err .dm-state{color:#d13415}
    #${ROOT_ID} .dm-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex:none;font-size:12px;color:#646464}
  `;
  const dmApi=()=>window.__webToFigmaDesignMd;
  let dmFiles=null,dmTab='design',dmKey='',dmToken=0;
  const dmEl={
    body:dmPanel.querySelector('.dm-body'),state:dmPanel.querySelector('.dm-state'),
    text:dmPanel.querySelector('.dm-text'),meta:dmPanel.querySelector('.dm-meta'),
  };
  async function dmCopy(text){
    if (inspectorAgent && frameInspector?.copy) return frameInspector.copy(text);
    try{await navigator.clipboard.writeText(text);return true;}catch{}
    const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy');}catch{}t.remove();return ok;
  }
  function dmDownload(text,name){
    const url=URL.createObjectURL(new Blob([text],{type:name.endsWith('.json')?'application/json;charset=utf-8':'text/markdown;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function dmShow(k){
    dmTab=k;
    dmPanel.querySelectorAll('.dm-tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===k)));
    if(!dmFiles)return;
    const f=dmFiles[k];
    dmEl.text.value=f.text;dmEl.text.scrollTop=0;
    dmEl.meta.textContent=f.name+' · '+f.text.split('\n').length+' 行 · '+f.text.length+' 字符';
  }
  function dmSetState(kind,msg){
    dmEl.body.classList.toggle('dm-busy',kind==='busy');
    dmEl.body.classList.toggle('dm-err',kind==='err');
    loadingState(dmEl.state,kind==='busy');
    for(const button of dmPanel.querySelectorAll('[data-act]'))button.disabled=!dmFiles;
    dmPanel.querySelector('.dm-regen').disabled=kind==='busy';
    dmEl.state.textContent=msg||'';
  }
  // Re-runs the analysis (when needed) and rebuilds both files. Safe to call repeatedly:
  // a newer call supersedes an older one via dmToken.
  function dmGenerate(force){
    const key=location.href;
    if(!force&&dmFiles&&dmKey===key){dmShow(dmTab);return;}
    const api=dmApi();
    if(!api){dmFiles=null;dmEl.text.value='';dmEl.meta.textContent='';dmSetState('err','DESIGN.md 模块未加载。请在 chrome://extensions 重新加载插件，并刷新本页。');return;}
    if(dmKey===key&&dmEl.body.classList.contains('dm-busy'))return;
    dmKey=key;
    const token=++dmToken;
    dmFiles=null;dmEl.text.value='';dmEl.meta.textContent='';
    dmSetState('busy','正在分析页面…');
    afterPaint(async()=>{
      if(token!==dmToken||lifecycle.signal.aborted)return;
      try{
        const data=await pageAnalysis();if(token!==dmToken||lifecycle.signal.aborted)return;
        dmEl.state.textContent='正在生成设计文档…';
        await yieldUI();
        if(token!==dmToken||lifecycle.signal.aborted)return;
        const extras=api.collectExtras();
        const d=new Date(),pad=n=>String(n).padStart(2,'0');
        const out=api.build(data,extras,{
          host:location.hostname,title:document.title,url:location.href,
          date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),
          viewport:(document.documentElement.clientWidth||innerWidth)+'x'+innerHeight
        });
        dmFiles={design:{name:'DESIGN.md',text:out.design},skill:{name:'SKILL.md',text:out.skill}};
        dmKey=key;
        dmSetState('');dmShow(dmTab);
      }catch(err){
        if(token!==dmToken||lifecycle.signal.aborted)return;
        dmFiles=null;dmSetState('err','生成失败：'+(err&&err.message||err));
      }
    });
  }
  dmPanel.addEventListener('click',async ev=>{
    const t=ev.target.closest('[data-tab],[data-act],.dm-regen');
    if(!t)return;
    if(t.classList.contains('dm-regen')){dmGenerate(true);return;}
    if(t.dataset.tab){dmShow(t.dataset.tab);return;}
    const act=t.dataset.act;
    if(!dmFiles)return;
    if(act==='download')dmDownload(dmFiles[dmTab].text,dmFiles[dmTab].name);
    else if(act==='copy'){
      const ok=await dmCopy(dmFiles[dmTab].text);
      if(ok)flashCopied(t,{icon:true});else flashFailed(t);
      t.title=ok?'已复制':'复制失败，请手动选中';
      setTimeout(()=>{t.title='复制';},1400);
    }
  });
  // Keep page shortcuts from reacting to typing/selecting inside the panel.
  for(const n of ['keydown','keyup','keypress'])dmPanel.addEventListener(n,ev=>ev.stopPropagation());
  function showDesign(){
    if(captureBusy)return;
    assetBrowser.close();setSettingsOpen(false);root.classList.remove('compact');root.dataset.view='design';syncNavigation();dmGenerate(false);
  }
  designBtn.addEventListener('click',showDesign);

  // ---------- 字体 TAB：页面字体清单 + 悬停取样 ----------
  const ICO='fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  const fontBtn=document.createElement('button');
  fontBtn.type='button';fontBtn.className='font-button';fontBtn.setAttribute('aria-label','字体');fontBtn.title='查看页面字体，悬停文字查看字号、字重、颜色';
  fontBtn.innerHTML=`${ic('type')}`;
  designBtn.after(fontBtn);
  const ftPanel=document.createElement('div');ftPanel.className='font-panel';
  ftPanel.innerHTML=`
    <div class="ft-head"><b class="ft-title">字体</b><span class="dm-sp"></span>
      <button type="button" class="dm-icon" data-act="copy" aria-label="复制字体清单" title="复制字体清单">${ic('copy')}</button>
      <button type="button" class="dm-icon" data-act="download" aria-label="下载字体清单" title="下载字体清单">${ic('download')}</button>
    </div>
    <div class="ft-scroll">
      <div class="ft-hint" hidden>
        <div class="ft-hint-demo"><span class="ft-hint-bubble"><b>Aa</b><i>12px</i></span><span class="ft-hint-word">标题</span><svg class="ft-hint-cursor" viewBox="0 0 32 32" aria-hidden="true"><path stroke="#202020" stroke-width="1.1" stroke-linejoin="round" d="M 9 2.59375 L 9 28.15625 L 10.65625 26.78125 L 14.6875 23.40625 L 16.71875 27.4375 L 17.15625 28.34375 L 18.0625 27.875 L 21.15625 26.28125 L 22.03125 25.84375 L 21.59375 24.9375 L 19.75 21.3125 L 24.8125 20.6875 L 26.84375 20.4375 L 25.40625 19 L 10.71875 4.28125 Z M 11 7.4375 L 22.5625 18.96875 L 18.0625 19.5 L 16.65625 19.6875 L 17.3125 20.96875 L 19.375 24.96875 L 18.0625 25.65625 L 15.90625 21.34375 L 15.3125 20.21875 L 14.34375 21.03125 L 11 23.84375 Z"/></svg></div>
        <div class="ft-hint-txt"><b>将鼠标悬停在文字上</b><span>即可查看其字体、字号、字重和颜色。</span><button type="button" class="ft-dismiss">不再提示</button></div>
      </div>
      <div class="ft-count"></div>
      <div class="ft-state"></div>
      <div class="ft-list"></div>
    </div>
    <div class="ft-foot"><span class="ft-meta"></span><button type="button" class="ov-link ft-regen">重新扫描</button></div>`;
  dmPanel.after(ftPanel);
  const ftTip=document.createElement('div');ftTip.className='ft-tip';
  const ftHl=document.createElement('div');ftHl.className='ft-hl';
  root.append(ftTip,ftHl);
  navStyle.textContent+=`
    #${ROOT_ID}[data-view="fonts"]>.body,#${ROOT_ID}[data-view="fonts"]>.settings-panel,#${ROOT_ID}[data-view="fonts"]>.overview-panel,#${ROOT_ID}[data-view="fonts"]>.design-panel{display:none!important}
    #${ROOT_ID}[data-view="fonts"]>.font-panel{display:flex}
    #${ROOT_ID}[data-view="fonts"]:not(.compact){height:min(calc(var(--feature-height,480px) + 200px),calc(100vh - 32px))}
    #${ROOT_ID} .font-panel{display:none;flex-direction:column;box-sizing:border-box;height:calc(min(var(--feature-height,480px) + 200px,100vh - 32px) - 50px);padding:10px 12px 12px;gap:8px;color:#202020;font:13px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
    #${ROOT_ID} .font-panel *{box-sizing:border-box}
    #${ROOT_ID} .ft-head{display:flex;align-items:center;gap:4px;flex:none}
    #${ROOT_ID} .ft-title{font-size:14px;font-weight:600}
    #${ROOT_ID} .ft-scroll{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;position:relative}
    #${ROOT_ID} .ft-hint{display:flex;gap:12px;align-items:center;padding:12px;border-radius:10px;background:#202020;color:#f9f9f9;flex:none}
    #${ROOT_ID} .ft-hint[hidden]{display:none}
    #${ROOT_ID} .ft-hint-demo{flex:none;width:88px;height:52px;display:grid;place-items:center;border-radius:8px;background:#262626;font-size:20px;font-weight:700;color:#e8e8e8}
    #${ROOT_ID} .ft-hint-txt{display:flex;flex-direction:column;gap:2px;font-size:12px;color:#8d8d8d;min-width:0}
    #${ROOT_ID} .ft-hint-txt b{font-size:13px;color:#f9f9f9}
    #${ROOT_ID} .ft-dismiss{align-self:flex-start;border:0;background:none;padding:0;margin-top:2px;color:#93c5fd;font:inherit;font-size:12px;cursor:pointer}
    #${ROOT_ID} .ft-count{flex:none;font-size:12px;color:#646464}
    #${ROOT_ID} .ft-list{display:flex;flex-direction:column;gap:8px}
    #${ROOT_ID} .ft-card{border:1px solid #e8e8e8;border-radius:10px;padding:10px 12px;background:#fff;display:flex;flex-direction:column;gap:4px}
    #${ROOT_ID} .ft-top{display:flex;align-items:center;gap:6px;min-width:0}
    #${ROOT_ID} .ft-top b{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
    #${ROOT_ID} .ft-tag{flex:none;font-size:10px;line-height:16px;padding:0 6px;border-radius:4px;background:#f0f0f0;color:#4f4f4f}
    #${ROOT_ID} .ft-tag.web{background:#e8f3ff;color:#0d74ce}
    #${ROOT_ID} .ft-tag.miss{background:#fef3c7;color:#92400e}
    #${ROOT_ID} .ft-sub{font-size:11px;color:#646464}
    #${ROOT_ID} .ft-prev{font-size:24px;line-height:1.3;color:#202020;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 0}
    #${ROOT_ID} .ft-more{align-self:flex-start;border:0;background:none;padding:0;color:#0090ff;font:inherit;font-size:12px;cursor:pointer}
    #${ROOT_ID} .ft-detail{display:none;flex-direction:column;border-top:1px solid #e8e8e8;margin-top:4px}
    #${ROOT_ID} .ft-card.open .ft-detail{display:flex}
    #${ROOT_ID} .ft-style{border-bottom:1px solid #e8e8e8}
    #${ROOT_ID} .ft-style:last-child{border-bottom:0}
    #${ROOT_ID} .ft-style-head{display:flex;align-items:center;gap:8px;padding:8px 0;min-width:0;cursor:pointer}
    #${ROOT_ID} .ft-style-toggle{display:flex;align-items:center;gap:8px;flex:1;min-width:0;border:0;border-radius:5px;background:transparent;padding:4px 0;text-align:left;font:inherit;cursor:pointer}
    #${ROOT_ID} .ft-style-toggle:hover{background:#f0f0f0}
    #${ROOT_ID} .ft-style-toggle:focus-visible{outline:2px solid #0090ff;outline-offset:2px}
    #${ROOT_ID} .ft-style-sample{flex:none;font-size:20px;line-height:1;color:#202020}
    #${ROOT_ID} .ft-style-main{flex:1;min-width:0}
    #${ROOT_ID} .ft-style-main b{display:block;font-size:12px;color:#262626}
    #${ROOT_ID} .ft-style-main span{display:block;font-size:11px;color:#646464;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #${ROOT_ID} .ft-style-actions{display:flex;gap:4px;flex:none}
    #${ROOT_ID} .ft-style-actions button{border:0;border-radius:5px;background:#f0f0f0;color:#3d3d3d;padding:4px 7px;font:inherit;font-size:11px;cursor:pointer}
    #${ROOT_ID} .ft-style-actions button:hover{background:#e8e8e8}
    #${ROOT_ID} .ft-style-info{display:none;grid-template-columns:minmax(72px,34%) minmax(0,1fr);gap:4px 8px;padding:0 0 9px 32px;font-size:11px}
    #${ROOT_ID} .ft-style.open .ft-style-info{display:grid}
    #${ROOT_ID} .ft-style-info i{font-style:normal;color:#8d8d8d}
    #${ROOT_ID} .ft-style-info span{color:#3d3d3d;overflow-wrap:anywhere}
    #${ROOT_ID} .ft-state{display:none;padding:28px 12px;text-align:center;font-size:12px;color:#646464}
    #${ROOT_ID} .font-panel.ft-busy .ft-state,#${ROOT_ID} .font-panel.ft-err .ft-state,#${ROOT_ID} .font-panel.ft-empty .ft-state{display:block}
    #${ROOT_ID} .font-panel.ft-err .ft-state{color:#d13415}
    #${ROOT_ID} .font-panel.ft-busy .ft-list,#${ROOT_ID} .font-panel.ft-err .ft-list{display:none}
    #${ROOT_ID} .ft-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex:none;font-size:12px;color:#646464}
    #${ROOT_ID} .ft-tip{display:none;position:fixed;z-index:2147483647;pointer-events:none;min-width:150px;max-width:260px;padding:9px 11px;border-radius:8px;background:#202020;color:#f9f9f9;box-shadow:0 8px 24px rgba(15,23,42,.35);font:12px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
    #${ROOT_ID} .ft-tip.on{display:block}
    #${ROOT_ID} .ft-tip b{display:block;font-size:13px;margin-bottom:4px;word-break:break-word}
    #${ROOT_ID} .ft-tip .g{display:grid;grid-template-columns:auto 1fr;gap:2px 14px}
    #${ROOT_ID} .ft-tip .g i{font-style:normal;color:#8d8d8d}
    #${ROOT_ID} .ft-tip .g span{text-align:right;display:inline-flex;align-items:center;justify-content:flex-end;gap:5px}
    #${ROOT_ID} .ft-tip u{display:inline-block;width:11px;height:11px;border-radius:3px;border:1px solid rgba(255,255,255,.35)}
    #${ROOT_ID} .ft-tip .w{margin-top:5px;color:#fcd34d}
    #${ROOT_ID} .ft-hl{display:none;position:fixed;z-index:2147483646;pointer-events:none;border:1.5px solid #0090ff;background:rgba(37,99,235,.08);border-radius:2px}
    #${ROOT_ID} .ft-hl.on{display:block}
  `;
  const ftEl={
    scroll:ftPanel.querySelector('.ft-scroll'),hint:ftPanel.querySelector('.ft-hint'),count:ftPanel.querySelector('.ft-count'),
    state:ftPanel.querySelector('.ft-state'),list:ftPanel.querySelector('.ft-list'),meta:ftPanel.querySelector('.ft-meta'),
  };
  const FT_HINT_KEY='fontHintDismissed';
  let ftData=null,ftKey='',ftToken=0;
  try{chrome.storage.local.get(FT_HINT_KEY,r=>{ftEl.hint.hidden=!!(r&&r[FT_HINT_KEY]);});}catch{ftEl.hint.hidden=false;}
  function ftSetState(kind,msg){
    ftPanel.classList.toggle('ft-busy',kind==='busy');
    ftPanel.classList.toggle('ft-err',kind==='err');
    ftPanel.classList.toggle('ft-empty',kind==='empty');
    loadingState(ftEl.state,kind==='busy');
    for(const button of ftPanel.querySelectorAll('[data-act]'))button.disabled=!ftData?.families?.length;
    ftPanel.querySelector('.ft-regen').disabled=kind==='busy';
    ftEl.state.textContent=msg||'';
  }
  const ftPct=(a,b)=>b?Math.max(1,Math.round(a/b*100)):0;
  function ftRender(d){
    const fams=d.families;
    ftEl.count.textContent=fams.length+' 个字体家族';
    const styleTotal=fams.reduce((n,f)=>n+f.styleCount,0);
    ftEl.meta.textContent=styleTotal+' 种文本样式'+(d.truncated?' · 页面较大，仅扫描前 6000 个元素':'');
    ftEl.list.innerHTML=fams.map((f,i)=>{
      const tags=(f.generic?`<span class="ft-tag">${ovEsc(f.generic)}</span>`:'')
        +(f.web?'<span class="ft-tag web">WEB</span>':'')
        +(f.missing?'<span class="ft-tag miss" title="页面声明了该字体，但当前没有加载或安装，实际显示的是备用字体">未加载</span>':'');
      const rows=f.styles.map((s,j)=>{
        const weightName=s.weight>=900?'Black':s.weight>=700?'Bold':s.weight>=600?'Semibold':s.weight>=500?'Medium':s.weight<=300?'Light':'Regular';
        const letterSpacing=Number(s.ls)!==0?Number(s.ls).toFixed(2)+'px':'none';
        return `<div class="ft-style" data-style="${j}"><div class="ft-style-head">
          <button type="button" class="ft-style-toggle" data-style-act="info" aria-expanded="false" aria-label="展开样式详情">
          <b class="ft-style-sample" style="font-weight:${s.weight};font-style:${s.italic?'italic':'normal'};color:${ovEsc(s.color||'inherit')}">Aa</b>
          <div class="ft-style-main"><b>${ovEsc(s.sample||'文本样式')}</b><span>${s.size}px · ${s.weight}${s.italic?' · 斜体':''} · 行高 ${s.lh?s.lh+'px':'normal'} · 使用 ${s.chars} 字 · ${ftPct(s.chars,f.chars)}%</span></div>
          </button><div class="ft-style-actions"><button type="button" data-style-act="copy">复制 CSS</button><button type="button" data-style-act="info" aria-expanded="false" aria-label="展开样式详情" title="样式详情">${ic('info',{sm:true})}</button></div>
        </div><div class="ft-style-info"><i>字体家族</i><span>${ovEsc(f.name)}</span><i>字号</i><span>${s.size}px</span><i>行高</i><span>${s.lh?s.lh+'px':'normal'}</span><i>字重</i><span>${s.weight} · ${weightName}${s.italic?' · Italic':''}</span><i>字间距</i><span>${letterSpacing}</span><i>文字颜色</i><span>${s.color||'—'}</span><i>使用量</i><span>${s.chars} 字 · 占该字体 ${ftPct(s.chars,f.chars)}%</span></div></div>`;
      }).join('');
      return `<div class="ft-card" data-i="${i}">
        <div class="ft-top"><b title="${ovEsc(f.name)}">${ovEsc(f.name)}</b>${tags}</div>
        <div class="ft-sub">${f.weights.length} 种字重 · ${f.styleCount} 种文本样式 · 占文字 ${f.share}%</div>
        <div class="ft-prev" style="font-family:${ovEsc(f.css)}">AaBbCcDdEeFf 中文字体 123</div>
        <button type="button" class="ft-more" aria-expanded="false">查看 ${f.styles.length} 种文本样式</button>
        <div class="ft-detail">${rows}</div>
      </div>`;
    }).join('');
    if(!fams.length)ftSetState('empty','没有在页面上检测到文字');else ftSetState('');
  }
  function ftGenerate(force){
    const key=location.href;
    if(!force&&ftData&&ftKey===key)return;
    const api=dmApi();
    if(!api||!api.collectFonts){ftData=null;ftEl.list.innerHTML='';ftEl.count.textContent='';ftEl.meta.textContent='';ftSetState('err','字体模块未加载。请在 chrome://extensions 重新加载插件，并刷新本页。');return;}
    if(ftKey===key&&ftPanel.classList.contains('ft-busy'))return;
    ftKey=key;
    const token=++ftToken;
    ftData=null;ftEl.list.innerHTML='';ftEl.count.textContent='';ftEl.meta.textContent='';
    ftSetState('busy','正在扫描页面字体…');
    afterPaint(async()=>{
      if(token!==ftToken||lifecycle.signal.aborted)return;
      try{
        const data=api.collectFontsAsync ? await api.collectFontsAsync(lifecycle.signal) : api.collectFonts();
        if(token!==ftToken||lifecycle.signal.aborted)return;
        ftData=data;
        ftRender(data);
      }catch(err){
        if(token!==ftToken||lifecycle.signal.aborted)return;
        ftData=null;ftSetState('err','扫描失败：'+(err&&err.message||err));
      }
    });
  }
  function ftMarkdown(d){
    const L=['# Fonts used on '+location.hostname,'',`Captured from ${location.href}. ${d.families.length} font families.`,''];
    for(const f of d.families){
      L.push('## '+f.name,'',
        '- CSS stack: `'+f.css+'`',
        '- Type: '+(f.generic||'unspecified')+(f.web?', web font':', system font')+(f.missing?' (declared but not loaded here)':''),
        '- Weights: '+f.weights.join(', '),
        '- Share of page text: '+f.share+'%',
        '- Text styles:');
      for(const s of f.styles)L.push(`  - ${s.size}px / ${s.weight}${s.italic?' italic':''} / line-height ${s.lh?s.lh+'px':'normal'} / letter-spacing ${Number(s.ls)!==0?s.ls+'px':'normal'} / color ${s.color||'unknown'} (${ftPct(s.chars,f.chars)}%)`);
      L.push('');
    }
    return L.join('\n');
  }
  ftPanel.addEventListener('click',async ev=>{
    const t=ev.target.closest('.ft-more,.ft-dismiss,.ft-regen,.ft-style-head,[data-act],[data-style-act]');
    if(!t)return;
    if(t.classList.contains('ft-regen')){ftGenerate(true);return;}
    if(t.classList.contains('ft-dismiss')){ftEl.hint.hidden=true;try{chrome.storage.local.set({[FT_HINT_KEY]:true});}catch{}return;}
    if(t.classList.contains('ft-more')){const c=t.closest('.ft-card');const o=c.classList.toggle('open');t.setAttribute('aria-expanded',String(o));t.textContent=o?'收起详情':`查看 ${ftData.families[Number(c.dataset.i)].styles.length} 种文本样式`;return;}
    if(t.dataset.styleAct==='info'||t.classList.contains('ft-style-head')){
      const row=t.closest('.ft-style'),open=row.classList.toggle('open');
      row.querySelectorAll('[data-style-act="info"]').forEach(button=>{button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'收起样式详情':'展开样式详情');});return;
    }
    if(t.dataset.styleAct==='copy'){
      if(!ftData)return;
      const card=t.closest('.ft-card'),family=ftData.families[Number(card.dataset.i)],style=family.styles[Number(t.closest('.ft-style').dataset.style)];
      const css=`font-family: ${family.css};\nfont-size: ${style.size}px;\nfont-weight: ${style.weight};\nfont-style: ${style.italic?'italic':'normal'};\nline-height: ${style.lh?style.lh+'px':'normal'};\nletter-spacing: ${Number(style.ls)!==0?style.ls+'px':'normal'};\ncolor: ${style.color||'inherit'};`;
      const ok=await dmCopy(css);
      if(ok)flashCopied(t);else flashFailed(t);
      return;
    }
    if(!ftData)return;
    if(t.dataset.act==='download')dmDownload(ftMarkdown(ftData),'FONTS.md');
    else if(t.dataset.act==='copy'){
      const ok=await dmCopy(ftMarkdown(ftData));
      if(ok)flashCopied(t,{icon:true});else flashFailed(t);
      t.title=ok?'已复制':'复制失败，请手动选中';
      setTimeout(()=>{t.title='复制字体清单';},1400);
    }
  });
  for(const n of ['keydown','keyup','keypress'])ftPanel.addEventListener(n,ev=>ev.stopPropagation());
  function showFonts(){
    if(captureBusy)return;
    assetBrowser.close();setSettingsOpen(false);root.classList.remove('compact');root.dataset.view='fonts';syncNavigation();ftGenerate(false);
  }
  fontBtn.addEventListener('click',showFonts);

  // Hover sampling: only while the Fonts tab is open. Reads computed style, never writes to the page.
  let ftHoverOn=false,ftRaf=0,ftEv=null,ftLastEl=null;
  function ftHide(){ftTip.classList.remove('on');ftHl.classList.remove('on');ftLastEl=null;}
  function ftSync(){
    const on=root.dataset.view==='fonts';
    if(on!==ftHoverOn){ftHoverOn=on;if(!on)ftHide();}
  }
  const ftHasText=n=>{for(const c of n.childNodes)if(c.nodeType===3&&c.nodeValue.trim())return true;return false;};
  function ftTarget(e){
    const el=e.target;
    if(!(el instanceof Element)||el===toolbarShell||root.contains(el)||el instanceof SVGElement)return null;
    if(ftHasText(el)||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName))return el;
    try{
      const r=document.caretRangeFromPoint&&document.caretRangeFromPoint(e.clientX,e.clientY);
      if(r&&r.startContainer.nodeType===3&&r.startContainer.nodeValue.trim()){
        // the caret snaps to the nearest text, so accept it only when the pointer is really over the glyphs
        const rg=document.createRange();rg.selectNodeContents(r.startContainer);
        for(const q of rg.getClientRects())if(e.clientX>=q.left-1&&e.clientX<=q.right+1&&e.clientY>=q.top-1&&e.clientY<=q.bottom+1)return r.startContainer.parentElement;
      }
    }catch{}
    return null;
  }
  function ftShow(e){
    const api=dmApi();
    const el=ftTarget(e);
    if(!el||!api||!api.fontAt){ftHide();return;}
    if(el!==ftLastEl){
      ftLastEl=el;
      let f;try{f=api.fontAt(el);}catch{ftHide();return;}
      const sw=f.color?`<u style="background:${ovEsc(f.color)}"></u>${ovEsc(f.color)}${f.alpha<1?' · '+Math.round(f.alpha*100)+'%':''}`:'—';
      ftTip.innerHTML=`<b>${ovEsc(f.name)}</b><div class="g"><i>字号</i><span>${f.size}px</span><i>字重</i><span>${f.weight}${f.italic?' 斜体':''}</span><i>行高</i><span>${f.lh?f.lh+'px':'normal'}</span><i>颜色</i><span>${sw}</span></div>${f.missing?'<div class="w">该字体未加载，显示的是备用字体</div>':''}`;
      const r=el.getBoundingClientRect();
      Object.assign(ftHl.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
      ftHl.classList.add('on');
    }
    ftTip.classList.add('on');
    const w=ftTip.offsetWidth,h=ftTip.offsetHeight;
    let x=e.clientX+14,y=e.clientY+18;
    if(x+w>innerWidth-8)x=e.clientX-w-14;
    if(y+h>innerHeight-8)y=e.clientY-h-14;
    ftTip.style.left=Math.max(8,x)+'px';ftTip.style.top=Math.max(8,y)+'px';
  }
  document.addEventListener('mousemove',e=>{
    if(!ftHoverOn)return;
    ftEv=e;
    if(ftRaf)return;
    ftRaf=requestAnimationFrame(()=>{ftRaf=0;if(ftHoverOn&&ftEv)ftShow(ftEv);});
  },{capture:true,passive:true,signal:lifecycle.signal});
  document.addEventListener('scroll',()=>{if(ftHoverOn)ftHide();},{capture:true,passive:true,signal:lifecycle.signal});
  document.documentElement.addEventListener('mouseleave',()=>{if(ftHoverOn)ftHide();},{signal:lifecycle.signal});
  const colorBtn = installColorPanel({root, after:fontBtn, signal:lifecycle.signal, copy:dmCopy, download:dmDownload,
    open(){if(captureBusy)return false;assetBrowser.close();setSettingsOpen(false);root.classList.remove('compact');root.dataset.view='colors';syncNavigation();return true;}});
  function showOverview(){
    if(captureBusy)return;
    assetBrowser.close();setSettingsOpen(false);root.classList.remove('compact');root.dataset.view='overview';syncNavigation();renderOverview(false);
  }
  overviewBtn.addEventListener('click',showOverview);
  let frameInspector=null;
  const inspector=installElementInspector({root,nav,home,signal:lifecycle.signal,copy:dmCopy,ic,
    open(){if(captureBusy)return false;assetBrowser.close();setSettingsOpen(false);root.classList.remove('compact');root.dataset.view='inspect';syncNavigation();return true;}});
  const docking=installToolbarDocking(root,nav,assetBrowser,lifecycle.signal);
  frameInspector=installInspectorFrames({root,inspector,signal:lifecycle.signal,copy:dmCopy,agent:inspectorAgent});
  let homeHeight=0;
  function syncNavigation(){
    ftSync();
    const view=root.dataset.view||'home';
    inspector.sync();
    frameInspector?.sync();
    for(const [button,key] of [[inspector.button,'inspect'],[overviewBtn,'overview'],[home,'home'],[assetBrowser.entry,'assets'],[designBtn,'design'],[fontBtn,'fonts'],[colorBtn,'colors'],[settingsButton,'settings']]){
      if(view===key){if(button.getAttribute('aria-current')!=='page')button.setAttribute('aria-current','page');}else if(button.hasAttribute('aria-current'))button.removeAttribute('aria-current');
      if(button.disabled!==captureBusy)button.disabled=captureBusy;
    }
    if(view==='home'&&!root.classList.contains('compact'))homeHeight=root.getBoundingClientRect().height;
    const height=Math.min(homeHeight||480,window.innerHeight-32);
    if(root.style.getPropertyValue('--feature-height')!==height+'px')root.style.setProperty('--feature-height',height+'px');
    docking.layout();
  }
  function showHome(){
    if(captureBusy)return;
    assetBrowser.close();setSettingsOpen(false);root.dataset.view='home';openSettings();syncNavigation();
  }
  home.addEventListener('click',showHome);
  const openAssets=assetBrowser.entry.onclick;
  assetBrowser.entry.onclick=()=>{
    if(captureBusy)return;
    setSettingsOpen(false);root.classList.remove('compact');root.dataset.view='assets';openAssets();syncNavigation();
  };
  settingsButton.addEventListener('click',event=>{
    event.stopImmediatePropagation();if(captureBusy)return;
    assetBrowser.close();root.classList.remove('compact');setSettingsOpen(true);syncNavigation();
  },{capture:true,signal:lifecycle.signal});
  let navigationFrame=0;const queueNavigation=()=>{if(!navigationFrame)navigationFrame=requestAnimationFrame(()=>{navigationFrame=0;if(!lifecycle.signal.aborted)syncNavigation();});};
  const sizeObserver=new ResizeObserver(queueNavigation);sizeObserver.observe(root);
  const navObserver=new MutationObserver(queueNavigation);
  navObserver.observe(root,{attributes:true,attributeFilter:['data-view','class','data-capturing']});
  window.addEventListener('resize',queueNavigation,{signal:lifecycle.signal});
  root.addEventListener('assets-closed',()=>{if(root.dataset.view==='assets'){root.dataset.view='home';syncNavigation();}},{signal:lifecycle.signal});
  lifecycle.signal.addEventListener('abort',()=>{cancelAnimationFrame(navigationFrame);navObserver.disconnect();sizeObserver.disconnect();},{once:true});
  syncNavigation();
  syncModeUI();
  updateWidthUI();
  if (!inspectorAgent && window.__w2fCaptureGlass) {
    glassCapture = installGlassCaptureButton(captureButton, async () => {
      if (!assetBrowser.host.hidden) assetBrowser.close();
      if (!await startCapture("page", {inlineStatus: true})) throw new Error("采集未完成");
    }, lifecycle.signal);
    updateWidthUI();
  }

  function installGlassCaptureButton(fallback, onAction, signal) {
    const {createElement, createRoot, flushSync, GlassActionButton, css} = window.__w2fCaptureGlass;
    const host = document.createElement("span");
    host.dataset.figmaCaptureIgnore = "1";
    host.dataset.w2fGlassCapture = "";
    host.style.cssText = "display:block;min-width:0;height:36px";
    const fallbackDisplay = fallback.style.display;
    let reactRoot, disposed = false;
    let currentLabel, currentDisabled, resetKey = 0;

    function dispose() {
      if (disposed) return;
      disposed = true;
      const restoreFocus = host.matches(":focus-within");
      try {
        reactRoot?.unmount();
      } finally {
        host.remove();
        fallback.style.display = fallbackDisplay;
        if (restoreFocus && !signal.aborted) fallback.focus({preventScroll: true});
      }
    }

    function keepIndicatorInsideButton(button) {
      // GlassLayer uses this marker to draw a second shape around the status icon.
      const indicator = button?.querySelector(":scope > [data-glass-drop]");
      if (!indicator) return;
      indicator.classList.add("w2f-action-indicator");
      indicator.removeAttribute("data-glass-drop");
    }

    function update(label, disabled) {
      if (disposed || (label === currentLabel && disabled === currentDisabled)) return;
      currentLabel = label;
      currentDisabled = disabled;
      reactRoot.render(createElement(GlassActionButton, {
        className: "w2f-glass-action",
        ref: keepIndicatorInsideButton, resetKey,
        icon: createElement("svg", {
          viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2,
          strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
        }, captureIcons["app-window"].map(d => createElement("path", {key: d, d}))),
        material: "tinted",
        size: "sm",
        disabled,
        pendingLabel: "采集中…",
        successLabel: "已复制",
        errorLabel: "重试采集",
        resetAfter: 950,
        onAction,
        "aria-label": label,
      }, label));
    }

    try {
      const shadow = host.attachShadow({mode: "open"});
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css + `
        :host { font: inherit; }
        .w2f-glass-action {
          box-sizing: border-box;
          position: relative;
          isolation: isolate;
          width: 100%;
          height: 36px;
          padding-block: 0;
          border: 1px solid #484a51;
          background-color: #25262b;
          color: #fff;
          font: 600 13px/1.4 system-ui, sans-serif;
          text-align: left;
          box-shadow: inset 0 1px 0 #fff3, 0 2px 6px #1113;
          gap: 6px;
          justify-content: center;
          padding-inline: 6px !important;
        }
        .w2f-glass-action > .shrink-0 { display: none; }
        .w2f-glass-action[data-state="success"] { color: #fff; opacity: 1; }
        .w2f-glass-action[data-state="success"] > canvas { filter: brightness(.57); }
        .w2f-glass-action [data-glass-letter] { animation: none !important; filter: none !important; }
        .w2f-glass-action:hover:not(:disabled) { background-color: #34363e; }
        .w2f-glass-action[data-glass-ready] { background-color: transparent !important; }
        .w2f-glass-action:focus-visible { outline: 2px solid #297afa; outline-offset: 2px; }
        .w2f-glass-action > .w2f-action-indicator {
          position: static !important;
          order: -1;
          flex: none;
          translate: none !important;
          width: 16px !important; height: 16px !important;
          display: grid; place-items: center;
        }
        .w2f-glass-action > .w2f-action-indicator svg { width:16px; height:16px; }
        .w2f-glass-action > [data-glass-fallback] { display: none; }
      `);
      shadow.adoptedStyleSheets = [sheet];
      fallback.before(host);
      reactRoot = createRoot(shadow, {onUncaughtError(error) {
        console.warn("Capture glass unavailable:", error);
        queueMicrotask(dispose);
      }});
      flushSync(() => update(captureButtonLabel.textContent, fallback.disabled));
      const button = shadow.querySelector("button");
      if (!button) { dispose(); return null; }
      const hadFocus = uiActiveElement() === fallback;
      fallback.style.display = "none";
      if (hadFocus) button.focus({preventScroll: true});
      signal.addEventListener("abort", dispose, {once: true});
      return {update, reset() {
        resetKey++;
        currentDisabled = undefined;
        flushSync(() => update(currentLabel, false));
      }};
    } catch (error) {
      console.warn("Capture glass unavailable:", error);
      dispose();
      return null;
    }
  }

// Independently implemented page asset browser; no competitor runtime is used.
function installPageAssets(root, signal, isBusy, closeToolbar) {
  const icon = ic('image');
  const entry = document.createElement('button');
  entry.type = 'button'; entry.className = 'assets-entry'; entry.style.cssText='width:38px;height:38px;border:0;border-radius:6px;background:transparent;color:#646464;display:grid;place-items:center;padding:0;cursor:pointer'; entry.setAttribute('aria-label','页面素材'); entry.title = '查看并下载页面中的 SVG 和图片'; entry.innerHTML = icon;
  root.querySelector('.settings-wrap').before(entry);
  root.querySelector('.scope-actions').style.gridTemplateColumns = 'minmax(0,1fr) minmax(0,1fr) 38px 38px';
  const host = document.createElement('div'); host.id = '__figma_page_assets__'; host.hidden = true;
  host.style.cssText = 'all:initial;font:13px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#262626;display:none;position:fixed;inset:16px 12px auto auto;width:min(336px,calc(100vw - 80px));height:min(calc(var(--feature-height,358px) + 200px),calc(100vh - 32px));z-index:2147483647;';
  root.append(host);
  const ui = host.attachShadow({mode:'open'});
  ui.innerHTML = `<style>
    ${loadingStyles}
    :host{font:13px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:#262626}*{box-sizing:border-box}button{font:inherit;cursor:pointer}button:disabled{opacity:.45;cursor:default}button:focus-visible{outline:2px solid #0090ff;outline-offset:2px}
    .panel{position:relative;height:100%;background:var(--glass-fill);-webkit-backdrop-filter:blur(var(--glass-blur)) saturate(var(--glass-sat));backdrop-filter:blur(var(--glass-blur)) saturate(var(--glass-sat));border:1px solid var(--glass-stroke);border-radius:14px;box-shadow:0 0 0 1px rgba(16,16,16,.07),0 26px 60px -26px rgba(16,16,16,.42);display:flex;flex-direction:column;overflow:hidden}
    header{flex-shrink:0;padding:14px 16px 10px;display:flex;align-items:center;gap:8px}h2{margin:0;font-size:15px;font-weight:600;flex:1}.icon{width:30px;height:30px;border:0;background:transparent;border-radius:6px;color:#646464;display:grid;place-items:center}.icon:hover{background:#f0f0f0}
    .tools{flex-shrink:0;display:flex;gap:8px;align-items:center;padding:0 16px 12px;border-bottom:1px solid #ececec}.tabs{display:flex;background:#f0f0f0;padding:3px;border-radius:7px;gap:2px;flex:1}.tabs button{border:0;border-radius:5px;background:transparent;color:#646464;padding:5px 9px;white-space:nowrap}.tabs button[aria-selected=true]{background:white;color:#202020;box-shadow:0 1px 3px #0001}
    .download{border:1px solid #e8e8e8;border-radius:6px;background:#fff;padding:7px 10px;white-space:nowrap}.download:hover{background:#f9f9f9}.status{flex-shrink:0;padding:9px 16px;color:#646464;font-size:12px;min-height:36px}.grid{padding:0 16px 16px;overflow:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:max-content;gap:10px;align-content:start;flex:1;min-height:0}.card{min-width:0;min-height:184px;border:1px solid var(--border);border-radius:9px;overflow:hidden;background:var(--glass-fill-soft)}.preview{width:100%;height:126px;border:0;border-bottom:1px solid #ececec;background-color:#f9f9f9;background-image:conic-gradient(#eceef1 25%,transparent 0 50%,#eceef1 0 75%,transparent 0);background-size:16px 16px;display:grid;place-items:center;position:relative;padding:14px}.preview img,.preview canvas{max-width:100%;max-height:98px;object-fit:contain}.fallback{font-size:12px;color:#646464}.format{position:absolute;bottom:6px;left:6px;font-size:10px;background:#27272acc;color:#fff;padding:1px 5px;border-radius:3px}.meta{padding:9px}.name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#3d3d3d}.detail{display:flex;align-items:center;gap:4px;color:#646464;font-size:11px;margin-top:4px}.detail span{flex:1}.save{background:none;border:0;padding:2px;color:#0090ff;font-size:11px}.empty{grid-column:1/-1;text-align:center;padding:60px 10px;color:#646464}.more{grid-column:1/-1;display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;width:100%!important;min-width:0!important}.close svg,.rescan svg{width:16px;height:16px}@media(max-width:420px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.tabs button{padding:5px}.download{padding:7px}.preview{height:110px}}

    .tabs button{padding:5px}.tools{gap:6px}.download{padding:7px 6px;font-size:12px}
    .actions{position:absolute;top:6px;right:6px;display:flex;gap:4px;opacity:0;pointer-events:none;transition:opacity .12s}.card:hover .actions,.card:focus-within .actions{opacity:1;pointer-events:auto}
    .actions button{width:28px;height:28px;display:grid;place-items:center;border:1px solid #e8e8e8;border-radius:6px;background:#fff;color:#3d3d3d;padding:5px;box-shadow:0 1px 4px #0001}.actions button:hover{background:#f0f0f0}.actions svg{width:15px;height:15px}
    .art{display:grid;place-items:center;width:100%;height:100%;overflow:hidden;pointer-events:none}.art>svg{width:64px!important;height:64px!important;max-width:100%;max-height:98px;display:block!important;visibility:visible!important}.preview:has(.art){background-color:#d9d9d9;background-image:conic-gradient(#e8e8e8 25%,transparent 0 50%,#e8e8e8 0 75%,transparent 0)}
    @media(hover:none){.actions{opacity:1;pointer-events:auto}}

    header{height:56px;padding:12px 16px;gap:8px}header .icon{width:32px;height:32px}header h2{line-height:24px}
    .grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:0 12px 12px}.card{min-height:132px;border-radius:7px}.preview{height:82px;padding:8px}.preview img,.preview canvas{max-height:65px}.art>svg{width:44px!important;height:44px!important;max-height:65px}.meta{padding:6px}.name{font-size:11px}.detail{font-size:10px;line-height:15px;gap:0;margin-top:2px}.format{font-size:9px;bottom:4px;left:4px;padding:0 3px}
    .actions{top:50%;left:50%;right:auto;transform:translate(-50%,-50%);gap:4px}.actions button{width:28px;height:28px;background:#fffefc;box-shadow:0 2px 8px #0003}.card:has(.action-success) .actions{opacity:1;pointer-events:auto}
    .tabs{flex:1;min-width:0}.tabs button{flex:1;min-width:0;padding:5px 9px;font-size:12px}.tools{justify-content:space-between;padding:0 12px 12px;gap:6px}.download{flex-shrink:0;font-size:11px;padding:7px 5px}.tools>.download{width:72px;min-width:72px;max-width:72px;flex:0 0 72px;text-align:center}.status{padding:8px 12px;font-size:11px}
    .action-success{color:#218358!important;background:#f0f8f4!important;border-color:#bfe4d1!important}.action-success svg{animation:success-pop .24s ease-out}.action-success path{stroke-dasharray:28;stroke-dashoffset:0;animation:success-draw .3s ease-out}
    @keyframes success-pop{from{transform:scale(.6)}to{transform:scale(1)}}@keyframes success-draw{from{stroke-dashoffset:28}to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){.action-success svg,.action-success path{animation:none}}

    .status[hidden]{display:none}.grid{padding-top:10px}
    .grid::-webkit-scrollbar{width:8px;height:8px}.grid::-webkit-scrollbar-track{background:transparent}.grid::-webkit-scrollbar-thumb{background:#d9d9d9;border:2px solid transparent;background-clip:content-box;border-radius:999px}.grid::-webkit-scrollbar-thumb:hover{background:#8d8d8d;background-clip:content-box}.grid::-webkit-scrollbar-button{display:none;width:0;height:0}
    /* 提示气泡：浮在面板内容之上，不再占用布局高度 */
    .status.status-inline{position:absolute;left:12px;bottom:10px;z-index:5;width:max-content;max-width:calc(100% - 24px);padding:0;min-height:0;pointer-events:none;color:inherit}
    .status.status-inline[hidden]{display:none}
    .toast{pointer-events:auto;position:relative;display:flex;align-items:center;gap:6px;width:max-content;max-width:min(100%,248px);box-sizing:border-box;padding:5px 8px;border-radius:8px;border:1px solid var(--glass-stroke-float);background:var(--glass-fill-float);-webkit-backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));color:#3d3d3d;box-shadow:0 2px 8px #0f172a1f;font-size:11.5px;line-height:16px;animation:toast-in .14s ease-out}
    .toast:has(.toast-detail),.toast:has(.toast-actions){align-items:flex-start}
    .toast::after{content:"";position:absolute;left:var(--arrow-x,24px);bottom:-4px;width:6px;height:6px;background:#fff;border-right:1px solid #e8e8e8;border-bottom:1px solid #e8e8e8;transform:rotate(45deg)}
    .toast.no-arrow::after{display:none}
    .toast.arrow-up::after{top:-4px;bottom:auto;transform:rotate(225deg)}
    .toast-icon{flex:none;width:14px;height:14px;color:var(--tc,#646464)}
    .toast:has(.toast-detail) .toast-icon,.toast:has(.toast-actions) .toast-icon{margin-top:1px}
    .toast-icon svg{display:block;width:14px;height:14px}
    .toast-body{min-width:0;flex:1}
    .toast-title{font-weight:500;color:#262626;overflow-wrap:anywhere}
    .toast-detail{color:#646464;font-size:11px;margin-top:1px;overflow-wrap:anywhere}
    .toast-actions{display:flex;gap:4px;margin-top:4px}
    .toast-actions button{border:1px solid #e8e8e8;background:#fff;color:#3d3d3d;border-radius:5px;padding:0 7px;font-size:11px;line-height:18px;height:20px}
    .toast-actions button:hover{background:#f0f0f0}.toast-actions button.primary{background:#262626;color:#fff;border-color:#262626}.toast-actions button.primary:hover{background:#3d3d3d}
    .toast-close{flex:none;border:0;background:transparent;color:#8d8d8d;width:16px;height:16px;border-radius:4px;padding:0;display:grid;place-items:center;margin:0 -2px 0 0}.toast-close:hover{background:#0000000f;color:#4f4f4f}.toast-close svg{width:10px;height:10px}
    .toast[data-tone=info]{--tc:#0090ff}
    .toast[data-tone=success]{--tc:#218358}
    .toast[data-tone=warn]{--tc:#cc4e00}
    .toast[data-tone=error]{--tc:#d13415}
    .toast[data-tone=muted]{--tc:#8d8d8d}
    .toast[data-tone=working] .toast-icon svg{animation:toast-spin .8s linear infinite}
    @keyframes toast-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
    @keyframes toast-spin{to{transform:rotate(360deg)}}
    @media(prefers-reduced-motion:reduce){.toast,.toast[data-tone=working] .toast-icon svg{animation:none}}
    
    header{height:45px;padding:6px 12px;border-bottom:1px solid #e5e7eb;background:#f9f9f9;gap:6px}
    header .title{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px;font-weight:600;flex:1;line-height:20px;color:var(--fg)}
    header .title-logo{width:24px;height:24px;flex:0 0 24px;display:block;object-fit:contain}
    header .close{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;background:transparent;cursor:pointer;color:#646464;border-radius:6px}header .close:hover{background:#f0f0f0}header .close svg{width:16px;height:16px}
    .sr-only{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important}
    .tools{padding-top:12px}

    .tool-actions{display:flex;align-items:center;gap:4px;flex:none}
    .tool-actions>.download,.tool-actions>.rescan{box-sizing:border-box;width:32px;min-width:32px;max-width:32px;height:32px;min-height:32px;max-height:32px;aspect-ratio:1/1;flex:0 0 32px;display:grid;place-items:center;padding:0;border:1px solid #e8e8e8;border-radius:6px;background:#fff;color:#646464}
    .tool-actions>button:hover{background:#f0f0f0;color:#202020}.tool-actions>button svg{display:block;width:16px;height:16px}
  </style><style>
    :host{--fg:#202020;--fg-2:#3d3d3d;--muted:rgba(16,16,16,.055);--muted-fg:#575757;--faint:#6f6f6f;--border:rgba(16,16,16,.09);--border-2:rgba(16,16,16,.16);--glass-blur:28px;--glass-sat:25%;--glass-fill:rgba(255,255,255,.95);--glass-blur-float:20px;--glass-sat-float:30%;--glass-fill-float:rgba(255,255,255,.97);--glass-fill-soft:rgba(255,255,255,.55);--glass-fill-control:rgba(255,255,255,.62);--glass-stroke:rgba(255,255,255,.70);--glass-stroke-float:rgba(255,255,255,.72);--glass-rim:inset 0 1px 0 rgba(255,255,255,.94),inset 0 0 0 1px rgba(255,255,255,.44),inset 0 -1px 0 rgba(255,255,255,.5);--primary:#0a0a0a;--primary-fg:#fff;--accent:#0090ff;--shadow-sm:0 1px 2px rgba(0,0,0,.06);--shadow-md:0 0 0 1px rgba(0,0,0,.04),0 16px 40px -16px rgba(0,0,0,.22);--ring:0 0 0 2px #fff,0 0 0 4px rgba(0,144,255,.55);font:13px/20px "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;color:var(--fg)}
    /* v1.9.128 素材面板现在独自承担整层玻璃，投影与内高光必须和主壳层逐项对齐（此前是一套浅投影、无内高光） */
    .panel{border-radius:12px;box-shadow:0 0 0 1px rgba(16,16,16,.07),0 2px 6px -2px rgba(16,16,16,.14),0 26px 60px -26px rgba(16,16,16,.42),var(--glass-rim)}
    /* the assets header is the same bar as every other tab: 48px, 0 10 0 14, hairline, no paint */
    header{height:48px!important;padding:0 10px 0 14px!important;border-bottom:1px solid rgba(16,16,16,.07)!important;background:transparent!important;gap:8px!important}
    header .title{display:flex;align-items:center;gap:6px;min-width:0;flex:1;font:600 13px/20px "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:-.011em;color:var(--fg)}
    header h2{font-size:13px!important;font-weight:600!important;line-height:20px!important;letter-spacing:-.01em}
    header .icon,.header .icon{width:28px!important;height:28px!important;border-radius:6px!important;color:var(--muted-fg)!important}
    header .icon:hover{background:var(--muted)!important;color:var(--fg)!important}
    header .icon svg{width:16px!important;height:16px!important;stroke-width:2}
    .tools{padding:12px 12px 10px!important;gap:8px!important;border-bottom:1px solid var(--border)!important}
    .tabs{gap:2px!important;padding:2px!important;border-radius:8px!important;background:var(--muted)!important}
    .tabs button{height:26px!important;padding:0 8px!important;border-radius:6px!important;font:500 12px/18px "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif!important;color:var(--muted-fg)!important}
    .tabs button[aria-selected=true]{background:var(--glass-fill-control)!important;color:var(--fg)!important;box-shadow:var(--shadow-sm)!important}
    .tool-actions{gap:6px!important}
    .tool-actions>.download,.tool-actions>.rescan{width:28px!important;min-width:28px!important;max-width:28px!important;height:28px!important;min-height:28px!important;max-height:28px!important;flex:0 0 28px!important;border:0!important;border-radius:6px!important;background:transparent!important;color:var(--muted-fg)!important}
    .tool-actions>button:hover{background:var(--muted)!important;color:var(--fg)!important}
    .tool-actions>button svg{width:16px!important;height:16px!important}
    .download{height:28px!important;border-radius:6px!important;border-color:var(--border)!important;font-size:12px!important;color:var(--fg)!important;background:var(--glass-fill-control)!important}
    .download:hover{background:var(--muted)!important}
    .grid{padding:10px 12px 12px!important;gap:8px!important}
    .card{border-radius:8px!important;border-color:var(--border)!important;transition:border-color .15s ease,box-shadow .15s ease}
    .card:hover{border-color:var(--border-2)!important}
    .grid .more{grid-column:1/-1;justify-self:center;min-width:156px;padding-inline:14px}
    .meta{padding:8px!important}
    .name{font-size:12px!important;line-height:18px!important;color:var(--fg)!important}
    .detail{font-size:12px!important;line-height:18px!important;color:var(--muted-fg)!important;margin-top:2px!important}
    .format{border-radius:4px!important;font-size:11px!important;padding:0 5px!important;background:rgba(0,0,0,.78)!important}
    .actions{gap:4px!important}
    .actions button{width:26px!important;height:26px!important;border-radius:6px!important;padding:0!important;border-color:var(--border)!important}
    .actions button svg{width:14px!important;height:14px!important}
    .status{font-size:12px!important;line-height:18px!important;color:var(--muted-fg)!important}
    .status{padding:8px 12px!important}
    .toast{padding:6px 9px!important;border-radius:8px!important;font-size:12px!important;line-height:17px!important;box-shadow:0 4px 12px -4px rgba(0,0,0,.16)!important;border-color:var(--border)!important}
    .toast-title{font-weight:500!important;color:var(--fg)!important}
    .toast-detail{font-size:11px!important;line-height:16px!important;color:var(--muted-fg)!important}
    .toast-actions button{height:22px!important;border-radius:6px!important;font-size:11px!important;padding:0 8px!important;border-color:var(--border)!important}
    .toast-close{width:18px!important;height:18px!important;border-radius:4px!important;color:var(--faint)!important}
    .toast-close svg{width:12px!important;height:12px!important}
    .empty{font-size:12px!important;line-height:18px!important;color:var(--muted-fg)!important;padding:48px 10px!important}
    button:focus-visible{outline:none!important;box-shadow:var(--ring)!important}
  </style><section class="panel" role="dialog" aria-modal="false" aria-labelledby="title"><header><h2 id="title" tabindex="-1">页面素材</h2><button class="icon rescan" title="重新扫描" aria-label="重新扫描"><svg aria-hidden="true" class="lucide lucide-refresh-cw" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" > <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" /> <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /> <path d="M8 16H3v5" /> </svg></button><button class="icon close" aria-label="关闭插件" title="关闭"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="tools"><div class="tabs" role="tablist" aria-label="素材类型"><button role="tab" data-kind="all" aria-selected="true">全部 0</button><button role="tab" data-kind="svg" aria-selected="false">SVG 0</button><button role="tab" data-kind="image" aria-selected="false">图片 0</button></div><button class="download" disabled>下载全部</button></div><div class="status status-inline" role="status" aria-live="polite" hidden></div><div class="grid"></div></section>`;
  const assetHeader=ui.querySelector('header');
  const assetTitle=assetHeader.querySelector('h2');assetTitle.className='sr-only';
  const brand=root.querySelector('.bar .title').cloneNode(true);assetTitle.after(brand);
  const assetClose=assetHeader.querySelector('.close');assetClose.replaceChildren(...[...root.querySelector('.bar .close').cloneNode(true).childNodes]);
  const toolActions=document.createElement('div');toolActions.className='tool-actions';
  toolActions.append(assetHeader.querySelector('.rescan'),ui.querySelector('.tools>.download'));ui.querySelector('.tools').append(toolActions);
  const downloadIcon=ic('download');
  const $ = s => ui.querySelector(s);
  let assets=[], kind='all', generation=0, scanning=false, downloading=false, shown=90;
  const prefetchWaiting=[];let prefetchRunning=0;
  const cardVisibility=new WeakMap();
  const cardObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)cardVisibility.get(entry.target)?.(entry.isIntersecting);},{threshold:0.3}):null;
  signal.addEventListener('abort',()=>cardObserver?.disconnect(),{once:true});
  const urls = new Set();
  const objURL = blob => {const u=URL.createObjectURL(blob);urls.add(u);return u;};
  let toastTimer=null,toastSeq=0;
  const TOAST_ICONS={
    info:ic('info'), success:ic('circle-check'), warn:ic('triangle-alert'),
    error:ic('circle-x'), muted:ic('minus'), working:ic('loader-circle'),
  };
  const toastHost=()=>$('.status');
  function hideToast(){clearTimeout(toastTimer);toastTimer=null;toastSeq++;const s=toastHost();s.replaceChildren();s.hidden=true;}
  // tone: info | success | warn | error | muted | working；ttl=0 表示不自动消失
  function toast({tone='info',title='',detail='',ttl,actions=[],arrow=true,anchor=null}={}){
    const s=toastHost();clearTimeout(toastTimer);const seq=++toastSeq;
    s.className='status status-inline';s.setAttribute('role',tone==='error'||tone==='warn'?'alert':'status');
    s.style.top='';s.style.bottom='';
    const box=document.createElement('div');box.className='toast'+(arrow?'':' no-arrow');box.dataset.tone=tone;
    const icon=document.createElement('span');icon.className='toast-icon';icon.innerHTML=TOAST_ICONS[tone]||TOAST_ICONS.info;
    const body=document.createElement('div');body.className='toast-body';
    const t=document.createElement('div');t.className='toast-title';t.textContent=title;body.append(t);
    if(detail){const d=document.createElement('div');d.className='toast-detail';d.textContent=detail;body.append(d);}
    if(actions.length){
      const row=document.createElement('div');row.className='toast-actions';
      for(const act of actions){const b=document.createElement('button');b.type='button';b.textContent=act.label;if(act.primary)b.className='primary';b.onclick=()=>{try{act.run();}finally{if(!act.keep)hideToast();}};row.append(b);}
      body.append(row);
    }
    box.append(icon,body);
    if(tone!=='working'){
      const x=document.createElement('button');x.type='button';x.className='toast-close';x.setAttribute('aria-label','关闭提示');x.innerHTML=ic('x',{sm:true});x.onclick=hideToast;box.append(x);
    }
    s.replaceChildren(box);s.hidden=false;
    // 水平方向按气泡自身宽度定位；有锚点（被点击的卡片）时贴着卡片，箭头对准卡片中心
    const panel=ui.querySelector('.panel'),pr=panel.getBoundingClientRect(),w=s.offsetWidth,h=s.offsetHeight;
    const clampLeft=v=>Math.max(12,Math.min(pr.width-12-w,Math.round(v)));
    s.style.left=clampLeft((pr.width-w)/2)+'px';
    if(anchor?.isConnected){
      const ar=anchor.getBoundingClientRect();
      const headerBottom=(ui.querySelector('.tools')?.getBoundingClientRect().bottom||pr.top)-pr.top;
      const inHeader=ar.bottom-pr.top<=headerBottom+1; // 锚点是工具栏里的按钮：气泡放在它下方
      let top=ar.bottom-pr.top+6,up=false;
      if(!inHeader&&top+h>pr.height-8){top=ar.top-pr.top-h-6;up=true;}
      top=Math.max(inHeader?0:headerBottom+4,Math.min(top,pr.height-8-h));
      const cx=ar.left+ar.width/2-pr.left,left=clampLeft(cx-w/2);
      s.style.bottom='auto';s.style.top=Math.round(top)+'px';s.style.left=left+'px';
      box.style.setProperty('--arrow-x',Math.max(10,Math.min(w-16,Math.round(cx-left-3)))+'px');
      box.classList.toggle('arrow-up',!up);box.classList.toggle('no-arrow',!arrow);
    }else box.classList.add('no-arrow');
    const life=ttl??({success:1800,info:2600,muted:3200,warn:7000,error:9000,working:0})[tone];
    if(life>0)toastTimer=setTimeout(()=>{if(seq===toastSeq)hideToast();},life);
    return seq;
  }
  // 复制/下载失败：把底层错误归成类别，给出原因和可执行建议
  function classifyError(error,{kind='image',action='复制'}={}){
    const raw=String(error?.message||error||'').trim();
    const what=kind==='svg'?'SVG':'图片';
    const make=(tone,title,detail,extra={})=>({tone,title,detail,raw,...extra});
    if(/not focused/i.test(raw))return make('warn','页面失去焦点','请先点一下页面空白处，并关闭开发者工具后重试',{retry:true});
    if(/NotAllowedError|denied|permission|拒绝了剪贴板/i.test(raw))return make('warn','浏览器拒绝写入剪贴板','请确认浏览器允许该网站使用剪贴板后重试',{retry:true});
    if(/HTTP[_ ]?\(?40[13]\b|HTTP 40[13]/i.test(raw))return make('error','图片服务器拒绝访问','可能需要登录或有防盗链限制，建议改用下载',{download:true});
    if(/HTTP[_ ]?\(?404\b|HTTP 404/i.test(raw))return make('error','图片已失效','服务器返回 404，该图片可能已被删除',{});
    if(/HTTP[_ ]?\(?(?:429|5\d\d)\b|HTTP (?:429|5\d\d)/i.test(raw))return make('warn','图片服务器暂时不可用','请稍后重试',{retry:true});
    if(/超时|timeout|timed out|abort/i.test(raw))return make('warn',`${action}超时`,'网络较慢或图片较大，可重试或直接下载原图',{retry:true,download:true});
    if(/Failed to fetch|NetworkError|Load failed|net::|网络/i.test(raw))return make('error','读取图片失败','连接被中断或被网站策略拦截，可重试，仍失败请改用下载',{retry:true,download:true});
    if(/无法识别图片格式|无法解码|不是可复制/.test(raw))return make('muted','不是可复制的图片','可能是追踪像素、空响应或不支持的格式',{});
    if(/超过 20 ?MB|过大|20MB|较大/.test(raw))return make('warn',`${what}太大`,'超过可复制的大小上限，请下载原图',{download:true});
    if(/仅支持复制网页图片|图片地址无效/.test(raw))return make('muted','暂不支持该图片来源','请改用下载',{download:true});
    return make('error',`${what}${action}失败`,raw||'未知错误',{retry:true,download:kind==='image'});
  }
  function toastForError(info,a,button,{retryFn,downloadFn}={}){
    const actions=[];
    if(info.retry&&retryFn)actions.push({label:'重试',primary:true,run:retryFn});
    if(info.download&&downloadFn)actions.push({label:'下载',run:downloadFn,primary:!actions.length});
    toast({tone:info.tone,title:info.title,detail:info.detail,actions,anchor:button?.closest('.card')});
  }
  const safeName = value => (value || 'asset').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,100);
  function withTimeout(promise, ms, message){
    let timer;
    return Promise.race([
      Promise.resolve(promise),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})
    ]).finally(()=>clearTimeout(timer));
  }
  const abs = (value,base) => {try {if(!value?.trim()||value.trim().startsWith('#'))return null;const u=new URL(value,base);return /^(https?:|blob:)$/.test(u.protocol)||/^data:image\//i.test(u.href)?u.href:null;}catch{return null;}};
  function release(){ for(const u of urls)URL.revokeObjectURL(u);urls.clear(); }
  function close(){if(host.hidden)return;cardObserver?.disconnect();prefetchWaiting.length=0;generation++;scanning=false;hideToast();host.hidden=true;host.style.display='none';entry.setAttribute('aria-expanded','false');root.dispatchEvent(new Event('assets-closed'));clearPreparedClipboard();release();assets=[];$('.grid').replaceChildren();if(entry.isConnected)entry.focus();}
  function cleanSvg(svg) {
    const allowed=new Set('svg g path rect circle ellipse line polyline polygon defs symbol use linearGradient radialGradient stop clipPath mask pattern title desc filter feGaussianBlur feOffset feBlend feColorMatrix feComposite feFlood feMerge feMergeNode'.split(' '));
    for(const bad of [...svg.querySelectorAll('*')])if(bad.namespaceURI!=='http://www.w3.org/2000/svg'||!allowed.has(bad.localName))bad.remove();
    for (const node of [svg,...svg.querySelectorAll('*')]) for(const a of [...node.attributes]) {
      if(/^on/i.test(a.name)|| /^(?:href|xlink:href)$/i.test(a.name)&&!a.value.startsWith('#')||a.name==='style'&&/(?:url\(\s*["']?(?!#)|@import|expression\()/i.test(a.value))node.removeAttribute(a.name);
    }
    svg.removeAttribute('xmlns');svg.setAttributeNS('http://www.w3.org/2000/xmlns/','xmlns','http://www.w3.org/2000/svg');
    return new XMLSerializer().serializeToString(svg);
  }
  function svgAsset(node) {
    const clone=node.cloneNode(true), doc=node.ownerDocument, win=doc.defaultView;
    const styles=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','opacity','color','fill-rule','clip-rule','visibility'];
    const originals=[node,...node.querySelectorAll('*')], copies=[clone,...clone.querySelectorAll('*')];
    for(let i=0;i<originals.length;i++){
      const cs=win.getComputedStyle(originals[i]);
      for(const p of styles){const v=cs.getPropertyValue(p);if(v&&!v.includes('url('))copies[i].style.setProperty(p,v);}
    }
    const seen=new Set();
    function inlineUse(container,depth=0){
      if(depth>8)return;
      for(const use of [...container.querySelectorAll('use')]){
        const ref=use.getAttribute('href')||use.getAttributeNS('http://www.w3.org/1999/xlink','href');
        if(!ref)continue;
        let id;try{const u=new URL(ref,doc.baseURI),base=new URL(doc.URL);if(u.origin!==base.origin||u.pathname!==base.pathname||u.search!==base.search)continue;id=decodeURIComponent(u.hash.slice(1));}catch{continue;}
        const source=doc.getElementById(id)||node.getRootNode().querySelector?.('[id="'+CSS.escape(id)+'"]');
        if(!source||seen.has(id))continue;seen.add(id);
        const replacement=doc.createElementNS('http://www.w3.org/2000/svg',source.localName==='symbol'?'svg':'g');
        for(const a of use.attributes)if(!/href|width|height/i.test(a.name))replacement.setAttribute(a.name,a.value);
        if(source.localName==='symbol'){
          if(source.hasAttribute('viewBox'))replacement.setAttribute('viewBox',source.getAttribute('viewBox'));
          replacement.setAttribute('width',use.getAttribute('width')||'100%');replacement.setAttribute('height',use.getAttribute('height')||'100%');
        }
        for(const child of source.childNodes)replacement.append(child.cloneNode(true));
        inlineUse(replacement,depth+1);use.replaceWith(replacement);seen.delete(id);
      }
    }
    inlineUse(clone);
    // Preserve local gradient/clip definitions referenced outside the visible SVG.
    const ids=new Set();
    for(let pass=0;pass<6;pass++){
      let added=false;
      for(const m of clone.outerHTML.matchAll(/url\(["']?(?:[^)#]*?)#([^)'"\s]+)["']?\)/g)){
        const id=m[1];if(ids.has(id))continue;ids.add(id);
        if([...clone.querySelectorAll('[id]')].some(e=>e.id===id))continue;
        const def=doc.getElementById(id);if(!def)continue;
        let defs=clone.querySelector('defs');if(!defs){defs=doc.createElementNS('http://www.w3.org/2000/svg','defs');clone.prepend(defs);}defs.append(def.cloneNode(true));added=true;
      }
      if(!added)break;
    }
    const r=node.getBoundingClientRect();
    if(!clone.hasAttribute('viewBox'))clone.setAttribute('viewBox',`0 0 ${r.width||24} ${r.height||24}`);
    clone.setAttribute('width',Math.round(r.width)||24);clone.setAttribute('height',Math.round(r.height)||24);
    const text=cleanSvg(clone);
    if(!clone.querySelector('path,rect,circle,ellipse,line,polyline,polygon,use'))throw new Error('SVG 没有可导出的矢量内容');
    return {text,width:Math.round(r.width),height:Math.round(r.height)};
  }
  // Parse candidates without splitting the comma inside a data:image URL.
  function srcsetCandidates(value){
    const result=[];let at=0;
    while(at<value.length){
      while(/[\s,]/.test(value[at]||'')&&at<value.length)at++;
      const start=at,isData=value.slice(at,at+5).toLowerCase()==='data:';
      while(at<value.length&&!/\s/.test(value[at])&&(isData||value[at]!==','))at++;
      let url=value.slice(start,at),descriptor='';
      if(url.endsWith(',')){url=url.replace(/,+$/,'');}
      else {const from=at;while(at<value.length&&value[at]!==',')at++;descriptor=value.slice(from,at).trim();}
      if(value[at]===',')at++;
      if(url){const match=descriptor.match(/^(\d*\.?\d+)(w|x)$/);result.push({url,score:match?Number(match[1])*(match[2]==='x'?1000:1):1});}
    }
    return result;
  }
  function bestImageSource(node){
    const sets=[];
    if(node.parentElement?.localName==='picture'){
      for(const source of node.parentElement.querySelectorAll('source')){
        if(source.media&&!node.ownerDocument.defaultView.matchMedia(source.media).matches)continue;
        const value=source.getAttribute('data-srcset')||source.getAttribute('srcset');
        if(value){sets.push(value);break;}
      }
    }
    if(!sets.length)sets.push(node.getAttribute('data-srcset')||node.getAttribute('srcset')||'');
    const candidates=sets.flatMap(srcsetCandidates).filter(c=>abs(c.url,node.baseURI));
    if(candidates.length)return candidates.reduce((best,c)=>c.score>best.score?c:best).url;
    for(const attr of ['data-src','data-lazy-src','data-original','data-image-src','data-original-src']){
      const value=node.getAttribute(attr);if(abs(value,node.baseURI))return value;
    }
    return node.currentSrc||node.getAttribute('src');
  }
  function svgName(node){
    const lucide=[...node.classList].find(c=>c.startsWith('lucide-'));
    return safeName(node.getAttribute('aria-label')||node.querySelector('title')?.textContent||node.getAttribute('data-icon')||lucide||node.id||'icon')+'.svg';
  }
  async function scan(){
    const token=++generation;clearPreparedClipboard();release();assets=[];shown=90;scanning=true;hideToast();render();
    await yieldUI();
    if(token!==generation||signal.aborted)return;
    let sliceStart=performance.now();
    const found=new Map(), occurrences=new Map(), docs=new Set(), resourceDocs=new Set(), todo=[document];let inaccessible=0, walked=0, limited=false;
    const add=(key,item,node)=>{
      if(!found.has(key)){found.set(key,{...item,count:1});occurrences.set(key,new Set());}
      const a=found.get(key),seen=occurrences.get(key);
      if(node)seen.add(node);
      a.count=Math.max(1,seen.size);
      if(!a.width&&item.width)a.width=item.width;
      if(!a.height&&item.height)a.height=item.height;
    };
    const addUrl=(value,node,{name,width=0,height=0,base=node?.baseURI||document.baseURI}={})=>{
      const url=abs(value,base);if(!url||urls.has(url))return;
      add(url,{kind:/\.svg(?:[?#]|$)|^data:image\/svg/i.test(url)?'svg':'image',url,name:imageName(url,name),format:format(url),width,height},node);
    };
    const ownNode=node=>node===root||root.contains(node)||node.id===ROOT_ID||node.id==='__figma_page_assets__';
    while(todo.length){
      const scope=todo.pop();if(docs.has(scope))continue;docs.add(scope);
      const doc=scope.nodeType===9?scope:scope.ownerDocument,win=doc.defaultView;if(!win)continue;
      // Discover original resources before previews can create new network entries.
      if(!resourceDocs.has(doc)){
        resourceDocs.add(doc);
        let resources=[];try{resources=win.performance.getEntriesByType('resource').slice(-10000);}catch{}
        for(const resource of resources){
          if(resource.initiatorType==='img'||/\.(?:avif|webp|png|jpe?g|gif|apng|bmp|ico|tiff?|svg)(?:[?#]|$)/i.test(resource.name))addUrl(resource.name,null,{base:doc.baseURI});
        }
      }
      const walker=doc.createTreeWalker(scope,NodeFilter.SHOW_ELEMENT,{acceptNode:node=>ownNode(node)||['script','style','template'].includes(node.localName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
      let node;
      while((node=walker.nextNode())){
        if(token!==generation||signal.aborted)return;
        if(++walked>30000){limited=true;break;}
        if(performance.now()-sliceStart>=8){
          await yieldUI();
          if(token!==generation||signal.aborted)return;
          sliceStart=performance.now();
        }
        if(node.shadowRoot)todo.push(node.shadowRoot);
        if(node.localName==='iframe'){try{if(node.contentDocument)todo.push(node.contentDocument);else inaccessible++;}catch{inaccessible++;}}
        // Image discovery is independent of visibility: lazy images and metadata
        // often have no layout box, but are still useful downloadable assets.
        if(node.localName==='img'){
          const source=bestImageSource(node),same=abs(source,node.baseURI)===abs(node.currentSrc,node.baseURI);
          addUrl(source,node,{name:node.alt,width:same?node.naturalWidth:0,height:same?node.naturalHeight:0});
        }else if(node.localName==='image'&&node.namespaceURI==='http://www.w3.org/2000/svg'){
          addUrl(node.getAttribute('href')||node.getAttributeNS('http://www.w3.org/1999/xlink','href'),node);
        }else if(node.localName==='video'){
          addUrl(node.getAttribute('poster'),node,{width:node.videoWidth,height:node.videoHeight});
        }else if(node.localName==='meta'){
          const property=(node.getAttribute('property')||node.getAttribute('name')||'').toLowerCase();
          if(/^(?:og:image(?::(?:url|secure_url))?|twitter:image(?::src)?)$/.test(property))addUrl(node.content,null,{base:node.baseURI});
        }else if(node.localName==='link'){
          const rel=(node.getAttribute('rel')||'').toLowerCase().split(/\s+/);
          if(rel.some(r=>['icon','apple-touch-icon','apple-touch-icon-precomposed','image_src'].includes(r))||rel.includes('preload')&&node.getAttribute('as')==='image'){
            const candidates=srcsetCandidates(node.getAttribute('imagesrcset')||'');
            addUrl(candidates.length?candidates.reduce((best,c)=>c.score>best.score?c:best).url:node.getAttribute('href'),null,{base:node.baseURI});
          }
        }
        const cs=win.getComputedStyle(node),r=node.getBoundingClientRect();
        if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0||(!r.width&&!r.height))continue;
        if(node.localName==='svg'&&!node.closest('defs,symbol')){
          try{const a=svgAsset(node);add('svg:'+a.text,{kind:'svg',format:'SVG',name:svgName(node),...a},node);}catch{}
        }
        for(const pseudo of [null,'::before','::after']){
          const style=pseudo?win.getComputedStyle(node,pseudo):cs;
          if(pseudo&&['none','normal'].includes(style.content))continue;
          for(const value of [style.backgroundImage,style.maskImage,style.webkitMaskImage,style.borderImageSource,style.listStyleImage,style.cursor,style.content])for(const m of (value||'').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/g)){
            addUrl(m[1]||m[2]||m[3],node,{width:Math.round(r.width),height:Math.round(r.height)});
          }
        }
      }
      if(limited)break;
    }
    if(token!==generation)return;
    assets=[...found.values()];scanning=false;render();
    const notes=[];if(inaccessible)notes.push('跨域内嵌页面未包含');if(limited)notes.push('页面较大，仅扫描前 30000 个节点');
    if(notes.length)toast({tone:'info',title:'扫描结果不完整',detail:notes.join('；')+'。',ttl:5000,anchor:$('.rescan')});else hideToast();
  }
  function format(url){if(/^data:image\//i.test(url))return url.slice(11).split(/[;,]/)[0].replace('svg+xml','svg').toUpperCase();try{return new URL(url).pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1].toUpperCase()||'IMG';}catch{return 'IMG';}}
  function imageName(url,alt){if(/^(?:data:|blob:)/i.test(url))return safeName(alt||'image')+'.'+format(url).toLowerCase();try{return safeName(decodeURIComponent(new URL(url).pathname.split('/').pop())||alt||'image');}catch{return safeName(alt||'image');}}
  const filtered=()=>assets.filter(a=>kind==='all'||a.kind===kind);
  function render(){
    const counts={all:assets.length,svg:0,image:0};for(const asset of assets)counts[asset.kind]++;
    for(const b of ui.querySelectorAll('[data-kind]')){const k=b.dataset.kind;b.textContent=`${k==='all'?'全部':k==='svg'?'SVG':'图片'} ${counts[k]}`;b.setAttribute('aria-selected',String(k===kind));b.tabIndex=k===kind?0:-1;}
    $('.download').disabled=scanning||downloading||!filtered().length;$('.rescan').disabled=scanning||downloading;
    const download=$('.download'),downloadLabel=kind==='all'?'下载全部':'下载此分类';
    if (successTimers.has(download)) {
      clearTimeout(successTimers.get(download));
      successTimers.delete(download);
      restoreLabel(download);
      download.classList.remove('action-success');
    }
    if (!download.querySelector('svg')) download.innerHTML=downloadIcon;
    download.title=downloadLabel;
    download.setAttribute('aria-label',downloadLabel);
    const grid=$('.grid');grid.replaceChildren();const list=filtered();
    cardObserver?.disconnect();prefetchWaiting.length=0;
    if(!list.length){const empty=document.createElement('div');empty.className='empty';loadingState(empty,scanning);empty.textContent=scanning?'正在查找 SVG 和图片…':'没有找到此类素材';grid.append(empty);return;}
    appendAssets(grid,list,0);
  }
  function appendAssets(grid,list,start){
    const batch=document.createDocumentFragment();
    for(const a of list.slice(start,shown)){
      const card=document.createElement('article');card.className='card';
      let prefetchTimer=null,prefetchStarted=false;const cardGeneration=generation;
      const schedulePrefetch=delay=>{
        if(prefetchStarted||prefetchTimer||a.kind!=='image'||!/^https?:/i.test(a.url||''))return;
        prefetchTimer=setTimeout(()=>{
          prefetchTimer=null;
          if(prefetchStarted||!card.isConnected||cardGeneration!==generation)return;
          prefetchStarted=true;enqueueClipboardPrefetch(a,cardGeneration);
        },delay);
      };
      card.addEventListener('pointerenter',()=>schedulePrefetch(120));
      card.addEventListener('pointerleave',()=>{if(prefetchTimer){clearTimeout(prefetchTimer);prefetchTimer=null;}});
      // 卡片滚动到可见区域后自动预取，用户点击复制时通常已经准备好
      if(cardObserver){cardVisibility.set(card,visible=>{if(visible)schedulePrefetch(600);else if(prefetchTimer&&!prefetchStarted){clearTimeout(prefetchTimer);prefetchTimer=null;}});cardObserver.observe(card);}
      const preview=document.createElement('div');preview.className='preview';
      const badge=document.createElement('span');badge.className='format';badge.textContent=a.format;preview.append(badge);
      mountPreview(a,preview);
      const actions=document.createElement('div');actions.className='actions';
      for(const [cls,label,path,handler] of [
        ['save','下载','<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',downloadOne],
        ['copy','复制','<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',copyOne]
      ]){const b=document.createElement('button');b.className=cls;b.type='button';b.title=label;b.setAttribute('aria-label',label+' '+a.name);b.disabled=downloading;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w2f-ic" aria-hidden="true">'+path+'</svg>';b.onclick=()=>handler(a,b);actions.append(b);}
      preview.append(actions);
      const meta=document.createElement('div');meta.className='meta';const name=document.createElement('div');name.className='name';name.textContent=a.name;name.title=a.name;
      const detail=document.createElement('div');detail.className='detail';const info=document.createElement('span');info.textContent=`${a.width||'?'} × ${a.height||'?'} · ${a.count} 处`;
      detail.append(info);meta.append(name,detail);card.append(preview,meta);batch.append(card);
    }
    grid.append(batch);
    if(list.length<=shown)return;
    const more=document.createElement('button');
    more.className='download more';
    more.textContent=`加载更多（剩余 ${list.length-shown} 项）`;
    more.onclick=()=>{
      const start=shown, focused=more.matches(':focus-visible');
      more.remove();
      shown+=90;
      appendAssets(grid,list,start);
      if(focused)grid.children[start]?.querySelector('button')?.focus();
    };
    grid.append(more);
  }
  let previewSerial=0;
  function svgNode(text){
    const doc=new DOMParser().parseFromString(text,'image/svg+xml');
    if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg')throw new Error('SVG 格式无效');
    const svg=doc.documentElement;cleanSvg(svg);
    const prefix='w2f-preview-'+(++previewSerial)+'-',ids=new Map();
    for(const n of [svg,...svg.querySelectorAll('[id]')])if(n.id){ids.set(n.id,prefix+n.id);n.id=prefix+n.id;}
    for(const n of [svg,...svg.querySelectorAll('*')])for(const a of [...n.attributes]){
      let value=a.value.replace(/url\(\s*["']?#([^)'"\s]+)["']?\)/g,(m,id)=>ids.has(id)?'url(#'+ids.get(id)+')':m);
      if(/^(href|xlink:href)$/.test(a.name)&&value.startsWith('#')&&ids.has(value.slice(1)))value='#'+ids.get(value.slice(1));
      if(value!==a.value)n.setAttributeNS(a.namespaceURI,a.name,value);
    }
    return document.importNode(svg,true);
  }
  // Inline SVG avoids page img-src restrictions and preserves real vector rendering.
  function mountPreview(a,preview){
    const token=generation;
    const dimensions=(width,height)=>{
      if(token!==generation||!preview.isConnected)return;
      a.width=width;a.height=height;
      const info=preview.closest('.card')?.querySelector('.detail span');
      if(info)info.textContent=`${width} × ${height} · ${a.count} 处`;
    };
    const fail=()=>{if(!preview.isConnected||token!==generation)return;const f=document.createElement('span');f.className='fallback';f.textContent='预览不可用';f.title='可尝试下载原文件';preview.prepend(f);};
    const vector=text=>{const art=document.createElement('div');art.className='art';art.append(svgNode(text));preview.prepend(art);};
    if(a.text){try{vector(a.text);}catch{queueMicrotask(fail);}return;}
    if(a.kind==='svg'){
      loadPreview(()=>bytes(a)).then(b=>{if(token===generation&&preview.isConnected)vector(new TextDecoder().decode(b.data));}).catch(fail);return;
    }
    const img=document.createElement('img');img.loading='lazy';img.referrerPolicy='no-referrer';img.alt=a.name;
    img.onload=()=>dimensions(img.naturalWidth,img.naturalHeight);
    img.onerror=()=>{
      img.remove();loadPreview(()=>bytes(a)).then(async b=>{
        const bitmap=await createImageBitmap(new Blob([b.data],{type:b.type}));
        try{if(token!==generation||!preview.isConnected)return;dimensions(bitmap.width,bitmap.height);const c=document.createElement('canvas'),scale=Math.min(1,256/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);c.setAttribute('role','img');c.setAttribute('aria-label',a.name);preview.prepend(c);}finally{bitmap.close();}
      }).catch(fail);
    };img.src=a.url;preview.prepend(img);
  }
  let previewActive=0;const previewQueue=[];
  const assetByteCache=new Map(),assetBytePending=new Map();let assetByteCacheSize=0;
  const ASSET_BYTE_CACHE_LIMIT=8*1024*1024,ASSET_BYTE_CACHE_ITEM_LIMIT=2*1024*1024;
  const preparedClipboardCache=new Map(),preparedClipboardPending=new Map();let preparedClipboardCacheSize=0;
  const PREPARED_CLIPBOARD_CACHE_LIMIT=12*1024*1024,PREPARED_CLIPBOARD_ITEM_LIMIT=6*1024*1024;
  function clearPreparedClipboard(){preparedClipboardCache.clear();preparedClipboardPending.clear();preparedClipboardCacheSize=0;}
  async function prepareImageClipboard(a,urgent=false){
    const key=a.url,cached=preparedClipboardCache.get(key);
    if(cached){preparedClipboardCache.delete(key);preparedClipboardCache.set(key,cached);return cached.payload;}
    if(preparedClipboardPending.has(key)){if(urgent)void bytes(a,true).catch(()=>{});return preparedClipboardPending.get(key);}
    const token=generation;
    const pending=(async()=>{
      const b=await withTimeout(bytes(a,urgent),COPY_IMAGE_READ_TIMEOUT_MS,'读取图片超时');
      const png=b.type==='image/png'?new Blob([b.data],{type:'image/png'}):await transcodeToPng(new Blob([b.data],{type:b.type}));
      const payload={mimeType:'image/png',blob:png};
      if(token===generation&&png.size<=PREPARED_CLIPBOARD_ITEM_LIMIT){
        while(preparedClipboardCacheSize+png.size>PREPARED_CLIPBOARD_CACHE_LIMIT&&preparedClipboardCache.size){const [oldKey,oldValue]=preparedClipboardCache.entries().next().value;preparedClipboardCache.delete(oldKey);preparedClipboardCacheSize-=oldValue.size;}
        const size=png.size;preparedClipboardCache.set(key,{payload,size});preparedClipboardCacheSize+=size;
      }
      return payload;
    })();
    preparedClipboardPending.set(key,pending);
    try{return await pending;}finally{if(preparedClipboardPending.get(key)===pending)preparedClipboardPending.delete(key);}
  }
  async function prefetchImageClipboard(a){
    // 预热结果缓存在页面侧，点击复制时直接复用，确保写入发生在页面（有焦点）而非 offscreen 文档
    await prepareImageClipboard(a);
  }
  // 预取队列：最多 2 路并行，避免一次性拉取整页图片拖慢网络
  function enqueueClipboardPrefetch(a,gen){
    prefetchWaiting.push({a,gen});pumpClipboardPrefetch();
  }
  function pumpClipboardPrefetch(){
    while(prefetchRunning<2&&prefetchWaiting.length){
      const {a,gen}=prefetchWaiting.shift();
      if(gen!==generation||preparedClipboardCache.has(a.url))continue;
      prefetchRunning++;
      prefetchImageClipboard(a).catch(()=>{}).finally(()=>{prefetchRunning--;pumpClipboardPrefetch();});
    }
  }
  function loadPreview(run){return new Promise((resolve,reject)=>{previewQueue.push({run,resolve,reject,token:generation});pumpPreviews();});}
  function pumpPreviews(){while(previewActive<4&&previewQueue.length){const job=previewQueue.shift();if(job.token!==generation){job.reject(new Error('已取消'));continue;}previewActive++;Promise.resolve().then(job.run).then(job.resolve,job.reject).finally(()=>{previewActive--;pumpPreviews();});}}
  const successTimers=new Map();
  function flashSuccess(button){
    if(!button.isConnected)return;
    if(successTimers.has(button))clearTimeout(successTimers.get(button));
    showFeedback(button,ic('check'));
    button.classList.remove('action-success');void button.offsetWidth;button.classList.add('action-success');
    successTimers.set(button,setTimeout(()=>{restoreLabel(button);button.classList.remove('action-success');successTimers.delete(button);},1100));
  }
  signal.addEventListener('abort',()=>{for(const timer of successTimers.values())clearTimeout(timer);successTimers.clear();},{once:true});
  async function copyOne(a,button){
    button.disabled=true;hideToast();const token=generation;
    const working=text=>{if(token===generation)toast({tone:'working',title:text,anchor:button.closest('.card')});};
    try{
      await withTimeout((async()=>{
        working(a.kind==='image'?'正在读取图片…':'正在准备 SVG…');
        if(a.kind==='svg'){
          const b=await bytes(a),text=cleanSvg(svgNode(new TextDecoder().decode(b.data)));
          working('正在写入剪贴板…');
          await writeClipboard({text});
        }else{
          working('正在复制图片…');
          await writeImageAsset(a);
        }
      })(),COPY_ACTION_TIMEOUT_MS,'复制操作超时，请重试或下载原图');
      if(token===generation){hideToast();flashSuccess(button);}
    }catch(e){
      if(token!==generation)return;
      const info=classifyError(e,{kind:a.kind,action:'复制'});
      toastForError(info,a,button,{
        retryFn:()=>{if(button.isConnected)copyOne(a,button);},
        downloadFn:()=>{const save=button.closest('.actions')?.querySelector('.save');if(save)downloadOne(a,save);},
      });
    }finally{button.disabled=false;}
  }
  // 兼容旧调用：返回可读的中文说明
  function friendlyClipboardError(error){const i=classifyError(error);return `${i.title}，${i.detail}`;}
  // 图片复制主路径：必须在点击手势内同步调用 clipboard.write，并以 Promise<Blob> 形式传入，
  // 这样即使取图/转码耗时较长，也不会丢失用户手势与页面焦点。
  async function writeImageAsset(a){
    // 常规读取失败（站点只放行 <img> 加载、拒绝扩展直接请求）时，改读页面已加载好的那份数据
    const withPageFallback=prepareImageClipboard(a,true).catch(async error=>{
      if(!/^https?:/i.test(a.url||'')||/超过|过大|无法识别|无法解码/.test(error?.message||''))throw error;
      try{return await readLoadedPageImage(a);}catch{throw error;}
    });
    const prep=withPageFallback;
    prep.catch(()=>{});
    if(navigator.clipboard?.write&&typeof ClipboardItem==='function'){
      try{
        try{window.focus();}catch{}
        await navigator.clipboard.write([new ClipboardItem({'image/png':prep.then(p=>p.blob)})]);
        return;
      }catch(pageError){
        let payload;
        try{payload=await prep;}
        catch(prepError){
          // 页面侧取图失败（如被站点策略拦截），交给后台用扩展权限再试一次
          if(/^https?:/i.test(a.url||''))return writeRemoteImage(a);
          throw prepError;
        }
        try{await writeClipboard(payload,true);return;}
        catch(fallbackError){throw new Error(`${pageError?.message||pageError}；${fallbackError?.message||fallbackError}`);}
      }
    }
    await writeClipboard(await prep);
  }
  async function readLoadedPageImage(a){
    const result=await withTimeout(chrome.runtime.sendMessage({type:'FIGMA_CAPTURE_FETCH_ASSET',url:a.url,referrer:location.href,debuggerFallback:true}),8000,'读取页面图片超时');
    if(!result?.ok)throw new Error(result?.error||'读取页面图片失败');
    const raw=atob(result.base64),data=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    const type=detectImageType(data,result.contentType);
    if(!type)throw new Error('无法识别图片格式');
    const blob=type==='image/png'?new Blob([data],{type:'image/png'}):await transcodeToPng(new Blob([data],{type}));
    return {mimeType:'image/png',blob};
  }
  async function writeRemoteImage(asset){
    const result=await withTimeout(chrome.runtime.sendMessage({
      type:'FIGMA_CAPTURE_WRITE_CLIPBOARD',url:asset.url,referrer:location.href
    }),17000,'图片处理超时，请重试或下载原图');
    if(!result?.ok)throw new Error(result?.error||'扩展剪贴板写入失败');
  }
  async function writeClipboard(payload,skipPageNative=false){
    let extensionError;
    if(!skipPageNative){
      try{await withTimeout(writeClipboardFromPage(payload,true),2000,'页面剪贴板 API 超时');return;}
      catch(error){
        if(/超时/.test(error?.message||''))throw error;
        extensionError=error;
      }
    }
    let extensionPayload=payload;
    if(payload.blob instanceof Blob){
      if(payload.blob.size>PREPARED_CLIPBOARD_ITEM_LIMIT)throw new Error(`${extensionError?.message||'页面剪贴板 API 写入失败'}；图片较大，浏览器不支持安全回退，请下载原图`);
      extensionPayload={mimeType:payload.mimeType,base64:await blobToBase64(payload.blob)};
    }
    try{
      const result=await withTimeout(chrome.runtime.sendMessage({type:'FIGMA_CAPTURE_WRITE_CLIPBOARD',...extensionPayload}),3500,'扩展剪贴板响应超时');
      if(result?.ok)return;
      extensionError=new Error(result?.error||'扩展剪贴板写入失败');
    }catch(error){extensionError=new Error(`${extensionError?.message||'页面剪贴板 API 写入失败'}；${error?.message||error}`);}
    try{await withTimeout(writeClipboardFromPage(extensionPayload,false,true),3000,'页面剪贴板回退超时');}
    catch(fallbackError){throw new Error(`${extensionError?.message||'扩展剪贴板写入失败'}；页面回退也失败：${fallbackError?.message||fallbackError}`);}
  }
  async function writeClipboardFromPage(payload,nativeOnly=false,skipNative=false){
    let target,range,selection,copyHandler,previousRanges=[];
    const active=uiActiveElement();
    if(!skipNative)try{
      if(typeof payload.text==='string'&&navigator.clipboard?.writeText){
        await withTimeout(navigator.clipboard.writeText(payload.text),1500,'页面文本剪贴板写入超时');
        return;
      }
      if(payload.mimeType==='image/png'&&navigator.clipboard?.write&&typeof ClipboardItem==='function'){
        let imageBlob=payload.blob;
        if(!imageBlob){const raw=atob(payload.base64),data=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);imageBlob=new Blob([data],{type:'image/png'});}
        await withTimeout(navigator.clipboard.write([new ClipboardItem({'image/png':imageBlob})]),1500,'页面图片剪贴板写入超时');
        return;
      }
      throw new Error('页面剪贴板 API 不可用');
    }catch(error){if(nativeOnly)throw error;}
    if(nativeOnly)throw new Error('页面剪贴板 API 不可用');
    if(payload.base64?.length>8*1024*1024)throw new Error('图片过大，无法使用浏览器回退复制');
    selection=window.getSelection();
    if(selection)for(let i=0;i<selection.rangeCount;i++)previousRanges.push(selection.getRangeAt(i).cloneRange());
    try{
      if(typeof payload.text==='string'){
        target=document.createElement('textarea');target.value=payload.text;
      }else{
        target=document.createElement('div');target.contentEditable='true';
        const dataUrl=`data:${payload.mimeType};base64,${payload.base64}`,image=new Image();image.src=dataUrl;
        await withTimeout(image.decode(),3000,'页面回退图片解码超时');target.append(image);
        range=document.createRange();range.selectNode(image);
        target.dataset.clipboardHtml=`<img src="${dataUrl}" alt="image">`;
      }
      Object.assign(target.style,{all:'initial',position:'fixed',left:'0',top:'0',opacity:'0',zIndex:'-1'});
      document.body.append(target);
      if(payload.text!==undefined)target.select();
      else if(range&&selection){selection.removeAllRanges();selection.addRange(range);target.focus();}
      let copiedHtml=false;
      copyHandler=(event)=>{if(target.dataset.clipboardHtml&&event.clipboardData){event.clipboardData.setData('text/html',target.dataset.clipboardHtml);copiedHtml=true;event.preventDefault();event.stopImmediatePropagation();}};
      document.addEventListener('copy',copyHandler,true);
      if(!document.execCommand('copy')||(target.dataset.clipboardHtml&&!copiedHtml))throw new Error('浏览器拒绝复制操作');
    }finally{
      if(copyHandler)document.removeEventListener('copy',copyHandler,true);
      target?.remove();
      selection?.removeAllRanges();
      for(const oldRange of previousRanges)try{selection?.addRange(oldRange);}catch{}
      if(active?.isConnected)active.focus({preventScroll:true});
    }
  }
  async function blobToBase64(blob){
    const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
    for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
    return btoa(binary);
  }
  async function transcodeToPng(blob){
    let source,release=()=>{};
    if(typeof createImageBitmap==='function'){
      const bitmapPromise=createImageBitmap(blob);
      try{const bitmap=await withTimeout(bitmapPromise,IMAGE_DECODE_TIMEOUT_MS,'图片解码超时');source=bitmap;release=()=>bitmap.close();}
      catch(error){bitmapPromise.then(bitmap=>bitmap.close(),()=>{});if(error.message==='图片解码超时')throw error;}
    }
    if(!source){
      const url=URL.createObjectURL(blob),image=new Image();release=()=>URL.revokeObjectURL(url);image.src=url;
      try{
        if(typeof image.decode==='function')await withTimeout(image.decode(),IMAGE_DECODE_TIMEOUT_MS,'图片解码超时');
        else await withTimeout(new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('图片解码失败'));}),IMAGE_DECODE_TIMEOUT_MS,'图片解码超时');
        source=image;
      }catch(error){release();throw new Error(error.message==='图片解码超时'?'图片解码超时':'浏览器无法解码此图片格式');}
    }
    try{
      const width=source.width||source.naturalWidth,height=source.height||source.naturalHeight;
      if(width*height>32e6)throw new Error('图片过大，请下载原图');
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d');if(!context)throw new Error('图片画布不可用');
      context.drawImage(source,0,0,width,height);
      return await withTimeout(new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('图片转换失败')),'image/png')),IMAGE_DECODE_TIMEOUT_MS,'图片转换超时');
    }finally{release();}
  }
  async function bytes(a,urgent=false){
    if(a.text)return {data:new TextEncoder().encode(a.text),type:'image/svg+xml'};
    const key=a.url;
    const cached=assetByteCache.get(key);
    if(cached){assetByteCache.delete(key);assetByteCache.set(key,cached);return cached;}
    if(assetBytePending.has(key)){if(urgent)void chrome.runtime.sendMessage({type:'FIGMA_CAPTURE_FETCH_ASSET',url:a.url,referrer:location.href,urgent:true}).catch(()=>{});return assetBytePending.get(key);}
    const pending=readBytes(a,urgent).then(value=>{
      if(value.data.byteLength<=ASSET_BYTE_CACHE_ITEM_LIMIT){
        while(assetByteCacheSize+value.data.byteLength>ASSET_BYTE_CACHE_LIMIT&&assetByteCache.size){const [oldKey,oldValue]=assetByteCache.entries().next().value;assetByteCache.delete(oldKey);assetByteCacheSize-=oldValue.data.byteLength;}
        assetByteCache.set(key,value);assetByteCacheSize+=value.data.byteLength;
      }
      return value;
    }).finally(()=>assetBytePending.delete(key));
    assetBytePending.set(key,pending);return pending;
  }
  async function readBytes(a,urgent=false){
    if(a.text)return {data:new TextEncoder().encode(a.text),type:'image/svg+xml'};
    let response,data,type;
    if(/^https?:/.test(a.url)){
      const result=await withTimeout(chrome.runtime.sendMessage({type:'FIGMA_CAPTURE_FETCH_ASSET',url:a.url,referrer:location.href,urgent}),ASSET_MESSAGE_TIMEOUT_MS,'读取图片超时，请重试');
      if(!result?.ok)throw new Error(result?.error||'资源下载失败');
      if(result.base64.length>28e6)throw new Error('单项素材超过 20MB');
      const raw=atob(result.base64);data=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);type=result.contentType;
    }else{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
      try{response=await fetch(a.url,{signal:controller.signal});if(!response.ok)throw new Error('资源下载失败');const blob=await response.blob();if(blob.size>20e6)throw new Error('单项素材超过 20MB');data=new Uint8Array(await blob.arrayBuffer());type=blob.type;}finally{clearTimeout(timer);}
    }
    if(data.length>20e6)throw new Error('单项素材超过 20MB');
    type=detectImageType(data,type);
    if(!type)throw new Error('无法识别图片格式');
    return {data,type};
  }
  function detectImageType(data,declared=''){
    const ascii=(start,end)=>String.fromCharCode(...data.subarray(start,end));
    if(data[0]===0x89&&ascii(1,4)==='PNG')return 'image/png';
    if(data[0]===0xff&&data[1]===0xd8&&data[2]===0xff)return 'image/jpeg';
    if(ascii(0,6)==='GIF87a'||ascii(0,6)==='GIF89a')return 'image/gif';
    if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'image/webp';
    if(ascii(0,2)==='BM')return 'image/bmp';
    if(data[0]===0&&data[1]===0&&data[2]===1&&data[3]===0)return 'image/x-icon';
    if(ascii(4,12).startsWith('ftypavif')||ascii(4,12).startsWith('ftypavis'))return 'image/avif';
    const head=new TextDecoder().decode(data.subarray(0,4096)).replace(/^\uFEFF/,'').trimStart();
    if(/^(?:<\?xml[^>]*>\s*)?(?:<!--[^]*?-->\s*)*<svg(?:\s|>)/i.test(head))return 'image/svg+xml';
    return /^image\//i.test(declared||'')?declared.split(';')[0].trim().toLowerCase():'';
  }
  function filename(a,type,index){const ext=type.split('/')[1]?.split(/[;+]/)[0].replace('jpeg','jpg').replace('x-icon','ico')||a.format.toLowerCase();let n=safeName(a.name);if(!/\.[a-z0-9]{2,5}$/i.test(n))n+='.'+ext;return index===undefined?n:`${String(index+1).padStart(3,'0')}-${n}`;}
  function saveBlob(blob,name){const url=objURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.style.display='none';ui.append(link);link.click();link.remove();setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url);},60000);}
  async function downloadOne(a,button){
    button.disabled=true;hideToast();const token=generation;
    const done=()=>{flashSuccess(button);toast({tone:'success',title:'已开始下载',ttl:1600,anchor:button.closest('.card')});};
    try{
      const cached=a.url&&assetByteCache.get(a.url);
      if(cached){saveBlob(new Blob([cached.data],{type:cached.type}),filename(a,cached.type));done();return;}
      if(/^https?:/.test(a.url)){
        const result=await withTimeout(chrome.runtime.sendMessage({type:'FIGMA_CAPTURE_DOWNLOAD_ASSET',url:a.url,filename:filename(a,'image/'+a.format.toLowerCase())}),ASSET_MESSAGE_TIMEOUT_MS,'浏览器下载响应超时');
        if(token!==generation)return;
        if(!result?.ok)throw new Error(result?.error||'浏览器未能开始下载');
        done();return;
      }
      const b=await withTimeout(bytes(a),ASSET_ACTION_TIMEOUT_MS,'下载准备超时，请重试');
      if(token!==generation)return;
      saveBlob(new Blob([b.data],{type:b.type}),filename(a,b.type));done();
    }catch(e){
      if(token!==generation)return;
      try{
        const b=await withTimeout(bytes(a),ASSET_ACTION_TIMEOUT_MS,'下载准备超时，请重试');
        if(token!==generation)return;
        saveBlob(new Blob([b.data],{type:b.type}),filename(a,b.type));done();
      }catch(fallback){
        if(token!==generation)return;
        const info=classifyError(fallback,{kind:a.kind,action:'下载'});
        toastForError({...info,download:false},a,button,{retryFn:()=>{if(button.isConnected)downloadOne(a,button);}});
      }
    }finally{button.disabled=false;}
  }
  // ZIP STORE writer: UTF-8 filenames, CRC32, no external library or executable code.
  function zip(files){
    const enc=new TextEncoder(),parts=[],central=[];let offset=0,size=0;
    const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
    for(const f of files){const name=enc.encode(f.name),data=f.data;let crc=0xffffffff;for(const v of data)crc=table[(crc^v)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
      const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);
      const c=new Uint8Array(46+name.length),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);c.set(name,46);parts.push(h,data);central.push(c);offset+=h.length+data.length;size+=c.length;
    }
    const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});
  }
  async function downloadAll(){
    const list=filtered().slice(),token=generation,files=[],failures=[];let total=0,overLimit=false,completed=false;downloading=true;render();
    try{
      for(let i=0;i<list.length;i++){
        if(token!==generation)return;toast({tone:'working',title:`正在准备 ${i+1} / ${list.length}…`,anchor:$('.download')});
        try{const b=await bytes(list[i]);if(total+b.data.length>100e6){overLimit=true;break;}files.push({name:filename(list[i],b.type,i),data:b.data});total+=b.data.length;}catch(e){failures.push(list[i].name+'：'+e.message);}
      }
      if(token!==generation)return;
      if(failures.length||overLimit)files.push({name:'下载说明.txt',data:new TextEncoder().encode([...failures,overLimit?'达到单包 100MB 上限，后续素材未打包。':''].join('\n'))});
      if(files.length)saveBlob(zip(files),'页面素材.zip');
      completed=files.some(f=>f.name!=='下载说明.txt');
      if(failures.length||overLimit){
        toast({tone:'warn',title:completed?'部分素材未能下载':'下载未成功',detail:`${failures.length?failures.length+' 项下载失败':''}${failures.length&&overLimit?'，':''}${overLimit?'已达到 100MB 上限':''}，详见压缩包内“下载说明.txt”`,ttl:8000,anchor:$('.download')});
      }else hideToast();
    }finally{downloading=false;if(token===generation){render();if(completed)flashSuccess($('.download'));}}
  }

  entry.onclick=()=>{if(isBusy())return;host.hidden=false;host.style.display='block';entry.setAttribute('aria-expanded','true');$('#title').focus();scan();};
  $('.close').onclick=closeToolbar;$('.rescan').onclick=scan;$('.download').onclick=downloadAll;
  for(const b of ui.querySelectorAll('[data-kind]'))b.onclick=()=>{if(kind===b.dataset.kind)return;kind=b.dataset.kind;shown=90;render();};
  $('.tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...ui.querySelectorAll('[data-kind]')],i=tabs.indexOf(ui.activeElement);const next=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;tabs[next].click();tabs[next].focus();});
  ui.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
  for(const b of root.querySelectorAll('#figmaCaptureBtn,#figmaSelectElement'))b.addEventListener('click',()=>{if(!host.hidden)close();},{signal});
  signal.addEventListener('abort',()=>{generation++;release();host.remove();entry.remove();},{once:true});
  return {entry,host,close};
}

// Page color collection and palette UI. Values are normalized to sRGB for export.
function installColorPanel({root,after,signal,copy,download,open}) {
  const palette = {"slate":{"50":"#f8fafc","100":"#f1f5f9","200":"#e2e8f0","300":"#cbd5e1","400":"#94a3b8","500":"#64748b","600":"#475569","700":"#334155","800":"#1e293b","900":"#0f172a","950":"#020617"},"gray":{"50":"#f9fafb","100":"#f3f4f6","200":"#e5e7eb","300":"#d1d5db","400":"#9ca3af","500":"#6b7280","600":"#4b5563","700":"#374151","800":"#1f2937","900":"#111827","950":"#030712"},"zinc":{"50":"#fafafa","100":"#f4f4f5","200":"#e4e4e7","300":"#d4d4d8","400":"#a1a1aa","500":"#71717a","600":"#52525b","700":"#3f3f46","800":"#27272a","900":"#18181b","950":"#09090b"},"neutral":{"50":"#fafafa","100":"#f5f5f5","200":"#e5e5e5","300":"#d4d4d4","400":"#a3a3a3","500":"#737373","600":"#525252","700":"#404040","800":"#262626","900":"#171717","950":"#0a0a0a"},"stone":{"50":"#fafaf9","100":"#f5f5f4","200":"#e7e5e4","300":"#d6d3d1","400":"#a8a29e","500":"#78716c","600":"#57534e","700":"#44403c","800":"#292524","900":"#1c1917","950":"#0c0a09"},"red":{"50":"#fef2f2","100":"#fee2e2","200":"#fecaca","300":"#fca5a5","400":"#f87171","500":"#ef4444","600":"#dc2626","700":"#b91c1c","800":"#991b1b","900":"#7f1d1d","950":"#450a0a"},"orange":{"50":"#fff7ed","100":"#ffedd5","200":"#fed7aa","300":"#fdba74","400":"#fb923c","500":"#f97316","600":"#ea580c","700":"#c2410c","800":"#9a3412","900":"#7c2d12","950":"#431407"},"amber":{"50":"#fffbeb","100":"#fef3c7","200":"#fde68a","300":"#fcd34d","400":"#fbbf24","500":"#f59e0b","600":"#d97706","700":"#b45309","800":"#92400e","900":"#78350f","950":"#451a03"},"yellow":{"50":"#fefce8","100":"#fef9c3","200":"#fef08a","300":"#fde047","400":"#facc15","500":"#eab308","600":"#ca8a04","700":"#a16207","800":"#854d0e","900":"#713f12","950":"#422006"},"lime":{"50":"#f7fee7","100":"#ecfccb","200":"#d9f99d","300":"#bef264","400":"#a3e635","500":"#84cc16","600":"#65a30d","700":"#4d7c0f","800":"#3f6212","900":"#365314","950":"#1a2e05"},"green":{"50":"#f0fdf4","100":"#dcfce7","200":"#bbf7d0","300":"#86efac","400":"#4ade80","500":"#22c55e","600":"#16a34a","700":"#15803d","800":"#166534","900":"#14532d","950":"#052e16"},"emerald":{"50":"#ecfdf5","100":"#d1fae5","200":"#a7f3d0","300":"#6ee7b7","400":"#34d399","500":"#10b981","600":"#059669","700":"#047857","800":"#065f46","900":"#064e3b","950":"#022c22"},"teal":{"50":"#f0fdfa","100":"#ccfbf1","200":"#99f6e4","300":"#5eead4","400":"#2dd4bf","500":"#14b8a6","600":"#0d9488","700":"#0f766e","800":"#115e59","900":"#134e4a","950":"#042f2e"},"cyan":{"50":"#ecfeff","100":"#cffafe","200":"#a5f3fc","300":"#67e8f9","400":"#22d3ee","500":"#06b6d4","600":"#0891b2","700":"#0e7490","800":"#155e75","900":"#164e63","950":"#083344"},"sky":{"50":"#f0f9ff","100":"#e0f2fe","200":"#bae6fd","300":"#7dd3fc","400":"#38bdf8","500":"#0ea5e9","600":"#0284c7","700":"#0369a1","800":"#075985","900":"#0c4a6e","950":"#082f49"},"blue":{"50":"#eff6ff","100":"#dbeafe","200":"#bfdbfe","300":"#93c5fd","400":"#60a5fa","500":"#3b82f6","600":"#2563eb","700":"#1d4ed8","800":"#1e40af","900":"#1e3a8a","950":"#172554"},"indigo":{"50":"#eef2ff","100":"#e0e7ff","200":"#c7d2fe","300":"#a5b4fc","400":"#818cf8","500":"#6366f1","600":"#4f46e5","700":"#4338ca","800":"#3730a3","900":"#312e81","950":"#1e1b4b"},"violet":{"50":"#f5f3ff","100":"#ede9fe","200":"#ddd6fe","300":"#c4b5fd","400":"#a78bfa","500":"#8b5cf6","600":"#7c3aed","700":"#6d28d9","800":"#5b21b6","900":"#4c1d95","950":"#2e1065"},"purple":{"50":"#faf5ff","100":"#f3e8ff","200":"#e9d5ff","300":"#d8b4fe","400":"#c084fc","500":"#a855f7","600":"#9333ea","700":"#7e22ce","800":"#6b21a8","900":"#581c87","950":"#3b0764"},"fuchsia":{"50":"#fdf4ff","100":"#fae8ff","200":"#f5d0fe","300":"#f0abfc","400":"#e879f9","500":"#d946ef","600":"#c026d3","700":"#a21caf","800":"#86198f","900":"#701a75","950":"#4a044e"},"pink":{"50":"#fdf2f8","100":"#fce7f3","200":"#fbcfe8","300":"#f9a8d4","400":"#f472b6","500":"#ec4899","600":"#db2777","700":"#be185d","800":"#9d174d","900":"#831843","950":"#500724"},"rose":{"50":"#fff1f2","100":"#ffe4e6","200":"#fecdd3","300":"#fda4af","400":"#fb7185","500":"#f43f5e","600":"#e11d48","700":"#be123c","800":"#9f1239","900":"#881337","950":"#4c0519"}};
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const button=el('button','color-button');button.type='button';button.title='颜色';button.setAttribute('aria-label','颜色');
  button.innerHTML=ic('palette');
  after.after(button);
  const panel=el('section','cl-panel');panel.setAttribute('aria-label','页面颜色');root.append(panel);
  const style=el('style');const id='#'+root.id;
  style.textContent=`${id}[data-view="colors"]>.body,${id}[data-view="colors"]>.settings-panel,${id}[data-view="colors"]>.overview-panel,${id}[data-view="colors"]>.design-panel,${id}[data-view="colors"]>.font-panel{display:none!important}
  ${id}[data-view="colors"]>.cl-panel{display:flex}${id}[data-view="colors"]:not(.compact){height:min(calc(var(--feature-height,480px) + 200px),calc(100vh - 32px))}
  ${id} .cl-panel{position:relative;display:none;flex-direction:column;min-height:0;flex:1;height:calc(min(calc(var(--feature-height,480px) + 200px),calc(100vh - 32px)) - 54px);box-sizing:border-box;padding:16px;background:#fff;color:#202020;border-radius:0 0 14px 14px;font:13px/1.5 "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
  ${id} .cl-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px}${id} .cl-tools button{font:inherit;border:1px solid #e8e8e8;background:#fff;color:#3d3d3d;border-radius:7px;padding:6px 9px;cursor:pointer}${id} .cl-tools button[aria-selected="true"]{color:#0d74ce;background:#e8f3ff;border-color:#c3dffb}${id} .cl-picker{position:relative;display:inline-flex;flex:none;margin-left:auto}${id} .cl-status{color:#646464;margin-bottom:12px;font-size:12px}${id} .cl-list{overflow:auto;min-height:0;flex:1;padding-right:3px;overscroll-behavior:contain}
  ${id} .cl-card{position:relative;isolation:isolate;display:flex;width:100%;min-height:64px;align-items:center;text-align:left;border:1px solid #e8e8e8;border-radius:9px;margin:0 0 8px;padding:10px 14px;box-sizing:border-box;cursor:pointer;font:inherit;overflow:hidden;background-color:#fff;background-image:conic-gradient(#d9d9d9 25%,#fff 0 50%,#d9d9d9 0 75%,#fff 0);background-size:14px 14px}
  ${id} .cl-paint{position:absolute;inset:0;z-index:-1;pointer-events:none}${id} .cl-caption{display:flex;flex-direction:column;max-width:calc(100% - 48px);padding:2px 5px;border-radius:4px;background:#ffffffdf;color:#202020;overflow-wrap:anywhere}${id} .cl-caption strong{font-size:14px}${id} .cl-caption small{font-size:11px;color:#3d3d3d}${id} .cl-copy{margin-left:auto;flex:none;display:grid;place-items:center;width:26px;height:26px;padding:0;border:1px solid #e8e8e8;border-radius:6px;background:#fff;color:#3d3d3d;box-shadow:0 1px 2px rgba(0,0,0,.06)}
  ${id} .cl-group{font-size:12px;letter-spacing:.5px;color:#646464;margin:16px 0 8px}${id} .cl-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}${id} .cl-grid .cl-card{min-height:0;aspect-ratio:1;align-self:start;margin:0;padding:0}${id} .cl-grid .cl-caption{display:none}${id} .cl-card:focus-visible{outline:2px solid #0d74ce;outline-offset:1px}${id} .cl-card:hover{border-color:#0d74ce}`;
  root.append(style);
  const tools=el('div','cl-tools'),tabs=el('div');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','颜色视图');
  const listTab=el('button','','调色板'),groupTab=el('button','','分类');
  for(const b of [listTab,groupTab]){b.type='button';b.setAttribute('role','tab');tabs.append(b);}tools.append(tabs);
  // 格式选择器：原生 <select> 的下拉列表由系统绘制（蓝高亮、直角、字体不一致），
  // 与面板其余控件对不上，改为自绘 popover；按钮样式与右侧工具按钮同款 ghost。
  const FORMATS=['HEX','RGB','HSL','OKLCH','Tailwind'];let colorFormat='HEX';
  const picker=el('div','cl-picker'),pickerBtn=el('button','cl-picker-btn'),pickerVal=el('span','cl-picker-val','HEX'),pickerMenu=el('div','cl-picker-menu');
  pickerBtn.type='button';pickerBtn.setAttribute('aria-label','颜色格式');pickerBtn.setAttribute('aria-haspopup','listbox');pickerBtn.setAttribute('aria-expanded','false');
  pickerBtn.append(pickerVal);pickerBtn.insertAdjacentHTML('beforeend',ic('chevron-down',{sm:true,cls:'cl-picker-caret'}));
  pickerMenu.setAttribute('role','listbox');pickerMenu.setAttribute('aria-label','颜色格式');
  const pickerOpts=FORMATS.map(f=>{const b=el('button','cl-picker-opt',f);b.type='button';b.dataset.value=f;b.setAttribute('role','option');b.setAttribute('aria-selected',String(f===colorFormat));pickerMenu.append(b);return b;});
  picker.append(pickerBtn,pickerMenu);tools.append(picker);
  const select={get value(){return colorFormat;}};
  function pickerOpen(on,focus){picker.classList.toggle('on',on);pickerBtn.setAttribute('aria-expanded',String(on));const cur=pickerOpts.find(o=>o.dataset.value===colorFormat);if(on){if(focus&&cur)cur.focus();}else if(picker.contains(uiActiveElement()))pickerBtn.focus();}
  function setFormat(f){
    if(f!==colorFormat){
      colorFormat=f;
      pickerVal.textContent=f;
      for(const b of pickerOpts)b.setAttribute('aria-selected',String(b.dataset.value===f));
      for(const {button, caption, row} of rendered) updateLabel(button,caption,row);
    }
    pickerOpen(false);
  }
  pickerBtn.onclick=e=>{e.stopPropagation();pickerOpen(!picker.classList.contains('on'));};
  pickerBtn.addEventListener('keydown',e=>{if(e.key==='Escape'){pickerOpen(false);}else if(e.key==='ArrowDown'||e.key==='Enter'||e.key===' '){e.preventDefault();pickerOpen(true,true);}});
  for(const b of pickerOpts)b.onclick=e=>{e.stopPropagation();setFormat(b.dataset.value);};
  pickerMenu.addEventListener('keydown',e=>{const i=pickerOpts.indexOf(uiActiveElement());if(e.key==='Escape'){e.preventDefault();pickerOpen(false);}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();pickerOpts[(i+(e.key==='ArrowDown'?1:-1)+pickerOpts.length)%pickerOpts.length].focus();}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(i>=0)setFormat(pickerOpts[i].dataset.value);}});
  const pickerOutside=e=>{if(picker.classList.contains('on')&&!e.composedPath().includes(picker))pickerOpen(false);};
  document.addEventListener('mousedown',pickerOutside,{capture:true,signal});
  const save=el('button'),refresh=el('button');save.innerHTML=ic('download');refresh.innerHTML=ic('refresh-cw');save.title='下载调色板';save.setAttribute('aria-label',save.title);refresh.title='重新扫描';refresh.setAttribute('aria-label',refresh.title);tools.append(save,refresh);
  const status=el('div','cl-status'),list=el('div','cl-list');status.setAttribute('aria-live','polite');panel.append(tools,status,list);
  let rows=null,grouped=false,busy=false,limited=false;
  // 反馈就地发生：复制成功的三勾在卡片上，扫描进度/错误在状态行上。
  function say(text,err){status.textContent=text;status.classList.toggle('is-err',!!err);}
  const round=(n,d=2)=>Number(n.toFixed(d));
  function lab([r,g,b]){[r,g,b]=[r,g,b].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
  const references=[];for(const [family,shades] of Object.entries(palette))for(const [shade,hex] of Object.entries(shades)){const rgb=hex.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16));references.push({family,name:family+'-'+shade,rgb,lab:lab(rgb)});}
  function nearest(rgb){const l=lab(rgb);let best,dist=Infinity;for(const p of references){const d=p.lab.reduce((n,v,i)=>n+(v-l[i])**2,0);if(d<dist){dist=d;best=p;}}return best;}
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true}),cache=new Map();
  function parse(value){if(cache.has(value))return cache.get(value);let result=null;if(value&&CSS.supports('color',value)&&!['currentcolor','inherit','initial','unset'].includes(value.toLowerCase())){ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);const rgba=Array.from(ctx.getImageData(0,0,1,1).data);if(rgba[3]){const hex='#'+rgba.slice(0,rgba[3]===255?3:4).map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();result={hex,rgba,css:hex,nearest:nearest(rgba)};}}cache.set(value,result);return result;}
  function format(row){if(row.gradient)return row.css;const [r,g,b,alpha]=row.rgba,a=round(alpha/255,3),suffix=a<1?' / '+a:'';if(select.value==='HEX')return row.hex;if(select.value==='RGB')return `rgb(${r} ${g} ${b}${suffix})`;if(select.value==='OKLCH'){const [l,x,y]=lab(row.rgba),c=Math.hypot(x,y),h=c<.00001?0:(Math.atan2(y,x)*180/Math.PI+360)%360;return `oklch(${round(l*100)}% ${round(c,4)} ${round(h)}${suffix})`;}if(select.value==='Tailwind'){if(alpha===255&&r===0&&g===0&&b===0)return 'black';if(alpha===255&&r===255&&g===255&&b===255)return 'white';const p=row.nearest;return alpha===255&&p.rgb.every((v,i)=>v===row.rgba[i])?p.name:`[${row.hex}]`;}
    const max=Math.max(r,g,b)/255,min=Math.min(r,g,b)/255,d=max-min,l=(max+min)/2;let h=0;if(d){if(max===r/255)h=((g-b)/255/d)%6;else if(max===g/255)h=(b-r)/255/d+2;else h=(r-g)/255/d+4;h=(h*60+360)%360;}const s=d?d/(1-Math.abs(2*l-1)):0;return `hsl(${round(h)} ${round(s*100)}% ${round(l*100)}%${suffix})`;
  }
  function gradients(value){const result=[];const re=/(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi;let m;while((m=re.exec(value))){let depth=1,i=re.lastIndex;for(;i<value.length&&depth;i++){if(value[i]==='(')depth++;if(value[i]===')')depth--;}if(!depth){result.push(value.slice(m.index,i));re.lastIndex=i;}}return result;}
  async function scan(){if(busy)return;busy=true;refresh.disabled=true;save.disabled=true;loadingState(status,true);say('正在读取页面颜色…');const found=new Map();let count=0;limited=false;
    const add=(record,seen)=>{if(!record)return;const key=record.css;if(seen.has(key))return;seen.add(key);const prior=found.get(key);if(prior)prior.count++;else found.set(key,{...record,count:1});};
    function read(s,node,seen,pseudo=false){if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0)return;add(parse(s.backgroundColor),seen);for(const g of gradients(s.backgroundImage))add({gradient:true,css:g},seen);
      if(pseudo||Array.from(node.childNodes).some(n=>n.nodeType===3&&n.textContent.trim())||/^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName))add(parse(s.color),seen);
      for(const side of ['Top','Right','Bottom','Left'])if(parseFloat(s['border'+side+'Width'])>0&&!['none','hidden'].includes(s['border'+side+'Style']))add(parse(s['border'+side+'Color']),seen);
      if(parseFloat(s.outlineWidth)>0&&s.outlineStyle!=='none')add(parse(s.outlineColor),seen);
      if(node instanceof SVGElement&&node.tagName.toLowerCase()!=='svg'){add(parse(s.fill),seen);if(parseFloat(s.strokeWidth)>0)add(parse(s.stroke),seen);}
      for(const shadow of [s.boxShadow,s.textShadow])for(const token of (shadow||'').match(/(?:rgba?|hsla?|oklch|oklab|color)\([^)]*\)|#[\da-f]{3,8}\b/gi)||[])add(parse(token),seen);
      if(s.textDecorationLine!=='none')add(parse(s.textDecorationColor),seen);
    }
    try{await yieldUI();let sliceStart=performance.now();const queue=[document.documentElement];for(let i=0;i<queue.length;i++){if(signal.aborted)return;const node=queue[i];if(root.contains(node)||node===root||['SCRIPT','STYLE','NOSCRIPT','TEMPLATE'].includes(node.tagName))continue;if(++count>20000){limited=true;break;}const s=getComputedStyle(node);if(s.display==='none'||s.visibility!=='visible'||Number(s.opacity)===0)continue;
        queue.push(...node.children);if(node.shadowRoot)queue.push(...node.shadowRoot.children);
        if(node.getClientRects().length){const seen=new Set();read(s,node,seen);for(const p of ['::before','::after']){const ps=getComputedStyle(node,p);if(ps.content&&ps.content!=='none'&&ps.content!=='normal')read(ps,node,seen,true);}}
        if(performance.now()-sliceStart>=8){await yieldUI();sliceStart=performance.now();}
      }rows=sortRows(Array.from(found.values()));render();
    }catch(e){say(e.message||'读取失败，请重新扫描',true);}finally{loadingState(status,false);busy=false;refresh.disabled=false;save.disabled=!rows?.length;}
  }
  // 调色板排序：同一色系聚成一段 → 段内明度由浅到深 → 同明度不透明优先 → 再按使用次数。
  // 中性色（slate/gray/zinc/neutral/stone）在视觉上就是一条灰阶，合并成一段，避免灰被拆成五块；
  // 渐变没有单一色相，统一排在最后。
  const NEUTRALS=new Set(['slate','gray','zinc','neutral','stone']);
  const familyRank=new Map(Object.keys(palette).map((f,i)=>[f,NEUTRALS.has(f)?0:i+1]));
  function colorRank(row){
    if(row.gradient)return [1,0,0,0,-row.count];
    return [0,familyRank.get(row.nearest.family)??99,1-lab(row.rgba)[0],1-row.rgba[3]/255,-row.count];
  }
  function sortRows(list){const ranks=new Map(list.map(row=>[row,colorRank(row)]));return list.slice().sort((a,b)=>{const x=ranks.get(a),y=ranks.get(b);for(let i=0;i<x.length;i++){const d=x[i]-y[i];if(d)return d;}return a.css<b.css?-1:a.css>b.css?1:0;});}
  // Keep the complete scan for export. Only mount the next batch as the reader
  // approaches it. A keyboard user can also request it explicitly.
  const rendered=[];
  const more=el('button','cl-more','显示更多颜色');
  more.type='button';
  let sections=[], sectionIndex=0, cursor=0;
  const nextPage=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)&&more.isConnected) appendPage();
  },{root:list,rootMargin:'0px 0px 280px'});
  signal.addEventListener('abort',()=>nextPage.disconnect(),{once:true});
  more.onclick=()=>appendPage();
  const copyIcon=ic('copy',{sm:true})+'<span class="cl-copy-txt">复制</span>';
  const copiedIcon=ic('check',{sm:true})+'<span class="cl-copy-txt">复制成功</span>';
  function updateLabel(button,caption,row){
    const value=format(row);
    button.title=value+' · '+row.count+' 处';
    button.setAttribute('aria-label','复制 '+button.title);
    caption.textContent=!row.gradient?value:row.css.includes('radial-')?'Radial Gradient':
      row.css.includes('conic-')?'Conic Gradient':'Linear Gradient';
  }
  function card(row){
    const button=el('button','cl-card');
    button.type='button';
    button.dataset.family=row.gradient?'gradient':row.nearest.family;
    if(!row.gradient){
      button.dataset.l=lab(row.rgba)[0].toFixed(4);
      button.dataset.a=(row.rgba[3]/255).toFixed(3);
    }
    const paint=el('span','cl-paint');
    if(row.gradient)paint.style.backgroundImage=row.css;
    else paint.style.backgroundColor=row.css;
    const cap=el('span','cl-caption'),caption=el('strong');
    cap.append(caption,el('small','',row.count.toLocaleString()+' 处'));
    updateLabel(button,caption,row);
    rendered.push({button,caption,row});
    const label=el('span','cl-copy');
    label.innerHTML=copyIcon;
    label.setAttribute('aria-hidden','true');
    button.append(paint,cap,label);
    button.addEventListener('click',async()=>{
      if(!await copy(format(row))){flashFailed(label);return;}
      flashCopied(label,{html:copiedIcon,hold:1500});
      button.classList.add('is-ok');
      setTimeout(()=>button.classList.remove('is-ok'),1500);
    });
    return button;
  }
  function appendPage(){
    nextPage.disconnect();
    const focused=more.matches(':focus'), first=rendered.length;
    let remaining=grouped?60:16;
    while(remaining>0&&sectionIndex<sections.length){
      const section=sections[sectionIndex];
      if(!section.container){
        section.container=el('div','cl-grid');
        list.insertBefore(el('h3','cl-group',section.name+' ('+section.values.length+')'),more);
        list.insertBefore(section.container,more);
      }
      const batch=document.createDocumentFragment();
      while(remaining>0&&cursor<section.values.length){
        batch.append(card(section.values[cursor++]));
        remaining--;
      }
      section.container.insertBefore(batch,grouped?null:more);
      if(cursor===section.values.length){sectionIndex++;cursor=0;}
    }
    if(focused)rendered[first]?.button.focus();
    if(sectionIndex<sections.length)nextPage.observe(more);
    else more.remove();
  }
  function render(){
    nextPage.disconnect();
    rendered.length=0;
    list.replaceChildren();
    list.scrollTop=0;
    listTab.setAttribute('aria-selected',String(!grouped));
    groupTab.setAttribute('aria-selected',String(grouped));
    if(!rows)return;
    say(`${rows.length} 个颜色 / 渐变 · 使用次数按元素去重${limited?' · 已扫描前 20,000 个元素':''}`);
    if(!rows.length){list.append(el('p','','未发现可读取的页面颜色，页面加载后可重新扫描。'));return;}
    sections=[{container:list,values:rows}];
    if(grouped){
      const groups=new Map();
      for(const row of rows){
        const key=row.gradient?'GRADIENT':row.nearest.family.toUpperCase();
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(row);
      }
      sections=['GRADIENT',...Object.keys(palette).map(k=>k.toUpperCase())]
        .filter(name=>groups.has(name)).map(name=>({name,values:groups.get(name)}));
    }
    sectionIndex=cursor=0;
    list.append(more);
    appendPage();
  }
  listTab.onclick=()=>{if(grouped){grouped=false;render();}};
  groupTab.onclick=()=>{if(!grouped){grouped=true;render();}};
  refresh.onclick=scan;save.onclick=()=>{if(!rows?.length)return;download(JSON.stringify({url:location.href,format:select.value,colorSpace:'sRGB',limited,colors:rows.map(r=>({value:format(r),css:r.css,type:r.gradient?'gradient':'solid',category:r.gradient?'gradient':r.nearest.family,count:r.count}))},null,2),'page-colors-'+select.value.toLowerCase()+'.json');flashCopied(save,{icon:true,hold:1500});};
  for(const type of ['keydown','keyup','keypress'])panel.addEventListener(type,e=>e.stopPropagation());
  button.onclick=()=>{if(open()&&rows===null)scan();};render();return button;
}


  // ---------- v1.9.39 design pass: one type scale, one radius, one control height ----------
  const designPass = document.createElement("style");
  designPass.id = STYLE_ID + "-ui";
  designPass.textContent = `
    #${ROOT_ID} .overview-panel,#${ROOT_ID} .design-panel,#${ROOT_ID} .font-panel,#${ROOT_ID} .cl-panel{padding:14px 16px 16px;font:13px/20px var(--font);color:var(--fg)}
    #${ROOT_ID} .cl-panel{padding:0}
    #${ROOT_ID} .ov-head{margin:0 0 12px;min-height:28px;align-items:center}
    #${ROOT_ID} .ov-head b,#${ROOT_ID} .ft-title{font-size:13px;line-height:20px;font-weight:600;letter-spacing:-.01em;color:var(--fg)}
    #${ROOT_ID} .ft-head,#${ROOT_ID} .dm-head{min-height:28px;gap:4px}
    #${ROOT_ID} .ov-link,#${ROOT_ID} .ft-more,#${ROOT_ID} .ft-regen,#${ROOT_ID} .ov-refresh,#${ROOT_ID} .dm-regen{display:inline-flex;align-items:center;height:26px;padding:0 8px;border:0;border-radius:var(--r-sm);background:transparent;color:var(--muted-fg);font:500 12px/18px var(--font);cursor:pointer;transition:background-color .15s ease,color .15s ease}
    #${ROOT_ID} .ov-link:hover,#${ROOT_ID} .ft-more:hover,#${ROOT_ID} .ft-regen:hover,#${ROOT_ID} .ov-refresh:hover,#${ROOT_ID} .dm-regen:hover{background:var(--muted);color:var(--fg);text-decoration:none}
    #${ROOT_ID} .ft-dismiss{align-self:center;height:24px;margin-top:0;padding:0 8px;border-radius:var(--r-sm);color:#e8f3ff;font:500 12px/18px var(--font)}
    #${ROOT_ID} .ft-dismiss:hover{background:rgba(255,255,255,.14);color:#fff}
    #${ROOT_ID} .dm-tabs{gap:2px;padding:2px;border-radius:8px;background:var(--muted)}
    #${ROOT_ID} .dm-tab{height:26px;padding:0 10px;border-radius:var(--r-sm);font:500 12px/18px var(--font);color:var(--muted-fg)}
    #${ROOT_ID} .dm-tab[aria-selected="true"]{background:var(--bg);color:var(--fg);box-shadow:var(--shadow-sm)}
    #${ROOT_ID} .dm-icon{width:28px;height:28px;border-radius:var(--r-sm);color:var(--muted-fg)}
    #${ROOT_ID} .dm-icon svg{width:16px;height:16px}
    #${ROOT_ID} .dm-icon:hover{background:var(--muted);color:var(--fg)}
    #${ROOT_ID} .dm-icon.ok{color:var(--success);background:#f0f8f4}
    #${ROOT_ID} .dm-body{border-radius:8px;border-color:var(--border);background:var(--bg-subtle)}
    #${ROOT_ID} .dm-text{padding:12px;font:12px/20px var(--mono);color:var(--fg-2)}
    #${ROOT_ID} .dm-state{padding:20px;font-size:12px;line-height:18px;color:var(--muted-fg);background:var(--bg-subtle)}
    #${ROOT_ID} .dm-body.dm-err .dm-state{color:var(--danger)}
    #${ROOT_ID} .dm-foot,#${ROOT_ID} .ft-foot{padding-top:2px;font-size:12px;line-height:18px;color:var(--muted-fg)}
    #${ROOT_ID} .ov-card,#${ROOT_ID} .ft-card{margin:0 0 8px;padding:12px;border-radius:8px;border-color:var(--border);background:var(--bg)}
    #${ROOT_ID} .ov-card:last-child{margin-bottom:0}
    #${ROOT_ID} .ft-card{margin:0;gap:6px}
    #${ROOT_ID} .ft-list{gap:8px}
    #${ROOT_ID} .ov-card-h{margin:0 0 8px;font-size:12px;line-height:18px;color:var(--muted-fg)}
    #${ROOT_ID} .ft-top b{font-size:13px;line-height:18px;letter-spacing:-.01em}
    #${ROOT_ID} .ft-sub,#${ROOT_ID} .ft-count,#${ROOT_ID} .ft-meta{font-size:12px;line-height:18px;color:var(--muted-fg)}
    #${ROOT_ID} .ft-tag{height:18px;padding:0 6px;border-radius:var(--r-xs);font-size:11px;line-height:18px;font-weight:500;background:var(--muted);color:var(--fg-2)}
    #${ROOT_ID} .ft-tag.web{background:#eff6ff;color:#0d74ce}
    #${ROOT_ID} .ft-tag.miss{background:#fffbeb;color:#cc4e00}
    #${ROOT_ID} .ft-prev{padding:2px 0 0;font-size:22px;line-height:30px}
    #${ROOT_ID} .ft-style-head{padding:4px 0}
    #${ROOT_ID} .ft-style-main b{font-size:12px;line-height:18px}
    #${ROOT_ID} .ft-style-main span{font-size:11px;line-height:16px;color:var(--muted-fg)}
    #${ROOT_ID} .ft-style-actions button{height:24px;padding:0 8px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--fg-2);font:500 11px/20px var(--font)}
    #${ROOT_ID} .ft-style-actions button:hover{background:var(--muted);color:var(--fg)}
    #${ROOT_ID} .ft-style-info{padding:0 0 8px 28px;font-size:11px;line-height:16px}
    #${ROOT_ID} .ft-style-info i{color:var(--faint)}
    #${ROOT_ID} .ft-state{padding:24px 12px;font-size:12px;line-height:18px;color:var(--muted-fg)}
    #${ROOT_ID} .font-panel.ft-err .ft-state{color:var(--danger)}
    #${ROOT_ID} .ft-hint{border-radius:8px;padding:10px 12px;gap:10px}
    #${ROOT_ID} .ft-hint-txt{font-size:11px;line-height:16px;color:#8d8d8d}
    #${ROOT_ID} .ft-hint-txt b{font-size:12px;line-height:18px}
    #${ROOT_ID} .ov-stat{padding:8px 10px;border-radius:8px;background:var(--muted)}
    #${ROOT_ID} .ov-stat span{font-size:11px;line-height:16px}
    #${ROOT_ID} .ov-stat b{font-size:13px;line-height:18px}
    #${ROOT_ID} .ov-two b{font-size:13px;line-height:18px}
    #${ROOT_ID} .ov-two span{font-size:11px;line-height:16px}
    #${ROOT_ID} .ov-sub{margin:10px 0 6px;font-size:12px;line-height:18px;font-weight:600;color:var(--fg-2)}
    #${ROOT_ID} .ov-p{margin:0 0 8px;font-size:12px;line-height:18px;color:var(--muted-fg)}
    #${ROOT_ID} .ov-empty{font-size:12px;line-height:18px;color:var(--faint)}
    #${ROOT_ID} .ov-tile{padding:6px 8px;border-radius:var(--r-sm)}
    #${ROOT_ID} .ov-tile b{font-size:12px;line-height:16px}
    #${ROOT_ID} .ov-tags span{padding:1px 6px;border-radius:var(--r-xs);font-size:11px;line-height:18px}
    #${ROOT_ID} .ov-crow{padding:8px 0;gap:8px}
    #${ROOT_ID} .ov-ctext b,#${ROOT_ID} .ov-cres{font-size:12px;line-height:16px}
    #${ROOT_ID} .ov-ctext span{font-size:11px;line-height:15px}
    #${ROOT_ID} .ov-csample{width:32px;height:26px;border-radius:var(--r-xs);font-size:12px}
    #${ROOT_ID} .ov-cres em{font-size:10px;color:var(--muted-fg)}
    #${ROOT_ID} .ov-rsw,#${ROOT_ID} .ov-sw{border-radius:var(--r-sm);font-family:var(--font)}
    #${ROOT_ID} .ov-col{border-radius:var(--r-xs)}
    #${ROOT_ID} .ov-ramps>div{border-radius:var(--r-xs)}
    #${ROOT_ID} .ov-fav{width:40px;height:40px;border-radius:8px;background:var(--muted)}
    #${ROOT_ID} .ov-note,#${ROOT_ID} .ov-sp-eye,#${ROOT_ID} .ov-rm{font-size:11px;line-height:16px;color:var(--muted-fg)}
    #${ROOT_ID} .ov-legend{font-size:11px;line-height:16px;color:var(--fg-2)}
    #${ROOT_ID} .cl-tools{gap:8px;margin:0;padding:12px 12px 10px;align-items:center;border-bottom:1px solid var(--border)}
    #${ROOT_ID} .cl-tools button{display:inline-flex;align-items:center;justify-content:center;height:28px;min-width:28px;padding:0 8px;border:0;border-radius:var(--r-sm);background:transparent;color:var(--muted-fg);font:500 12px/18px var(--font);cursor:pointer;transition:background-color .15s ease,color .15s ease}
    #${ROOT_ID} .cl-tools button:hover{background:var(--muted);color:var(--fg)}
    #${ROOT_ID} .cl-tools button:disabled{opacity:.45;cursor:default;background:transparent}
    #${ROOT_ID} .cl-tools>button{width:28px;min-width:28px;padding:0}
    #${ROOT_ID} .cl-picker .cl-picker-btn{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;height:30px;min-width:0;padding:0 8px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--fg);font:400 12px/18px var(--font);cursor:pointer;transition:border-color .15s ease,box-shadow .15s ease,background-color .15s ease}
    #${ROOT_ID} .cl-picker .cl-picker-btn:hover{background:var(--bg-subtle);border-color:var(--border-2)}
    #${ROOT_ID} .cl-picker.on .cl-picker-btn{border-color:var(--border-2);box-shadow:var(--shadow-sm)}
    #${ROOT_ID} .cl-picker .cl-picker-btn:focus-visible{outline:none;box-shadow:var(--ring)}
    #${ROOT_ID} .cl-picker .cl-picker-caret{width:14px;height:14px;color:var(--muted-fg);transition:transform .15s ease}
    #${ROOT_ID} .cl-picker.on .cl-picker-caret{transform:rotate(180deg)}
    #${ROOT_ID} .cl-picker .cl-picker-menu{position:absolute;top:calc(100% + 4px);right:0;z-index:30;display:none;min-width:136px;padding:4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);box-shadow:0 8px 24px -8px rgba(0,0,0,.2),0 2px 6px -2px rgba(0,0,0,.08)}
    #${ROOT_ID} .cl-picker.on .cl-picker-menu{display:block;animation:cl-pick-in .12s ease-out}
    #${ROOT_ID} .cl-picker .cl-picker-opt{display:flex;align-items:center;justify-content:flex-start;width:100%;min-width:0;min-height:30px;padding:4px 8px;border:0;border-radius:var(--r-xs);background:transparent;color:var(--fg);font:400 12px/18px var(--font);text-align:left;cursor:pointer;transition:background-color .12s ease}
    #${ROOT_ID} .cl-picker .cl-picker-opt:hover{background:var(--muted)}
    #${ROOT_ID} .cl-picker .cl-picker-opt:focus-visible{outline:none;background:var(--muted);box-shadow:var(--ring)}
    #${ROOT_ID} .cl-picker .cl-picker-opt[aria-selected="true"]{background:var(--muted);color:var(--fg);font-weight:500}
    @keyframes cl-pick-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
    @media (prefers-reduced-motion:reduce){#${ROOT_ID} .cl-picker.on .cl-picker-menu{animation:none}}
    #${ROOT_ID} .cl-status{font-size:12px;line-height:18px;color:var(--muted-fg);margin:0;padding:8px 12px 0}
    #${ROOT_ID} .cl-card{border-radius:8px;border-color:var(--border);margin-bottom:6px;background-clip:padding-box}
    #${ROOT_ID} .cl-card:hover{border-color:var(--border-2)}
    #${ROOT_ID} .cl-card:focus-visible{outline:none;box-shadow:var(--ring)}
    #${ROOT_ID} .cl-caption strong{font-size:13px;line-height:18px}
    #${ROOT_ID} .cl-caption small{font-size:11px;line-height:16px;color:var(--fg-2)}
    #${ROOT_ID} .cl-caption{max-width:calc(100% - 78px)}
    #${ROOT_ID} .cl-copy{position:absolute;right:8px;top:50%;display:inline-flex;align-items:center;gap:4px;width:auto;height:24px;padding:0 8px;border:1px solid var(--border);border-radius:999px;background:var(--bg);color:var(--fg-2);box-shadow:var(--shadow-sm);font:500 11px/16px var(--font);white-space:nowrap;opacity:0;transform:translateY(-50%) scale(.94);pointer-events:none;transition:opacity .14s ease,transform .14s ease,background-color .15s ease,color .15s ease,border-color .15s ease}
    #${ROOT_ID} .cl-copy svg{width:14px;height:14px;flex:none}
    #${ROOT_ID} .cl-copy .cl-copy-txt{display:inline-block}
    #${ROOT_ID} .cl-card:hover .cl-copy,#${ROOT_ID} .cl-card:focus-visible .cl-copy,#${ROOT_ID} .cl-copy.is-ok,#${ROOT_ID} .cl-copy.is-bad{opacity:1;transform:translateY(-50%) scale(1);pointer-events:auto}
    #${ROOT_ID} .cl-card:hover .cl-copy{border-color:var(--border-2);color:var(--fg)}
    #${ROOT_ID} .cl-card:hover .cl-copy.is-ok{border-color:#bfe4d1;color:#218358}
    #${ROOT_ID} .cl-card:hover .cl-copy.is-bad{border-color:#f3d3cb;color:#d13415}
    @media (hover:none){#${ROOT_ID} .cl-copy{opacity:1;transform:translateY(-50%) scale(1);pointer-events:auto}}
    #${ROOT_ID} .cl-list{padding:10px 12px 12px}
    #${ROOT_ID} .cl-more{width:100%;min-height:32px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);font:500 12px/18px var(--font);color:var(--fg-2);cursor:pointer}
    #${ROOT_ID} .cl-more:hover{background:var(--muted)}
    #${ROOT_ID} .cl-group{margin:14px 0 8px;font-size:12px;line-height:16px;letter-spacing:.04em;font-weight:600;color:var(--muted-fg)}
    #${ROOT_ID} .ft-tip{padding:10px 12px;border-radius:8px;background:#202020;border:1px solid #262626;font:12px/18px var(--font)}
    #${ROOT_ID} .ft-tip b{font-size:12px;line-height:18px;margin-bottom:6px}
    #${ROOT_ID} .ft-hl{border-width:1px;border-radius:3px;background:rgba(37,99,235,.06)}
    #${ROOT_ID} .feature-header h2{font-size:13px;line-height:20px;font-weight:600}
    #${ROOT_ID} .dm-text{background:var(--bg-subtle)}
    #${ROOT_ID} .dm-icon:focus-visible,#${ROOT_ID} .dm-tab:focus-visible,#${ROOT_ID} .ft-style-toggle:focus-visible,#${ROOT_ID} .ft-style-actions button:focus-visible,#${ROOT_ID} .ov-link:focus-visible,#${ROOT_ID} .ft-more:focus-visible,#${ROOT_ID} .ft-regen:focus-visible,#${ROOT_ID} .dm-regen:focus-visible,#${ROOT_ID} .ov-refresh:focus-visible,#${ROOT_ID} .cl-tools button:focus-visible,#${ROOT_ID} .ft-dismiss:focus-visible{outline:none;box-shadow:var(--ring)}
    #${ROOT_ID} .body::-webkit-scrollbar,#${ROOT_ID} .overview-panel::-webkit-scrollbar,#${ROOT_ID} .ft-scroll::-webkit-scrollbar,#${ROOT_ID} .dm-text::-webkit-scrollbar,#${ROOT_ID} .cl-list::-webkit-scrollbar{width:8px;height:8px}
    #${ROOT_ID} .body::-webkit-scrollbar-thumb,#${ROOT_ID} .overview-panel::-webkit-scrollbar-thumb,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-thumb,#${ROOT_ID} .dm-text::-webkit-scrollbar-thumb,#${ROOT_ID} .cl-list::-webkit-scrollbar-thumb{background:#d9d9d9;border:2px solid transparent;background-clip:content-box;border-radius:999px}
    #${ROOT_ID} .body::-webkit-scrollbar-thumb:hover,#${ROOT_ID} .overview-panel::-webkit-scrollbar-thumb:hover,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-thumb:hover,#${ROOT_ID} .dm-text::-webkit-scrollbar-thumb:hover,#${ROOT_ID} .cl-list::-webkit-scrollbar-thumb:hover{background:#8d8d8d;background-clip:content-box}
    #${ROOT_ID} .body::-webkit-scrollbar-button,#${ROOT_ID} .overview-panel::-webkit-scrollbar-button,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-button,#${ROOT_ID} .dm-text::-webkit-scrollbar-button,#${ROOT_ID} .cl-list::-webkit-scrollbar-button{display:none;width:0;height:0}
    #${ROOT_ID} .font-panel{padding:0}
    #${ROOT_ID} .ft-head{padding:14px 16px 0}
    #${ROOT_ID} .ft-scroll{padding:0 16px}
    #${ROOT_ID} .ft-foot{padding:0 16px 16px}
    #${ROOT_ID} .ft-hint{padding:10px;gap:10px;align-items:flex-start;border-radius:var(--r)}
    #${ROOT_ID} .ft-hint-demo{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:56px;height:52px;font-size:16px;border-radius:var(--r-sm);overflow:visible}
    #${ROOT_ID} .ft-hint-word{position:relative;z-index:1;line-height:20px}
    #${ROOT_ID} .ft-hint-demo::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1.5px rgba(250,250,250,.5);opacity:0;animation:w2f-hint-ring 4.6s ease-in-out infinite}
    #${ROOT_ID} .ft-hint-cursor{position:absolute;right:3px;bottom:7px;z-index:2;width:14px;height:14px;color:#f9f9f9;fill:currentColor;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.75));animation:w2f-hint-cursor 4.6s ease-in-out infinite}
    #${ROOT_ID} .ft-hint-bubble{position:relative;z-index:2;display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 6px;border:1px solid #3d3d3d;border-radius:5px;background-color:rgba(0,0,0,0);box-shadow:none;font-size:9px;line-height:1;transform-origin:bottom center;animation:w2f-hint-bubble 4.6s ease-in-out infinite}
    #${ROOT_ID} .ft-hint-bubble b,#${ROOT_ID} .ft-hint-bubble i{opacity:0;animation:w2f-hint-label 4.6s ease-in-out infinite}
    #${ROOT_ID} .ft-hint-bubble b{font-size:11px;font-weight:600;color:#f9f9f9}
    #${ROOT_ID} .ft-hint-bubble i{font-style:normal;font-size:9px;color:#8d8d8d}
    #${ROOT_ID} .ft-hint-bubble::after{content:"";position:absolute;left:50%;bottom:-3px;width:6px;height:6px;margin-left:-4px;border-right:1px solid #3d3d3d;border-bottom:1px solid #3d3d3d;border-radius:1px;background:#202020;opacity:0;transform:rotate(45deg);animation:w2f-hint-label 4.6s ease-in-out infinite}
    @keyframes w2f-hint-cursor{0%,12%{transform:translate(7px,8px)}26%,84%{transform:translate(-3px,-4px)}100%{transform:translate(7px,8px)}}
    @keyframes w2f-hint-bubble{0%,16%{background-color:rgba(0,0,0,0);box-shadow:none;transform:translateY(3px) scale(.94)}24%{background-color:#202020;box-shadow:0 4px 10px rgba(0,0,0,.45);transform:translateY(-1px) scale(1.05)}30%,80%{background-color:#202020;box-shadow:0 4px 10px rgba(0,0,0,.45);transform:none}90%,100%{background-color:rgba(0,0,0,0);box-shadow:none;transform:translateY(3px) scale(.94)}}
    @keyframes w2f-hint-label{0%,20%{opacity:0}27%,79%{opacity:1}86%,100%{opacity:0}}
    @keyframes w2f-hint-ring{0%,14%{opacity:0}24%,82%{opacity:1}92%,100%{opacity:0}}
    @media (prefers-reduced-motion:reduce){#${ROOT_ID} .ft-hint-cursor{animation:none;transform:translate(-3px,-4px)}#${ROOT_ID} .ft-hint-bubble{animation:none;background-color:#202020;box-shadow:0 4px 10px rgba(0,0,0,.45);transform:none}#${ROOT_ID} .ft-hint-bubble b,#${ROOT_ID} .ft-hint-bubble i,#${ROOT_ID} .ft-hint-bubble::after{animation:none;opacity:1}#${ROOT_ID} .ft-hint-demo::after{animation:none;opacity:0}}
    #${ROOT_ID} .ft-hint-txt{gap:2px}
    #${ROOT_ID} .ft-hint-txt b{font-size:12px;line-height:17px}
    #${ROOT_ID} .ft-hint-txt span{font-size:11px;line-height:15px}
    #${ROOT_ID} .ft-dismiss{align-self:flex-start;margin-left:-8px}
    #${ROOT_ID} .cl-tools [role="tablist"]{display:inline-flex;align-items:center;gap:2px;padding:2px;height:30px;border-radius:8px;background:var(--muted)}
    #${ROOT_ID} .cl-tools [role="tablist"] button{height:26px;min-width:0;padding:0 10px;border:0;background:transparent;color:var(--muted-fg);border-radius:var(--r-sm);font-weight:500;box-shadow:none}
    #${ROOT_ID} .cl-tools [role="tablist"] button:hover{background:transparent;color:var(--fg)}
    #${ROOT_ID} .cl-tools [role="tablist"] button[aria-selected="true"]{background:var(--bg);color:var(--fg);border:0;box-shadow:var(--shadow-sm)}
    #${ROOT_ID} .dm-text::-webkit-scrollbar-button:vertical:start:decrement,#${ROOT_ID} .dm-text::-webkit-scrollbar-button:vertical:end:increment,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-button:vertical:start:decrement,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-button:vertical:end:increment,#${ROOT_ID} .cl-list::-webkit-scrollbar-button:vertical:start:decrement,#${ROOT_ID} .cl-list::-webkit-scrollbar-button:vertical:end:increment,#${ROOT_ID} .overview-panel::-webkit-scrollbar-button:vertical:start:decrement,#${ROOT_ID} .overview-panel::-webkit-scrollbar-button:vertical:end:increment,#${ROOT_ID} .body::-webkit-scrollbar-button:vertical:start:decrement,#${ROOT_ID} .body::-webkit-scrollbar-button:vertical:end:increment{display:none;width:0;height:0}
    #${ROOT_ID} .dm-text::-webkit-scrollbar-track,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-track,#${ROOT_ID} .cl-list::-webkit-scrollbar-track,#${ROOT_ID} .overview-panel::-webkit-scrollbar-track,#${ROOT_ID} .body::-webkit-scrollbar-track{background:transparent}
    #${ROOT_ID} .dm-text::-webkit-scrollbar-button,#${ROOT_ID} .ft-scroll::-webkit-scrollbar-button,#${ROOT_ID} .cl-list::-webkit-scrollbar-button,#${ROOT_ID} .overview-panel::-webkit-scrollbar-button,#${ROOT_ID} .body::-webkit-scrollbar-button{-webkit-appearance:none;display:none!important;width:0!important;height:0!important;background:transparent!important}
    #${ROOT_ID} .ft-more{margin-left:-8px}
    #${ROOT_ID} .ov-cres em{font-size:11px;line-height:15px}
    #${ROOT_ID} .ov-sp-gap em{font-size:11px;line-height:16px}
    #${ROOT_ID} .ov-col:focus-visible,#${ROOT_ID} .ov-sw:focus-visible,#${ROOT_ID} .ov-rsw:focus-visible{outline:none;box-shadow:var(--ring)}
    /* ---------- copy success: three ticks, green ---------- */
    #${ROOT_ID} .w2f-ticks{display:inline-flex;align-items:center;gap:1px;vertical-align:middle}
    #${ROOT_ID} .w2f-tick{width:12px;height:12px;flex:none;opacity:0;transform:scale(.35);animation:w2f-tick-pop .34s cubic-bezier(.16,.84,.34,1.2) forwards;animation-delay:calc(var(--i,0) * .08s)}
    @keyframes w2f-tick-pop{0%{opacity:0;transform:scale(.35)}65%{opacity:1;transform:scale(1.16)}100%{opacity:1;transform:scale(1)}}
    #${ROOT_ID} .cl-copy.is-ok{color:#218358;background:#f0f8f4;border-color:#bfe4d1;box-shadow:none;animation:w2f-pill-ok .28s cubic-bezier(.16,.84,.34,1.2)}
    @keyframes w2f-pill-ok{0%{transform:translateY(-50%) scale(.86)}55%{transform:translateY(-50%) scale(1.06)}100%{transform:translateY(-50%) scale(1)}}
    #${ROOT_ID} .cl-copy.is-ok svg{animation:w2f-copy-pop .24s ease-out}
    #${ROOT_ID} .cl-copy.is-ok path{stroke-dasharray:28;stroke-dashoffset:0;animation:w2f-copy-draw .3s ease-out}
    @keyframes w2f-copy-pop{from{transform:scale(.6)}to{transform:scale(1)}}
    @keyframes w2f-copy-draw{from{stroke-dashoffset:28}to{stroke-dashoffset:0}}
    #${ROOT_ID} .ft-style-actions button.is-ok{display:inline-flex;align-items:center;justify-content:center;min-width:34px;background:#eef8f3;color:#218358;border-color:#bfe4d1;box-shadow:none}
    #${ROOT_ID} .cl-grid .cl-card{position:relative}
    #${ROOT_ID} .cl-grid .cl-copy{position:absolute;left:50%;right:auto;top:50%;width:26px;height:26px;padding:0;gap:0;display:grid;place-items:center;border-radius:var(--r-sm);opacity:0;transform:translate(-50%,-50%) scale(.9);pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,.18);transition:opacity .13s ease,transform .13s ease,background-color .15s ease,color .15s ease,border-color .15s ease}
    #${ROOT_ID} .cl-grid .cl-card:hover .cl-copy,#${ROOT_ID} .cl-grid .cl-card:focus-visible .cl-copy,#${ROOT_ID} .cl-grid .cl-copy.is-ok,#${ROOT_ID} .cl-grid .cl-copy.is-bad{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}
    #${ROOT_ID} .cl-grid .cl-copy .cl-copy-txt{display:none}
    #${ROOT_ID} .cl-grid .cl-copy.is-ok{animation:none;transform:translate(-50%,-50%) scale(1)}
    @media (hover:none){#${ROOT_ID} .cl-grid .cl-copy{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}}
    #${ROOT_ID} .ov-rsw .ov-hex.is-ok{display:inline-flex;align-items:center;gap:1px;padding:1px 5px;border-radius:4px;background:#f0f8f4;color:#218358;opacity:1;box-shadow:0 0 0 1px #86efac}
    #${ROOT_ID} .ov-rsw .ov-hex.is-ok .w2f-tick{width:11px;height:11px}
    #${ROOT_ID} .ov-col,#${ROOT_ID} .ov-ramps i{transition:box-shadow .13s ease,transform .13s ease}
    #${ROOT_ID} .ov-col{position:relative}
    #${ROOT_ID} .ov-col.is-ok{transform:scale(.9);box-shadow:inset 0 0 0 2px #fff,0 0 0 1.5px rgba(0,0,0,.45),0 3px 10px -2px rgba(0,0,0,.28)}
    #${ROOT_ID} .ov-col.is-ok::after{content:"";position:absolute;right:2px;bottom:2px;width:13px;height:13px;border-radius:999px;background:#218358 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='4.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/8px 8px no-repeat;box-shadow:0 0 0 1.5px #fff,0 1px 3px rgba(0,0,0,.25);animation:w2f-badge-in .16s ease-out}
    @keyframes w2f-badge-in{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
    #${ROOT_ID} .ov-ramps i.is-ok{box-shadow:inset 0 0 0 1.5px #fff,inset 0 0 0 2.5px rgba(0,0,0,.4)}
    @media (prefers-reduced-motion:reduce){#${ROOT_ID} .ov-col.is-ok{transform:none}#${ROOT_ID} .ov-col.is-ok::after{animation:none}}
    #${ROOT_ID} .cl-copy.is-bad{background:#fdf3f1;color:#d13415;border-color:#f3d3cb}
    #${ROOT_ID} .ft-style-actions button.is-bad{background:#fdf3f1;color:#d13415;border-color:#f3d3cb}
    #${ROOT_ID} .dm-icon.is-ok{color:var(--success);background:#f0f8f4}
    #${ROOT_ID} .dm-icon.is-bad{color:var(--danger);background:#fdf3f1}
    #${ROOT_ID} .cl-status.is-err{color:var(--danger)}
    @media (prefers-reduced-motion:reduce){#${ROOT_ID} .w2f-tick{animation-duration:1ms;animation-delay:0s}#${ROOT_ID} .cl-copy.is-ok,#${ROOT_ID} .cl-copy.is-ok svg,#${ROOT_ID} .cl-copy.is-ok path{animation:none}}
  `;
  toolbarUI.append(designPass);

  // ---------- Interfere DS theme pass ----------
  // One place for the type rhythm, hairline chrome, radius and elevation so the
  // six feature panels share a single visual language. Geometry (heights, hit
  // areas, layout) stays exactly as before: this pass only restyles surfaces.
  const dsPass = document.createElement("style");
  dsPass.id = STYLE_ID + "-ds";
  dsPass.textContent = `
    /* type: 13/20 body, 500 labels, quiet secondary, tabular numerals */
    #${ROOT_ID}{letter-spacing:-.003em}
    #${ROOT_ID} .title,#${ROOT_ID} .feature-header h2,#${ROOT_ID} .settings-panel h2{letter-spacing:-.011em;font-weight:600}
    #${ROOT_ID} .field-label,#${ROOT_ID} .row>span:first-child{font-weight:500;color:var(--fg)}
    #${ROOT_ID} .field-label{font-size:13px;line-height:20px}
    #${ROOT_ID} .hint,#${ROOT_ID} .scope-tools,#${ROOT_ID} .custom-width,#${ROOT_ID} .iframe-row{color:var(--muted-fg)}
    #${ROOT_ID} .ip-name,#${ROOT_ID} .cl-caption strong{font-weight:500}
    #${ROOT_ID} .ip-section h3,#${ROOT_ID} .ov-sub,#${ROOT_ID} .cl-group{font-weight:500;letter-spacing:0;color:var(--muted-fg)}
    #${ROOT_ID} .ip-section dt{color:var(--muted-fg)}
    #${ROOT_ID} .ip-size,#${ROOT_ID} .ip-section dd,#${ROOT_ID} .ie-fig-field input{font-variant-numeric:tabular-nums}
    /* chrome: white surface, hairline dividers, 12px panel */
    #${ROOT_ID}{border-color:var(--border);background:var(--bg)}
    /* shell: gray canvas + white cards — the DS page/card relationship */
    #${ROOT_ID} .bar{height:48px!important;padding:0 10px 0 14px!important;background:var(--bg-subtle)!important;border-bottom:1px solid var(--border)!important;gap:8px!important}
    #${ROOT_ID} .bar .title{font-size:13px;font-weight:600}
    #${ROOT_ID} .body{background:var(--bg-subtle);padding:12px!important;gap:10px!important}
    #${ROOT_ID} .body>.target-field,#${ROOT_ID} .body>.width-settings,#${ROOT_ID} .body>.capture-options{background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:14px!important;gap:12px!important}
    #${ROOT_ID} .body>.capture-actions{border-top:0!important;padding-top:2px!important;gap:10px!important}
    #${ROOT_ID} .body .hint:empty,#${ROOT_ID} .body .mode-note:empty{display:none!important}
    #${ROOT_ID} .footer{background:var(--bg);border-top:1px solid var(--border);color:var(--faint)}
    /* capture view ends on .body: give it the panel's bottom corners, otherwise its
       opaque surface squares off the 12px radius */
    #${ROOT_ID}>.body,#${ROOT_ID}>.inspector-panel{border-radius:0 0 12px 12px}
    /* segmented controls: gray track + white pill with a hairline edge */
    #${ROOT_ID} .tabs button[aria-selected=true],#${ROOT_ID} .dm-tab[aria-selected=true],
    #${ROOT_ID} .cl-tools [role=tablist] button[aria-selected=true],#${ROOT_ID} .ie-mode [aria-pressed=true],
    #${ROOT_ID} .width-presets button[aria-pressed=true]{box-shadow:0 0 0 1px rgba(0,0,0,.06),0 1px 2px rgba(0,0,0,.06)}
    #${ROOT_ID} .tabs,#${ROOT_ID} .dm-tabs,#${ROOT_ID} .cl-tools [role=tablist],#${ROOT_ID} .ie-mode>[role=group],#${ROOT_ID} .width-presets{background:var(--muted)}
    #${ROOT_ID} .tabs button,#${ROOT_ID} .dm-tab,#${ROOT_ID} .cl-tools [role=tablist] button,#${ROOT_ID} .ie-mode [data-ie-mode]{color:var(--muted-fg)}
    #${ROOT_ID} .tabs button[aria-selected=true],#${ROOT_ID} .dm-tab[aria-selected=true],
    #${ROOT_ID} .cl-tools [role=tablist] button[aria-selected=true],#${ROOT_ID} .ie-mode [aria-pressed=true],
    #${ROOT_ID} .width-presets button[aria-pressed=true]{color:var(--fg);background:var(--bg);font-weight:500}
    /* buttons: DS primary (near-black) / secondary (white + hairline) / ghost */
    #${ROOT_ID} .capture{background:var(--primary);border-color:var(--primary);box-shadow:0 1px 2px rgba(0,0,0,.08)}
    #${ROOT_ID} .capture:hover{background:var(--primary-hover);border-color:var(--primary-hover)}
    #${ROOT_ID} .capture:active{background:#000;border-color:#000}
    #${ROOT_ID} .scope-actions .element-action{background:var(--bg);border-color:var(--border);box-shadow:0 1px 2px rgba(0,0,0,.04)}
    #${ROOT_ID} .scope-actions .element-action:hover{background:var(--bg-subtle);border-color:var(--border-2)}
    #${ROOT_ID} .download,#${ROOT_ID} .select-trigger,#${ROOT_ID} .refresh,#${ROOT_ID} .settings-button,
    #${ROOT_ID} .width-input-wrap,#${ROOT_ID} .cl-picker .cl-picker-btn{box-shadow:0 1px 2px rgba(0,0,0,.03)}
    #${ROOT_ID} .download:hover,#${ROOT_ID} .refresh:hover,#${ROOT_ID} .settings-button:hover{background:var(--muted);border-color:var(--border-2)}
    #${ROOT_ID} .actions button,#${ROOT_ID} .cl-copy,#${ROOT_ID} .tool-actions>button{box-shadow:0 1px 3px rgba(0,0,0,.10)}
    #${ROOT_ID} .feature-nav button{border-radius:8px!important}
    /* fields: DS input — focus turns the border brand blue with a soft halo */
    #${ROOT_ID} .width-input-wrap:focus-within,#${ROOT_ID} .select-trigger[aria-expanded=true],
    #${ROOT_ID} .cl-picker.on .cl-picker-btn{border-color:rgba(0,144,255,.55);box-shadow:0 0 0 3px rgba(0,144,255,.14)}
    #${ROOT_ID} .ie-field input:focus,#${ROOT_ID} .ie-field textarea:focus,#${ROOT_ID} .ie-fig-field:focus-within{border-color:rgba(0,144,255,.55);box-shadow:0 0 0 2px rgba(0,144,255,.14)}
    #${ROOT_ID} .ie-fig-field{background:var(--bg);border:1px solid var(--border);box-shadow:0 1px 2px rgba(0,0,0,.03)}
    #${ROOT_ID} .ie-fig-field:focus-within{background:var(--bg)}
    #${ROOT_ID} .ie-fig-field em,#${ROOT_ID} .ie-field em{color:var(--faint)}
    #${ROOT_ID} ::placeholder{color:var(--faint);opacity:1}
    /* surfaces inside panels */
    #${ROOT_ID} .ip-css,#${ROOT_ID} .dm-text,#${ROOT_ID} .dm-body,#${ROOT_ID} .ov-icons,#${ROOT_ID} .ov-spprev{background:var(--bg-subtle)}
    #${ROOT_ID} .dm-body,#${ROOT_ID} .ov-icons,#${ROOT_ID} .ov-spprev,#${ROOT_ID} .ov-curve{border-radius:8px}
    #${ROOT_ID} .ip-css,#${ROOT_ID} .dm-body,#${ROOT_ID} .ov-tile,#${ROOT_ID} .ov-curve,#${ROOT_ID} .ov-icons{border-color:var(--border)}
    #${ROOT_ID} #figmaStatus{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;order:1;border:0;padding:6px 8px 6px 10px;border-radius:12px;color:#363c4b;background:#f0f2f6;font-weight:500}
    #${ROOT_ID}[data-capturing] .feature-nav button:disabled{opacity:.72}
    #${ROOT_ID} #figmaStatus.working:not(.hidden){display:flex;padding:0 2px 8px;background:transparent;min-height:36px;position:relative}
    #${ROOT_ID} #figmaStatus.working::after{content:"";position:absolute;inset:auto 2px 0;height:3px;border-radius:3px;background:linear-gradient(90deg,#e1e5ef 34%,#537fc9 50%,#e1e5ef 66%) 100% 0/300% 100%;animation:w2f-progress 1.4s ease-in-out infinite}
    @keyframes w2f-progress{to{background-position:0 0}}
    #${ROOT_ID} #figmaStatus .capture-cancel{border:1px solid #dfe1e8;border-radius:16px}
    #${ROOT_ID} .capture-cancel:focus-visible{outline:2px solid #2863d4;outline-offset:2px}
    @media(prefers-reduced-motion:reduce){
      #${ROOT_ID} #figmaStatus.working::after,#${ROOT_ID} .session-icon{animation:none!important}
    }
    #${ROOT_ID} #figmaStatus.working > span:first-child{flex:1}
    #${ROOT_ID} #figmaStatus.success{color:#125438;background:#e9f6ef}
    #${ROOT_ID} #figmaStatus.warning{color:#794100;background:#fff1d8}
    #${ROOT_ID} #figmaStatus.warning > span,#${ROOT_ID}[data-state=warning] .session-text{white-space:pre-line;text-wrap:pretty}
    #${ROOT_ID} #figmaStatus.error{color:#982719;background:#ffefee}
    #${ROOT_ID} #figmaStatus .status-action{grid-row:1;color:#164ca0;height:28px;font-weight:600}
    #${ROOT_ID} .capture-elapsed:empty{display:none}
    #${ROOT_ID} #figmaStatus:not(.working) > span{min-width:0;text-wrap:pretty}
    #${ROOT_ID} .capture-elapsed{font-variant-numeric:tabular-nums;font-size:12px;color:#525969;white-space:nowrap}
    #${ROOT_ID} .capture-cancel{flex:none;min-height:28px;padding:0 12px;color:#242936;font:500 12px var(--font);cursor:pointer}
    #${ROOT_ID} .capture-cancel:disabled{cursor:wait}
    #${ROOT_ID} #figmaStatus [hidden]{display:none!important}
    /* elevation: border-led, no heavy drop shadows */
    #${ROOT_ID} .settings-panel{box-shadow:0 0 0 1px rgba(0,0,0,.04),0 18px 44px -18px rgba(0,0,0,.28)}
    #${ROOT_ID} .select-content,#${ROOT_ID} .cl-picker .cl-picker-menu{box-shadow:0 0 0 1px rgba(0,0,0,.05),0 12px 28px -12px rgba(0,0,0,.24)}
    #${ROOT_ID} .refresh-tooltip,#${ROOT_ID} .settings-tooltip,#${ROOT_ID} .setting-help-tooltip{box-shadow:0 0 0 1px rgba(0,0,0,.05),0 8px 20px -10px rgba(0,0,0,.22)}
    #${ROOT_ID} .toast{box-shadow:0 0 0 1px rgba(0,0,0,.04),0 10px 26px -12px rgba(0,0,0,.26)}
    /* dark surfaces keep light-on-dark grays so the hint stays legible */
    #${ROOT_ID} .ft-hint-txt,#${ROOT_ID} .ft-hint-txt span,#${ROOT_ID} .ft-hint-bubble i{color:#a1a1aa}
    ${loadingStyles}
    #${ROOT_ID} .dm-body.dm-busy .dm-state{display:flex;align-items:center;justify-content:center}
    /* motion: short, ease-out, honours reduced motion */
    #${ROOT_ID} button,#${ROOT_ID} .card,#${ROOT_ID} .tabs button{transition-duration:.12s}
    /* ---------- motion system: entrance choreography + pointer response ---------- */
    @keyframes w2f-row{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
    @keyframes w2f-pop{from{opacity:.45;transform:scale(.92)}to{opacity:1;transform:none}}
    /* Keep text legible on tab switches. Animate only transient feedback. */
    #${ROOT_ID} #figmaStatus:not(.hidden,.working){animation:w2f-row .14s ease-out backwards}
    /* Change only the border on card hover. Keep the controls in place.
       .select-content is position:fixed with viewport coords, and a transformed
       ancestor would turn it into that ancestor's containing block and throw the
       menu far outside the panel. */
    #${ROOT_ID} .body>.target-field,#${ROOT_ID} .body>.width-settings,#${ROOT_ID} .body>.capture-options{transition:border-color .18s ease!important}
    #${ROOT_ID} .body>.target-field:hover,#${ROOT_ID} .body>.width-settings:hover,#${ROOT_ID} .body>.capture-options:hover{border-color:var(--border-2)!important}
    /* primary action: tactile — hairline top highlight + soft lift on hover, quiet press.
       No sweeping light bar: it read as a cheap flash against the near-black surface. */
    #${ROOT_ID} #figmaCaptureBtn:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 6px 16px -10px rgba(0,0,0,.55)}
    /* Both buttons in the row share one icon gesture: same 1.05 scale on the same curve.
       They had drifted apart — the capture button nudged its icon up 1px while the element
       button scaled, so hovering one and then the other read as two different behaviours. */
    #${ROOT_ID} .scope-actions .action-icon{transition:transform .2s cubic-bezier(.16,1,.3,1)}
    #${ROOT_ID} #figmaCaptureBtn:hover .action-icon,#${ROOT_ID} .element-action:hover .action-icon{transform:scale(1.05)}
    #${ROOT_ID} .capture,#${ROOT_ID} .download,#${ROOT_ID} .refresh,#${ROOT_ID} .settings-button,#${ROOT_ID} .actions button{transition:transform .18s cubic-bezier(.16,1,.3,1),background-color .22s cubic-bezier(.16,1,.3,1),border-color .22s cubic-bezier(.16,1,.3,1),box-shadow .22s cubic-bezier(.16,1,.3,1)}
    #${ROOT_ID} .capture:active,#${ROOT_ID} .download:active,#${ROOT_ID} .refresh:active,#${ROOT_ID} .settings-button:active,#${ROOT_ID} .actions button:active,#${ROOT_ID} .ip-tools button:active{transform:scale(.985)}
    /* segmented control: the selected pill springs in */
    #${ROOT_ID} .tabs button[aria-selected=true],#${ROOT_ID} .dm-tab[aria-selected=true],
    #${ROOT_ID} .cl-tools [role=tablist] button[aria-selected=true],
    #${ROOT_ID} .ie-mode [aria-pressed=true],#${ROOT_ID} .width-presets button[aria-pressed=true]{animation:w2f-pop .24s cubic-bezier(.16,1,.3,1) backwards}
    /* dock: hover lifts, the current item springs in */
    #${ROOT_ID} .feature-nav button{transition:transform .18s cubic-bezier(.16,1,.3,1),background-color .15s ease,color .15s ease,border-color .15s ease,box-shadow .18s ease}
    #${ROOT_ID} .feature-nav button:hover{transform:translateY(-1px)}
    #${ROOT_ID} .feature-nav button:active{transform:scale(.93)}
    #${ROOT_ID} .feature-nav button[aria-current="page"]{animation:w2f-pop .26s cubic-bezier(.16,1,.3,1) backwards}
    /* no motion for users who ask for less */
    @media (prefers-reduced-motion:reduce){
      #${ROOT_ID} .body,#${ROOT_ID} .settings-panel,#${ROOT_ID} .overview-panel,
      #${ROOT_ID} .design-panel,#${ROOT_ID} .font-panel,#${ROOT_ID} .cl-panel,
      #${ROOT_ID} .inspector-panel,#${ROOT_ID} .body>*,
      #${ROOT_ID} .inspector-panel .ip-title,#${ROOT_ID} .inspector-panel .ip-section,
      #${ROOT_ID} #figmaStatus,#${ROOT_ID} .tabs button,#${ROOT_ID} .dm-tab,
      #${ROOT_ID} .ie-mode button,#${ROOT_ID} .width-presets button,
      #${ROOT_ID} .feature-nav button{animation:none!important}
      #${ROOT_ID} .body>*:hover,#${ROOT_ID} .feature-nav button:hover,
      #${ROOT_ID} #figmaCaptureBtn:hover .action-icon,#${ROOT_ID} .element-action:hover .action-icon{transform:none!important}
    }
  `;
  toolbarUI.append(dsPass);

  // ---------- Frosted glass pass ----------
  // The blur lives on #root::before, never on #root itself. backdrop-filter creates a
  // containing block for position:fixed descendants exactly like transform does, and #root
  // owns the fixed dropdowns plus the floating feature rail — painting the material on the
  // shell would drag every overlay to the shell's coordinates (same failure as v1.9.120).
  // The pseudo is a leaf box, so the whole shell can be frosted without moving a single overlay.
  const glassPass = document.createElement("style");
  glassPass.id = STYLE_ID + "-glass";
  glassPass.textContent = `
    #${ROOT_ID}{
      /* translucent twins of the DS neutrals: identical on white, frosted over page content */
      --bg:rgba(255,255,255,.62);
      --bg-subtle:rgba(255,255,255,.42);
      --muted:rgba(16,16,16,.055);
      --border:rgba(16,16,16,.09);
      --border-2:rgba(16,16,16,.16);
      --muted-fg:#575757;
      --faint:#6f6f6f;
      /* v1.9.126 玻璃材质唯一来源：三层 + 两个描边。任何表面只准引用，不准再写死数值 */
      --glass-blur:28px;--glass-sat:25%;--glass-fill:rgba(255,255,255,.95);--glass-blur-float:20px;--glass-sat-float:30%;--glass-fill-float:rgba(255,255,255,.97);--glass-fill-soft:rgba(255,255,255,.55);--glass-fill-control:rgba(255,255,255,.62);--glass-stroke:rgba(255,255,255,.70);--glass-stroke-float:rgba(255,255,255,.72);--glass-rim:inset 0 1px 0 rgba(255,255,255,.94),inset 0 0 0 1px rgba(255,255,255,.44),inset 0 -1px 0 rgba(255,255,255,.5);
      background:transparent!important;
      border-color:var(--glass-stroke)!important;
      box-shadow:0 0 0 1px rgba(16,16,16,.07),0 2px 6px -2px rgba(16,16,16,.14),0 26px 60px -26px rgba(16,16,16,.42)!important;
    }
    #${ROOT_ID}::before{
      content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:11px;
      background:var(--glass-fill);
      -webkit-backdrop-filter:blur(var(--glass-blur)) saturate(var(--glass-sat));backdrop-filter:blur(var(--glass-blur)) saturate(var(--glass-sat));
      box-shadow:var(--glass-rim);
    }
    /* v1.9.128 素材面板本身就是一层完整壳层（自带 fill/blur/描边/投影），所以素材视图下主壳层必须整体让位。
       之前只让掉了 background，::before 那层毛玻璃还在，于是两层 .95 白叠加，底色透出率从 5% 掉到 0.25%，
       肉眼看就是"页面素材这一页比别的 Tab 白一档、实一档"。同一时刻只准存在一层毛玻璃。 */
    #${ROOT_ID}[data-view="assets"]:not(.compact){border-color:transparent!important;box-shadow:none!important}
    #${ROOT_ID}[data-view="assets"]:not(.compact)::before{display:none!important}
    /* shell surfaces drop their paint so the frosted layer reads through */
    #${ROOT_ID}>.bar,#${ROOT_ID}>.body,#${ROOT_ID}>.settings-panel,#${ROOT_ID}>.cl-panel{background:transparent!important}
    #${ROOT_ID}>.bar{border-bottom-color:rgba(16,16,16,.07)!important}
    /* The DS cards already paint with var(--bg) / var(--bg-subtle), which are translucent now,
       so they need no override — only the three blocks that still hardcode #f9f9f9 do. Nothing
       here may carry !important: more specific rules still control interactive states and would
       be swallowed, killing the card feedback. */
    #${ROOT_ID} .ov-icons,#${ROOT_ID} .ov-sizebox,#${ROOT_ID} .ov-spprev{background:var(--glass-fill-soft)}
    /* layers that live outside the shell have to frost themselves */
    #${ROOT_ID} .select-content,#${ROOT_ID} .cl-picker-menu,#${ROOT_ID} .refresh-tooltip,
    #${ROOT_ID} .settings-tooltip,#${ROOT_ID} .setting-help-tooltip,#${ROOT_ID} .ie-hover-tip{
      background:var(--glass-fill-float)!important;
      border-color:var(--glass-stroke-float)!important;
      -webkit-backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));
      box-shadow:0 12px 30px -14px rgba(16,16,16,.35),0 0 0 1px rgba(16,16,16,.06)!important;
    }
    #${ROOT_ID} .refresh-tooltip::before,#${ROOT_ID} .settings-tooltip:after,
    #${ROOT_ID} .ie-hover-tip::before,#${ROOT_ID} .setting-help-tooltip::before{background:var(--glass-fill-float)!important}
    #${ROOT_ID} .feature-nav button{
      background:var(--glass-fill-float)!important;
      border-color:var(--glass-stroke-float)!important;
      -webkit-backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));
      box-shadow:0 0 0 1px rgba(16,16,16,.06),0 8px 18px -12px rgba(16,16,16,.4)!important;
    }
    /* no frost support: fall back to the opaque DS surfaces */
    @supports not ((backdrop-filter:blur(2px)) or (-webkit-backdrop-filter:blur(2px))){
      #${ROOT_ID}{background:#fff!important;border-color:var(--border)!important}
      #${ROOT_ID}::before{display:none}
      #${ROOT_ID}>.bar,#${ROOT_ID}>.body{background:var(--bg-subtle)!important}
    }
    @media (prefers-reduced-transparency:reduce){
      #${ROOT_ID}{background:#fff!important}
      #${ROOT_ID}::before{display:none}
      #${ROOT_ID} .select-content,#${ROOT_ID} .cl-picker-menu,#${ROOT_ID} .refresh-tooltip,
      #${ROOT_ID} .settings-tooltip,#${ROOT_ID} .setting-help-tooltip,#${ROOT_ID} .ie-hover-tip,
      #${ROOT_ID} #figmaStatus,#${ROOT_ID} .feature-nav button{background:#fff!important;-webkit-backdrop-filter:none;backdrop-filter:none}
      #${ROOT_ID}>.bar,#${ROOT_ID}>.body{background:#fff!important}
    }
  `;
  toolbarUI.append(glassPass);
  if (!inspectorAgent && window.__w2fCaptureGlass?.GlassLayer && window.__w2fMountGlassControls) {
    try {
      glassControls = window.__w2fMountGlassControls(root, assetBrowser.host, lifecycle.signal, captureIcons);
    } catch (error) {
      console.warn("Liquid Glass controls unavailable:", error);
    }
  }

  function installToolbarDocking(root,nav,assetBrowser,signal){
    let corner='tr',drag=null,free=null,snapFrame=0,dragFrame=0;
    const asset=assetBrowser.host;
    const css=document.createElement('style');css.textContent=`#${ROOT_ID} .bar{cursor:grab;touch-action:none}#${ROOT_ID}[data-dragging] .bar{cursor:grabbing}#${ROOT_ID} .feature-nav{max-height:calc(100vh - 24px);overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:2px}#${ROOT_ID} .feature-nav button{flex-shrink:0}#${ROOT_ID}[data-dragging]{user-select:none}`;root.append(css);
    css.textContent+=`#${ROOT_ID} .body{min-width:0;grid-template-columns:minmax(0,1fr)}#${ROOT_ID} .body>*,#${ROOT_ID} .scope-header,#${ROOT_ID} .scope-tools{min-width:0}#${ROOT_ID} .refresh-tooltip{display:none}#${ROOT_ID} .refresh-wrap:hover .refresh-tooltip,#${ROOT_ID} .refresh-wrap:focus-within .refresh-tooltip{display:block;position:absolute;left:auto;right:0;max-width:240px}#${ROOT_ID} .ip-scroll{overflow-x:hidden;overflow-anchor:none}#${ROOT_ID} .ip-status:empty{display:none}#${ROOT_ID} .ip-measure-info{display:none}#${ROOT_ID} .ip-measure-info[data-measured]{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:6px 16px!important}#${ROOT_ID} .ip-tools{padding-bottom:4px}#${ROOT_ID} .ie-mode{padding-top:4px}`;
    css.textContent+=`#${ROOT_ID}:is([data-view=assets],[data-view=inspect],[data-view=design],[data-view=fonts],[data-view=colors],[data-view=overview]):not(.compact){height:min(560px,calc(100vh - 32px))!important;display:flex;flex-direction:column}#${ROOT_ID}:is([data-view=inspect],[data-view=design],[data-view=fonts],[data-view=colors],[data-view=overview])>.bar{flex-shrink:0}#${ROOT_ID}:is([data-view=design],[data-view=fonts],[data-view=colors],[data-view=overview])>:is(.design-panel,.font-panel,.cl-panel,.overview-panel){height:auto!important;min-height:0;flex:1}#${ROOT_ID} .ip-measure-info{display:none!important}#${ROOT_ID} .ie-mode{padding:0 16px 12px!important}#${ROOT_ID} .ie-mode>[role=group]{flex:1;min-width:0;gap:2px;padding:2px;border:0;border-radius:8px;background:var(--muted)}#${ROOT_ID} .ie-mode [data-ie-mode]{flex:1;min-width:0;height:26px;padding:0 8px;border-radius:6px;font:500 12px/18px var(--font);color:var(--muted-fg)}#${ROOT_ID} .ie-mode [aria-pressed=true]{background:var(--bg);color:var(--fg);box-shadow:var(--shadow-sm)}`;
    asset.style.height='min(560px,calc(100vh - 32px))';
    const assetHeader=asset.shadowRoot.querySelector('header');assetHeader.style.cursor='grab';assetHeader.style.touchAction='none';
    root.querySelector('.bar').title='拖动标题栏移动插件，松手吸附到四角或边缘中点';assetHeader.title='拖动标题栏移动插件，松手吸附到四角或边缘中点';
    function stopSnap(){cancelAnimationFrame(snapFrame);snapFrame=0;}
    function settle(){
      stopSnap();
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){free=null;layout();return;}
      const panel=root.dataset.view==='assets'?asset:root,r=panel.getBoundingClientRect(),start={x:r.left,y:r.top},started=performance.now();
      const tick=now=>{
        if(signal.aborted)return;
        const current=(root.dataset.view==='assets'?asset:root).getBoundingClientRect(),target=dockPoint(corner,current.width,current.height),progress=Math.min(1,(now-started)/240),ease=1-Math.pow(1-progress,3);
        free={x:start.x+(target.x-start.x)*ease,y:start.y+(target.y-start.y)*ease};layout();
        if(progress<1)snapFrame=requestAnimationFrame(tick);else{snapFrame=0;free=null;layout();}
      };
      snapFrame=requestAnimationFrame(tick);
    }
    signal.addEventListener('abort',stopSnap,{once:true});
    function dockPoint(key,w,h){
      const left=12,right=Math.max(8,innerWidth-w-12),top=16,bottom=Math.max(12,innerHeight-h-12);
      const centerX=Math.max(8,(innerWidth-w)/2),centerY=Math.max(12,(innerHeight-h)/2);
      return {x:key.endsWith('l')?left:key.endsWith('r')?right:centerX,y:key.startsWith('t')?top:key.startsWith('b')?bottom:centerY};
    }
    function layout(){
      if(root.classList.contains('compact'))return;
      const inAssets=root.dataset.view==='assets',panel=inAssets?asset:root,r=panel.getBoundingClientRect(),w=r.width||336,h=r.height||480,left=corner.endsWith('l'),bottom=corner.startsWith('b');
      const point=dockPoint(corner,w,h);
      const x=free?Math.max(8,Math.min(free.x,Math.max(8,innerWidth-w-8))):point.x;
      const y=free?Math.max(8,Math.min(free.y,Math.max(8,innerHeight-h-8))):point.y;
      for(const p of [root,asset]){p.style.left=x+'px';p.style.top=y+'px';p.style.right='auto';p.style.bottom='auto';}
      const actual=panel.getBoundingClientRect(),vw=document.documentElement.clientWidth||innerWidth;const navRight=free?actual.left<46:left;const navOrigin=nav.getBoundingClientRect().left-(parseFloat(nav.style.left)||0);nav.style.left=((navRight?Math.min(vw-44,actual.right+10):Math.max(8,actual.left-46))-navOrigin)+'px';nav.style.right='auto';
      const nh=Math.min(nav.scrollHeight,innerHeight-24);nav.style.top=Math.max(12,Math.min(y,innerHeight-nh-12))+'px';
      root.dataset.dock=corner;
    }
    function cancelDragFrame(){
      cancelAnimationFrame(dragFrame);
      dragFrame=0;
    }
    signal.addEventListener('abort',cancelDragFrame,{once:true});
    function down(e){if(e.button!==0||captureBusy||root.classList.contains('compact')||e.composedPath().some(n=>n instanceof Element&&n.matches('button,input,a,select,textarea')))return;stopSnap();const r=(root.dataset.view==='assets'?asset:root).getBoundingClientRect();free={x:r.left,y:r.top};drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false,corner};e.preventDefault();e.stopPropagation();}
    root.querySelector('.bar').addEventListener('pointerdown',down,{signal});assetHeader.addEventListener('pointerdown',down,{signal});
    document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;drag.moved=true;root.setAttribute('data-dragging','');free={x:drag.left+e.clientX-drag.x,y:drag.top+e.clientY-drag.y};e.preventDefault();e.stopImmediatePropagation();
      if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;layout();});
    },{capture:true,signal});
    function finish(e,cancel){if(!drag||e.pointerId!==drag.id)return;
      if(dragFrame){cancelDragFrame();layout();}
      if(drag.moved&&!cancel){const r=(root.dataset.view==='assets'?asset:root).getBoundingClientRect();corner=['tl','tc','tr','ml','mr','bl','bc','br'].reduce((best,key)=>{const point=dockPoint(key,r.width,r.height),distance=(point.x-r.left)**2+(point.y-r.top)**2;return distance<best.distance?{key,distance}:best;},{key:corner,distance:Infinity}).key;}const animate=drag.moved&&!cancel;drag=null;root.removeAttribute('data-dragging');if(animate)settle();else{free=null;layout();}}
    document.addEventListener('pointerup',e=>finish(e,false),{capture:true,signal});document.addEventListener('pointercancel',e=>finish(e,true),{capture:true,signal});
    window.addEventListener('blur',()=>{stopSnap();cancelDragFrame();drag=null;free=null;root.removeAttribute('data-dragging');layout();},{signal});
    window.addEventListener('resize',layout,{signal});
    const observer=new ResizeObserver(layout);observer.observe(root);observer.observe(asset);observer.observe(document.documentElement);signal.addEventListener('abort',()=>observer.disconnect(),{once:true});return {layout};
  }

  function installInspectorFrames({root,inspector,signal,copy,agent}) {
    const type='W2F_INSPECTOR_FRAMES',delivery='W2F_INSPECTOR_DELIVERY';
    const send=data=>chrome.runtime.sendMessage({type,...data}).catch(()=>({ok:false}));
    const mode=()=>inspector.panel.querySelector('[data-ie-mode][aria-pressed=true]')?.dataset.ieMode||'inspect';
    const paused=()=>inspector.panel.querySelector('[data-ie-pause]')?.getAttribute('aria-pressed')==='true';
    if(agent){
      window.__w2fInspectorFramesAgent=true;
      let token=null,serial=0,last='',selected=false,timer=0,configured=false,escaped=false;
      const ids=new WeakMap(),nodes=new Map();
      function markup(element){
        for(const el of [element,...element.querySelectorAll('*')]){
          let id=ids.get(el);if(!id){id=String(++serial);ids.set(el,id);el.setAttribute('data-w2f-remote-id',id);}nodes.set(id,el);
        }
        const clone=element.cloneNode(true),original=[element,...element.querySelectorAll('*')],clones=[clone,...clone.querySelectorAll('*')];
        original.forEach((el,i)=>{const c=clones[i];if(el instanceof HTMLInputElement){c.setAttribute('value',el.value);c.toggleAttribute('checked',el.checked);}else if(el instanceof HTMLTextAreaElement)c.textContent=el.value;else if(el instanceof HTMLOptionElement)c.toggleAttribute('selected',el.selected);});
        return clone.outerHTML;
      }
      function publish(force=false){
        timer=0;if(!token||!configured||signal.aborted)return;
        const host=root.querySelector('[data-w2f-color-picker]');
        const data={html:markup(inspector.panel),palette:host?.shadowRoot?[...host.shadowRoot.children].map(markup).join(''):'',mode:mode(),paused:paused()};
        const signature=JSON.stringify(data);if(signature!==last||force||escaped){last=signature;send({action:'snapshot',token,data,selected,escaped});selected=false;escaped=false;}
        // Detached controls must not keep old DOM and page elements alive.
        for(const [id,node] of nodes)if(!node.isConnected)nodes.delete(id);
      }
      function queue(){if(!timer)timer=setTimeout(()=>publish(),35);}
      const observer=new MutationObserver(queue);observer.observe(root,{subtree:true,attributes:true,childList:true,characterData:true});
      root.addEventListener('w2f-inspector-selection',()=>{selected=true;queue();},{signal});
      window.addEventListener('keydown',e=>{if(configured&&e.key==='Escape'&&mode()==='inspect'){escaped=true;queue();}},{capture:true,signal});
      function event(e){
        const node=nodes.get(String(e.id));if(!node?.isConnected||(!root.contains(node)&&!root.querySelector('[data-w2f-color-picker]')?.shadowRoot?.contains(node)))return;
        if(typeof e.value==='string'&&'value'in node)node.value=e.value;
        if(typeof e.checked==='boolean'&&'checked'in node)node.checked=e.checked;
        const options={bubbles:true,cancelable:true,composed:true};
        if(e.kind==='click'){if(!node.disabled)node.click();}
        else if(['input','change','compositionend'].includes(e.kind))node.dispatchEvent(new Event(e.kind,options));
        else if(['focusin','focusout'].includes(e.kind))node.dispatchEvent(new FocusEvent(e.kind,options));
        else if(e.kind==='keydown')node.dispatchEvent(new KeyboardEvent('keydown',{...options,key:e.key,code:e.code,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,altKey:e.altKey}));
        else if(e.kind==='dismiss')inspector.panel.dispatchEvent(new PointerEvent('pointerdown',options));
        else if(e.kind==='eyeColor'&&/^#[a-f0-9]{6}$/i.test(e.value)){
          const ui=root.querySelector('[data-w2f-color-picker]')?.shadowRoot;
          if(ui){const format=ui.querySelector('[data-format]');format.value='HEX';format.dispatchEvent(new Event('change',options));const input=ui.querySelector('[data-component="0"]');input.value=e.value.slice(1);input.dispatchEvent(new Event('input',options));}
        }else if(e.kind==='sv'){
          // The parent owns the real pointer capture. Reuse the local colour
          // handler with coordinates relative to the agent's own palette.
          const r=node.getBoundingClientRect();
          const old=node.setPointerCapture;node.setPointerCapture=()=>{};
          try{node.dispatchEvent(new PointerEvent('pointerdown',{...options,pointerId:1,clientX:r.left+r.width*e.x,clientY:r.top+r.height*e.y}));node.dispatchEvent(new PointerEvent('pointerup',{...options,pointerId:1}));}finally{node.setPointerCapture=old;}
        }
        queue();
      }
      const listener=(msg,_sender,reply)=>{
        if(msg?.type!==delivery)return;
        if(msg.action==='configure'){
          if(token&&token!==msg.token&&msg.state?.on===false)return;
          token=msg.token;configured=msg.state?.on!==false;
          inspector.configure({...msg.state,clear:!!msg.state?.clear||!!msg.reset});if(msg.state?.clear||msg.reset)selected=false;last='';queue();reply({ok:true});
        }else if(msg.token===token&&msg.action==='event'){event(msg.event||{});reply({ok:true});}
      };
      chrome.runtime.onMessage.addListener(listener);
      signal.addEventListener('abort',()=>{observer.disconnect();clearTimeout(timer);chrome.runtime.onMessage.removeListener(listener);delete window.__w2fInspectorFramesAgent;},{once:true});
      return {sync(){},copy:text=>send({token,action:'copy',text}).then(r=>!!r?.ok)};
    }
    let token=null,remote=null,mirror=null,palette=null,busy=false,heartbeat=0,pickEnabled=true,pending=Promise.resolve();
    const localPanel=inspector.panel;
    function state(extra={}){return {on:true,mode:mode(),paused:paused(),picking:pickEnabled,...extra};}
    function clearMirror(){remote=null;delete root.dataset.inspectorRemote;mirror?.remove();mirror=null;palette?._disposeDragging?.();palette?.remove();palette=null;localPanel.style.removeProperty('display');}
    function command(event){if(!remote||!token)return;const frameId=remote,current=token;pending=pending.then(()=>current===token?send({token:current,action:'event',frameId,event}):null);}
    // Preserve the focused input, selection, scroll position and pointer capture
    // while the agent updates measured values and undo/redo state.
    function patch(old,node){
      if(old.nodeType!==node.nodeType||old.nodeName!==node.nodeName||(old.nodeType===1&&old.dataset.w2fRemoteId!==node.dataset.w2fRemoteId)){old.replaceWith(node.cloneNode(true));return;}
      if(old.nodeType===3){if(old.data!==node.data)old.data=node.data;return;}
      if(old.nodeType!==1)return;
      for(const attr of [...old.attributes])if(!node.hasAttribute(attr.name))old.removeAttribute(attr.name);
      for(const attr of node.attributes)if(old.getAttribute(attr.name)!==attr.value)old.setAttribute(attr.name,attr.value);
      const focused=(old.getRootNode().activeElement===old);
      if('value'in old&&!focused)old.value=node.value;
      if(old instanceof HTMLInputElement)old.checked=node.checked;
      const list=[...node.childNodes];for(let i=0;i<list.length;i++){if(old.childNodes[i])patch(old.childNodes[i],list[i]);else old.append(list[i].cloneNode(true));}
      while(old.childNodes.length>list.length)old.lastChild.remove();
    }
    function bind(host){
      const handle=e=>{
        const node=e.composedPath().find(n=>n instanceof Element&&n.dataset.w2fRemoteId);
        if(!node)return;
        if(e.type==='input'&&e.isComposing)return;
        if(e.type==='click'){
          const button=node.closest('button,[data-pick]');
          if(!button)return;
          e.preventDefault();e.stopImmediatePropagation();
          if(button.hasAttribute('data-eye')&&window.EyeDropper){new EyeDropper().open().then(color=>command({kind:'eyeColor',id:button.dataset.w2fRemoteId,value:color.sRGBHex})).catch(()=>{});return;}
          if(button.dataset.ieMode){const key=button.dataset.ieMode;inspector.configure(state({mode:key}));send({token,action:'state',except:remote,state:state({mode:key,clear:true})});}
          if(button.hasAttribute('data-pick')){
            const picking=button.getAttribute('aria-pressed')!=='true';
            pickEnabled=picking;
            send({token,action:'state',except:remote,state:state({picking,clear:false})});
            inspector.configure(state({picking}));
          }
          command({kind:'click',id:button.dataset.w2fRemoteId});return;
        }
        if(e.type==='keydown'){
          if(['ArrowUp','ArrowDown'].includes(e.key)&&!e.isComposing&&node.matches('input[data-ie-field]')&&node.dataset.ieType!=='color'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopImmediatePropagation();command({kind:e.type,id:node.dataset.w2fRemoteId,key:e.key,code:e.code,shiftKey:e.shiftKey});return;}
          if(e.key==='Enter'&&!e.isComposing&&node.matches('input[data-ie-field]')){e.preventDefault();node.blur();return;}
          const input=node.matches('input,textarea,select,[contenteditable=true]');
          if(e.key==='Escape'||(!input&&(e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase()))){e.preventDefault();e.stopImmediatePropagation();command({kind:e.type,id:node.dataset.w2fRemoteId,key:e.key,code:e.code,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,altKey:e.altKey});}
          else if(node.classList.contains('sv')&&e.key.startsWith('Arrow')){e.preventDefault();command({kind:e.type,id:node.dataset.w2fRemoteId,key:e.key,shiftKey:e.shiftKey});}
          return;
        }
        command({kind:e.type,id:node.dataset.w2fRemoteId,value:node.value,checked:node.checked});
      };
      for(const event of ['click','input','change','compositionend','focusin','focusout','keydown'])host.addEventListener(event,handle,{capture:true,signal});
      let dragging=null;
      const point=e=>{const sv=e.composedPath().find(n=>n?.classList?.contains('sv'));if(!sv&&!dragging)return;const el=sv||dragging,r=el.getBoundingClientRect();e.preventDefault();command({kind:'sv',id:el.dataset.w2fRemoteId,x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))});};
      host.addEventListener('pointerdown',e=>{const sv=e.composedPath().find(n=>n?.classList?.contains('sv'));if(sv){dragging=sv;sv.setPointerCapture(e.pointerId);point(e);}},{signal});
      host.addEventListener('pointermove',e=>{if(dragging)point(e);},{signal});
      host.addEventListener('pointerup',()=>dragging=null,{signal});host.addEventListener('pointercancel',()=>dragging=null,{signal});
    }
    function show(data){
      if(!mirror){mirror=document.createElement('section');mirror.className='inspector-panel';root.append(mirror);bind(mirror);}
      const template=document.createElement('template');template.innerHTML=data.html;
      const previousScroll=mirror.querySelector('.ip-scroll')?.scrollTop;
      patch(mirror,template.content.firstElementChild);
      if(previousScroll!==undefined){const scroller=mirror.querySelector('.ip-scroll');if(scroller)scroller.scrollTop=previousScroll;}
      // Initial patch replaces a shell without an id. Reacquire the actual node.
      if(!mirror.isConnected){mirror=root.querySelector('.inspector-panel:not([data-w2f-local-inspector])');bind(mirror);}
      mirror.hidden=false;localPanel.style.setProperty('display','none','important');
      if(data.palette){
        if(!palette){palette=document.createElement('div');palette.setAttribute('data-w2f-color-picker','remote');palette.setAttribute('data-figma-capture-ignore','1');root.append(palette);palette.attachShadow({mode:'open'});glassControls?.addShadow(palette.shadowRoot);bind(palette.shadowRoot);installPaletteDragging(palette,signal);}
        const p=document.createElement('template');p.innerHTML=data.palette;
        const children=[...p.content.children];children.forEach((child,i)=>{if(palette.shadowRoot.children[i])patch(palette.shadowRoot.children[i],child);else palette.shadowRoot.append(child.cloneNode(true));});
        while(palette.shadowRoot.children.length>children.length)palette.shadowRoot.lastElementChild.remove();
        const r=root.getBoundingClientRect(),width=Math.min(264,innerWidth-24);
        palette.style.cssText='position:fixed;display:block;pointer-events:auto;z-index:2147483647;width:'+width+'px;left:'+(r.left-width-64>=8?r.left-width-64:Math.max(8,Math.min(r.left,innerWidth-width-8)))+'px;top:'+Math.max(8,Math.min(r.top+90,innerHeight-430))+'px';palette._restoreDragPosition?.();
      }else{palette?.remove();palette=null;}
    }
    localPanel.setAttribute('data-w2f-local-inspector','1');
    const listener=(msg,_sender,reply)=>{
      if(msg?.type!==delivery||msg.token!==token)return;
      if(msg.action==='copy'){copy(msg.text).then(ok=>reply({ok}));return true;}
      if(msg.action!=='snapshot'||root.dataset.view!=='inspect'||root.classList.contains('compact'))return;
      if(msg.escaped){pickEnabled=false;inspector.configure(state({picking:false,clear:true}));send({token,action:'state',state:state({picking:false,clear:true})});}
      if(msg.selected){
        if(remote!==msg.frameId){
          inspector.configure(state({clear:true}));
          send({token,action:'state',except:msg.frameId,state:state({clear:true})});
        }
        remote=msg.frameId;root.dataset.inspectorRemote=String(remote);
      }
      if(remote===msg.frameId){show(msg.data);if(msg.data.paused!==paused()){inspector.configure(state({paused:msg.data.paused,clear:true}));send({token,action:'state',except:remote,state:state({paused:msg.data.paused,clear:true})});}}
    };
    chrome.runtime.onMessage.addListener(listener);
    root.addEventListener('w2f-inspector-selection',()=>{if(!token)return;clearMirror();send({token,action:'state',state:state({clear:true})});},{signal});
    localPanel.addEventListener('click',e=>{if(!token)return;const b=e.target.closest('[data-ie-mode],[data-ie-pause],[data-pick]');if(b)queueMicrotask(()=>{pickEnabled=localPanel.querySelector('[data-pick]').getAttribute('aria-pressed')==='true';send({token,action:'state',state:state({clear:false})});});},{signal});
    window.addEventListener('pointerdown',e=>{if(palette&&!e.composedPath().includes(palette)&&!e.composedPath().some(n=>n?.dataset?.ieColor))command({kind:'dismiss',id:mirror?.dataset.w2fRemoteId});},{capture:true,signal});
    async function discover(){
      if(!token||busy)return;busy=true;const current=token;
      try{const result=await send({token:current,action:'start',state:state()});if(current===token&&remote&&!result.frames?.includes(remote)){clearMirror();inspector.configure(state({clear:true}));}}finally{busy=false;}
    }
    function stop(){clearInterval(heartbeat);heartbeat=0;const current=token;token=null;clearMirror();if(current)send({token:current,action:'stop'});}
    root.addEventListener('w2f-before-capture',stop,{signal});
    root.addEventListener('w2f-after-capture',()=>sync(),{signal});
    signal.addEventListener('abort',()=>{stop();chrome.runtime.onMessage.removeListener(listener);},{once:true});
    function sync(){
      const on=root.dataset.view==='inspect'&&!root.classList.contains('compact');
      if(!on){if(token)stop();return;}
      if(!token){pickEnabled=true;token=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-');discover();heartbeat=setInterval(discover,1400);}
    }
    return {sync};
  }

  function installPaletteDragging(host,signal){
    let drag=null,position=null,suppressClickUntil=0;
    const clamp=()=>{if(!position||!host.isConnected)return;const r=host.getBoundingClientRect();position.x=Math.max(8,Math.min(position.x,Math.max(8,innerWidth-r.width-8)));position.y=Math.max(8,Math.min(position.y,Math.max(8,innerHeight-r.height-8)));host.style.left=position.x+'px';host.style.top=position.y+'px';};
    host._restoreDragPosition=clamp;
    const swallowClick=e=>{if(Date.now()<suppressClickUntil){suppressClickUntil=0;e.preventDefault();e.stopImmediatePropagation();}};
    window.addEventListener('click',swallowClick,{capture:true,signal});
    host.addEventListener('pointerdown',e=>{const path=e.composedPath();if(e.button!==0||!path.some(n=>n?.classList?.contains('head'))||path.some(n=>n instanceof Element&&n.matches('button,input,select,textarea')))return;const r=host.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};e.preventDefault();e.stopPropagation();host.setPointerCapture(e.pointerId);host.style.cursor='grabbing';},{signal});
    host.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();e.stopPropagation();position={x:drag.left+e.clientX-drag.x,y:drag.top+e.clientY-drag.y};clamp();},{signal});
    const finish=e=>{if(!drag||e.pointerId!==drag.id)return;suppressClickUntil=Date.now()+350;drag=null;host.style.removeProperty('cursor');if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);};
    host.addEventListener('pointerup',finish,{signal});host.addEventListener('pointercancel',finish,{signal});host.addEventListener('lostpointercapture',()=>{drag=null;host.style.removeProperty('cursor');},{signal});
    window.addEventListener('resize',clamp,{signal});
    host._disposeDragging=()=>{window.removeEventListener('resize',clamp);window.removeEventListener('click',swallowClick,true);};
    return ()=>{if(position){clamp();return true;}return false;};
  }

  function installElementInspector({root,nav,signal,copy,ic,open}) {
    const button=document.createElement('button');button.type='button';button.className='inspect-button';button.title='检查元素';button.setAttribute('aria-label','检查元素');button.innerHTML=ic('scan-eye')+'<span class="inspect-new" aria-hidden="true">NEW</span><span class="inspect-glow" aria-hidden="true"></span>';nav.querySelector('.assets-entry').after(button);
    const inspectorSeenKey='w2fInspectorIntroSeen';
    const hideInspectorIntro=()=>button.querySelectorAll('.inspect-new,.inspect-glow').forEach(node=>node.remove());
    // Wait for extension-wide state before showing decoration, avoiding a flash on later visits.
    const introNodes=[...button.querySelectorAll('.inspect-new,.inspect-glow')];introNodes.forEach(node=>node.hidden=true);
    let inspectorIntroClicked=false;
    try{chrome.storage.local.get(inspectorSeenKey,result=>{if(inspectorIntroClicked||result?.[inspectorSeenKey])hideInspectorIntro();else introNodes.forEach(node=>node.hidden=false);});}catch{introNodes.forEach(node=>node.hidden=false);}
    button.addEventListener('click',()=>{inspectorIntroClicked=true;hideInspectorIntro();try{const pending=chrome.storage.local.set({[inspectorSeenKey]:true});pending?.catch?.(()=>{});}catch{}},{signal});
    const inspectorIntroChanged=(changes,area)=>{if(area==='local'&&changes[inspectorSeenKey]?.newValue)hideInspectorIntro();};
    try{chrome.storage.onChanged.addListener(inspectorIntroChanged);signal.addEventListener('abort',()=>{try{chrome.storage.onChanged.removeListener(inspectorIntroChanged);}catch{}},{once:true});}catch{}

    const panel=document.createElement('section');panel.className='inspector-panel';panel.hidden=true;panel.innerHTML='<div class="ip-tools"><b>检查元素</b><button type="button" data-pick>选择元素</button></div><p class="ip-status" role="status" aria-live="polite">点击选择元素，在网页中查看样式。Esc 取消。</p><div class="ip-scroll"><div class="ip-empty">尚未选择元素</div><div class="ip-detail" hidden></div></div>';root.append(panel);
    const style=document.createElement('style');style.textContent=`
    #${ROOT_ID}[data-view=inspect]>.body,#${ROOT_ID}[data-view=inspect]>.settings-panel,#${ROOT_ID}[data-view=inspect]>.feature-header{display:none!important}
    #${ROOT_ID}[data-view=inspect]:not(.compact){height:min(560px,calc(100vh - 32px));display:flex;flex-direction:column}
    #${ROOT_ID} .inspector-panel{display:none;flex:1;min-height:0;flex-direction:column;overflow:hidden}
    #${ROOT_ID}[data-view=inspect]>.inspector-panel:not([hidden]){display:flex}
    #${ROOT_ID} .inspector-panel [hidden]{display:none!important}
    #${ROOT_ID} .ip-tools{padding:12px 16px 8px;display:flex;align-items:center;justify-content:space-between;gap:8px}
    #${ROOT_ID} .ip-status{margin:0;padding:0 16px 10px;color:var(--muted-fg);font:400 11px/17px var(--font);border-bottom:1px solid var(--border)}
    #${ROOT_ID} .ip-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 16px 16px}
    #${ROOT_ID} .ip-empty{padding:42px 8px;text-align:center;color:var(--muted-fg)}
    #${ROOT_ID} .inspector-panel button{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:4px 8px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--fg-2);font:500 12px/18px var(--font);cursor:pointer}
    #${ROOT_ID} .inspector-panel button:hover{background:var(--muted)}#${ROOT_ID} .inspector-panel button:focus-visible{outline:2px solid #0090ff;outline-offset:2px}
    #${ROOT_ID} .inspector-panel button.is-ok{color:var(--success);background:#f0f8f4}
    #${ROOT_ID} .ip-title{display:flex;gap:8px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border)}
    #${ROOT_ID} .ip-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;font-weight:600}
    #${ROOT_ID} .ip-size{flex:none;font-size:11px;color:var(--muted-fg)}
    #${ROOT_ID} .ip-section{padding:12px 0;border-bottom:1px solid var(--border)}
    #${ROOT_ID} .ip-section:last-of-type{border-bottom:0}
    #${ROOT_ID} .ip-section h3{margin:0 0 10px;font:600 12px/18px var(--font);color:var(--muted-fg)}
    #${ROOT_ID} .ip-section dl{display:grid;grid-template-columns:60px minmax(0,1fr);gap:7px 10px;margin:0;font:400 12px/18px var(--font)}
    #${ROOT_ID} .ip-section dt{color:var(--muted-fg)}#${ROOT_ID} .ip-section dd{margin:0;overflow-wrap:anywhere;min-width:0}
    #${ROOT_ID} .ip-box{position:relative;box-sizing:border-box;padding:22px 22px;border:1px solid #ff943d;border-radius:8px;background:repeating-linear-gradient(135deg,#fff4e8 0px,#fff4e8 5px,#ffb36b 5px,#ffb36b 6px);color:#9a4200;font:400 10px/14px var(--mono)}
    #${ROOT_ID} .ip-box .ip-box{border-color:#94a3b8;background:#e8edf3;color:#475569}
    #${ROOT_ID} .ip-box .ip-box .ip-box{border-color:#22c55e;background:repeating-linear-gradient(135deg,#effff3 0px,#effff3 5px,#86efac 5px,#86efac 6px);color:#18794e}
    #${ROOT_ID} .ip-label{position:absolute;left:3px;top:1px;font:italic 9px/12px var(--font)}
    #${ROOT_ID} .ip-edge{position:absolute;font:400 10px/12px var(--mono);text-align:center}
    #${ROOT_ID} .ip-top{top:8px;left:50%;transform:translateX(-50%)}#${ROOT_ID} .ip-bottom{bottom:4px;left:50%;transform:translateX(-50%)}#${ROOT_ID} .ip-left{left:2px;top:50%;transform:translateY(-50%)}#${ROOT_ID} .ip-right{right:2px;top:50%;transform:translateY(-50%)}
    #${ROOT_ID} .ip-content{text-align:center;padding:12px 0;border:1px dashed #0090ff;border-radius:5px;background:#e0f3ff;color:#0068b5;font:600 11px/16px var(--mono)}
    #${ROOT_ID} .ip-layout{margin-top:12px!important}
    #${ROOT_ID} .ip-color{display:flex;align-items:center;gap:5px;flex-wrap:wrap}#${ROOT_ID} .ip-color i{display:block;width:14px;height:14px;border:1px solid #8d8d8d;border-radius:4px;flex:none}
    #${ROOT_ID} .ip-color button{padding:2px 4px;margin-left:auto}#${ROOT_ID} .ip-color svg{width:12px;height:12px}
    #${ROOT_ID} .ip-csshead{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}#${ROOT_ID} .ip-csshead h3{margin:0}
    #${ROOT_ID} .inspector-panel .ip-css{all:initial!important;box-sizing:border-box!important;display:block!important;position:static!important;float:none!important;width:100%!important;min-width:0!important;max-width:100%!important;height:auto!important;max-height:none!important;margin:0!important;padding:10px!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:normal!important;overflow:auto!important;background:var(--bg-subtle)!important;background-image:none!important;border:1px solid var(--border)!important;border-radius:6px!important;box-shadow:none!important;transform:none!important;color:var(--fg-2)!important;font:400 11px/17px var(--mono)!important;text-align:left!important;text-indent:0!important;text-shadow:none!important;letter-spacing:normal!important;line-break:auto!important;columns:auto!important}
    #${ROOT_ID} .inspector-panel .ip-css::before,#${ROOT_ID} .inspector-panel .ip-css::after{content:none!important;display:none!important}
    #${ROOT_ID} .inspector-panel .ip-scroll{min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important;position:relative}
    #${ROOT_ID} .inspector-panel .ip-detail,#${ROOT_ID} .inspector-panel .ip-section{display:block;min-width:0;max-width:100%}
    #${ROOT_ID} .inspector-panel .ip-section dt{font-weight:400;font-size:11px;line-height:18px;margin:0;padding:0}
    #${ROOT_ID} .inspector-panel .ip-section dd{font-weight:400;font-size:11px;line-height:18px;margin:0;padding:0}
    #${ROOT_ID} .inspector-panel .ie-footer{position:relative;z-index:3;flex-shrink:0}
    #${ROOT_ID} .ip-css{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:10px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:6px;font:400 11px/17px var(--mono)}
    #${ROOT_ID} .ip-contrast{display:flex;align-items:center;gap:10px}#${ROOT_ID} .ip-contrast strong{font-size:20px}#${ROOT_ID} .ip-contrast small{display:block;color:var(--muted-fg);font-size:10px}#${ROOT_ID} .ip-rating{margin-left:auto;padding:3px 6px;background:var(--muted);border-radius:20px;font-size:10px}
    #${ROOT_ID} .ip-aa{width:36px;height:36px;display:grid;place-items:center;border:1px solid var(--border);border-radius:6px;font-size:18px;font-weight:600}
    `;root.append(style);
    const detail=panel.querySelector('.ip-detail'),empty=panel.querySelector('.ip-empty'),status=panel.querySelector('.ip-status'),pickButton=panel.querySelector('[data-pick]');
    let active=false,selected=null,hovered=null,overlay=null,raf=0,editor=null;
    const html=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const num=v=>parseFloat(v)||0,fmt=v=>String(Math.round(v*100)/100);
    const own=el=>!el||root.contains(el)||el.closest?.('[data-figma-capture-ignore]')||overlay?.contains(el)||editor?.owns(el);
    const target=e=>e.composedPath().find(n=>n instanceof Element&&!own(n));
    const selector=el=>el.localName+(el.id?'#'+CSS.escape(el.id):'')+[...el.classList].slice(0,6).map(c=>'.'+CSS.escape(c)).join('');
    function stop(){active=false;hovered=null;cancelAnimationFrame(raf);overlay?.remove();overlay=null;pickButton.textContent=selected?'重新选择':'选择元素';pickButton.setAttribute('aria-pressed','false');}
    function box(cs,prefix,label,inner){return '<div class="ip-box"><span class="ip-label">'+label+'</span>'+['top','right','bottom','left'].map(side=>'<span class="ip-edge ip-'+side+'">'+fmt(num(cs.getPropertyValue(prefix+'-'+side+(prefix==='border'?'-width':''))))+'</span>').join('')+inner+'</div>';}
    function rgba(v){const m=v.match(/[\d.]+/g);return v.startsWith('rgb')&&m?{rgb:m.slice(0,3).map(Number),a:m[3]===undefined?1:Number(m[3])}:null;}
    const blend=(c,b)=>c.rgb.map((v,i)=>v*c.a+b[i]*(1-c.a));
    function contrast(el,cs){let layers=[],complex=false;for(let n=el;n;n=n.parentElement){let c=getComputedStyle(n);complex ||= c.backgroundImage!=='none'||num(c.opacity)<1||c.mixBlendMode!=='normal';let a=rgba(c.backgroundColor);if(a)layers.push(a);}let bg=[255,255,255];for(let i=layers.length-1;i>=0;i--)bg=blend(layers[i],bg);let fg=rgba(cs.color);if(complex||!fg)return '<span>背景含图片、渐变或透明效果，无法准确计算。</span>';const lum=c=>c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),a=lum(blend(fg,bg)),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),rating=ratio>=7?'AAA 普通文字':ratio>=4.5?'AA 普通文字':ratio>=3?'仅 AA 大字号':'未通过 AA';return '<div class="ip-contrast"><span class="ip-aa" style="color:'+html(cs.color)+';background:rgb('+bg.join(',')+')">Aa</span><div><strong>'+ratio.toFixed(2)+'</strong><small>对比度</small></div><span class="ip-rating">'+rating+'</span></div>';}
    async function copyValue(value,b){try{if(!await copy(value))throw Error();flashCopied(b,{icon:true});status.textContent='已复制到剪贴板。';}catch{flashFailed(b);status.textContent='复制失败，请重试。';}}
    function render(el){if(!el?.isConnected){selected=null;detail.hidden=true;empty.hidden=false;status.textContent='元素已移除，请重新选择。';return;}selected=el;root.dispatchEvent(new CustomEvent('w2f-inspector-selection'));const cs=getComputedStyle(el),r=el.getBoundingClientRect(),name=selector(el),pw=num(cs.paddingLeft)+num(cs.paddingRight),ph=num(cs.paddingTop)+num(cs.paddingBottom),bw=num(cs.borderLeftWidth)+num(cs.borderRightWidth),bh=num(cs.borderTopWidth)+num(cs.borderBottomWidth),cw=Math.max(0,cs.width==='auto'?el.clientWidth-pw:num(cs.width)-(cs.boxSizing==='border-box'?pw+bw:0)),ch=Math.max(0,cs.height==='auto'?el.clientHeight-ph:num(cs.height)-(cs.boxSizing==='border-box'?ph+bh:0));
      const props=['display','position','top','right','bottom','left','box-sizing','width','height','padding','margin','border','border-radius','background-color','background-image','color','font-family','font-size','font-weight','line-height','letter-spacing','text-align','text-decoration','opacity','box-shadow','transform','transition','overflow'];if(cs.display.includes('flex'))props.push('flex-direction','flex-wrap','align-items','justify-content','gap');if(cs.display.includes('grid'))props.push('grid-template-columns','grid-template-rows','gap','align-items','justify-items');const css=name+' {\n'+props.map(p=>'  '+p+': '+cs.getPropertyValue(p)+';').join('\n')+'\n}';
      const row=(label,val)=>'<dt>'+label+'</dt><dd>'+html(val)+'</dd>',swatch=(label,val)=>'<dt>'+label+'</dt><dd class="ip-color"><i style="background:'+html(val)+'"></i><span>'+html(val)+'</span><button type="button" data-color="'+html(val)+'" aria-label="复制'+label+'">'+ic('copy')+'</button></dd>';
      detail.innerHTML='<div class="ip-title"><span class="ip-name" title="'+html(name)+'">'+html(name)+'</span><span class="ip-size">'+fmt(r.width)+' × '+fmt(r.height)+' px</span></div><section class="ip-section"><h3>布局</h3>'+box(cs,'margin','Margin',box(cs,'border','Border',box(cs,'padding','Padding','<div class="ip-content">'+fmt(cw)+' × '+fmt(ch)+' px</div>')))+'<dl class="ip-layout">'+row('display',cs.display)+row('padding',cs.padding)+row('margin',cs.margin)+row('box sizing',cs.boxSizing)+(cs.display.includes('flex')?row('direction',cs.flexDirection)+row('align',cs.alignItems)+row('justify',cs.justifyContent)+row('gap',cs.gap):'')+(cs.display.includes('grid')?row('columns',cs.gridTemplateColumns)+row('gap',cs.gap):'')+'</dl></section><section class="ip-section"><h3>排版</h3><dl>'+row('family',cs.fontFamily)+row('size',cs.fontSize)+row('weight',cs.fontWeight)+row('line',cs.lineHeight)+row('spacing',cs.letterSpacing)+swatch('color',cs.color)+'</dl></section><section class="ip-section"><h3>背景与外观</h3><dl>'+swatch('background',cs.backgroundColor)+row('image',cs.backgroundImage)+row('border',cs.border)+row('radius',cs.borderRadius)+row('shadow',cs.boxShadow)+row('opacity',cs.opacity)+'</dl></section><section class="ip-section"><h3>无障碍 · WCAG 对比度</h3>'+contrast(el,cs)+'</section><section class="ip-section"><div class="ip-csshead"><h3>CSS</h3><button type="button" data-css>复制 CSS</button></div><pre class="ip-css"></pre></section>';detail.querySelector('pre').textContent=css;detail.querySelector('[data-css]').onclick=e=>copyValue(css,e.currentTarget);detail.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>copyValue(b.dataset.color,b));empty.hidden=true;detail.hidden=false;pickButton.textContent='重新选择';status.textContent='悬停测距 · 点击切换 · 再点取消 · Esc 退出';editor?.selectionChanged();
    }
    function paint(el){if(!el?.isConnected||editor?.hidden())return;const r=el.getBoundingClientRect(),cs=getComputedStyle(el);if(!overlay){overlay=document.createElement('div');overlay.setAttribute('data-figma-capture-ignore','1');overlay.setAttribute('popover','manual');overlay.style.cssText='all:initial;position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;border:0;margin:0;padding:0;pointer-events:none;z-index:2147483647;overflow:hidden;background:transparent';document.documentElement.append(overlay);try{overlay.showPopover();}catch{}}
      const rect=(x,y,w,h,fill,border='none')=>'<div style="position:absolute;box-sizing:border-box;left:'+x+'px;top:'+y+'px;width:'+Math.max(0,w)+'px;height:'+Math.max(0,h)+'px;background:'+fill+';border:'+border+'"></div>';let pt=num(cs.paddingTop),pr=num(cs.paddingRight),pb=num(cs.paddingBottom),pl=num(cs.paddingLeft),bt=num(cs.borderTopWidth),br=num(cs.borderRightWidth),bb=num(cs.borderBottomWidth),bl=num(cs.borderLeftWidth),mt=num(cs.marginTop),mr=num(cs.marginRight),mb=num(cs.marginBottom),ml=num(cs.marginLeft);
      const ring=(x,y,w,h,t,rr,b,l,c)=>rect(x,y,w,Math.max(0,t),c)+rect(x,y+h-Math.max(0,b),w,Math.max(0,b),c)+rect(x,y+Math.max(0,t),Math.max(0,l),Math.max(0,h-Math.max(0,t)-Math.max(0,b)),c)+rect(x+w-Math.max(0,rr),y+Math.max(0,t),Math.max(0,rr),Math.max(0,h-Math.max(0,t)-Math.max(0,b)),c); overlay.innerHTML=ring(r.left-ml,r.top-mt,r.width+ml+mr,r.height+mt+mb,mt,mr,mb,ml,'repeating-linear-gradient(135deg,transparent 0px,transparent 4px,#ff943d99 4px,#ff943d99 6px)')+ring(r.left,r.top,r.width,r.height,bt,br,bb,bl,'#94a3b880')+ring(r.left+bl,r.top+bt,r.width-bl-br,r.height-bt-bb,pt,pr,pb,pl,'#22c55e40')+rect(r.left+bl+pl,r.top+bt+pt,r.width-bl-br-pl-pr,r.height-bt-bb-pt-pb,'#0099ff26')+rect(r.left,r.top,r.width,r.height,'transparent','1.5px solid #0090ff')+'<div style="position:absolute;left:0;top:'+r.top+'px;width:100vw;border-top:1px dashed #0090ff"></div><div style="position:absolute;left:'+r.left+'px;top:0;height:100vh;border-left:1px dashed #0090ff"></div><div style="position:absolute;left:'+Math.max(4,Math.min(r.left,innerWidth-260))+'px;top:'+Math.max(4,Math.min(r.top-28,innerHeight-28))+'px;max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:3px 6px;border-radius:4px;background:#9333ff;color:white;font:600 11px/17px sans-serif">'+html(selector(el))+' · '+fmt(r.width)+' × '+fmt(r.height)+'</div>';
    }
    function start(){if(!open())return;editor?.resume();resetMeasure();active=true;pickButton.textContent='取消选择';pickButton.setAttribute('aria-pressed','true');status.textContent='点击网页元素查看 · Esc 退出';}
    button.onclick=()=>{if(open())start();};pickButton.onclick=()=>{if(active){stop();status.textContent='已取消选择，页面可正常操作。';}else start();};
    document.addEventListener('mousemove',e=>{if(editor?.bypass(e)||!active)return;if(own(e.target)){overlay?.remove();overlay=null;return;}hovered=target(e);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(active)paint(hovered);});},{capture:true,signal});
    document.addEventListener('pointerdown',e=>{if(editor?.bypass(e))return;if(root.dataset.view==='inspect'&&!own(e.target)&&(active||editor?.picking()||(selected&&overlay&&!measuring())||(selected&&selected.contains(target(e))))){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,signal});
    document.addEventListener('click',e=>{if(editor?.bypass(e))return;if(root.dataset.view!=='inspect'||own(e.target))return;const el=target(e);if(!el)return;const same=selected&&selected.contains(el);if(!active&&!(selected&&overlay)&&!editor?.picking())return;editor?.beforeSelect();e.preventDefault();e.stopImmediatePropagation();if(same){stop();selected=null;editor?.selectionChanged();resetMeasure();detail.replaceChildren();detail.hidden=true;empty.hidden=false;start();status.textContent='已取消选中，点击其他元素继续。';return;}resetMeasure();stop();render(el);paint(el);},{capture:true,signal});
    document.addEventListener('keydown',e=>{if(root.dataset.inspectorRemote&&e.composedPath().includes(root))return;if(editor?.key(e))return;if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop();status.textContent='已取消选择，页面可正常操作。';}},{capture:true,signal});
    const refresh=()=>{if(root.dataset.view==='inspect'){if(active&&hovered)paint(hovered);else if(selected&&overlay)paint(selected);}};window.addEventListener('scroll',refresh,{capture:true,passive:true,signal});window.addEventListener('resize',refresh,{signal});
    function sync(){const on=root.dataset.view==='inspect';panel.hidden=!on;editor?.sync();if(!on&&(active||overlay))stop();if(on&&selected&&!selected.isConnected){stop();render(null);}}
    let measureTarget=null;
    const measureInfo=document.createElement('div');measureInfo.className='ip-measure-info';measureInfo.style.cssText='padding:8px 16px;border-bottom:1px solid var(--border);font:400 11px/17px var(--font);color:var(--muted-fg)';measureInfo.textContent='选中后，悬停其他元素自动测距；点击切换，再点已选元素取消。';panel.querySelector('.ip-scroll').before(measureInfo);
    const measuring=()=>!editor?.busy()&&!editor?.hidden()&&!active&&!!selected&&root.dataset.view==="inspect"&&!!overlay;
    function resetMeasure(){measureTarget=null;measureInfo.removeAttribute('data-measured');measureInfo.textContent='';}
    function measure(el){if(!selected?.isConnected||!el?.isConnected||el===selected){measureTarget=null;paint(selected);measureInfo.textContent='请悬停另一个元素。';return;}measureTarget=el;paint(selected);if(!overlay)return;const a=selected.getBoundingClientRect(),b=el.getBoundingClientRect(),contained=(a.left<=b.left&&a.right>=b.right&&a.top<=b.top&&a.bottom>=b.bottom)||(b.left<=a.left&&b.right>=a.right&&b.top<=a.top&&b.bottom>=a.bottom);
      const color='#ff3030',round=v=>fmt(Math.abs(v)),label=(x,y,t)=>'<span style="position:absolute;left:'+Math.max(4,Math.min(x,innerWidth-105))+'px;top:'+Math.max(4,Math.min(y,innerHeight-24))+'px;padding:2px 5px;background:'+color+';color:#fff;border-radius:3px;font:600 11px/16px sans-serif;white-space:nowrap">'+t+'</span>';
      const line=(x1,y1,x2,y2)=>{const h=y1===y2;return '<div style="position:absolute;left:'+Math.min(x1,x2)+'px;top:'+Math.min(y1,y2)+'px;width:'+Math.max(1,Math.abs(x2-x1))+'px;height:'+Math.max(1,Math.abs(y2-y1))+'px;background:'+color+'"></div>'+[ [x1,y1],[x2,y2] ].map(([x,y])=>'<div style="position:absolute;left:'+(x-(h?0:4))+'px;top:'+(y-(h?4:0))+'px;width:'+(h?1:9)+'px;height:'+(h?9:1)+'px;background:'+color+'"></div>').join('');};
      let drawing='<div style="position:absolute;box-sizing:border-box;left:'+b.left+'px;top:'+b.top+'px;width:'+b.width+'px;height:'+b.height+'px;border:1px solid '+color+';background:#ff303012"></div>',values=[];
      if(contained){let o=a.left<=b.left&&a.right>=b.right&&a.top<=b.top&&a.bottom>=b.bottom?a:b,i=o===a?b:a,cx=i.left+i.width/2,cy=i.top+i.height/2;for(const [name,x1,y1,x2,y2,v] of [['左',o.left,cy,i.left,cy,i.left-o.left],['右',i.right,cy,o.right,cy,o.right-i.right],['上',cx,o.top,cx,i.top,i.top-o.top],['下',cx,i.bottom,cx,o.bottom,o.bottom-i.bottom]]){drawing+=line(x1,y1,x2,y2)+label((x1+x2)/2+3,(y1+y2)/2+3,round(v)+'px');values.push(name+' '+round(v)+'px');}}
      else{let gapX=Math.max(0,b.left-a.right,a.left-b.right),gapY=Math.max(0,b.top-a.bottom,a.top-b.bottom);if(gapX>0){let left=a.right<=b.left?a:b,right=left===a?b:a,lo=Math.max(a.top,b.top),hi=Math.min(a.bottom,b.bottom),y=hi>=lo?(lo+hi)/2:(a.top+a.height/2+b.top+b.height/2)/2;drawing+=line(left.right,y,right.left,y)+label((left.right+right.left)/2,y-23,round(gapX)+'px');}if(gapY>0){let top=a.bottom<=b.top?a:b,bottom=top===a?b:a,lo=Math.max(a.left,b.left),hi=Math.min(a.right,b.right),x=hi>=lo?(lo+hi)/2:(a.left+a.width/2+b.left+b.width/2)/2;drawing+=line(x,top.bottom,x,bottom.top)+label(x+5,(top.bottom+bottom.top)/2,round(gapY)+'px');}values.push('横向 '+round(gapX)+'px','纵向 '+round(gapY)+'px');if(!gapX&&!gapY)values.push('元素重叠 / 边缘相接');}
      overlay.insertAdjacentHTML('beforeend',drawing);measureInfo.setAttribute('data-measured','');measureInfo.textContent=selector(selected)+' → '+selector(el)+' · '+(contained?'包含关系 · ':'')+values.join(' · ')+'（边框外缘，CSS px）';
    }
    document.addEventListener('mousemove',e=>{if(!measuring())return;if(own(e.target)){measureTarget=null;paint(selected);return;}let el=target(e);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(measuring())measure(el);});},{capture:true,signal});
    window.addEventListener("blur",()=>{measureTarget=null;overlay?.remove();overlay=null;},{signal});
    const updateMeasure=()=>{if(measuring()&&measureTarget)measure(measureTarget);};window.addEventListener('scroll',updateMeasure,{capture:true,passive:true,signal});window.addEventListener('resize',updateMeasure,{signal});
    const measureObserver=new MutationObserver(()=>{if(root.dataset.view!=='inspect')resetMeasure();});measureObserver.observe(root,{attributes:true,attributeFilter:['data-view']});signal.addEventListener('abort',()=>{resetMeasure();measureObserver.disconnect();},{once:true});

    document.addEventListener('keydown',e=>{if(root.dataset.inspectorRemote&&e.composedPath().includes(root))return;if(editor?.key(e))return;if(root.dataset.view==='inspect'&&selected&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop();selected=null;resetMeasure();detail.replaceChildren();detail.hidden=true;empty.hidden=false;status.textContent='已退出检查，页面可正常操作。';}},{capture:true,signal});
    editor=installInspectorEditor({root,panel,signal,copy,ic,getSelected:()=>selected,select:el=>{stop();render(el);paint(el);},clear:()=>{stop();selected=null;resetMeasure();detail.replaceChildren();detail.hidden=true;empty.hidden=false;},stop,paint,start,setStatus:t=>status.textContent=t});
    signal.addEventListener('abort',stop,{once:true});    return {button,panel,sync,
      configure(state){
        editor?.beforeSelect();
        if(state.clear){stop();selected=null;resetMeasure();detail.replaceChildren();detail.hidden=true;empty.hidden=false;editor?.selectionChanged();}
        if(state.on===false){root.dataset.view='home';sync();return;}
        root.dataset.view='inspect';root.classList.remove('compact');sync();
        const mode=panel.querySelector('[data-ie-mode="'+state.mode+'"]');
        if(mode&&mode.getAttribute('aria-pressed')!=='true')mode.click();
        const pause=panel.querySelector('[data-ie-pause]');
        if(typeof state.paused==='boolean'&&pause?.getAttribute('aria-pressed')!==String(state.paused))pause.click();
        if(state.picking===false)stop();else if(!selected&&!active&&!state.paused)start();
      }
    };
  }

  function installInspectorEditor(api) {
    const {root,panel,signal,copy,getSelected,select,clear,stop,paint,setStatus}=api;
    // Keep temporary edits across toolbar close/reopen in this document only.
    const session=window.__w2f_page_editor_v1__||(window.__w2f_page_editor_v1__={undo:[],redo:[],baseline:new Map()});
    let mode='inspect',paused=false,capturing=false,draft=null,drag=null,controls=null,observed=null,lastSelection=null,suppressClick=0,confirmUntil=0,advanced=null;
    const on=()=>root.dataset.view==='inspect'&&!root.classList.contains('compact');
    const editing=()=>on()&&mode==='edit'&&!paused&&!capturing;
    const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const round=n=>Math.round(n*100)/100;
    const label=el=>el.localName+(el.id?'#'+CSS.escape(el.id):'');
    const segment=document.createElement('div');segment.className='ie-mode';
    segment.innerHTML='<div role=group aria-label="检查与编辑模式"><button type=button data-ie-mode=inspect aria-pressed=true>检查</button><button type=button data-ie-mode=edit aria-pressed=false>编辑 <small>试用</small></button></div><button type=button data-ie-pause hidden>暂停编辑</button>';
    panel.querySelector('.ip-tools').after(segment);
    const modeTip=document.createElement('div');modeTip.className='ie-hover-tip';modeTip.id=ROOT_ID+'-inspector-tip';modeTip.setAttribute('role','tooltip');modeTip.hidden=true;panel.append(modeTip);
    let tipTarget=null;
    function hideTip(){tipTarget?.removeAttribute('aria-describedby');tipTarget=null;modeTip.hidden=true;}
    function showTip(target){if(!target)return;tipTarget=target;modeTip.textContent=target.dataset.ieTip;target.setAttribute('aria-describedby',modeTip.id);modeTip.hidden=false;const r=target.getBoundingClientRect(),t=modeTip.getBoundingClientRect();const left=Math.max(8,Math.min(r.left,innerWidth-t.width-8)),above=r.bottom+8+t.height>innerHeight;modeTip.style.left=left+'px';modeTip.style.top=(above?Math.max(8,r.top-t.height-8):r.bottom+8)+'px';modeTip.classList.toggle('above',above);modeTip.style.setProperty('--ie-arrow',Math.max(12,Math.min(r.left+r.width/2-left,t.width-12))+'px');}
    panel.addEventListener('pointerover',e=>{const target=e.target.closest('[data-ie-tip]');if(target&&target!==tipTarget){hideTip();showTip(target);}},{signal});
    panel.addEventListener('pointerout',e=>{if(tipTarget&&!tipTarget.contains(e.relatedTarget))hideTip();},{signal});
    panel.addEventListener('focusin',e=>showTip(e.target.closest('[data-ie-tip]')||e.target.closest('.ie-snap-option')),{signal});
    panel.addEventListener('focusout',hideTip,{signal});panel.addEventListener('pointerdown',hideTip,{signal});panel.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip();},{signal});panel.querySelector('.ip-scroll').addEventListener('scroll',hideTip,{signal,passive:true});
    const tipObserver=new MutationObserver(()=>{if(root.dataset.view!=='inspect')hideTip();});tipObserver.observe(root,{attributes:true,attributeFilter:['data-view']});signal.addEventListener('abort',()=>{tipObserver.disconnect();hideTip();},{once:true});
    function emptyDemo(edit=false){return '<div class="ie-demo" data-demo="'+(edit?'edit':'inspect')+'" aria-label="'+(edit?'双击文字后修改文案演示':'点击元素选中演示')+'"><div class="ie-demo-stage" aria-hidden="true"><div class="ie-demo-box"><span class="ie-demo-text">标题</span><span class="ie-demo-caret"></span><i class="ie-demo-selection"></i></div><svg class="ie-demo-pointer" viewBox="0 0 24 28"><path d="M3 2v21l6-6 5 9 4-2-5-9h9Z" fill="#202020" stroke="white" stroke-width="1.5"/></svg><i class="ie-demo-click"></i></div><p>'+(edit?'双击网页文字，直接修改内容':'点击网页元素查看样式，选中后悬停其他元素测距')+'</p></div>';}
    panel.querySelector('.ip-empty').innerHTML=emptyDemo();
    let demoTimer=0,demoFrame=-1;
    function stopDemo(){cancelAnimationFrame(demoTimer);demoTimer=0;demoFrame=-1;}
    function syncDemo(){
      const visible=on()&&!getSelected(),host=mode==='edit'?properties:panel.querySelector('.ip-empty'),demo=host.querySelector('.ie-demo');
      if(!visible||!demo){stopDemo();return;}
      stopDemo();const text=demo.querySelector('.ie-demo-text'),pointer=demo.querySelector('.ie-demo-pointer');const started=performance.now(),edit=mode==='edit',reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const frame=()=>{if(!on()||getSelected()||!demo.isConnected){stopDemo();return;}const time=(performance.now()-started)%6400;let phase=time<1200?'moving':time<1700?'click':time<2200?'active':'selected';
        if(edit&&time>=2200){phase='typing';const words=['标','', 'h','he','hel','hell','hello','hello~'];const index=Math.min(words.length-1,Math.floor((time-2200)/280));if(text.textContent!==words[index])text.textContent=words[index];}else if(text.textContent!=='标题')text.textContent='标题';
        if(time>5500)phase='reset';const next=reduced?'selected':phase;if(demo.dataset.phase!==next)demo.dataset.phase=next;const progress=reduced?1:Math.min(1,time/1200),ease=progress*progress*(3-2*progress);pointer.style.transform='translate3d('+(-60*ease)+'px,'+(-53*ease)+'px,0)';if(!reduced)demoTimer=requestAnimationFrame(frame);
      };frame();
    }
    signal.addEventListener('abort',stopDemo,{once:true});
    const area=document.createElement('div');area.className='ie-editor';area.hidden=true;
    area.innerHTML='<p class=ie-notice>本页临时修改，刷新后恢复。切换 Tab 保留修改。</p><div class=ie-actions><button type=button data-ie-action=undo title="撤销 Ctrl/⌘ Z">撤销</button><button type=button data-ie-action=redo title="重做 Ctrl/⌘ Shift Z">重做</button><button type=button data-ie-action=restore>恢复选中</button><button type=button data-ie-action=restore-all>恢复全部</button></div><p class=ie-feedback role=status aria-live=polite></p><div class=ie-properties></div><div class=ie-delivery><span class=ie-count>尚无修改</span><button type=button data-ie-action=copy>复制 CSS</button><button type=button data-ie-action=download>下载修改</button></div>';
    panel.querySelector('.ip-scroll').prepend(area);
    const properties=area.querySelector('.ie-properties'),feedback=area.querySelector('.ie-feedback');
    const footer=document.createElement('div');footer.className='ie-footer';
    const footerPrimary=document.createElement('div');footerPrimary.className='ie-footer-primary';
    footerPrimary.append(panel.querySelector('[data-pick]'),segment.querySelector('[data-ie-pause]'));
    const footerEdit=document.createElement('div');footerEdit.className='ie-footer-edit';footerEdit.hidden=true;
    footerEdit.append(area.querySelector('.ie-actions'),feedback,area.querySelector('.ie-notice'));
    footer.append(footerPrimary,footerEdit);panel.append(footer);

    const style=document.createElement('style');style.textContent=`
      #${ROOT_ID} .ie-footer{flex:none;padding:10px 16px;border-top:1px solid var(--border)}
      #${ROOT_ID} .ie-footer-primary{display:flex;gap:8px;margin-bottom:0}
      #${ROOT_ID} .ie-footer-primary button{flex:1}
      #${ROOT_ID} .ie-footer-edit{margin-top:8px}
      #${ROOT_ID} .ie-footer .ie-feedback{margin:6px 0;font-size:10px;line-height:15px;max-height:30px;overflow:auto}
      #${ROOT_ID} .ie-footer .ie-notice{margin:5px 0 0;font-size:9px;line-height:14px}
      #${ROOT_ID} .ie-footer .ie-actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
      #${ROOT_ID} .ie-footer [data-ie-action=restore-all].is-confirm{color:#e54d2e;border-color:#e54d2e}
      #${ROOT_ID} .ie-mode{padding:0 16px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px}
      #${ROOT_ID} .ie-mode>[role=group]{display:flex;padding:3px;background:var(--muted);border:1px solid var(--border);border-radius:8px}
      #${ROOT_ID} .ie-mode [data-ie-mode]{border:0;background:transparent;min-width:70px;padding:4px 10px;color:var(--muted-fg)}
      #${ROOT_ID} .ie-mode [aria-pressed=true]{background:var(--bg);color:var(--fg);box-shadow:0 1px 3px #00000012}
      #${ROOT_ID} .ie-mode small{font-size:9px;color:#0090ff;margin-left:3px}
      #${ROOT_ID} .ie-notice{font:400 11px/17px var(--font);color:var(--muted-fg);margin:12px 0 10px}
      #${ROOT_ID} .ie-actions{display:flex;flex-wrap:wrap;gap:5px}
      #${ROOT_ID} .ie-actions button{flex:1;white-space:nowrap;font-size:11px;padding:4px 5px}
      #${ROOT_ID} .inspector-panel button:disabled{opacity:.4;cursor:default}
      #${ROOT_ID} .ie-feedback{font:400 11px/17px var(--font);color:var(--muted-fg);margin:9px 0;overflow-wrap:anywhere}
      #${ROOT_ID} .ie-feedback.is-error{color:#e54d2e}
      #${ROOT_ID} .ie-target{display:flex;align-items:center;gap:6px;padding:9px 0;border-block:1px solid var(--border)}
      #${ROOT_ID} .ie-target strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
      #${ROOT_ID} .ie-target button{font-size:10px;padding:2px 5px}
      #${ROOT_ID} .ie-section{padding:12px 0;border-bottom:1px solid var(--border)}
      #${ROOT_ID} .ie-section h3{font:600 12px/18px var(--font);margin:0 0 9px}
      #${ROOT_ID} .ie-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 10px}
      #${ROOT_ID} .ie-field{display:flex;flex-direction:column;gap:4px;min-width:0;font:400 11px/16px var(--font);color:var(--muted-fg)}
      #${ROOT_ID} .ie-field input,#${ROOT_ID} .ie-field textarea,#${ROOT_ID} .ie-text-nodes{box-sizing:border-box;width:100%;min-width:0;border:1px solid var(--border);border-radius:6px;padding:6px 8px;background:var(--bg);color:var(--fg);font:400 12px/18px var(--font);outline:none}
      #${ROOT_ID} .ie-field textarea{resize:vertical;min-height:64px}
      #${ROOT_ID} .ie-field input:focus,#${ROOT_ID} .ie-field textarea:focus{border-color:#0090ff;box-shadow:0 0 0 2px #0099ff18}
      #${ROOT_ID} .ie-field [aria-invalid=true]{border-color:#e54d2e}
      #${ROOT_ID} .ie-field input:disabled{opacity:.5}
      #${ROOT_ID} .ie-hint{font:400 10px/16px var(--font);color:var(--muted-fg);margin:7px 0 0}
      #${ROOT_ID} .ie-text-nodes{margin-bottom:8px}
      #${ROOT_ID} .ie-delivery{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:12px 0}
      #${ROOT_ID} .ie-count{flex:1;font-size:10px;color:var(--muted-fg)}
      #${ROOT_ID} .ie-delivery button{font-size:10px;padding:3px 6px}
      #${ROOT_ID} .ie-measured{font:400 10px/16px var(--mono);color:#0088dc;margin-top:7px}
      #${ROOT_ID} .ie-editor [data-ie-action=restore-all].is-confirm{color:#e54d2e;border-color:#e54d2e}
    `;root.append(style);
    function say(text,error=false){const guidance=/^(点击网页元素|已选中，可直接修改属性)/.test(text);feedback.textContent=guidance?'':text;feedback.classList.toggle('is-error',error);}
    function read(c){return c.kind==='text'?c.node.data:{value:c.el.style.getPropertyValue(c.prop),priority:c.el.style.getPropertyPriority(c.prop)};}
    const same=(a,b)=>typeof a==='string'?a===b:a.value===b.value&&a.priority===b.priority;
    const live=c=>c.el.isConnected&&(c.kind!=='text'||c.node.parentNode===c.el||advanced?.containsText(c));
    function put(c,v){if(c.kind==='text')c.node.data=v;else if(v.value)c.el.style.setProperty(c.prop,v.value,v.priority);else c.el.style.removeProperty(c.prop);}
    function remember(c){let b=session.baseline.get(c.el);if(!b){b=new Map();session.baseline.set(c.el,b);}const k=c.kind==='text'?c.node:c.prop;if(!b.has(k))b.set(k,{...c,original:c.before,expected:c.before});return b.get(k);}
    function expect(c,v){const b=session.baseline.get(c.el)?.get(c.kind==='text'?c.node:c.prop);if(b)b.expected=v;}
    function setDraft(c,value){
      if(!draft)draft={changes:[],input:null,title:'修改属性'};
      let change=draft.changes.find(x=>x.el===c.el&&x.prop===c.prop&&x.node===c.node);
      if(change&&change.after!==undefined&&!same(read(change),change.after))throw Error('网页已更新此属性，请取消输入并重新选择。');
      if(!change){change={...c,before:read(c)};draft.changes.push(change);remember(change);}
      put(change,value);change.after=read(change);expect(change,change.after);paint(c.el);positionControls();updateActions();
    }
    function commit(){if(!draft)return;const d=draft;draft=null;const changes=d.changes.filter(c=>c.after!==undefined&&!same(c.before,c.after));if(changes.length){session.undo.push({title:d.title,changes});session.redo.length=0;}updateActions();}
    function cancelDraft(){if(!draft)return;for(const c of [...draft.changes].reverse()){if(live(c)&&c.after!==undefined&&same(read(c),c.after)){put(c,c.before);expect(c,c.before);}}draft=null;updateActions();}
    function changed(){const result=[];for(const [el,items] of session.baseline){const changes=[];for(const c of items.values())if(live(c)&&!same(c.original,read(c)))changes.push({...c,current:read(c)});if(changes.length)result.push({el,changes});}return result;}
    function updateActions(){
      panel.querySelector('[data-ie-action=undo]').disabled=!session.undo.length&&!draft;panel.querySelector('[data-ie-action=redo]').disabled=!session.redo.length||!!draft;
      const list=changed(),el=getSelected();panel.querySelector('[data-ie-action=restore]').disabled=!list.some(x=>x.el===el);
      for(const key of ['restore-all','copy','download'])panel.querySelector('[data-ie-action='+key+']').disabled=!list.length;
      area.querySelector('.ie-delivery').hidden=!el?.isConnected;
      area.querySelector('.ie-count').textContent=list.length?'已修改 '+list.length+' 个元素':'尚无修改';
    }
    function history(redo=false){
      commit();const from=redo?session.redo:session.undo,to=redo?session.undo:session.redo,step=from.at(-1);if(!step)return;
      if(step.changes.some(c=>!live(c)||!same(read(c),redo?c.before:c.after))){from.pop();say('该操作的元素已移除或被网页更新，已跳过；未覆盖网页的新内容。',true);updateActions();return;}
      for(const c of (redo?step.changes:[...step.changes].reverse())){const v=redo?c.after:c.before;put(c,v);expect(c,v);}from.pop();to.push(step);say((redo?'已重做：':'已撤销：')+step.title);refresh();
    }
    function restore(all){
      commit();const list=changed().filter(x=>all||x.el===getSelected()),changes=[];let skipped=0;
      for(const item of list)for(const c of item.changes){if(!same(c.current,c.expected)){skipped++;continue;}const change={...c,before:c.current,after:c.original};put(change,c.original);expect(change,c.original);changes.push(change);}
      if(changes.length){session.undo.push({title:all?'恢复全部':'恢复选中',changes});session.redo.length=0;}
      say(skipped?'已恢复可处理的修改；'+skipped+' 项被网页更新，未覆盖。':'已恢复'+(all?'全部修改':'选中元素')+'，可撤销。',!!skipped);refresh();
    }
    function textNodes(el){if(/^(INPUT|TEXTAREA|SCRIPT|STYLE|SELECT|OPTION|IFRAME)$/.test(el.tagName)||el.isContentEditable)return [];return [...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&(n.data.trim()||session.baseline.get(el)?.has(n)));}
    function movement(el){
      if(!(el instanceof HTMLElement)||el===document.body||el===document.documentElement)return '此元素不支持视觉移动';
      if(parseFloat(getComputedStyle(el).zoom||1)!==1)return '此元素存在 CSS 缩放，暂不支持视觉移动';
      const baseline=session.baseline.get(el)?.get('translate');
      if(getComputedStyle(el).translate!=='none'&&!baseline)return '此元素已有独立 translate，请选择父级调整';
      if(baseline&&!same(read(baseline),baseline.expected))return '网页已更新元素位置，请重新选择或刷新后再试';
      for(let n=el.parentElement;n;n=n.parentElement){const cs=getComputedStyle(n);if(cs.transform!=='none'||cs.translate!=='none'||cs.rotate!=='none'||cs.scale!=='none'||parseFloat(cs.zoom||1)!==1)return '父级存在变换或缩放，暂不支持视觉移动';}
      return '';
    }
    function offsets(el){const value=el.style.getPropertyValue('translate');if(!session.baseline.get(el)?.has('translate')||!value)return [0,0];const values=value.split(/\s+/).map(v=>parseFloat(v)||0);return [values[0]||0,values[1]||0];}
    function moveTo(el,x,y){setDraft({kind:'style',el,prop:'translate'},{value:round(x)+'px '+round(y)+'px',priority:'important'});}
    const fields=[['width','宽 W','size'],['height','高 H','size'],['x','位移 X','offset'],['y','位移 Y','offset'],['font-size','字号','positive'],['line-height','行高','line'],['font-weight','字重','weight'],['letter-spacing','字间距','length'],['color','文字颜色','color'],['background-color','背景颜色','color'],['border-radius','圆角','positive'],['opacity','不透明度','opacity'],['padding','Padding','spacing'],['margin','Margin','margin']];
    const separateSpacing={padding:true,margin:true};
    const sectionNames={layout:'布局',text:'文本',fill:'填充',appearance:'外观',position:'位置'};
    function selectableSibling(el,step){
      let next=step<0?el?.previousElementSibling:el?.nextElementSibling;
      while(next&&(next.closest('[data-figma-capture-ignore]')||/^(SCRIPT|STYLE|LINK|META)$/.test(next.tagName)||!next.getClientRects().length))next=step<0?next.previousElementSibling:next.nextElementSibling;
      return next;
    }
    function navigationIcon(kind){const paths={parent:'m6 14 6-6 6 6',child:'m6 10 6 6 6-6',previous:'m14 6-6 6 6 6',next:'m10 6 6 6-6 6'};return '<svg class="w2f-ic ie-navigation-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[kind]+'"/></svg>';}
    function organizeProperties(){
      const sections=[...properties.querySelectorAll(':scope > .ie-section')];
      const byKey={position:sections[0],layout:sections[1],appearance:sections[2],fill:sections[3],text:sections[4]};
      for(const [key] of Object.entries(sectionNames)){
        const section=byKey[key];section.dataset.ieSection=key;section.id=ROOT_ID+'-section-'+key;
        properties.append(section);
      }
      const target=properties.querySelector('.ie-target');
      for(const [key,title,step] of [['previous','上一个同级',-1],['next','下一个同级',1]]){
        const button=document.createElement('button');button.type='button';button.dataset.ieAction=key;button.innerHTML=navigationIcon(step<0?'previous':'next');button.title=title;button.setAttribute('aria-label',title);button.disabled=!selectableSibling(getSelected(),step);target.append(button);
      }
    }
    /* Units are pinned to the right edge of the field instead of living inside the input —
       same treatment as the custom-width field in the capture tab. splitUnit()/displayUnit()
       produce the markup (number in the input, unit in <em>), unitOf() reads the unit back when
       a value is committed, stripUnit() moves a unit the user typed out of the input, and
       syncUnit() keeps the label honest after a value is applied (e.g. typing 12 into an
       "auto" width resolves to 12px and the label follows). */
    const UNIT_RE=/^(-?(?:\d+\.?\d*|\.\d+))\s*(px|%|deg|rad|turn|grad|em|rem|ex|ch|vw|vh|vmin|vmax|pt|pc|cm|mm|in|q)$/i;
    const BARE_RE=/^-?(?:\d+\.?\d*|\.\d+)$/;
    const DEFAULT_UNIT={size:'px',positive:'px',length:'px',spacing:'px',margin:'px',offset:'px',angle:'deg',opacity:'%'};
    const UNIT_TYPES=new Set(['size','positive','length','line','spacing','margin','offset','angle','opacity']);
    function splitUnit(value){
      const text=String(value??'').trim(),match=UNIT_RE.exec(text);
      if(match)return{number:match[1],unit:match[2].toLowerCase()};
      return{number:text,unit:'',bare:BARE_RE.test(text)};
    }
    function displayUnit(parts,type){return parts.unit||(parts.bare&&DEFAULT_UNIT[type])||'';}
    function unitOf(input){const em=input.closest('label')?.querySelector('em');return em?em.textContent.trim():'';}
    function stripUnit(input){
      const em=input.closest('label')?.querySelector('em');if(!em)return;
      const match=UNIT_RE.exec(input.value.trim());
      if(match&&match[2]){input.value=match[1];em.textContent=match[2].toLowerCase();}
    }
    function syncUnit(input,value){
      if(input.dataset.ieType==='offset')return;
      const em=input.closest('label')?.querySelector('em');if(!em)return;
      const match=UNIT_RE.exec(String(value).trim());
      em.textContent=match?match[2].toLowerCase():'';
    }
    function spacingGroup(kind,cs){
      const title=kind==='padding'?'内边距':'外边距',separate=separateSpacing[kind];
      const edges=separate?[
        ['left','左','panel-left'],['top','上','panel-top'],['right','右','panel-right'],['bottom','下','panel-bottom']
      ]:[['x','水平','move-horizontal'],['y','垂直','move-vertical']];
      const inputs=edges.map(([side,direction,icon])=>{
        const props=(side==='x'?['left','right']:side==='y'?['top','bottom']:[side]).map(s=>kind+'-'+s);
        const values=props.map(p=>cs.getPropertyValue(p)),mixed=values.some(v=>v!==values[0]);
        const type=kind==='padding'?'spacing':'margin',split=splitUnit(mixed?'':values[0]),unit=displayUnit(split,type),label=direction+title;
        return '<label class="ie-field ie-fig-field ie-spacing-field" title="'+label+'"><span>'+ic(icon)+'</span><input aria-label="'+label+'" data-ie-field="'+kind+'-'+side+'" data-ie-edges="'+props.join(' ')+'" data-ie-type="'+type+'" value="'+esc(split.number)+'"'+(mixed?' placeholder="混合"':'')+' autocomplete=off spellcheck=false><em>'+esc(unit)+'</em></label>';
      }).join('');
      const hint=separate?'切换为水平 / 垂直调整':'切换为四边独立调整';
      return '<div class="ie-spacing-group" data-ie-spacing="'+kind+'"><div class="ie-caption">'+title+' <span>'+ (kind==='padding'?'Padding':'Margin')+'</span></div><div class="ie-spacing-body"><div class="ie-spacing-grid">'+inputs+'</div><button type=button class="ie-spacing-toggle" data-ie-spacing-toggle="'+kind+'" aria-label="'+title+'：'+hint+'" aria-pressed="'+separate+'" title="'+hint+'">'+ic('square-dashed')+'</button></div></div>';
    }
    function build(){
      stopDemo();
      const el=getSelected();properties._ieTarget=el;properties.replaceChildren();if(!el?.isConnected){properties.innerHTML=emptyDemo(true);updateActions();removeControls();syncDemo();return;}
      const cs=getComputedStyle(el),moveError=movement(el),nodes=textNodes(el),xy=offsets(el);
      const field=(key,title,type,short=title)=>{let value=key==='x'?xy[0]:key==='y'?xy[1]:cs.getPropertyValue(key);if(key==='opacity')value=round(Number(value)*100);if(type==='color')value=advanced?.hexColor(value)||value;if(key==='rotate'&&value==='none')value='0deg';const disabled=(type==='offset'&&moveError)||((key==='width'||key==='height')&&(cs.display==='inline'||!(el instanceof HTMLElement)))||(key==='rotate'&&cs.rotate!=='none'&&!/^[-.0-9]+deg$/.test(cs.rotate));const split=splitUnit(value),unit=displayUnit(split,type);return '<label class="ie-field ie-fig-field" title="'+esc(title)+'"><span>'+(LUCIDE[short]?ic(short):esc(short))+'</span><input aria-label="'+esc(title)+'" data-ie-field='+key+' data-ie-type='+type+' '+(key==='opacity'?'data-ie-percent ':'')+'value="'+esc(split.number)+'" '+(disabled?'disabled title="'+esc(typeof disabled==='string'?disabled:'此元素的布局暂不支持此操作')+'"':'')+' autocomplete=off spellcheck=false>'+(UNIT_TYPES.has(type)?'<em>'+esc(unit)+'</em>':'')+'</label>';};
      const colorRow=(key,title)=>'<div class=ie-fill-row><button type=button class=ie-swatch data-ie-color='+key+' aria-label="'+title+'调色板" title="打开'+title+'调色板"><i style="background:'+esc(cs.getPropertyValue(key))+'"></i></button>'+field(key,title,'color','HEX')+'<button type=button class=ie-color-open data-ie-color='+key+' aria-label="展开'+title+'调色板">'+advanced?.icon('sliders')+'</button></div>';
      properties.innerHTML='<div class=ie-target><strong title="'+esc(label(el))+'">'+esc(label(el))+'</strong><button type=button data-ie-action=parent title=选择父级元素 aria-label=选择父级元素>父级 '+navigationIcon('parent')+'</button><button type=button data-ie-action=child title=选择子级元素 aria-label=选择子级元素>子级 '+navigationIcon('child')+'</button></div>'+
        '<section class="ie-section ie-position"><h3>位置 <span>Position</span></h3><div class=ie-caption>位置偏移</div><div class=ie-grid>'+field('x','位移 X','offset','X')+field('y','位移 Y','offset','Y')+'</div><div class=ie-caption>旋转</div><div class=ie-grid>'+field('rotate','旋转角度','angle','rotate-cw')+'<div class=ie-flips><button type=button data-ie-flip=x title="水平翻转" aria-label="水平翻转">'+advanced?.icon('flip-x')+'</button><button type=button data-ie-flip=y title="垂直翻转" aria-label="垂直翻转">'+advanced?.icon('flip-y')+'</button></div></div><label class=ie-snap-option data-ie-tip="按住Alt 可暂时关闭吸附对齐"><input type=checkbox data-ie-snap '+(advanced?.snapEnabled()?'checked':'')+'>移动/尺寸吸附对齐</label></section>'+
        '<section class=ie-section><h3>布局 <span>Layout</span></h3><div class=ie-caption>尺寸</div><div class=ie-grid>'+field('width','宽 W','size','W')+field('height','高 H','size','H')+'</div>'+spacingGroup('padding',cs)+spacingGroup('margin',cs)+(moveError?'<p class=ie-hint>'+esc(moveError)+'</p>':'')+'</section>'+
        '<section class=ie-section><h3>外观 <span>Appearance</span></h3><div class=ie-grid><div><div class=ie-caption>不透明度</div>'+field('opacity','不透明度','opacity','blend')+'</div><div><div class=ie-caption>圆角</div>'+field('border-radius','圆角','positive','radius')+'</div></div></section>'+
        '<section class=ie-section><h3>填充 <span>Fill</span></h3>'+colorRow('background-color','背景颜色')+'</section>'+
        '<section class="ie-section ie-typography"><h3>文本 <span>Typography</span>'+(nodes.length?'<button type=button data-ie-action=inline title="在网页原位置编辑文字">原位编辑</button>':'')+'</h3><div class=ie-grid>'+field('font-size','字号','positive','type')+field('font-weight','字重','weight','bold')+field('line-height','行高','line','arrow-up-down')+field('letter-spacing','字间距','length','arrow-left-right')+'</div><div class=ie-caption>文字颜色</div>'+colorRow('color','文字颜色')+(nodes.length?(nodes.length>1?'<select class=ie-text-nodes aria-label="选择文案片段">'+nodes.map((n,i)=>'<option value='+i+'>片段 '+(i+1)+' · '+esc(n.data.trim().slice(0,30))+'</option>').join('')+'</select>':'')+'<label class=ie-field><textarea data-ie-field=text aria-label="编辑文案" spellcheck=false></textarea></label><p class=ie-hint>双击文字编辑，Ctrl/⌘+Enter 完成，Esc 取消</p>':'<p class=ie-hint>请双击网页文字或进入文字子级。表单与富文本暂不接管。</p>')+'</section>';
      organizeProperties();
      const textarea=properties.querySelector('textarea');if(textarea){textarea.value=nodes[0].data;textarea._ieNode=nodes[0];}
      properties.querySelector('.ie-text-nodes')?.addEventListener('change',e=>{commit();textarea._ieNode=nodes[Number(e.target.value)];textarea.value=textarea._ieNode.data;});
      const parent=el.parentElement;properties.querySelector('[data-ie-action=parent]').disabled=!parent||parent===document.documentElement||parent===document.body;
      properties.querySelector('[data-ie-action=child]').disabled=![...el.children].some(n=>!n.closest('[data-figma-capture-ignore]')&&!/^(SCRIPT|STYLE)$/.test(n.tagName));
      updateActions();observeSelection(el);drawControls();advanced?.updateColorRows();
    }

    function normalize(input){
      let value=input.value.trim(),type=input.dataset.ieType,prop=input.dataset.ieEdges?.split(' ')[0]||input.dataset.ieField;const unit=unitOf(input);if(type==='color'&&/^[a-f0-9]{6}([a-f0-9]{2})?$/i.test(value))value='#'+value;if(type==='angle'){if(/^-?(?:[0-9]+|[0-9]*[.][0-9]+)$/.test(value))value+=unit||'deg';if(!CSS.supports('rotate',value))throw Error('旋转请输入角度，如 15° 对应 15deg');return value;}if(type==='offset'){const n=Number(value.replace(/px$/i,''));if(!value||!Number.isFinite(n)||Math.abs(n)>100000)throw Error('位移请输入有效数字，单位为 px');return n;}
      if(!value)throw Error('请输入有效值；宽高可填写 auto');
      if(type==='opacity'){const n=Number(value.replace('%',''));const v=input.dataset.iePercent!==undefined?n/100:n;if(!Number.isFinite(v)||v<0||v>1)throw Error('不透明度范围为 0–100%');return String(v);}
      if(type==='weight'&&!/^(normal|bold|[1-9]\d{0,2}|1000)$/.test(value))throw Error('字重支持 normal、bold 或 1–1000');
      if(type!=='color'&&type!=='weight'){value=value.split(/\s+/).map(v=>{if(!/^-?(?:\d+|\d*\.\d+)$/.test(v))return v;if(type==='line'&&(!unit||unit==='px')&&Number(v)<=4)return v;return v+(unit||(type==='line'?'':'px'));}).join(' ');if(!['length','margin'].includes(type)&&/(^|\s)-\d/.test(value))throw Error('该属性不能小于 0');}
      if(!CSS.supports(prop,value))throw Error('该值不适用于 '+prop+'，可填写数字或合法 CSS 值');return value;
    }
    function applyInput(input){
      const el=getSelected();if(!editing()||!el?.isConnected)return;if(draft&&draft.input!==input)commit();
      stripUnit(input);
      try{
        if(input.dataset.ieField==='text'){const node=input._ieNode;if(node?.parentNode!==el)throw Error('文字已被网页更新，请重新选择');if(!draft)draft={changes:[],input,title:'修改文案'};setDraft({kind:'text',el,node},input.value);}
        else{const value=normalize(input),prop=input.dataset.ieField;if(!draft)draft={changes:[],input,title:'修改 '+prop};
          if(prop==='x'||prop==='y'){const error=movement(el);if(error)throw Error(error);const xy=offsets(el);moveTo(el,prop==='x'?value:xy[0],prop==='y'?value:xy[1]);}
          else if(input.dataset.ieEdges){for(const edge of input.dataset.ieEdges.split(' '))setDraft({kind:'style',el,prop:edge},{value,priority:'important'});}
          else if(prop==='padding'||prop==='margin'){const probe=document.createElement('div');probe.style.setProperty(prop,value);for(const side of ['top','right','bottom','left'])setDraft({kind:'style',el,prop:prop+'-'+side},{value:probe.style.getPropertyValue(prop+'-'+side),priority:'important'});}
          else setDraft({kind:'style',el,prop},{value,priority:'important'});advanced?.updateColorRows();syncUnit(input,value);
        }
        input.removeAttribute('aria-invalid');say('已实时预览；离开输入框提交，Esc 取消本次输入。');
      }catch(e){input.setAttribute('aria-invalid','true');say(e.message,true);}
    }
    properties.addEventListener('input',e=>{if(e.target.matches('[data-ie-field]')&&!e.isComposing)applyInput(e.target);},{signal});
    properties.addEventListener('compositionend',e=>{if(e.target.matches('[data-ie-field]'))applyInput(e.target);},{signal});
    properties.addEventListener('change',e=>{if(!e.target.matches('[data-ie-field]'))return;if(e.target.getAttribute('aria-invalid')==='true'){cancelDraft();build();}else commit();},{signal});
    properties.addEventListener('focusout',e=>{if(e.target.matches('[data-ie-field]')&&draft){if(e.target.getAttribute('aria-invalid')==='true')cancelDraft();else commit();}},{signal});
    properties.addEventListener('keydown',e=>{
      const input=e.target;if(!input.matches('input[data-ie-field]')||e.isComposing)return;
      if(e.key==='Enter'){e.preventDefault();input.blur();return;}
      if(!['ArrowUp','ArrowDown'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey||input.disabled||!editing())return;
      const type=input.dataset.ieType;if(type==='color')return;
      const match=input.value.trim().match(/^(-?(?:\d+\.?\d*|\.\d+))([a-z%]*)$/i);if(!match)return;
      let value=Number(match[1])+(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1);
      const minimum=type==='weight'?1:['offset','length','margin','angle'].includes(type)?-Infinity:0;
      const maximum=type==='opacity'?100:type==='weight'?1000:Infinity;
      value=Math.max(minimum,Math.min(maximum,value));
      const previous=input.value;input.value=String(Math.round(value*1e6)/1e6)+match[2];
      try{normalize(input);}catch{input.value=previous;return;}
      e.preventDefault();e.stopPropagation();applyInput(input);
    },{signal});
    properties.addEventListener('click',e=>{const button=e.target.closest('[data-ie-spacing-toggle]');if(!button||!editing())return;advanced?.finishText(true);advanced?.closePalette(true);commit();const kind=button.dataset.ieSpacingToggle,scroll=panel.querySelector('.ip-scroll'),group=button.closest('.ie-spacing-group'),top=scroll.scrollTop;separateSpacing[kind]=!separateSpacing[kind];const template=document.createElement('template');template.innerHTML=spacingGroup(kind,getComputedStyle(getSelected()));const next=template.content.firstElementChild;group.querySelector('.ie-spacing-grid').replaceChildren(...next.querySelector('.ie-spacing-grid').childNodes);const nextButton=next.querySelector('button');for(const attr of ['aria-pressed','aria-label','title'])button.setAttribute(attr,nextButton.getAttribute(attr));scroll.scrollTop=top;button.focus({preventScroll:true});},{signal});
    for(const type of ['keydown','keyup','keypress'])panel.addEventListener(type,e=>e.stopPropagation(),{signal});
    function removeControls(){controls?.remove();controls=null;}
    function drawControls(){
      removeControls();const el=getSelected();if(!editing()||!el?.isConnected||movement(el))return;
      controls=document.createElement('div');controls.setAttribute('data-figma-capture-ignore','1');controls.setAttribute('popover','manual');controls.setAttribute('data-w2f-editor-controls','1');
      controls.style.cssText='all:initial;position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;pointer-events:none;z-index:2147483647;overflow:hidden';
      controls.innerHTML='<button type=button data-ie-handle=move aria-label="拖动移动元素" title="拖动移动 · Esc 取消" style="all:initial;position:absolute;pointer-events:auto;cursor:move;touch-action:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;width:58px;height:24px;white-space:nowrap;word-break:normal;background:#0090ff;color:white;border-radius:5px;padding:4px 7px;font:500 11px/16px sans-serif;box-shadow:0 2px 8px #0099ff33">'+ic('grip-vertical',{attrs:'width="12" height="12" style="display:block;flex:none;width:12px;height:12px"'})+' 移动</button><button type=button data-ie-handle=resize aria-label="拖动调整大小" title="拖动调整大小 · Esc 取消" style="all:initial;position:absolute;pointer-events:auto;cursor:nwse-resize;touch-action:none;box-sizing:border-box;width:14px;height:14px;background:white;border:2px solid #0090ff;border-radius:3px;box-shadow:0 1px 6px #0099ff33"></button>';
      (root.parentElement||document.documentElement).append(controls);try{controls.showPopover();}catch{controls.removeAttribute('popover');}
      controls.addEventListener('pointerdown',beginDrag,{signal});positionControls();
    }
    function positionControls(){
      const el=getSelected();if(!el?.isConnected)return;const r=el.getBoundingClientRect(),readout=properties.querySelector('.ie-measured');if(readout)readout.textContent='当前边框尺寸 '+round(r.width)+' × '+round(r.height)+' px';
      if(!controls)return;const move=controls.querySelector('[data-ie-handle=move]'),resize=controls.querySelector('[data-ie-handle=resize]'),toolbar=root.getBoundingClientRect();
      const place=(button,x,y)=>{button.style.left=Math.max(2,Math.min(x,innerWidth-60))+'px';button.style.top=Math.max(2,Math.min(y,innerHeight-30))+'px';button.hidden=(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)||(x>=toolbar.left-14&&x<=toolbar.right&&y>=toolbar.top-14&&y<=toolbar.bottom);button.style.display=button.hidden?'none':button===move?'inline-flex':'block';};
      place(move,r.right-58,r.top-29);place(resize,r.right-7,r.bottom-7);const cs=getComputedStyle(el);resize.hidden ||= cs.transform!=='none'||cs.rotate!=='none'||cs.scale!=='none'||cs.display==='inline';resize.style.display=resize.hidden?'none':'block';
    }
    function beginDrag(e){
      advanced?.finishText(true);advanced?.closePalette(true);const handle=e.target.closest('[data-ie-handle]'),el=getSelected();if(!handle||e.button!==0||!editing()||movement(el))return;
      e.preventDefault();e.stopImmediatePropagation();commit();const cs=getComputedStyle(el);
      drag={el,kind:handle.dataset.ieHandle,x:e.clientX,y:e.clientY,xy:offsets(el),w:parseFloat(cs.width),h:parseFloat(cs.height),rect:el.getBoundingClientRect(),scrollX,scrollY};advanced?.startSnap(drag);
      say('拖动中，松开提交；按 Esc 取消。');
    }
    document.addEventListener('pointermove',e=>{if(!drag)return;e.preventDefault();e.stopImmediatePropagation();if(!drag.el.isConnected){cancelDraft();drag=null;refresh();return;}const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!draft&&Math.hypot(dx,dy)<3)return;if(!draft)draft={changes:[],input:null,title:drag.kind==='move'?'拖动移动':'调整尺寸'};
      if(drag.kind==='move'){const snapped=advanced?.snap(drag,dx,dy,e.altKey)||{x:dx,y:dy};moveTo(drag.el,drag.xy[0]+snapped.x,drag.xy[1]+snapped.y);advanced?.drawGuides(snapped);}else{
        const size=(x,y)=>{for(const [prop,value] of [['width',Math.max(1,drag.w+x)],['height',Math.max(1,drag.h+y)]])setDraft({kind:'style',el:drag.el,prop},{value:round(value)+'px',priority:'important'});};
        size(dx,dy);const snapped=advanced?.snapResize(drag,dx,dy,e.altKey)||{x:dx,y:dy};if(snapped.x!==dx||snapped.y!==dy)size(snapped.x,snapped.y);advanced?.drawGuides(snapped);
      }
    },{capture:true,signal});
    document.addEventListener('pointerup',e=>{if(!drag)return;e.preventDefault();e.stopImmediatePropagation();suppressClick=Date.now()+350;commit();drag=null;say('已提交，可撤销。');refresh();},{capture:true,signal});
    document.addEventListener('pointercancel',()=>{if(drag){cancelDraft();drag=null;refresh();say('拖动已取消。');}},{capture:true,signal});
    function observeSelection(el){if(observed===el)return;sizeObserver.disconnect();observed=el;if(el)sizeObserver.observe(el);}
    let controlsFrame=0;const queueControls=()=>{if(!controlsFrame)controlsFrame=requestAnimationFrame(()=>{controlsFrame=0;if(!signal.aborted)positionControls();});};
    signal.addEventListener('abort',()=>cancelAnimationFrame(controlsFrame),{once:true});
    const sizeObserver=new ResizeObserver(queueControls);
    window.addEventListener('scroll',queueControls,{capture:true,passive:true,signal});window.addEventListener('resize',queueControls,{signal});
    const removalObserver=new MutationObserver(()=>{if(getSelected()&&!getSelected().isConnected){cancelDraft();drag=null;clear();build();say('元素已被网页移除，请重新选择。',true);setStatus('元素已被网页移除，请重新选择。');}});removalObserver.observe(document.documentElement,{childList:true,subtree:true});
    function refresh(){const el=getSelected();if(el?.isConnected)select(el);else build();updateActions();}
    function sync(){
      syncDemo();
      if(!on()){advanced?.finishText(true);advanced?.closePalette(true);commit();drag=null;removeControls();properties._ieTarget=null;return;}area.hidden=mode!=='edit';if(mode!=='edit')removeControls();
      panel.querySelector('.ip-detail').hidden=mode==='edit'||!getSelected();panel.querySelector('.ip-empty').hidden=mode==='edit'||!!getSelected();
      footerEdit.hidden=mode!=='edit';const pause=footer.querySelector('[data-ie-pause]');pause.hidden=mode!=='edit';pause.textContent=paused?'继续编辑':'暂停编辑';pause.setAttribute('aria-pressed',String(paused));
      if(mode==='edit'){if(properties._ieTarget!==getSelected()||!properties.childElementCount)build();properties.inert=paused||capturing;if(paused||capturing){stop();removeControls();}else if(!controls&&!advanced?.textActive()&&getSelected()?.isConnected)drawControls();}
    }
    panel.addEventListener('click',e=>{
      const next=e.target.closest('[data-ie-mode]');if(next){advanced?.finishText(true);advanced?.closePalette(true);commit();mode=next.dataset.ieMode;paused=false;for(const b of segment.querySelectorAll('[data-ie-mode]'))b.setAttribute('aria-pressed',String(b===next));sync();if(getSelected()?.isConnected)select(getSelected());else if(mode==='edit')api.start();say('点击网页元素编辑；再次点击已选元素取消，悬停其他元素自动测距。');}
      if(e.target.closest('[data-ie-pause]')){advanced?.finishText(true);advanced?.closePalette(true);commit();paused=!paused;sync();if(!paused&&getSelected())paint(getSelected());setStatus(paused?'已暂停编辑，网页可正常点击；修改仍保留。':'已继续编辑，点击元素切换。');say(paused?'已暂停，可正常使用网页；点击继续编辑恢复。':'已继续编辑。');}
    },{signal});
    function selectorPath(el){const parts=[];for(let n=el;n&&n!==document.documentElement;n=n.parentElement){if(n.id){parts.unshift(n.localName+'#'+CSS.escape(n.id));break;}let i=[...n.parentElement.children].filter(x=>x.localName===n.localName).indexOf(n)+1;parts.unshift(n.localName+':nth-of-type('+i+')');}return parts.join(' > ');}
    function exportChanges(){return {product:'Web to Figma',version:TOOLBAR_VERSION,url:location.href,scope:'temporary-page-edits',createdAt:new Date().toISOString(),elements:changed().map(({el,changes})=>({selector:selectorPath(el),changes:changes.map(c=>c.kind==='style'?{type:'style',property:c.prop,before:c.original,after:c.current}:{type:'text',childNodeIndex:[...el.childNodes].indexOf(c.node),before:c.original,after:c.current})}))};}
    function cssExport(){const nl=String.fromCharCode(10);return changed().map(({el,changes})=>{const css=changes.filter(c=>c.kind==='style').map(c=>'  '+c.prop+': '+c.current.value+(c.current.priority?' !'+c.current.priority:'')+';');return css.length?selectorPath(el)+' {'+nl+css.join(nl)+nl+'}':'';}).filter(Boolean).join(nl+nl);}
    panel.addEventListener('click',async e=>{
      const button=e.target.closest('[data-ie-action]');if(!button||button.disabled)return;commit();const action=button.dataset.ieAction,el=getSelected();
      if(action==='undo')history();else if(action==='redo')history(true);else if(action==='restore')restore(false);
      else if(action==='restore-all'){if(Date.now()<confirmUntil){confirmUntil=0;button.textContent='恢复全部';button.classList.remove('is-confirm');restore(true);}else{confirmUntil=Date.now()+4500;button.textContent='确认恢复';button.classList.add('is-confirm');say('再次点击恢复本次修改；恢复操作可撤销。');setTimeout(()=>{if(signal.aborted)return;button.textContent='恢复全部';button.classList.remove('is-confirm');confirmUntil=0;},4500);}}
      else if(action==='parent'&&el?.parentElement)select(el.parentElement);else if(action==='child'){const child=[...el.children].find(n=>!n.closest('[data-figma-capture-ignore]')&&!/^(SCRIPT|STYLE)$/.test(n.tagName));if(child)select(child);}
      else if(action==='previous'||action==='next'){const sibling=selectableSibling(el,action==='previous'?-1:1);if(sibling)select(sibling);}
      else if(action==='copy'){const css=cssExport();if(!css){say('当前只有文案修改，请下载 JSON 查看文案前后变化。');return;}try{if(!await copy(css))throw Error();say('CSS 已复制；文案修改请下载 JSON。');}catch{say('复制失败，请重试。',true);}}
      else if(action==='download'){try{const blob=new Blob([JSON.stringify(exportChanges(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Web-to-Figma-edits-v'+TOOLBAR_VERSION+'.json';a.setAttribute('data-figma-capture-ignore','1');document.documentElement.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);say('已下载修改记录，包含文案和样式前后值。');}catch{say('下载失败，请重试。',true);}}
    },{signal});
    function key(e){
      if(!on()||mode!=='edit'||capturing)return false;if(advanced?.key(e))return true;const input=e.composedPath().find(n=>n instanceof Element&&n.matches('input,textarea,select,[contenteditable=true]'));
      const handled=()=>{e.preventDefault();e.stopImmediatePropagation();return true;};
      if(e.key==='Escape'){if(drag||draft){cancelDraft();drag=null;suppressClick=Date.now()+350;build();paint(getSelected());say('已取消本次修改。');return handled();}if(input){input.blur();return handled();}paused=true;stop();removeControls();sync();setStatus('已暂停编辑，网页可正常操作；点击继续编辑恢复。');return handled();}
      if(input||paused)return false;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){history(e.shiftKey);return handled();}
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){history(true);return handled();}
      const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},d=directions[e.key],el=getSelected();
      if(d&&!e.ctrlKey&&!e.metaKey&&el?.isConnected&&!movement(el)){const xy=offsets(el),scale=e.shiftKey?10:1;moveTo(el,xy[0]+d[0]*scale,xy[1]+d[1]*scale);if(draft)draft.title='方向键移动';commit();refresh();say('已移动 '+scale+'px，可撤销。');return handled();}return false;
    }
    root.addEventListener('w2f-before-capture',()=>{advanced?.finishText(true);advanced?.closePalette(true);commit();drag=null;capturing=true;stop();removeControls();},{signal});
    root.addEventListener('w2f-after-capture',()=>{capturing=false;sync();if(on()&&!paused&&getSelected())paint(getSelected());},{signal});
    signal.addEventListener('abort',()=>{advanced?.finishText(true);advanced?.closePalette(true);commit();removeControls();sizeObserver.disconnect();removalObserver.disconnect();},{once:true});
    function installAdvancedEditor(){
      let inline=null,palette=null,snapOn=true,lastClicked=null,lastClickAt=0;
      const iconNames={left:'align-start-vertical',right:'align-end-vertical','center-x':'align-center-vertical',top:'align-start-horizontal',bottom:'align-end-horizontal','center-y':'align-center-horizontal','flip-x':'flip-horizontal-2','flip-y':'flip-vertical-2',sliders:'sliders-horizontal',plus:'plus',close:'x',dropper:'pipette'};
      const icon=name=>ic(iconNames[name]||name,{attrs:'width="16" height="16"'});
      const extra=document.createElement('style');extra.textContent=`
        #${ROOT_ID} .ie-editor .ie-section{padding:12px 0}
        #${ROOT_ID} .ie-section [data-ie-section-toggle]{flex:none;width:24px;height:24px;line-height:18px}
        #${ROOT_ID} .ie-section.ie-collapsed h3{margin-bottom:0}
        #${ROOT_ID} .ie-section>[hidden]{display:none!important}
        #${ROOT_ID} .ie-target strong{flex:1;min-width:0}
        #${ROOT_ID} .ie-target button{flex:none}
        #${ROOT_ID} .ie-section h3>button+button{margin-left:0}
        #${ROOT_ID} .ie-section h3{display:flex;align-items:center;gap:6px;color:var(--fg);font-size:12px;margin-bottom:11px}
        #${ROOT_ID} .ie-section h3>span{font:400 10px/16px var(--font);color:var(--muted-fg)}
        #${ROOT_ID} .ie-section h3>button{margin-left:auto;border:0;background:transparent;padding:2px 4px;font-size:10px}
        #${ROOT_ID} .ie-caption{font:400 10px/16px var(--font);color:var(--muted-fg);margin:10px 0 5px}
        #${ROOT_ID} .ie-section>.ie-caption:first-of-type{margin-top:0}
        #${ROOT_ID} .ie-fig-field{display:flex;flex-direction:row;align-items:center;gap:0;height:32px;background:#f0f0f0;border:1px solid transparent;border-radius:6px;overflow:hidden;padding:0 8px}
        #${ROOT_ID} .ie-fig-field:focus-within{border-color:#0090ff;background:white;box-shadow:0 0 0 2px #0099ff12}
        #${ROOT_ID} .ie-fig-field>span{flex:none;min-width:19px;font:400 11px/18px var(--font);color:#6f6f6f}
        #${ROOT_ID} .ie-fig-field input{height:30px;flex:1;border:0!important;border-radius:0;background:transparent!important;box-shadow:none!important;padding:3px 2px;font-size:12px}
        #${ROOT_ID} .ie-fig-field em{flex:none;margin-left:auto;padding-left:6px;font:400 11px var(--font);font-style:normal;color:#888;white-space:nowrap;text-align:right;pointer-events:none;-webkit-user-select:none;user-select:none}
        #${ROOT_ID} .ie-fig-field em:empty{display:none}
        #${ROOT_ID} .ie-fig-field:has([aria-invalid=true]){border-color:#e54d2e}
        #${ROOT_ID} .ie-spacing-group{margin-top:15px}
        #${ROOT_ID} .ie-spacing-group>.ie-caption{margin:0 0 7px;font-size:11px;color:#6f6f6f}
        #${ROOT_ID} .ie-spacing-group>.ie-caption>span{margin-left:3px;font-size:10px;color:#8d8d8d}
        #${ROOT_ID} .ie-spacing-body{display:grid;grid-template-columns:minmax(0,1fr) 28px;align-items:start;gap:8px}
        #${ROOT_ID} .ie-spacing-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        #${ROOT_ID} .ie-spacing-field{height:34px;padding:0 8px;gap:6px}
        #${ROOT_ID} .ie-spacing-field>span{display:flex;min-width:16px;align-items:center;color:#808080}
        #${ROOT_ID} .ie-spacing-field input{min-width:0;width:0;font-size:12px;padding:3px 0}
        #${ROOT_ID} .ie-spacing-field input::placeholder{color:#8d8d8d}
        #${ROOT_ID} .ie-spacing-grid{align-content:start}
        #${ROOT_ID} .ie-spacing-toggle{width:28px;height:34px;padding:6px;border:0;border-radius:6px;background:transparent;color:#6f6f6f}
        #${ROOT_ID} .ie-spacing-toggle[aria-pressed=true]{background:#e5f4ff;color:#0090ff}
        #${ROOT_ID} .ie-spacing-toggle:hover{background:#eaf0f5}
        #${ROOT_ID} .ie-spacing-toggle[aria-pressed=true]:hover{background:#d8eeff}
        #${ROOT_ID} .ie-fig-field>span>.w2f-ic{width:16px;height:16px}
        #${ROOT_ID} .ie-properties .w2f-ic{width:14px!important;height:14px!important;stroke-width:1.5!important}
        #${ROOT_ID} .ie-alignment button,#${ROOT_ID} .ie-flips button{color:#646464}
        #${ROOT_ID} .ie-alignment .w2f-ic,#${ROOT_ID} .ie-flips .w2f-ic{margin:auto}
        #${ROOT_ID} .ie-alignment{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px}
        #${ROOT_ID} .ie-alignment button,#${ROOT_ID} .ie-flips button{height:30px;border:0;background:#f0f0f0;border-radius:4px;padding:5px;color:#646464}
        #${ROOT_ID} .ie-alignment button:nth-child(3){margin-right:5px}
        #${ROOT_ID} .ie-alignment button:nth-child(4){margin-left:5px}
        #${ROOT_ID} .ie-alignment button:hover,#${ROOT_ID} .ie-flips button:hover{background:#e9e9e9}
        #${ROOT_ID} .ie-flips{display:grid;grid-template-columns:1fr 1fr;gap:3px}
        #${ROOT_ID} .ie-snap-option{display:flex;align-items:center;gap:6px;font:400 10px/16px var(--font);color:#666;margin-top:10px;cursor:pointer}
        #${ROOT_ID} .ie-snap-option input{appearance:none!important;flex:none;width:12px;height:12px;margin:0;border:1px solid #c4c4cc;border-radius:3px;background:#fff;cursor:pointer;display:grid;place-content:center}
        #${ROOT_ID} .ie-snap-option input:checked{background:#0090ff;border-color:#0090ff}
        #${ROOT_ID} .ie-snap-option input:checked::after{content:"";width:6px;height:3px;border-left:1.5px solid white;border-bottom:1.5px solid white;transform:translateY(-1px) rotate(-45deg)}
        #${ROOT_ID} .ie-snap-option input:focus-visible{outline:2px solid #0099ff55;outline-offset:2px}
        #${ROOT_ID} .ie-snap-option>span{margin-left:auto;font-size:9px;color:#8d8d8d}
        #${ROOT_ID} .ie-fill-row{display:flex;align-items:center;gap:0;background:#f0f0f0;border-radius:6px;padding:0 4px;min-width:0;height:34px}
        #${ROOT_ID} .ie-fill-row>.ie-fig-field{flex:1;min-width:0;padding-left:4px}
        #${ROOT_ID} .ie-fill-row>.ie-fig-field>span{display:none}
        #${ROOT_ID} .ie-fill-row .ie-swatch,#${ROOT_ID} .ie-fill-row .ie-color-open{border:0;padding:4px;background:transparent}
        #${ROOT_ID} .ie-properties .ie-fig-field{height:28px;padding:0 7px;border-radius:5px}
        #${ROOT_ID} .ie-properties .ie-fig-field input{height:26px;padding:2px;font-size:11px}
        #${ROOT_ID} .ie-properties .ie-spacing-toggle{width:28px;height:28px;padding:6px;border-radius:5px}
        #${ROOT_ID} .ie-properties .ie-alignment button,#${ROOT_ID} .ie-properties .ie-flips button{height:28px;padding:4px;border-radius:5px}
        #${ROOT_ID} .ie-properties .ie-fill-row{height:28px;border-radius:5px}
        #${ROOT_ID} .ie-properties .ie-fill-row button{width:28px;height:28px;padding:6px;flex:none;justify-content:center}
        #${ROOT_ID} .ie-properties .ie-swatch i{width:16px;height:16px}
        #${ROOT_ID} .ie-properties .ie-grid{gap:7px 8px}
        #${ROOT_ID} .ie-properties .ie-target button,#${ROOT_ID} .ie-properties .ie-section h3>button{min-height:24px;padding:2px 5px;border-radius:5px}
        #${ROOT_ID} .ie-footer button{height:26px;padding:3px 7px;border-radius:5px;font-size:11px}
        #${ROOT_ID} .ie-footer{padding:8px 16px}
        #${ROOT_ID} .ie-properties .ie-delivery button{height:24px;padding:2px 6px;border-radius:5px}
        #${ROOT_ID} .ie-swatch i{display:block;width:18px;height:18px;border:1px solid #00000012;border-radius:3px}
        #${ROOT_ID} .ie-swatch{background-image:conic-gradient(#d9d9d9 25%,white 0 50%,#d9d9d9 0 75%,white 0)!important;background-size:8px 8px!important;background-clip:content-box!important}
        #${ROOT_ID} .ie-typography .ie-text-nodes{margin-top:10px}
        #${ROOT_ID} .ie-typography textarea{margin-top:8px}
        #${ROOT_ID} .ie-mode:has([data-ie-mode=edit][aria-pressed=true])~.ip-status{display:none}
        #${ROOT_ID} .ie-mode:has([data-ie-mode=edit][aria-pressed=true])~.ip-measure-info{font-size:10px;padding:5px 16px}
        #${ROOT_ID} .ie-notice{font-size:10px;margin-top:9px}
        #${ROOT_ID} .ie-feedback{font-size:10px;margin:7px 0}
        #${ROOT_ID} .inspector-panel .ip-status,#${ROOT_ID} .inspector-panel .ie-notice{display:none!important}
        #${ROOT_ID} .inspector-panel .ip-name,#${ROOT_ID} .inspector-panel .ie-target strong{display:block;padding:2px 6px;border:1px solid var(--border);border-radius:5px;background:var(--bg-subtle);font:500 11px/18px var(--mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;box-sizing:border-box}
        #${ROOT_ID} .inspector-panel .ie-hover-tip{position:fixed;z-index:50;width:max-content;max-width:min(240px,calc(100vw - 16px));padding:6px 9px;background:var(--bg);color:var(--fg-2);border:1px solid var(--border);border-radius:8px;box-shadow:0 4px 12px -4px rgba(0,0,0,.16);font:400 12px/17px var(--font);pointer-events:none;white-space:normal}
        #${ROOT_ID} .inspector-panel .ie-hover-tip::before{content:'';position:absolute;left:var(--ie-arrow,12px);top:-4px;width:6px;height:6px;background:var(--bg);border-left:1px solid var(--border);border-top:1px solid var(--border);transform:rotate(45deg)}
        #${ROOT_ID} .inspector-panel .ie-hover-tip.above::before{top:auto;bottom:-4px;border:0;border-right:1px solid var(--border);border-bottom:1px solid var(--border)}
        /* Inspector-only component treatment; shared toolbar and other tabs are unchanged. */
        #${ROOT_ID} .inspector-panel{--ie-ring:rgba(0,144,255,.55);--ie-input:#e8e8e8;--ie-surface:#f9f9f9}
        #${ROOT_ID} .inspector-panel button{transition:background-color .12s,border-color .12s,box-shadow .12s}
        #${ROOT_ID} .inspector-panel button:focus-visible{outline:2px solid var(--ie-ring);outline-offset:2px}
        #${ROOT_ID} .inspector-panel button:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}
        #${ROOT_ID} .inspector-panel .ip-tools{padding-top:12px;padding-bottom:8px}
        #${ROOT_ID} .inspector-panel .ip-tools>b{font-size:12px;font-weight:600;letter-spacing:-.15px}
        #${ROOT_ID} .inspector-panel .ie-mode>[role=group]{width:100%;padding:3px;border:0;background:var(--muted);border-radius:7px;gap:3px}
        #${ROOT_ID} .inspector-panel .ie-mode [data-ie-mode]{flex:1;height:26px;min-width:0;border-radius:5px;font-size:11px;font-weight:500}
        #${ROOT_ID} .inspector-panel .ie-mode [aria-pressed=true]{color:var(--fg);background:var(--bg);box-shadow:0 1px 3px #09090b14,inset 0 0 0 1px #09090b06}
        #${ROOT_ID} .inspector-panel .ie-mode small{font-size:9px;color:var(--muted-fg);padding:1px 4px;border:1px solid var(--border);border-radius:4px;margin-left:5px}
        #${ROOT_ID} .inspector-panel .ie-target{gap:4px;border-top:0;padding:10px 0}
        #${ROOT_ID} .inspector-panel .ie-target strong{font:500 11px/18px var(--mono);color:var(--fg-2)}
        #${ROOT_ID} .inspector-panel .ie-target button{height:26px;min-height:26px;gap:4px;padding:0 6px;display:inline-flex;align-items:center;justify-content:center}
        #${ROOT_ID} .inspector-panel .ie-target .ie-navigation-icon{display:block;flex:none;width:14px!important;height:14px!important;stroke-width:1.5!important}
        #${ROOT_ID} .inspector-panel .ie-target button{background:var(--bg);border:1px solid var(--border);box-shadow:0 1px 2px #09090b05}
        #${ROOT_ID} .inspector-panel .ie-target button:hover:not(:disabled){background:var(--muted)}
        #${ROOT_ID} .inspector-panel .ie-target [data-ie-action=previous],#${ROOT_ID} .inspector-panel .ie-target [data-ie-action=next]{width:24px;padding:0;font-size:13px}
        #${ROOT_ID} .inspector-panel .ie-properties>.ie-section{padding:12px 0}
        #${ROOT_ID} .inspector-panel .ie-section h3{gap:6px;font-size:12px;line-height:20px;letter-spacing:-.1px;margin-bottom:10px}
        #${ROOT_ID} .inspector-panel .ie-section h3>span{font-size:10px;color:var(--faint)}
        #${ROOT_ID} .inspector-panel .ie-section h3>button{color:var(--muted-fg);border:1px solid transparent;background:transparent}
        #${ROOT_ID} .inspector-panel .ie-section h3>button:hover{background:var(--muted);color:var(--fg)}
        #${ROOT_ID} .inspector-panel .ie-section.ie-collapsed h3{margin:0}
        #${ROOT_ID} .inspector-panel .ie-caption{color:var(--muted-fg);font-size:10px}
        #${ROOT_ID} .inspector-panel .ie-fig-field{height:28px;border:1px solid var(--ie-input);border-radius:6px;transition:border-color .12s,box-shadow .12s}
        #${ROOT_ID} .inspector-panel :is(.ie-fig-field,.ie-fill-row){background:var(--w2f-field-fill, var(--bg));box-shadow:inset 0 0 0 1px #ffffffbd}
        #${ROOT_ID} .inspector-panel .ie-fig-field:hover{border-color:var(--border-2)}
        #${ROOT_ID} .inspector-panel .ie-fig-field:focus-within{border-color:var(--ie-ring);box-shadow:0 0 0 2px rgba(0,144,255,.14)}
        #${ROOT_ID} .inspector-panel .ie-fig-field>span{color:var(--muted-fg)}
        #${ROOT_ID} .inspector-panel .ie-fig-field input{color:var(--fg);font-variant-numeric:tabular-nums}
        #${ROOT_ID} .inspector-panel .ie-fig-field em{color:var(--faint);font-size:10px;padding-left:5px}
        #${ROOT_ID} .inspector-panel .ie-fig-field:has(input:disabled){background:var(--muted);box-shadow:none}
        #${ROOT_ID} .inspector-panel .ie-fig-field:has([aria-invalid=true]){border-color:#e54d2e;box-shadow:0 0 0 2px #e5484d18}
        #${ROOT_ID} .inspector-panel .ie-field textarea,#${ROOT_ID} .inspector-panel .ie-text-nodes{border-color:var(--ie-input);border-radius:6px;font-size:11px;box-shadow:0 1px 2px #09090b04}
        #${ROOT_ID} .inspector-panel .ie-field textarea:focus,#${ROOT_ID} .inspector-panel .ie-text-nodes:focus-visible{border-color:var(--ie-ring);outline:0;box-shadow:0 0 0 2px rgba(0,144,255,.14)}
        #${ROOT_ID} .inspector-panel .ie-spacing-group{margin-top:12px}
        #${ROOT_ID} .inspector-panel .ie-spacing-group>.ie-caption{margin-bottom:6px;color:var(--fg-2);font-size:10px}
        #${ROOT_ID} .inspector-panel .ie-spacing-toggle{border:1px solid transparent;color:var(--muted-fg);background:transparent}
        #${ROOT_ID} .inspector-panel .ie-spacing-toggle[aria-pressed=true]{background:var(--muted);border-color:var(--border);color:var(--fg-2)}
        #${ROOT_ID} .inspector-panel .ie-spacing-toggle:hover{background:var(--muted)}
        #${ROOT_ID} .inspector-panel .ie-fill-row{border:1px solid var(--ie-input);border-radius:6px}
        #${ROOT_ID} .inspector-panel .ie-fill-row:focus-within{border-color:var(--ie-ring);box-shadow:0 0 0 2px rgba(0,144,255,.14)}
        #${ROOT_ID} .inspector-panel .ie-fill-row>.ie-fig-field{height:26px;border:0;box-shadow:none;background:transparent}
        #${ROOT_ID} .inspector-panel .ie-fill-row .ie-color-open{color:var(--muted-fg);width:26px;height:24px;border-left:1px solid var(--border);border-radius:0 4px 4px 0}
        #${ROOT_ID} .inspector-panel .ie-fill-row .ie-color-open:hover{color:var(--fg);background:var(--muted)}
        #${ROOT_ID} .inspector-panel .ie-alignment button,#${ROOT_ID} .inspector-panel .ie-flips button{background:var(--bg);border:1px solid var(--border);border-radius:5px;color:var(--muted-fg);box-shadow:0 1px 2px #09090b04}
        #${ROOT_ID} .inspector-panel .ie-alignment button:hover:not(:disabled),#${ROOT_ID} .inspector-panel .ie-flips button:hover{background:var(--muted);color:var(--fg)}
        #${ROOT_ID} .inspector-panel .ie-measured{font:400 10px/16px var(--mono);color:var(--muted-fg)}
        #${ROOT_ID} .inspector-panel .ie-footer button{font-weight:500;box-shadow:0 1px 2px #09090b05}
        #${ROOT_ID} .inspector-panel .ie-footer [data-pick]{background:var(--primary);border-color:var(--primary);color:var(--primary-fg)}
        #${ROOT_ID} .inspector-panel .ie-footer [data-pick]:hover{background:#262626;border-color:#262626}
        #${ROOT_ID} .inspector-panel .ie-footer [data-ie-pause]{background:var(--bg);border-color:var(--border);color:var(--fg-2)}
        #${ROOT_ID} .inspector-panel .ie-footer .ie-actions button{font-size:10px;background:var(--bg)}
        #${ROOT_ID} .inspector-panel .ie-footer .ie-actions button:hover:not(:disabled){background:var(--muted)}
        #${ROOT_ID} .inspector-panel .ie-footer .ie-feedback{font-size:10px;line-height:16px;color:var(--fg-2)}
        #${ROOT_ID} .inspector-panel .ie-footer .ie-feedback:empty{display:none}
        #${ROOT_ID} .inspector-panel .ie-footer .ie-feedback.is-error{color:#e54d2e}
        #${ROOT_ID} .inspector-panel .ie-footer .ie-notice{color:var(--muted-fg)}
        #${ROOT_ID} .inspector-panel .ie-delivery{gap:5px}
        #${ROOT_ID} .inspector-panel .ie-delivery button{border-color:var(--border);box-shadow:0 1px 2px #09090b05}
        #${ROOT_ID} .inspector-panel .ip-title{gap:8px}
        #${ROOT_ID} .inspector-panel .ip-name{font:500 11px/18px var(--mono)}
        #${ROOT_ID} .inspector-panel .ip-size{padding:2px 6px;border:1px solid var(--border);border-radius:5px;background:var(--ie-surface);font:400 10px/16px var(--mono)}
        #${ROOT_ID} .inspector-panel .ip-section h3{color:var(--fg);font-size:12px;letter-spacing:-.1px}
        #${ROOT_ID} .inspector-panel .ip-section dl{font-size:11px;gap:8px 10px}
        #${ROOT_ID} .inspector-panel .ip-section dd{color:var(--fg-2)}
        #${ROOT_ID} .inspector-panel .ip-rating{border:1px solid var(--border);border-radius:5px;padding:2px 6px;font-weight:500}
        #${ROOT_ID} .inspector-panel .ip-status{font-size:10px;line-height:16px}
        #${ROOT_ID} .inspector-panel .ie-mode{padding:4px 12px 4px!important;gap:6px}
        #${ROOT_ID} .inspector-panel .ie-mode>[role=group]{padding:2px;gap:2px;border-radius:8px;background:var(--muted)}
        #${ROOT_ID} .inspector-panel .ie-mode [data-ie-mode]{height:26px;padding:0 8px;border-radius:6px;font:500 12px/18px var(--font)}
        #${ROOT_ID} .inspector-panel .ie-mode [aria-pressed=true]{box-shadow:var(--shadow-sm)}
        #${ROOT_ID} .inspector-panel .ie-footer-primary{gap:8px}
        #${ROOT_ID} .inspector-panel .ie-footer-primary button{height:36px;padding:0 8px;gap:6px;border-radius:var(--r-sm);font:500 13px/20px var(--font);box-shadow:none}
        #${ROOT_ID} .inspector-panel .ie-footer-primary [data-pick]{border-color:transparent}
        #${ROOT_ID} .inspector-panel .ie-footer-primary [data-ie-pause]{border-color:var(--border);background:var(--bg);color:var(--fg)}
        #${ROOT_ID} .inspector-panel .ie-footer-primary [data-ie-pause]:hover{background:var(--muted)}
        #${ROOT_ID} .inspector-panel .ip-scroll::-webkit-scrollbar{width:8px;height:8px}
        #${ROOT_ID} .inspector-panel .ip-scroll::-webkit-scrollbar-track{background:transparent}
        #${ROOT_ID} .inspector-panel .ip-scroll::-webkit-scrollbar-thumb{background:#d9d9d9;border:2px solid transparent;background-clip:content-box;border-radius:999px}
        #${ROOT_ID} .inspector-panel .ip-scroll::-webkit-scrollbar-thumb:hover{background:#8d8d8d;background-clip:content-box}
        #${ROOT_ID} .inspector-panel .ip-scroll::-webkit-scrollbar-button{display:none!important;width:0!important;height:0!important}
        #${ROOT_ID} .inspector-panel .ip-empty{padding:0}
        #${ROOT_ID} .inspector-panel .ie-demo{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:280px;padding:36px 0 24px;pointer-events:none;box-sizing:border-box}
        #${ROOT_ID} .inspector-panel .ie-demo-stage{position:relative;width:156px;height:100px;overflow:hidden}
        #${ROOT_ID} .inspector-panel .ie-demo-box{position:absolute;left:36px;top:16px;width:84px;height:72px;background:var(--muted);border-radius:7px;display:flex;align-items:center;justify-content:center}
        #${ROOT_ID} .inspector-panel .ie-demo-text{font:600 14px/22px var(--font);color:var(--fg);white-space:pre}
        #${ROOT_ID} .inspector-panel .ie-demo-pointer{position:absolute;width:15px;height:18px;left:140px;top:105px;will-change:transform;filter:drop-shadow(0 1px 1px #0002);opacity:1}
        #${ROOT_ID} .inspector-panel .ie-demo-selection{position:absolute;inset:22px 23px;border:1px solid #0090ff;opacity:0;background:#0099ff12}
        #${ROOT_ID} .inspector-panel .ie-demo-selection:before,#${ROOT_ID} .inspector-panel .ie-demo-selection:after{content:'';position:absolute;width:3px;height:3px;background:white;border:1px solid #0090ff}
        #${ROOT_ID} .inspector-panel .ie-demo-selection:before{left:-3px;top:-3px}#${ROOT_ID} .inspector-panel .ie-demo-selection:after{right:-3px;bottom:-3px}
        #${ROOT_ID} .inspector-panel .ie-demo[data-phase=selected] .ie-demo-selection,#${ROOT_ID} .inspector-panel .ie-demo[data-phase=active] .ie-demo-selection{opacity:1}
        #${ROOT_ID} .inspector-panel .ie-demo-caret{height:18px;border-left:1.5px solid #0090ff;display:none}
        #${ROOT_ID} .inspector-panel .ie-demo[data-demo=edit][data-phase=active] .ie-demo-caret,#${ROOT_ID} .inspector-panel .ie-demo[data-phase=typing] .ie-demo-caret{display:block;animation:ie-demo-blink .8s steps(1) infinite}
        #${ROOT_ID} .inspector-panel .ie-demo[data-phase=typing] .ie-demo-pointer{opacity:0}
        #${ROOT_ID} .inspector-panel .ie-demo-click{position:absolute;left:75px;top:47px;width:15px;height:15px;border:1px solid #0090ff;border-radius:50%;opacity:0}
        #${ROOT_ID} .inspector-panel .ie-demo[data-phase=click] .ie-demo-click{animation:ie-demo-click .45s ease-out 1}
        #${ROOT_ID} .inspector-panel .ie-demo[data-demo=edit][data-phase=click] .ie-demo-click{animation:ie-demo-click .22s ease-out 2}
        #${ROOT_ID} .inspector-panel .ie-demo p{margin:4px 0 0;max-width:250px;text-align:center;text-wrap:pretty;color:var(--muted-fg);font:400 11px/18px var(--font)}
        @keyframes ie-demo-blink{50%{opacity:0}}@keyframes ie-demo-click{0%{opacity:.8;transform:scale(.4)}100%{opacity:0;transform:scale(1.5)}}
        @media(prefers-reduced-motion:reduce){#${ROOT_ID} .inspector-panel button,#${ROOT_ID} .inspector-panel .ie-fig-field{transition:none}}

      `;root.append(extra);
      function rgba(value){const c=document.createElement('canvas').getContext('2d');c.fillStyle='#000';c.fillStyle=value;const normalized=c.fillStyle;if(normalized.startsWith('#')){const hex=normalized.slice(1);return [parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16),hex.length===8?parseInt(hex.slice(6),16)/255:1];}const m=normalized.match(/[0-9.]+/g);return m?[...m.slice(0,3).map(Number),m[3]===undefined?1:Number(m[3])]:[0,0,0,1];}
      function hexColor(value){const c=rgba(value);return '#'+c.slice(0,3).map(n=>Math.round(n).toString(16).padStart(2,'0')).join('')+(c[3]<1?Math.round(c[3]*255).toString(16).padStart(2,'0'):'');}
      function updateColorRows(){const el=getSelected();if(!el?.isConnected)return;for(const key of ['color','background-color']){const sw=properties.querySelector('.ie-swatch[data-ie-color='+key+'] i');if(sw)sw.style.background=getComputedStyle(el).getPropertyValue(key);}}
      function restoreTextNode(record){if(record.span.parentNode===record.el)record.span.replaceWith(record.node);}
      function finishText(save=true){
        if(!inline)return;const record=inline,conflict=record.span.parentNode!==record.el;if(conflict)save=false;
        if(save&&record.composing){record.composing=false;syncInline();}
        if(save&&record.node.data.includes(String.fromCharCode(10))&&['normal','nowrap'].includes(getComputedStyle(record.el).whiteSpace)){setDraft({kind:'style',el:record.el,prop:'white-space'},{value:'pre-wrap',priority:'important'});draft.title='原位编辑文案';}
        if(save)commit();else cancelDraft();restoreTextNode(record);inline=null;
        record.el.removeAttribute('data-w2f-text-editing');
        const textarea=properties.querySelector('[data-ie-field=text]');if(textarea&&textarea._ieNode===record.node)textarea.value=record.node.data;
        if(on()&&mode==='edit'&&!paused&&!capturing){paint(getSelected());drawControls();}
        say(conflict?'网页更新了该文字，请重新选择后编辑。':save?'文案已更新，可撤销。':'已取消原位文字修改。',conflict);
      }
      function syncInline(){
        if(!inline||inline.composing)return;const record=inline;if(record.span.parentNode!==record.el){cancelDraft();inline=null;say('网页已更新文案，请重新选择。',true);return;}
        if(!draft)draft={changes:[],input:record.span,title:'原位编辑文案'};
        try{setDraft({kind:'text',el:record.el,node:record.node},record.span.textContent);const textarea=properties.querySelector('[data-ie-field=text]');if(textarea)textarea.value=record.node.data;}catch(e){say(e.message,true);}
      }
      function insertInlineText(value){if(!inline)return;const selection=getSelection();if(!selection.rangeCount)return;const range=selection.getRangeAt(0);if(!inline.span.contains(range.commonAncestorContainer))return;range.deleteContents();const text=document.createTextNode(value);range.insertNode(text);if(value===String.fromCharCode(10)&&!text.nextSibling?.textContent){const sentinel=document.createElement('br');sentinel.setAttribute('data-w2f-caret','1');inline.span.append(sentinel);}range.setStart(text,text.length);range.collapse(true);selection.removeAllRanges();selection.addRange(range);syncInline();}
      function beginText(el,node,point){
        if(!editing()||!node||node.parentNode!==el)return;finishText(true);closePalette(true);commit();select(el);stop();removeControls();
        const span=document.createElement('span');span.contentEditable='plaintext-only';span.setAttribute('data-figma-capture-ignore','1');span.setAttribute('data-w2f-inline-text','1');span.setAttribute('role','textbox');span.setAttribute('aria-label','原位编辑文字');span.spellcheck=false;
        span.style.cssText='font:inherit;color:inherit;line-height:inherit;letter-spacing:inherit;text-transform:inherit;text-decoration:inherit;white-space:pre-wrap;outline:none!important;border:0!important;box-shadow:none!important;background:transparent!important;padding:0!important;margin:0!important;min-width:1ch;cursor:text;caret-color:#0090ff;user-select:text;-webkit-user-select:text;border-radius:0!important';
        span.textContent=node.data;inline={el,node,span,next:node.nextSibling,composing:false};node.replaceWith(span);el.setAttribute('data-w2f-text-editing','1');
        for(const type of ['pointerdown','pointerup','click','dblclick','keydown','keyup','keypress'])span.addEventListener(type,e=>e.stopPropagation(),{signal});
        span.addEventListener('compositionstart',()=>{if(inline)inline.composing=true;},{signal});span.addEventListener('compositionend',()=>{if(inline){inline.composing=false;syncInline();}},{signal});
        span.addEventListener('input',e=>{if(!e.isComposing)syncInline();},{signal});
        span.addEventListener('beforeinput',e=>{if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'){e.preventDefault();insertInlineText(String.fromCharCode(10));}},{signal});
        span.addEventListener('paste',e=>{e.preventDefault();const text=e.clipboardData?.getData('text/plain')||'';document.execCommand('insertText',false,text);},{signal});
        span.addEventListener('focusout',()=>queueMicrotask(()=>{if(inline?.span===span&&!span.contains(document.activeElement))finishText(true);}),{signal});
        span.focus({preventScroll:true});const selection=getSelection(),range=document.createRange();range.selectNodeContents(span);selection.removeAllRanges();selection.addRange(range);
        if(point){const caret=document.caretPositionFromPoint?.(point.x,point.y);if(caret&&span.contains(caret.offsetNode))selection.collapse(caret.offsetNode,caret.offset);}
        say('直接输入修改原位置文字；Ctrl/⌘+Enter 完成，Esc 取消。');
      }
      function nodeAt(el,e){
        const position=document.caretPositionFromPoint?.(e.clientX,e.clientY),fallback=!position&&document.caretRangeFromPoint?.(e.clientX,e.clientY),hit=position?.offsetNode||fallback?.startContainer;
        if(hit?.nodeType===Node.TEXT_NODE&&hit.parentElement&&!root.contains(hit.parentElement)&&textNodes(hit.parentElement).includes(hit))return {el:hit.parentElement,node:hit};
        for(let n=el;n&&n!==document.body;n=n.parentElement){const nodes=textNodes(n);for(const node of nodes){const r=document.createRange();r.selectNodeContents(node);if([...r.getClientRects()].some(b=>e.clientX>=b.left-3&&e.clientX<=b.right+3&&e.clientY>=b.top-3&&e.clientY<=b.bottom+3))return {el:n,node};}if(nodes.length===1)return {el:n,node:nodes[0]};}return null;
      }
      document.addEventListener('dblclick',e=>{if(!editing()||e.composedPath().includes(root)||e.target.closest?.('[data-figma-capture-ignore]'))return;const found=nodeAt(e.target,e);if(!found)return;e.preventDefault();e.stopImmediatePropagation();beginText(found.el,found.node,{x:e.clientX,y:e.clientY});},{capture:true,signal});
      properties.addEventListener('click',e=>{if(e.target.closest('[data-ie-action=inline]')){const el=getSelected(),input=properties.querySelector('[data-ie-field=text]');beginText(el,input?._ieNode||textNodes(el)[0]);}},{signal});
      function candidates(el){
        const parent=el.parentElement;if(!parent)return [];const result=[];let count=0;
        for(const n of parent.children){if(n===el||n===root||n.contains(root)||n.closest('[data-figma-capture-ignore]')||/^(SCRIPT|STYLE|LINK)$/.test(n.tagName))continue;const cs=getComputedStyle(n),r=n.getBoundingClientRect();if(cs.display==='none'||cs.visibility==='hidden'||!r.width||!r.height||r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)continue;result.push({el:n,rect:r,parent:false});if(++count>=180)break;}
        if(parent!==document.documentElement){const r=parent.getBoundingClientRect(),cs=getComputedStyle(parent),l=r.left+(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.paddingLeft)||0),t=r.top+(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.paddingTop)||0),right=r.right-(parseFloat(cs.borderRightWidth)||0)-(parseFloat(cs.paddingRight)||0),bottom=r.bottom-(parseFloat(cs.borderBottomWidth)||0)-(parseFloat(cs.paddingBottom)||0);result.push({el:parent,parent:true,rect:{left:l,top:t,right,bottom,width:right-l,height:bottom-t}});}
        return result;
      }
      function startSnap(d){d.candidates=candidates(d.el);}
      function snap(d,dx,dy,alt){
        const result={x:dx,y:dy,guides:[]};if(!snapOn||alt)return result;
        const r=d.rect,threshold=6;
        for(const axis of ['x','y']){const x=axis==='x',start=(x?r.left:r.top)+(x?dx:dy),length=x?r.width:r.height,points=[start,start+length/2,start+length];let best=null;
          for(const candidate of d.candidates||[]){if(!candidate.el.isConnected)continue;const b=candidate.rect,a=x?b.left:b.top,span=x?b.width:b.height,targets=[a,a+span/2,a+span];
            for(let i=0;i<3;i++)for(let j=0;j<3;j++){if((i===1)!==(j===1))continue;const delta=targets[j]-points[i];if(Math.abs(delta)<=threshold&&(!best||Math.abs(delta)<Math.abs(best.delta)))best={delta,position:targets[j],candidate,axis};}
          }
          if(best){result[axis]+=best.delta;result.guides.push(best);}
        }return result;
      }
      function resizeReference(candidate){
        const r=candidate.el.getBoundingClientRect();if(!candidate.parent)return r;const cs=getComputedStyle(candidate.el),left=r.left+(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.paddingLeft)||0),top=r.top+(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.paddingTop)||0),right=r.right-(parseFloat(cs.borderRightWidth)||0)-(parseFloat(cs.paddingRight)||0),bottom=r.bottom-(parseFloat(cs.borderBottomWidth)||0)-(parseFloat(cs.paddingBottom)||0);return {left,top,right,bottom,width:right-left,height:bottom-top};
      }
      function snapResize(d,dx,dy,alt){
        const result={x:dx,y:dy,guides:[],resize:true};if(!snapOn||alt)return result;
        const current=d.el.getBoundingClientRect(),references=(d.candidates||[]).filter(c=>c.el.isConnected).map(c=>({...c,rect:resizeReference(c)}));
        for(const axis of ['x','y']){const x=axis==='x',edge=x?current.right:current.bottom;let best=null;
          for(const candidate of references){const b=candidate.rect,start=x?b.left:b.top,length=x?b.width:b.height;for(const anchor of [0,.5,1]){const position=start+length*anchor,delta=position-edge;if(Math.abs(delta)<=6&&(!best||Math.abs(delta)<Math.abs(best.delta)))best={delta,position,candidate,axis,anchor};}}
          if(best){result[axis]+=best.delta;result.guides.push(best);}
        }return result;
      }
      function drawGuides(result){
        if(!controls)return;let group=controls.querySelector('[data-ie-guides]');if(!group){group=document.createElement('div');group.setAttribute('data-ie-guides','1');controls.append(group);try{if(controls.matches(':popover-open')){controls.hidePopover();controls.showPopover();}}catch{}}group.replaceChildren();if(!drag)return;
        const current=drag.el.getBoundingClientRect();for(const g of result.guides||[]){const b=g.candidate.el.getBoundingClientRect(),line=document.createElement('div'),vertical=g.axis==='x',position=result.resize?g.position:g.position-(vertical?scrollX-drag.scrollX:scrollY-drag.scrollY);
          if(result.resize){const reference=resizeReference(g.candidate),target=(vertical?reference.left:reference.top)+(vertical?reference.width:reference.height)*g.anchor;if(Math.abs((vertical?current.right:current.bottom)-position)>.75||Math.abs(target-position)>.75)continue;}
          line.style.cssText='position:absolute;pointer-events:none;background:#ff3030;box-shadow:0 0 0 .3px #ffffff80;';
          if(vertical){line.style.left=position+'px';line.style.top=Math.min(current.top,b.top)-10+'px';line.style.width='1px';line.style.height=Math.max(current.bottom,b.bottom)-Math.min(current.top,b.top)+20+'px';}
          else{line.style.top=position+'px';line.style.left=Math.min(current.left,b.left)-10+'px';line.style.height='1px';line.style.width=Math.max(current.right,b.right)-Math.min(current.left,b.left)+20+'px';}group.append(line);
        }
      }
      properties.addEventListener('change',e=>{if(e.target.matches('[data-ie-snap]'))snapOn=e.target.checked;},{signal});
      properties.addEventListener('click',e=>{
        const button=e.target.closest('[data-ie-flip]');if(!button||button.disabled||!editing())return;finishText(true);closePalette(true);commit();const el=getSelected();if(!el?.isConnected)return;
        {const cs=getComputedStyle(el),values=cs.scale==='none'?[1,1]:cs.scale.split(/\s+/).map(Number);if(values.some(n=>!Number.isFinite(n))||values.length>2){say('此元素的缩放暂不支持翻转。',true);return;}const x=values[0],y=values[1]??x;setDraft({kind:'style',el,prop:'scale'},{value:(button.dataset.ieFlip==='x'?-x:x)+' '+(button.dataset.ieFlip==='y'?-y:y),priority:'important'});draft.title='翻转元素';commit();refresh();say('已翻转，可撤销。');}
      },{signal});
      function rgbToHsv(c){const [r,g,b]=c.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;let h=0;if(delta)h=max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;return {h:(h*60+360)%360,s:max===0?0:delta/max,v:max};}
      function hsvToRgb(c){const h=c.h/60,x=c.v*c.s*(1-Math.abs(h%2-1)),base=c.v*(1-c.s),chroma=c.v*c.s,triplet=h<1?[chroma,x,0]:h<2?[x,chroma,0]:h<3?[0,chroma,x]:h<4?[0,x,chroma]:h<5?[x,0,chroma]:[chroma,0,x];return triplet.map(n=>Math.round((n+base)*255));}
      function rgbToHsl(c){const [r,g,b]=c.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;let h=0;if(d)h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;return [(h*60+360)%360,d?d/(1-Math.abs(2*l-1)):0,l];}
      function closePalette(save=true){if(!palette)return;const record=palette;palette=null;if(save)commit();else cancelDraft();record.eyeAbort?.abort();record.host._disposeDragging?.();record.host.remove();updateColorRows();const el=getSelected(),input=properties.querySelector('[data-ie-field='+record.prop+']');if(el?.isConnected&&input)input.value=hexColor(getComputedStyle(el).getPropertyValue(record.prop));}
      function openPalette(prop){
        if(!editing()||!getSelected()?.isConnected)return;finishText(true);closePalette(true);commit();const el=getSelected(),color=rgba(getComputedStyle(el).getPropertyValue(prop)),host=document.createElement('div');host.setAttribute('data-figma-capture-ignore','1');host.setAttribute('data-w2f-color-picker','1');host.style.cssText='all:initial;position:fixed;z-index:2147483647;box-sizing:border-box;display:block;pointer-events:auto';root.append(host);
        const ui=host.attachShadow({mode:'open'}),hsv=rgbToHsv(color.slice(0,3));palette={host,ui,prop,el,...hsv,a:color[3],format:'HEX',eyeAbort:null};
        ui.innerHTML='<style>:host{color:#1f1f1f;font:12px/18px "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}button{cursor:pointer}button:disabled{opacity:.4;cursor:default}.picker{width:100%;border:1px solid #e6e6e6;border-radius:14px;background:white;box-shadow:0 8px 35px #00000025;overflow:hidden}.head{display:flex;align-items:center;padding:10px 12px;border-bottom:1px solid #e6e6e6;gap:8px}.head strong{font-size:12px;font-weight:600;background:#f0f0f0;border-radius:5px;padding:5px 10px}.head span{font-size:10px;color:#8d8d8d;flex:1}.head button{border:0;background:transparent;padding:4px;display:flex}.body{padding:14px}.sv{height:178px;position:relative;border-radius:7px;border:1px solid #00000018;touch-action:none;cursor:crosshair;background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(var(--h) 100% 50%)}.sv .dot{position:absolute;pointer-events:none;width:13px;height:13px;border:2px solid white;box-shadow:0 0 0 1px #0004;border-radius:50%;transform:translate(-50%,-50%)}.sliders{display:grid;grid-template-columns:24px 1fr;gap:9px;margin:14px 0}.dropper{grid-row:1/3;border:0;background:none;padding:0;align-self:center;display:flex}.range{appearance:none;width:100%;height:12px;margin:0;border:1px solid #0001;border-radius:10px;cursor:pointer;outline-offset:3px}.range::-webkit-slider-thumb{appearance:none;width:18px;height:18px;border:2px solid white;border-radius:50%;box-shadow:0 0 0 1px #0004;background:transparent}.hue{background:linear-gradient(to right,red,#ff0,#0f0,#0ff,#00f,#f0f,red)}.alpha-wrap{border-radius:10px;height:12px;background:conic-gradient(#d9d9d9 25%,white 0 50%,#d9d9d9 0 75%,white 0);background-size:8px 8px}.fields{display:flex;gap:5px;min-width:0}.fields select{width:63px;border:1px solid #e4e4e4;border-radius:5px;background:white;padding:4px}.values{display:flex;flex:1;gap:1px;min-width:0}.values input{width:0;min-width:0;flex:1;border:0;background:#f0f0f0;padding:7px 4px;text-align:center;outline:none}.values input:first-child{border-radius:5px 0 0 5px}.values input:last-child{border-radius:0 5px 5px 0}.values input[aria-invalid=true]{box-shadow:inset 0 0 0 1px #e54d2e}.values input:focus{box-shadow:inset 0 0 0 1px #0090ff}.note{font-size:10px;color:#888;margin-top:9px;min-height:16px}.foot{display:flex;align-items:center;gap:7px;border-top:1px solid #ececec;padding:9px 12px}.preview{width:20px;height:20px;border-radius:4px;border:1px solid #0001}.hex{font:10px/16px monospace;flex:1;overflow:hidden}.foot button{font-size:11px;border:1px solid #e6e6e6;border-radius:5px;padding:4px 9px;background:white}.foot .done{background:#0090ff;color:white;border-color:#0090ff}</style><div class=picker role=dialog aria-label="颜色选择器"><div class=head><strong>自定义</strong><span>纯色填充</span><button data-close aria-label="关闭调色板">'+icon('close')+'</button></div><div class=body><div class=sv tabindex=0 role=slider aria-label="饱和度与亮度" aria-valuemin=0 aria-valuemax=100><i class=dot></i></div><div class=sliders><button class=dropper data-eye aria-label="从屏幕吸取颜色" title="从屏幕吸取颜色">'+icon('dropper')+'</button><input class="range hue" data-hue type=range min=0 max=360 step=1 aria-label="色相"><div class=alpha-wrap><input class="range alpha" data-alpha type=range min=0 max=100 step=1 aria-label="颜色不透明度"></div></div><div class=fields><select data-format aria-label="颜色格式"><option>HEX</option><option>RGB</option><option>HSL</option></select><div class=values></div></div><div class=note role=status>拖动预览，按 Esc 取消，点「完成」保存。</div></div><div class=foot><i class=preview></i><span class=hex></span><button data-cancel>取消</button><button class=done data-done>完成</button></div></div>';
        const polish=document.createElement('style');polish.textContent=`
          :host{--glass-blur-float:20px;--glass-sat-float:30%;--glass-fill-float:rgba(255,255,255,.97);--glass-stroke-float:rgba(255,255,255,.72);--glass-fill-soft:rgba(255,255,255,.55)}
          :host{color:#202020;font:12px/18px "Inter","InterVariable",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:-.003em;-webkit-font-smoothing:antialiased}
          .picker{border-color:var(--glass-stroke-float);border-radius:12px;background:var(--glass-fill-float);-webkit-backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));backdrop-filter:blur(var(--glass-blur-float)) saturate(var(--glass-sat-float));box-shadow:0 0 0 1px rgba(16,16,16,.07),0 22px 50px -20px rgba(16,16,16,.42),0 2px 8px -2px rgba(16,16,16,.14)}
          .head{cursor:grab;touch-action:none;user-select:none;padding:10px 12px;gap:8px;border-color:#e8e8e8}.head strong{font-size:13px;line-height:20px;font-weight:600;letter-spacing:-.011em;background:none;padding:0}.head span{font-size:12px;line-height:16px;color:#646464}.head button{width:24px;height:24px;padding:5px;border-radius:6px;align-items:center;justify-content:center;color:#646464}.head button:hover{background:#f0f0f0;color:#202020}
          svg{display:block;width:14px;height:14px;stroke-width:1.5}.body{padding:12px}.sv{height:148px;border-radius:8px;border:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}.sv .dot{width:10px;height:10px;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 1px 3px rgba(0,0,0,.2)}
          .sliders{grid-template-columns:28px minmax(0,1fr);gap:10px 10px;margin:14px 0 16px;align-items:center}.dropper{height:28px;width:28px;padding:6px;border:1px solid #e8e8e8;border-radius:6px;justify-content:center;align-items:center;background:#fff;color:#646464;box-shadow:0 1px 2px rgba(0,0,0,.03)}.dropper:hover:not(:disabled){background:#f0f0f0;color:#202020;border-color:#d9d9d9}
          .range,.alpha-wrap{height:8px;border:0;border-radius:4px}.alpha-wrap{background-size:6px 6px}.alpha{display:block}.range::-webkit-slider-thumb{width:12px;height:12px;border:2px solid #fff;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.28),0 1px 3px rgba(0,0,0,.18)}
          .fields{gap:6px;align-items:start}.fields select{height:28px;width:58px;padding:3px 5px;font-size:11px;border-color:#e8e8e8;border-radius:6px;background:#fff;outline:none;box-shadow:0 1px 2px rgba(0,0,0,.03)}.fields select:focus-visible{border-color:rgba(0,144,255,.55);box-shadow:0 0 0 3px rgba(0,144,255,.14)}
          .values{gap:5px}.value-cell{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;position:relative}.value-cell input{width:100%;height:28px;flex:none;padding:4px 5px;border:1px solid #e8e8e8;border-radius:6px!important;background:#fff;font:11px/18px ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums;box-shadow:0 1px 2px rgba(0,0,0,.03)}.value-cell input:focus{background:#fff;box-shadow:0 0 0 3px rgba(0,144,255,.14);border-color:rgba(0,144,255,.55)}.value-cell input[aria-invalid=true]{border-color:#e54d2e;box-shadow:0 0 0 3px rgba(229,77,46,.12)}.value-cell span{text-align:center;color:#8d8d8d;font-size:10px;line-height:14px}.values[data-color-format=HEX] .value-cell:first-child{flex:1.7}
          .note{font-size:10px;line-height:15px;color:#8d8d8d;margin-top:10px;min-height:14px}.foot{padding:9px 12px;gap:6px;border-color:rgba(16,16,16,.08);background:var(--glass-fill-soft)}.preview{width:16px;height:16px;border-radius:4px;flex:none;box-shadow:0 0 0 1px rgba(0,0,0,.08)}.hex{font:10px/16px ui-monospace,SFMono-Regular,Consolas,monospace;color:#646464;white-space:nowrap;text-overflow:ellipsis}
          .foot button{height:28px;padding:3px 10px;font-size:12px;font-weight:500;border-radius:6px;border-color:#e8e8e8;background:#fff;color:#202020;box-shadow:0 1px 2px rgba(0,0,0,.03)}.foot button:hover{background:#f0f0f0;border-color:#d9d9d9}
          .foot .done{background:#0a0a0a;border-color:#0a0a0a;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.16)}.foot .done:hover{background:#262626;border-color:#262626}
        `;ui.append(polish);glassControls?.addShadow(ui);ui.querySelector('.head strong').textContent=prop==='color'?'文字颜色':'填充颜色';ui.querySelector('.head span').textContent='纯色';
        const restoreDraggedPosition=installPaletteDragging(host,signal);
        function place(){if(!palette||palette.host!==host)return;const r=root.getBoundingClientRect(),width=Math.min(292,innerWidth-24);host.style.width=width+'px';if(restoreDraggedPosition())return;host.style.left=(r.left-width-64>=8?r.left-width-64:Math.max(8,Math.min(r.left,innerWidth-width-8)))+'px';host.style.top=Math.max(8,Math.min(r.top+90,innerHeight-host.offsetHeight-8))+'px';}
        const cssValue=()=>{const rgb=hsvToRgb(palette);return 'rgba('+rgb.join(', ')+', '+round(palette.a)+')';};
        function values(){if(!palette)return;const p=palette,rgb=hsvToRgb(p),hsl=rgbToHsl(rgb),box=ui.querySelector('.values');const v=p.format==='HEX'?[hexColor(cssValue()).slice(1,7).toUpperCase(),round(p.a*100)]:p.format==='RGB'?[...rgb,round(p.a*100)]:[round(hsl[0]),round(hsl[1]*100),round(hsl[2]*100),round(p.a*100)];box.dataset.colorFormat=p.format;box.innerHTML=v.map((value,i)=>'<label class="value-cell"><input data-component='+i+' value="'+value+'" aria-label="'+(p.format==='HEX'?i?'颜色透明度百分比':'十六进制颜色':(p.format==='RGB'?['红','绿','蓝','颜色透明度百分比']:['色相','饱和度','亮度','颜色透明度百分比'])[i])+'" autocomplete=off spellcheck=false><span>'+(i===v.length-1?(p.format==='HEX'?'透明度 %':'A %'):p.format==='HEX'?'HEX':(p.format==='RGB'?['R','G','B']:['H °','S %','L %'])[i])+'</span></label>').join('');}
        function render(rebuild=false){if(!palette||palette.host!==host)return;const p=palette;ui.querySelector('.sv').style.setProperty('--h',p.h);ui.querySelector('.sv').setAttribute('aria-valuenow',round(p.v*100));const dot=ui.querySelector('.dot');dot.style.left=p.s*100+'%';dot.style.top=(1-p.v)*100+'%';ui.querySelector('[data-hue]').value=p.h;ui.querySelector('[data-alpha]').value=p.a*100;const rgb=hsvToRgb(p);ui.querySelector('.alpha').style.background='linear-gradient(to right,rgba('+rgb.join(',')+',0),rgb('+rgb.join(',')+'))';ui.querySelector('.preview').style.background=cssValue();ui.querySelector('.hex').textContent=hexColor(cssValue()).toUpperCase();if(rebuild)values();}
        function apply(){if(!palette||!palette.el.isConnected)return;try{setDraft({kind:'style',el:palette.el,prop:palette.prop},{value:cssValue(),priority:'important'});draft.title='修改'+(prop==='color'?'文字颜色':'背景填充');render();updateColorRows();const input=properties.querySelector('[data-ie-field='+prop+']');if(input)input.value=hexColor(cssValue());}catch(e){ui.querySelector('.note').textContent=e.message;}}
        const sv=ui.querySelector('.sv');let pointerId=null;
        function point(e){if(!palette)return;const r=sv.getBoundingClientRect();palette.s=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));palette.v=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));apply();values();}
        sv.addEventListener('pointerdown',e=>{e.preventDefault();pointerId=e.pointerId;sv.setPointerCapture(pointerId);point(e);},{signal});sv.addEventListener('pointermove',e=>{if(pointerId===e.pointerId)point(e);},{signal});sv.addEventListener('pointerup',()=>pointerId=null,{signal});sv.addEventListener('pointercancel',()=>pointerId=null,{signal});
        sv.addEventListener('keydown',e=>{if(!palette||!e.key.startsWith('Arrow'))return;e.preventDefault();const step=e.shiftKey?.1:.01;if(e.key==='ArrowLeft')palette.s=Math.max(0,palette.s-step);if(e.key==='ArrowRight')palette.s=Math.min(1,palette.s+step);if(e.key==='ArrowUp')palette.v=Math.min(1,palette.v+step);if(e.key==='ArrowDown')palette.v=Math.max(0,palette.v-step);apply();values();},{signal});
        ui.querySelector('[data-hue]').addEventListener('input',e=>{if(palette){palette.h=Number(e.target.value);apply();values();}},{signal});ui.querySelector('[data-alpha]').addEventListener('input',e=>{if(palette){palette.a=Number(e.target.value)/100;apply();values();}},{signal});
        ui.querySelector('[data-format]').addEventListener('change',e=>{if(palette){palette.format=e.target.value;values();}},{signal});
        ui.querySelector('.values').addEventListener('input',e=>{if(!palette||!e.target.matches('input'))return;const inputs=[...ui.querySelectorAll('[data-component]')],p=palette,v=inputs.map(n=>n.value.trim()),numeric=v.map(Number);try{let rgb;if(p.format==='HEX'){if(!/^[a-f0-9]{6}$/i.test(v[0]))throw Error();rgb=rgba('#'+v[0]).slice(0,3);}else if(p.format==='RGB'){if(numeric.slice(0,3).some(n=>!Number.isFinite(n)||n<0||n>255)||v.some(t=>!t))throw Error();rgb=numeric.slice(0,3);}else{if(v.some(t=>!t)||numeric.some(n=>!Number.isFinite(n))||numeric[0]<0||numeric[0]>360||numeric.slice(1).some(n=>n<0||n>100))throw Error();rgb=rgba('hsl('+numeric[0]+' '+numeric[1]+'% '+numeric[2]+'%)').slice(0,3);}const alpha=numeric.at(-1);if(!Number.isFinite(alpha)||alpha<0||alpha>100||!v.at(-1))throw Error();Object.assign(p,rgbToHsv(rgb),{a:alpha/100});apply();e.target.removeAttribute('aria-invalid');ui.querySelector('.note').textContent='颜色已预览；点击完成保存。';}catch{e.target.setAttribute('aria-invalid','true');ui.querySelector('.note').textContent='请输入有效颜色；透明度范围 0–100%。';}},{signal});
        ui.querySelector('[data-cancel]').onclick=()=>closePalette(false);ui.querySelector('[data-done]').onclick=()=>closePalette(true);ui.querySelector('[data-close]').onclick=()=>closePalette(true);
        const eye=ui.querySelector('[data-eye]');eye.disabled=!window.EyeDropper;eye.title=eye.disabled?'当前环境不支持屏幕吸管':'从屏幕吸取颜色';eye.onclick=async()=>{const current=palette;if(!current||!window.EyeDropper)return;try{current.eyeAbort=new AbortController();const color=await new EyeDropper().open({signal:current.eyeAbort.signal});if(palette!==current)return;Object.assign(palette,rgbToHsv(rgba(color.sRGBHex).slice(0,3)));apply();values();}catch{if(palette===current)ui.querySelector('.note').textContent='已取消屏幕取色，原颜色保持。';}};
        ui.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closePalette(false);}e.stopPropagation();},{signal});render(true);place();host._place=place;
      }
      properties.addEventListener('click',e=>{const b=e.target.closest('[data-ie-color]');if(b)openPalette(b.dataset.ieColor);},{signal});
      document.addEventListener('pointerdown',e=>{if (!palette) return;
        // At document level the event target is the outer toolbar shadow host.
        const path=e.composedPath();
        if(!path.includes(palette.host)&&!path.some(n=>n?.dataset?.ieColor))closePalette(true);},{capture:true,signal});
      window.addEventListener('resize',()=>palette?.host._place(),{signal});
      const textObserver=new MutationObserver(()=>{if(inline&&(!inline.el.isConnected||inline.span.parentNode!==inline.el)){finishText(false);say('网页更新了该文字，请重新选择后编辑。',true);}});textObserver.observe(document.documentElement,{childList:true,subtree:true});signal.addEventListener('abort',()=>textObserver.disconnect(),{once:true});
      return {icon,hexColor,updateColorRows,finishText,closePalette,containsText:c=>!!inline&&inline.node===c.node&&inline.el===c.el&&inline.span.parentNode===inline.el,textActive:()=>!!inline,owns:el=>!!inline?.span.contains(el)||!!palette?.host.contains(el),snapEnabled:()=>snapOn,startSnap,snap,snapResize,drawGuides,
        key(e){if(palette&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePalette(false);say('已取消本次颜色修改。');return true;}if(!inline)return false;if(e.key==='Escape'||((e.ctrlKey||e.metaKey)&&e.key==='Enter')){e.preventDefault();e.stopImmediatePropagation();finishText(e.key!=='Escape');return true;}if(!e.isComposing&&!e.ctrlKey&&!e.metaKey&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();insertInlineText(e.key==='Enter'?String.fromCharCode(10):' ');}return true;},
        bypass(e){if(inline){if(inline.span.contains(e.target))return true;if(e.type==='pointerdown')finishText(true);}if(e.type==='click'&&editing()&&!e.composedPath().includes(root)&&!e.target.closest?.('[data-figma-capture-ignore]')){if(e.detail>=2&&lastClicked&&(e.target===lastClicked||lastClicked.contains(e.target)||e.target.contains(lastClicked))&&Date.now()-lastClickAt<600){lastClickAt=0;e.preventDefault();e.stopImmediatePropagation();return true;}lastClicked=e.target;lastClickAt=Date.now();}return false;}
      };
    }

    advanced=installAdvancedEditor();
    return {
      owns:el=>!!controls?.contains(el)||!!advanced?.owns(el),hidden:()=>capturing||(mode==='edit'&&paused)||!!advanced?.textActive(),busy:()=>!!drag||!!draft||!!advanced?.textActive(),
      bypass:e=>{if(advanced?.bypass(e))return true;if(e.type==='pointerdown'&&!drag)suppressClick=0;if(e.isTrusted&&Date.now()<suppressClick&&e.type==='click'&&!e.composedPath().includes(root)&&!e.target.closest?.('[data-figma-capture-ignore]')){suppressClick=0;e.preventDefault();e.stopImmediatePropagation();return true;}return capturing||(mode==='edit'&&paused)||!!drag;},
      picking:()=>editing(),beforeSelect:()=>{advanced?.finishText(true);advanced?.closePalette(true);commit();},selectionChanged:()=>{syncDemo();if(mode==='edit'){if(lastSelection!==getSelected()){lastSelection=getSelected();say(lastSelection?'已选中，可直接修改属性；悬停其他元素自动测距。':'点击网页元素开始编辑。');}build();panel.querySelector('.ip-detail').hidden=true;panel.querySelector('.ip-empty').hidden=true;}},
      sync,key,resume:()=>{if(mode==='edit'){paused=false;sync();}}
    };
  }
})();
