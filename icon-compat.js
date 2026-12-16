(() => {
  const STATE_KEY = "__webToFigmaIconCompatState";
  const GENERATED_ATTR = "data-web-to-figma-generated-icon";
  const HOST_BEFORE_ATTR = "data-web-to-figma-hide-before";
  const HOST_AFTER_ATTR = "data-web-to-figma-hide-after";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const FETCH_TIMEOUT_MS = 1800;
  const MAX_PSEUDO_CANDIDATES = 1500;
  const MAX_SVG_USES = 500;
  // Per-capture promises deduplicate in-flight and failed requests without retaining stale resources.
  let svgTextCache = null;
  let svgTemplateCache = null;
  let svgFetchActive = 0;
  const svgFetchQueue = [];
  const yieldToPage = () => new Promise(resolve => setTimeout(resolve, 0));
  function fetchSvgQueued(url) {
    return new Promise(resolve => {
      svgFetchQueue.push({ url, resolve });
      pumpSvgFetches();
    });
  }
  function pumpSvgFetches() {
    while (svgFetchActive < 6 && svgFetchQueue.length) {
      const task = svgFetchQueue.shift();
      svgFetchActive++;
      fetchSvgTextUncached(task.url).catch(() => null).then(task.resolve).finally(() => {
        svgFetchActive--;
        pumpSvgFetches();
      });
    }
  }

  function collectRoots(root, roots) {
    roots.push(root);
    const elements = root.querySelectorAll ? root.querySelectorAll("*") : [];
    if (root.shadowRoot) collectRoots(root.shadowRoot, roots);
    for (const element of elements) {
      if (element.shadowRoot) collectRoots(element.shadowRoot, roots);
    }
  }

  function extractUrls(value) {
    if (!value || value === "none") return [];
    const urls = [];
    for (const match of value.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi)) {
      if (match[2]) urls.push(match[2].trim());
    }
    return urls;
  }

  function decodeBase64Utf8(base64) {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function decodeSvgDataUrl(url) {
    const commaIndex = url.indexOf(",");
    if (commaIndex < 0) return null;
    const metadata = url.slice(0, commaIndex);
    const body = url.slice(commaIndex + 1);
    try {
      return /;base64/i.test(metadata)
        ? decodeBase64Utf8(body)
        : decodeURIComponent(body);
    } catch {
      return null;
    }
  }

  async function fetchWithTimeout(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const jobSignal = window.__webToFigmaCaptureOptions?.controller?.signal;
      const signal = jobSignal ? AbortSignal.any([jobSignal, controller.signal]) : controller.signal;
      const response = await fetch(url, { ...options, signal });
      // Keep the timeout active while the body is streaming, not just until headers arrive.
      const text = response.ok ? await response.text() : null;
      return { ok: response.ok, text };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchSvgTextUncached(url) {
    if (!url) return null;
    if (/^data:image\/svg\+xml/i.test(url)) return decodeSvgDataUrl(url);

    const absoluteUrl = new URL(url, document.baseURI).href;
    try {
      const response = await fetchWithTimeout(absoluteUrl, { credentials: "include" });
      if (response.ok) {
        const text = response.text;
        if (/<svg[\s>]/i.test(text)) return text;
      }
    } catch {
      // Fall through to the extension fetch proxy.
    }

    const job = window.__webToFigmaCaptureOptions;
    if (job?.controller?.signal.aborted || typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return null;
    let proxyTimer;
    try {
      const request = Promise.race([
        chrome.runtime.sendMessage({
          type: "FIGMA_CAPTURE_FETCH_ASSET",
          url: absoluteUrl,
        }),
        new Promise((resolve) => { proxyTimer = setTimeout(() => resolve(null), FETCH_TIMEOUT_MS); }),
      ]);
      const result = await (job?.waitForResource ? job.waitForResource(request) : request);
      if (!result?.ok || !result.base64) return null;
      const text = decodeBase64Utf8(result.base64);
      return /<svg[\s>]/i.test(text) ? text : null;
    } catch {
      return null;
    } finally {
      clearTimeout(proxyTimer);
    }
  }

  function fetchSvgText(url) {
    if (!url) return Promise.resolve(null);
    let key;
    try { key = new URL(url, document.baseURI).href; } catch { return Promise.resolve(null); }
    if (!svgTextCache) return fetchSvgTextUncached(url);
    if (!svgTextCache.has(key)) svgTextCache.set(key, fetchSvgQueued(url));
    return svgTextCache.get(key);
  }

  function collectReferenceDefs(source, target) {
    const defs = document.createElementNS(SVG_NS, "defs");
    const visited = new Set([...source.querySelectorAll("[id]")].map(node => node.id));
    if (source.id) visited.add(source.id);
    const tree = source.getRootNode();
    const scan = node => {
      const values = [node, ...node.querySelectorAll("*")].flatMap(el => [...(el.attributes || [])].map(a => a.value));
      for (const value of values) {
        const ids = [...value.matchAll(/url\(\s*["']?#([^\s)"']+)["']?\s*\)/g)].map(match => match[1]);
        if (value.startsWith("#")) ids.push(value.slice(1));
        for (const id of ids) {
          if (visited.has(id)) continue;
          visited.add(id);
          const dependency = tree.getElementById?.(id);
          if (!dependency || dependency.contains(source)) continue;
          const clone = document.importNode(dependency, true);
          defs.appendChild(clone);
          scan(dependency);
        }
      }
    };
    scan(source);
    if (defs.childNodes.length) target.prepend(defs);
  }
  function parseSvg(text) {
    const cached = svgTemplateCache?.get(text);
    if (cached) return cached.cloneNode(true);
    if (!text) return null;
    const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
    if (parsed.querySelector("parsererror")) return null;
    const svg = parsed.documentElement;
    if (!svg || svg.tagName.toLowerCase() !== "svg") return null;
    const template = document.importNode(svg, true);
    svgTemplateCache?.set(text, template);
    return template.cloneNode(true);
  }

  function applySvgPresentation(svg, style, element) {
    svg.setAttribute("xmlns", SVG_NS);
    svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    svg.setAttribute(GENERATED_ATTR, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.style.pointerEvents = "none";
    svg.style.display = style.display === "none" ? "inline-block" : style.display;
    svg.style.boxSizing = "border-box";
    svg.style.flex = style.flex;
    svg.style.alignSelf = style.alignSelf;
    svg.style.position = style.position;
    svg.style.inset = style.inset;
    svg.style.top = style.top;
    svg.style.right = style.right;
    svg.style.bottom = style.bottom;
    svg.style.left = style.left;
    svg.style.margin = style.margin;
    svg.style.transform = style.transform;
    svg.style.transformOrigin = style.transformOrigin;
    svg.style.opacity = style.opacity;
    svg.style.verticalAlign = style.verticalAlign;
    svg.style.color = style.color;

    const width = parseFloat(style.width) || element?.getBoundingClientRect?.().width || 16;
    const height = parseFloat(style.height) || element?.getBoundingClientRect?.().height || 16;
    svg.style.width = `${Math.max(1, width)}px`;
    svg.style.height = `${Math.max(1, height)}px`;
    if (!svg.getAttribute("width")) svg.setAttribute("width", String(Math.max(1, width)));
    if (!svg.getAttribute("height")) svg.setAttribute("height", String(Math.max(1, height)));

    const color = style.color && style.color !== "rgba(0, 0, 0, 0)" ? style.color : null;
    if (color) {
      for (const node of svg.querySelectorAll("path,circle,rect,ellipse,polygon,polyline,line,g")) {
        const fill = node.getAttribute("fill");
        const stroke = node.getAttribute("stroke");
        if (fill === "currentColor") node.setAttribute("fill", color);
        if (stroke === "currentColor") node.setAttribute("stroke", color);
      }
    }
  }

  function decodeCssGlyph(value) {
    if (!value || value === "none" || value === "normal" || value === "open-quote" || value === "close-quote") return null;
    let text = value.trim();
    if ((text.startsWith("\"") && text.endsWith("\"")) || (text.startsWith("'") && text.endsWith("'"))) text = text.slice(1, -1);
    text = text.replace(/\\([0-9a-f]{1,6})(?:\s)?/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
    text = text.replace(/\\(.)/g, "$1");
    const glyph = [...text].find(char => {
      const code = char.codePointAt(0);
      return code >= 0xe000 && code <= 0xf8ff || code >= 0xf0000;
    });
    return glyph || null;
  }

  function addSuppressionStyle(root, state) {
    const style = document.createElement("style");
    style.setAttribute(GENERATED_ATTR, "style");
    style.textContent = `
      [${HOST_BEFORE_ATTR}]::before,
      [${HOST_AFTER_ATTR}]::after {
        content: none !important;
        display: none !important;
      }
      [data-web-to-figma-font-before]::before,
      [data-web-to-figma-font-after]::after {
        visibility: hidden !important;
      }
      [data-web-to-figma-measure-before]::before,
      [data-web-to-figma-measure-after]::after,
      [data-web-to-figma-generated-icon="probe"]::before,
      [data-web-to-figma-generated-icon="probe"]::after {
        content: none !important;
        display: none !important;
      }
    `;
    const treeRoot = root.getRootNode();
    (root instanceof Document ? root.head : root instanceof ShadowRoot ? root : treeRoot instanceof ShadowRoot ? treeRoot : document.head).appendChild(style);
    state.generated.push(style);
  }

  function isVisibleSmallIconCandidate(element) {
    if (!(element instanceof Element)) return false;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    if (rect.width > 160 || rect.height > 160) return false;
    const style = getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
  }

  function measurePseudoGlyph(element, pseudo, glyph) {
    const style = getComputedStyle(element, pseudo);
    if (style.display === 'none' || style.visibility === 'hidden' || style.writingMode !== 'horizontal-tb') return null;
    // Replace the pseudo only for this synchronous measurement, so the probe
    // occupies its exact inline/flex/absolute slot, including margins and transforms.
    const attr = pseudo === '::before' ? 'data-web-to-figma-measure-before' : 'data-web-to-figma-measure-after';
    const previous = element.getAttribute(attr);
    const hostRect = element.getBoundingClientRect();
    const textRects = () => [...element.childNodes].filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim()).map(n => {
      const range = document.createRange();range.selectNode(n);return range.getBoundingClientRect().toJSON();
    });
    const originalText = textRects();
    const probe = document.createElement('span');
    probe.setAttribute(GENERATED_ATTR, 'probe');
    probe.style.setProperty('all', 'initial', 'important');
    for (const property of style) {
      if (property !== 'content') probe.style.setProperty(property, style.getPropertyValue(property), 'important');
    }
    probe.style.setProperty('animation', 'none', 'important');
    probe.style.setProperty('transition', 'none', 'important');
    const run = document.createElement('span');
    run.setAttribute(GENERATED_ATTR, 'probe');
    run.style.cssText = 'all:unset!important;display:inline!important;position:static!important;';
    const marker = document.createElement('span');
    marker.setAttribute(GENERATED_ATTR, 'probe');
    marker.style.cssText = 'all:initial!important;display:inline-block!important;position:relative!important;width:0!important;height:0!important;margin:0!important;padding:0!important;border:0!important;vertical-align:baseline!important;line-height:0!important;';
    const point = (x, y) => {
      const p = document.createElement('span');p.setAttribute(GENERATED_ATTR, 'probe');
      p.style.cssText = 'all:initial!important;display:block!important;position:absolute!important;width:0!important;height:0!important;left:'+x+'px!important;top:'+y+'px!important;';
      marker.append(p);return p;
    };
    const origin = point(0, 0), xAxis = point(100, 0), yAxis = point(0, 100);
    const text = document.createTextNode(glyph);
    if (style.direction === 'rtl') run.append(text, marker); else run.append(marker, text);
    probe.append(run);
    try {
      element.setAttribute(attr, '1');
      if (pseudo === '::before') element.prepend(probe); else element.append(probe);
      const current = element.getBoundingClientRect(), currentText = textRects();
      const same = (a, b) => ['x','y','width','height'].every(key => Math.abs(a[key]-b[key]) < 0.25);
      if (!same(hostRect, current) || originalText.length !== currentText.length || originalText.some((r,i) => !same(r,currentText[i]))) return null;
      const o = origin.getBoundingClientRect(), x = xAxis.getBoundingClientRect(), y = yAxis.getBoundingClientRect();
      return { origin: {x:o.x,y:o.y}, xAxis: {x:(x.x-o.x)/100,y:(x.y-o.y)/100}, yAxis: {x:(y.x-o.x)/100,y:(y.y-o.y)/100}, atEnd: style.direction === 'rtl' };
    } finally {
      probe.remove();
      if (previous === null) element.removeAttribute(attr); else element.setAttribute(attr, previous);
    }
  }

  function hasLikelyIconSignal(element) {
    const signal = `${element.className || ""} ${element.id || ""} ${element.getAttribute("role") || ""} ${element.getAttribute("aria-label") || ""}`;
    return /icon|svg|glyph|symbol|arrow|chevron|menu|close|search|refresh|filter|setting|more|logo/i.test(signal);
  }

  async function materializePseudoSvg(root, state) {
    addSuppressionStyle(root, state);
    let lastYield = performance.now();
    const yieldIfBusy = async () => {
      if (performance.now() - lastYield >= 8) {
        await yieldToPage();
        lastYield = performance.now();
      }
    };
    const elements = [];
    const fallbackElements = [];
    const candidates = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let visited = 0;
    // Stop after the existing candidate cap instead of measuring every node in a large page.
    let candidate = root instanceof Element ? root : candidates.nextNode();
    while (candidate) {
      if (!candidate.closest?.('[data-h2d-ignore="true"]') && !candidate.hasAttribute(GENERATED_ATTR)) {
        if (hasLikelyIconSignal(candidate)) elements.push(candidate);
        else if (fallbackElements.length < MAX_PSEUDO_CANDIDATES && isVisibleSmallIconCandidate(candidate)) fallbackElements.push(candidate);
      }
      candidate = candidates.nextNode();
      if (++visited % 200 === 0) await yieldIfBusy();
    }
    elements.push(...fallbackElements);
    state.candidateCount += elements.length;
    const processElement = async element => {
      if (element.hasAttribute(GENERATED_ATTR)) return;
      for (const pseudo of [null, "::before", "::after"]) {
        let style;
        try {
          style = getComputedStyle(element, pseudo);
        } catch {
          continue;
        }
        const candidates = [
          ...extractUrls(style.maskImage),
          ...extractUrls(style.webkitMaskImage),
          ...extractUrls(style.backgroundImage),
          ...extractUrls(style.content),
        ];
        const glyph = pseudo ? decodeCssGlyph(style.content) : null;
        if (glyph) state.fontIconCount++;
        const svgUrl = candidates.find((url) =>
          /^data:image\/svg\+xml/i.test(url) || /\.svg(?:[?#]|$)/i.test(url) || url.includes("#")
        );
        if (!svgUrl && glyph) {
          const snapshot = Object.fromEntries(['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','color'].map(key => [key, style[key]]));
          const fontSvg = await window.__webToFigmaFontIcons?.create(element, snapshot, glyph, () => measurePseudoGlyph(element, pseudo, glyph));
          if (!fontSvg) continue;
          // Keep the pseudo-element in flow: an empty inline <i> obtains its
          // entire size from this glyph. Removing content collapses both the
          // host and the absolutely positioned replacement to zero dimensions.
          const hostAttr = pseudo === "::before" ? "data-web-to-figma-font-before" : "data-web-to-figma-font-after";
          element.setAttribute(hostAttr, "1");
          state.hosts.push({ element, hostAttr });
          state.generated.push(fontSvg);
          state.fontGlyphSvgCount++;
          continue;
        }
        if (!svgUrl) continue;

        const svg = parseSvg(await fetchSvgText(svgUrl));
        if (!svg) { state.unresolvedSvgCount++; continue; }
        // Do not replace an img's intrinsic content or a complex repeated background.
        if (!pseudo && (element instanceof HTMLImageElement || element instanceof SVGElement)) continue;
        const mask = style.maskImage !== "none" || (style.webkitMaskImage && style.webkitMaskImage !== "none");
        if (!pseudo && !mask && !["no-repeat", "no-repeat no-repeat"].includes(style.backgroundRepeat)) {
          state.unsupportedBackgroundCount++;
          continue;
        }
        rewriteClonedIds(svg, `w2f-css-${++state.uniqueId}`);
        applySvgPresentation(svg, style, element);

        const isMask =
          (style.maskImage && style.maskImage !== "none") ||
          (style.webkitMaskImage && style.webkitMaskImage !== "none");
        if (isMask) {
          const color = style.backgroundColor && style.backgroundColor !== "rgba(0, 0, 0, 0)"
            ? style.backgroundColor
            : style.color;
          if (color) {
            for (const node of svg.querySelectorAll("path,circle,rect,ellipse,polygon,polyline,line")) {
              if (node.getAttribute("fill") !== "none") node.setAttribute("fill", color);
              if (node.hasAttribute("stroke") && node.getAttribute("stroke") !== "none") {
                node.setAttribute("stroke", color);
              }
            }
          }
        }

        if (!pseudo) {
          const rect = element.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) continue;
          // Materialize as an absolutely positioned vector inside its original host.
          const savedStyle = element.getAttribute("style");
          const savedMaskAttr = element.getAttribute("data-web-to-figma-hide-mask");
          if (style.position === "static") element.style.setProperty("position", "relative", "important");
          svg.style.cssText = "position:absolute;inset:0;pointer-events:none;display:block;box-sizing:border-box;margin:0;transform:none;opacity:1;";
          svg.style.width = "100%";
          svg.style.height = "100%";
          svg.style.color = style.color;
          if (isMask) {
            element.setAttribute("data-web-to-figma-hide-mask", "true");
            element.style.setProperty("mask-image", "none", "important");
            element.style.setProperty("-webkit-mask-image", "none", "important");
            element.style.setProperty("background-color", "transparent", "important");
          } else {
            const size = style.backgroundSize;
            if (size === "cover") svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
            else if (size === "contain") svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
            else if (size !== "100% 100%") {
              if (savedStyle === null) element.removeAttribute("style"); else element.setAttribute("style", savedStyle);
              state.unsupportedBackgroundCount++;
              continue;
            }
            element.style.setProperty("background-image", "none", "important");
          }
          const imagePosition = isMask ? style.maskPosition : style.backgroundPosition;
          const size = isMask ? style.maskSize : style.backgroundSize;
          const alignment = imagePosition === "0% 0%" ? "xMinYMin" : imagePosition === "100% 100%" ? "xMaxYMax" : "xMidYMid";
          svg.setAttribute("preserveAspectRatio", size === "100% 100%" ? "none" : `${alignment} ${size === "cover" ? "slice" : "meet"}`);
          state.elementStyles.push({ element, savedStyle, savedMaskAttr });
          element.appendChild(svg);
          state.generated.push(svg);
          state.hostSvgCount++;
          continue;
        }
        const hostAttr = pseudo === "::before" ? HOST_BEFORE_ATTR : HOST_AFTER_ATTR;
        element.setAttribute(hostAttr, "1");
        state.hosts.push({ element, hostAttr });
        if (pseudo === "::before") element.prepend(svg);
        else element.append(svg);
        state.generated.push(svg);
      }
    };
    // Small bounded batches overlap network waits and yield between DOM mutation batches.
    for (let i = 0; i < elements.length; i += 6) {
      window.__webToFigmaCaptureOptions?.controller?.signal.throwIfAborted();
      const results = await Promise.allSettled(elements.slice(i, i + 6).map(processElement));
      for (const result of results) if (result.status === "rejected") state.failures.push(String(result.reason));
      await yieldIfBusy();
    }
  }

  function splitHref(href) {
    const hashIndex = href.lastIndexOf("#");
    if (hashIndex < 0) return { url: href, id: "" };
    return { url: href.slice(0, hashIndex), id: href.slice(hashIndex + 1) };
  }

  async function resolveUseSource(href, cache, root) {
    const { url, id } = splitHref(href);
    if (!id) return null;
    if (!url) {
      return root.getElementById?.(id) || document.getElementById(id);
    }

    const absoluteUrl = new URL(url, document.baseURI).href;
    if (!cache.has(absoluteUrl)) cache.set(absoluteUrl, fetchSvgText(absoluteUrl).then(text => {
      if (!text) return null;
      const svgDocument = new DOMParser().parseFromString(text, "image/svg+xml");
      return svgDocument.querySelector("parsererror") ? null : svgDocument;
    }));
    const svgDocument = await cache.get(absoluteUrl);
    return svgDocument?.getElementById(id) || null;
  }

  function rewriteClonedIds(root, prefix) {
    const idMap = new Map();
    for (const element of [root, ...root.querySelectorAll("[id]")]) {
      const id = element.getAttribute?.("id");
      if (!id) continue;
      const nextId = `${prefix}-${id}`;
      idMap.set(id, nextId);
      element.setAttribute("id", nextId);
    }
    if (idMap.size === 0) return;
    for (const element of [root, ...root.querySelectorAll("*")]) {
      for (const attribute of Array.from(element.attributes || [])) {
        let value = attribute.value;
        for (const [oldId, newId] of idMap) {
          value = value.replaceAll(`url(#${oldId})`, `url(#${newId})`);
          value = value.replaceAll(`url('#${oldId}')`, `url('#${newId}')`).replaceAll(`url("#${oldId}")`, `url("#${newId}")`);
          if (value === `#${oldId}`) value = `#${newId}`;
        }
        if (value !== attribute.value) element.setAttribute(attribute.name, value);
      }
      if (element.tagName?.toLowerCase() === "style" && element.textContent) {
        let cssText = element.textContent;
        for (const [oldId, newId] of idMap) {
          cssText = cssText.replaceAll(`url(#${oldId})`, `url(#${newId})`);
          cssText = cssText.replaceAll(`url('#${oldId}')`, `url('#${newId}')`).replaceAll(`url("#${oldId}")`, `url("#${newId}")`);
        }
        element.textContent = cssText;
      }
    }
  }

  function copyUsePresentation(use, target) {
    for (const attribute of use.attributes) {
      if (!["href", "xlink:href", "id"].includes(attribute.name)) {
        target.setAttribute(attribute.name, attribute.value);
      }
    }
    const computed = getComputedStyle(use);
    target.style.color = computed.color;
    target.style.fill = computed.fill;
    target.style.stroke = computed.stroke;
    target.style.opacity = computed.opacity;
    target.style.pointerEvents = "none";
  }

  function createExpandedUseNode(use, source, uniquePrefix) {
    const sourceTag = source.tagName.toLowerCase();
    if (sourceTag === "symbol" || sourceTag === "svg") {
      // Figma's SVG serializer is more reliable with paths/groups directly under
      // the original SVG than with a generated nested <svg> around a <symbol>.
      const group = document.createElementNS(SVG_NS, "g");
      group.setAttribute(GENERATED_ATTR, "svg-use");
      const x = Number.parseFloat(use.getAttribute("x") || "0") || 0;
      const y = Number.parseFloat(use.getAttribute("y") || "0") || 0;
      const transform = [];
      if (x || y) transform.push(`translate(${x} ${y})`);
      const sourceViewBox = (source.getAttribute("viewBox") || "").trim().split(/\s+/).map(Number);
      const requestedWidth = Number.parseFloat(use.getAttribute("width") || "");
      const requestedHeight = Number.parseFloat(use.getAttribute("height") || "");
      if (sourceViewBox.length === 4 && requestedWidth > 0 && requestedHeight > 0 && sourceViewBox[2] && sourceViewBox[3]) {
        transform.push(`scale(${requestedWidth / sourceViewBox[2]} ${requestedHeight / sourceViewBox[3]})`);
      }
      if (transform.length) group.setAttribute("transform", transform.join(" "));
      for (const child of Array.from(source.childNodes)) group.appendChild(document.importNode(child, true));
      collectReferenceDefs(source, group);
      rewriteClonedIds(group, uniquePrefix);
      copyUsePresentation(use, group);
      return group;
    }

    const group = document.createElementNS(SVG_NS, "g");
    group.setAttribute(GENERATED_ATTR, "svg-use");
    const transform = [
      use.getAttribute("transform") || "",
      use.getAttribute("x") || use.getAttribute("y")
        ? `translate(${use.getAttribute("x") || 0} ${use.getAttribute("y") || 0})`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (transform) group.setAttribute("transform", transform);
    const clonedSource = document.importNode(source, true);
    group.appendChild(clonedSource);
    collectReferenceDefs(source, group);
    rewriteClonedIds(group, uniquePrefix);
    copyUsePresentation(use, group);
    return group;
  }

  async function expandSvgUseElements(root, state, cache) {
    const uses = Array.from(root.querySelectorAll ? root.querySelectorAll("svg use") : [])
      .slice(0, MAX_SVG_USES);
    const processUse = async use => {
      const href = use.getAttribute("href") || use.getAttribute("xlink:href");
      if (!href) return;
      const source = await resolveUseSource(href, cache, root);
      if (!source) { state.unresolvedSvgCount++; return; }

      const uniquePrefix = `w2f-use-${++state.uniqueId}`;
      const sourceTag = source.tagName.toLowerCase();
      const parentSvg = use.ownerSVGElement || use.parentElement;
      if (parentSvg && (sourceTag === "symbol" || sourceTag === "svg")) {
        // Follow html.to.design's stable strategy: inline the referenced source
        // into the current SVG, then keep a normal <use> pointing at the clone.
        const clone = document.importNode(source, true);
        clone.setAttribute(GENERATED_ATTR, "svg-use-source");
        const originalId = clone.getAttribute("id") || splitHref(href).id || `source-${state.uniqueId}`;
        const nextId = `${uniquePrefix}-${originalId}`;
        clone.setAttribute("id", nextId);
        collectReferenceDefs(source, clone);
        rewriteClonedIds(clone, uniquePrefix);
        const previousHref = use.getAttribute("href");
        const previousXlinkHref = use.getAttributeNS("http://www.w3.org/1999/xlink", "href");
        const previousDisplay = use.style.display;
        parentSvg.insertBefore(clone, use);
        use.removeAttribute("href");
        use.setAttributeNS("http://www.w3.org/1999/xlink", "href", `#${clone.getAttribute("id")}`);
        use.style.display = previousDisplay;
        state.svgUses.push({ use, group: clone, previousDisplay, previousHref, previousXlinkHref });
        state.inlineSvgCount++;
        return;
      }
      const expanded = createExpandedUseNode(use, source, uniquePrefix);
      use.parentNode?.insertBefore(expanded, use);
      const previousDisplay = use.style.display;
      use.style.display = "none";
      state.svgUses.push({ use, group: expanded, previousDisplay, previousHref: use.getAttribute("href"), previousXlinkHref: use.getAttributeNS("http://www.w3.org/1999/xlink", "href") });
    };
    let lastYield = performance.now();
    for (let i = 0; i < uses.length; i += 6) {
      window.__webToFigmaCaptureOptions?.controller?.signal.throwIfAborted();
      const results = await Promise.allSettled(uses.slice(i, i + 6).map(processUse));
      for (const result of results) if (result.status === "rejected") state.failures.push(String(result.reason));
      if (performance.now() - lastYield >= 8) {
        await yieldToPage();
        lastYield = performance.now();
      }
    }
  }

  async function begin(captureRoot = document) {
    if (window[STATE_KEY]) {
      const existing = window[STATE_KEY];
      return {
        generatedCount: existing.generated?.length || 0,
        expandedUseCount: existing.svgUses?.length || 0,
        failureCount: existing.failures?.length || 0,
      };
    }
    const state = { generated: [], hosts: [], svgUses: [], failures: [], elementStyles: [], uniqueId: 0, candidateCount: 0, hostSvgCount: 0, fontIconCount: 0, fontGlyphSvgCount: 0, inlineSvgCount: 0, unresolvedSvgCount: 0, unsupportedBackgroundCount: 0 };
    window[STATE_KEY] = state;
    const roots = [];
    svgTextCache = new Map();
    svgTemplateCache = new Map();
    collectRoots(captureRoot, roots);
    window.__webToFigmaFontIcons?.begin(roots);
    const cache = new Map();
    const results = await Promise.allSettled(
      roots.map(async (root) => {
        const tasks = await Promise.allSettled([
          materializePseudoSvg(root, state),
          expandSvgUseElements(root, state, cache),
        ]);
        for (const task of tasks) {
          if (task.status === "rejected") state.failures.push(String(task.reason));
        }
      })
    );
    for (const result of results) {
      if (result.status === "rejected") state.failures.push(String(result.reason));
    }
    return {
      fontVectors: window.__webToFigmaFontIcons?.stats(),
      generatedCount: state.generated.length,
      expandedUseCount: state.svgUses.length,
      failureCount: state.failures.length,
      candidateCount: state.candidateCount, hostSvgCount: state.hostSvgCount, fontIconCount: state.fontIconCount, fontGlyphSvgCount: state.fontGlyphSvgCount, inlineSvgCount: state.inlineSvgCount, unresolvedSvgCount: state.unresolvedSvgCount, unsupportedBackgroundCount: state.unsupportedBackgroundCount,
    };
  }

  function end() {
    const state = window[STATE_KEY];
    if (!state) return;
    for (const { use, group, previousDisplay, previousHref, previousXlinkHref } of state.svgUses) {
      try {
        group.remove();
        use.style.display = previousDisplay;
        if (previousHref == null) use.removeAttribute("href"); else use.setAttribute("href", previousHref);
        if (previousXlinkHref == null) use.removeAttributeNS("http://www.w3.org/1999/xlink", "href"); else use.setAttributeNS("http://www.w3.org/1999/xlink", "href", previousXlinkHref);
      } catch {
        // Continue cleaning the remaining nodes.
      }
    }
    for (const node of state.generated.reverse()) {
      try {
        node.remove();
      } catch {
        // Continue cleaning the remaining nodes.
      }
    }
    for (const { element, hostAttr } of state.hosts) {
      try {
        element.removeAttribute(hostAttr);
      } catch {
        // Continue cleaning the remaining nodes.
      }
    }
    for (const { element, savedStyle, savedMaskAttr } of state.elementStyles) {
      if (savedStyle === null) element.removeAttribute("style"); else element.setAttribute("style", savedStyle);
      if (savedMaskAttr === null) element.removeAttribute("data-web-to-figma-hide-mask"); else element.setAttribute("data-web-to-figma-hide-mask", savedMaskAttr);
    }
    window.__webToFigmaFontIcons?.end();
    delete window[STATE_KEY];
    svgTextCache = null;
    svgTemplateCache = null;
  }

  window.__webToFigmaIconCompat = { begin, end, version: "1.6.7" };
})();
