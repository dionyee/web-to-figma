/* DESIGN.md / SKILL.md generator for Web to Figma.
 * Reads computed styles only; never modifies the page. Output is deterministic (no LLM).
 * Exposes window.__webToFigmaDesignMd = { version, parseColor, collectExtras, build }.
 */
(() => {
  "use strict";
  const VERSION = "1.9.138";
  if (window.__webToFigmaDesignMd && window.__webToFigmaDesignMd.version === VERSION) return;

  const OWN_IDS = new Set([
    "__figma_capture_toolbar__",
    "__figma_capture_toolbar_style__",
    "__figma_page_assets__",
    "__figma_design_md__",
  ]);
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "LINK", "META", "TEMPLATE", "HEAD", "TITLE", "BR", "WBR"]);
  const MAX_VISIT = 6000;

  // ---------- color helpers ----------
  let pixel = null;
  const SENTINEL = "#fe01fd";
  // Returns [r, g, b, a] or null. Handles rgb()/rgba() directly and modern color
  // syntaxes (oklch, lab, color(), color-mix...) via a 1x1 canvas read-back.
  function parseColor(v) {
    if (!v) return null;
    const m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.%]+))?\s*\)$/.exec(v);
    if (m) {
      const a = m[4] === undefined ? 1 : (m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
      return [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3]), a];
    }
    if (/var\(|^(inherit|initial|unset|currentcolor|transparent)$/i.test(v)) return null;
    try {
      if (!pixel) {
        const c = document.createElement("canvas");
        c.width = c.height = 1;
        pixel = c.getContext("2d", { willReadFrequently: true });
      }
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = SENTINEL;
      pixel.fillStyle = v;
      if (pixel.fillStyle === SENTINEL) return null;
      pixel.fillRect(0, 0, 1, 1);
      const d = pixel.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    } catch {
      return null;
    }
  }
  const solid = v => {
    const c = parseColor(v);
    return c && c[3] >= 0.5 ? [c[0], c[1], c[2]] : null;
  };
  const hex = c => "#" + c.slice(0, 3).map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const chroma = c => Math.max(...c) - Math.min(...c);
  function hue(c) {
    const [r, g, b] = c.map(v => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (!d) return 0;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    return h < 0 ? h + 360 : h;
  }
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= 24;
  const inc = (m, k, w = 1) => m.set(k, (m.get(k) || 0) + w);
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
  const num = v => Math.round(parseFloat(v) * 10) / 10;

  // ---------- font helpers ----------
  // The first family in a computed stack is often not a real design font: sites ship
  // unicode-range "patch" faces (e.g. quote-cjk-patch) or hashed next/font names
  // (__Inter_a1b2c3). Resolve those to what a developer would actually write.
  const GENERIC = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif",
    "ui-monospace", "ui-rounded", "emoji", "math", "fangsong", "-apple-system", "blinkmacsystemfont"]);
  const PATCH_FONT = /patch|subset|unicode|override|adjust|fallback|polyfill|^icon|iconfont|glyph|symbol|emoji/i;
  const GENERIC_END = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy"]);
  function cleanFontName(raw) {
    let n = String(raw || "").trim().replace(/^["']|["']$/g, "");
    if (!n) return null;
    const nx = /^__(.+?)(_Fallback)?_[0-9a-f]{5,8}$/i.exec(n);
    if (nx) {
      if (nx[2]) return null;
      n = nx[1].replace(/_/g, " ");
    }
    if (!GENERIC.has(n.toLowerCase()) && PATCH_FONT.test(n)) return null;
    return n;
  }
  function fontStack(css) {
    const parts = [];
    let cur = "", q = "";
    for (const ch of String(css || "")) {
      if (q) { cur += ch; if (ch === q) q = ""; }
      else if (ch === '"' || ch === "'") { q = ch; cur += ch; }
      else if (ch === ",") { parts.push(cur); cur = ""; }
      else cur += ch;
    }
    parts.push(cur);
    const out = [];
    for (const p of parts) {
      const n = cleanFontName(p);
      if (n && !out.includes(n)) out.push(n);
    }
    // Keep everything up to the first generic family (the real fallback); what follows it is
    // usually emoji / symbol fonts. Never cut the generic off, or the stack loses its fallback.
    const cut = out.findIndex(n => GENERIC_END.has(n.toLowerCase()));
    if (cut >= 0) {
      const head = out.slice(0, cut);
      return (head.length > 8 ? head.slice(0, 8) : head).concat(out[cut]);
    }
    return out.slice(0, 8);
  }
  const fontCss = arr => arr.map(n => (GENERIC.has(n.toLowerCase()) || /^[A-Za-z0-9_-]+$/.test(n)) ? n : '"' + n + '"').join(", ");
  const primaryFont = arr => arr.find(n => !GENERIC.has(n.toLowerCase())) || arr[0] || "sans-serif";

  // ---------- DOM walk ----------
  function pageWalker() {
    return document.body && document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
      acceptNode: n => (OWN_IDS.has(n.id) || SKIP_TAGS.has(n.tagName) || n instanceof SVGElement)
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
  }
  function walk(fn) {
    const w = pageWalker();
    let n = 0;
    while (w?.nextNode()) {
      if (++n > MAX_VISIT) break;
      fn(w.currentNode);
    }
    return n;
  }

  // The design radius of a control is its largest corner: joined controls (Space.Compact, button
  // groups, input addons) flatten the inner corners, which would otherwise read as "square".
  function radiusOf(cs, r) {
    const corners = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
    let raw = "0px", v = 0;
    for (const c of corners) {
      const n = parseFloat(c || "0");
      if (n > v) { v = n; raw = c; }
    }
    if (!(v > 0)) return 0;
    if (raw.endsWith("%")) return v >= 50 ? "full" : 0;
    // Pill/circle only when the radius reaches half of the shorter side AND the box is small
    // enough to be a control; huge values (9999px) on tall boxes are still just "rounded".
    const half = Math.min(r.width, r.height) / 2;
    if (v >= half - 0.5 && v >= 4 && Math.min(r.width, r.height) <= 64) return "full";
    return Math.round(Math.min(v, half));
  }
  const fmtRadius = v => (v === "full" ? "full" : v + "px");

  function paddingOf(cs) {
    const p = ["Top", "Right", "Bottom", "Left"].map(s => Math.round(parseFloat(cs["padding" + s]) || 0));
    if (p.every(v => !v)) return null;
    if (p[0] === p[2] && p[1] === p[3]) return p[0] === p[1] ? p[0] + "px" : p[0] + "px " + p[1] + "px";
    return p.map(v => v + "px").join(" ");
  }

  function borderOf(cs) {
    for (const s of ["Top", "Right", "Bottom", "Left"]) {
      const w = parseFloat(cs["border" + s + "Width"]);
      if (w > 0 && cs["border" + s + "Style"] !== "none") {
        const c = solid(cs["border" + s + "Color"]);
        if (c) return { w: num(w), c };
      }
    }
    return null;
  }

  // Describes the visual recipe of one element as plain data.
  function recipe(cs, r) {
    const bg = solid(cs.backgroundColor), fg = solid(cs.color), bd = borderOf(cs);
    return {
      bg: bg ? hex(bg) : null,
      bgChroma: bg ? chroma(bg) : 0,
      fg: fg ? hex(fg) : null,
      border: bd ? bd.w + "px " + hex(bd.c) : null,
      radius: fmtRadius(radiusOf(cs, r)),
      padding: paddingOf(cs),
      font: Math.round(parseFloat(cs.fontSize)) + "px/" + (parseInt(cs.fontWeight) || 400),
      height: Math.round(r.height),
      shadow: cs.boxShadow !== "none",
    };
  }
  const recipeKey = o => [o.bg, o.fg, o.border, o.radius, o.padding, o.font, o.shadow].join("|");
  function tally(map, o) {
    const k = recipeKey(o);
    const e = map.get(k);
    if (e) e.n++;
    else map.set(k, { v: o, n: 1 });
  }
  const best = (map, n) => [...map.values()].sort((a, b) => b.n - a.n).slice(0, n);

  // A form control often draws no border itself: the visible box is a wrapper
  // (Ant Design affix wrapper / select selector, MUI outlined root...). When the
  // control is bare, borrow border, radius, fill and height from the nearest wrapper
  // that tightly encloses it; keep the control's own font.
  function controlWrappers(el, h, w) {
    const out = [];
    let p = el.parentElement;
    for (let depth = 0; p && depth < 3 && p !== document.body; depth++, p = p.parentElement) {
      const pr = p.getBoundingClientRect();
      if (pr.height > h + 24 || pr.height < h - 1 || pr.width < w - 1 || pr.width > 640) continue;
      out.push({ el: p, rect: pr });
    }
    return out;
  }
  function controlRecipe(el, cs, r) {
    const own = recipe(cs, r);
    if (own.border) return own;
    for (const { el: p, rect: pr } of controlWrappers(el, r.height, r.width)) {
      const outer = recipe(getComputedStyle(p), pr);
      if (!outer.border) continue;
      return {
        ...own,
        border: outer.border,
        radius: outer.radius,
        bg: outer.bg || own.bg,
        padding: own.padding || outer.padding,
        height: outer.height,
        shadow: own.shadow || outer.shadow,
      };
    }
    return own;
  }

  // Semantic colors are far more reliable when the page names them (ant-tag-success,
  // .alert-danger, text-warning...). Hue bucketing is only the fallback.
  const SEM_CLASS = /(?:^|[\s_-])(success|succeed|positive|err(?:or)?|danger|negative|fail(?:ed|ure)?|warn(?:ing)?|caution|info(?:rmation)?)(?=$|[\s_-])/i;
  const SEM_KIND = s => {
    s = s.toLowerCase();
    if (/^(success|succeed|positive)$/.test(s)) return "success";
    if (/^(err|danger|negative|fail)/.test(s)) return "danger";
    if (/^(warn|caution)/.test(s)) return "warning";
    return "info";
  };
  const SEM_HUE = {
    success: h => h >= 70 && h < 180,
    danger: h => h >= 330 || h < 30,
    warning: h => h >= 15 && h < 70,
    info: h => h >= 170 && h < 260,
  };

  // ---------- interactive states (read from stylesheets, never by simulating input) ----------
  // Collects rules like ".btn:hover", ".input:focus-visible", "button:disabled" from readable
  // stylesheets, then asks which of them apply to a sample element once the pseudo-class is
  // stripped. Cross-origin sheets are unreadable and simply contribute nothing.
  let stateRules = null;
  const STATE_TOKEN = /:hover|:focus-visible|:focus-within|:focus|:disabled|\[disabled\]|\.disabled\b|\[aria-disabled=["']?true["']?\]/g;
  function stateOfCompound(c) {
    if (/:not\([^)]*(:hover|:focus|:disabled|\[disabled\])/.test(c)) return null;
    if (/:hover/.test(c)) return "hover";
    if (/:focus-visible|:focus-within|:focus/.test(c)) return "focus";
    if (/:disabled|\[disabled\]|\.disabled\b|\[aria-disabled/.test(c)) return "disabled";
    return null;
  }
  function loadStateRules() {
    if (stateRules) return stateRules;
    stateRules = [];
    const scan = list => {
      for (const r of list) {
        if (stateRules.length >= 4000) return;
        if (r.selectorText && r.style) {
          if (!STATE_TOKEN.test(r.selectorText)) { STATE_TOKEN.lastIndex = 0; continue; }
          STATE_TOKEN.lastIndex = 0;
          for (const part of r.selectorText.split(",")) {
            const compounds = part.trim().split(/\s*[>+~]\s*|\s+/);
            const last = compounds[compounds.length - 1];
            const state = stateOfCompound(last);
            if (!state) continue;
            // the pseudo-class must not appear on an ancestor, otherwise it is a different relationship
            if (compounds.slice(0, -1).some(c => stateOfCompound(c))) continue;
            const base = part.trim().replace(STATE_TOKEN, "").trim();
            if (!base || /[>+~]$/.test(base)) continue;
            stateRules.push({ base, state, style: r.style });
          }
        } else if (r.cssRules && r.cssRules.length) {
          if (r.media && r.media.mediaText) {
            let ok = true;
            try { ok = matchMedia(r.media.mediaText).matches; } catch { /* keep */ }
            if (!ok) continue;
          }
          scan(r.cssRules);
        }
      }
    };
    for (const sh of document.styleSheets) {
      const node = sh.ownerNode;
      if (node && (OWN_IDS.has(node.id) || (node.closest && node.closest("#__figma_capture_toolbar__")))) continue;
      try { scan(sh.cssRules); } catch { /* cross-origin sheet */ }
    }
    return stateRules;
  }
  function stateColor(raw, el) {
    let v = String(raw || "").trim();
    const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)$/.exec(v);
    if (m) v = (getComputedStyle(el).getPropertyValue(m[1]) || m[2] || "").trim();
    const c = v ? solid(v) : null;
    return c ? hex(c) : null;
  }
  // Returns { hover, focus, disabled } where each is null or { bg, color, border, shadow, outline }.
  function stateStyles(el) {
    const found = { hover: {}, focus: {}, disabled: {} };
    let cs;
    for (const rule of loadStateRules()) {
      let hit = false;
      try { hit = el.matches(rule.base); } catch { hit = false; }
      if (!hit) continue;
      cs = cs || getComputedStyle(el);
      const s = rule.style, t = found[rule.state];
      const bg = stateColor(s.getPropertyValue("background-color") || s.getPropertyValue("background"), el);
      const fg = stateColor(s.getPropertyValue("color"), el);
      const bd = stateColor(s.getPropertyValue("border-top-color") || s.getPropertyValue("border-color"), el);
      const sh = (s.getPropertyValue("box-shadow") || "").trim();
      const ol = (s.getPropertyValue("outline") || s.getPropertyValue("outline-color") || "").trim();
      if (bg) t.bg = bg;
      if (fg) t.color = fg;
      if (bd) t.border = bd;
      if (sh && sh !== "none" && !/var\(/.test(sh)) t.shadow = sh.replace(/\s+/g, " ");
      if (ol && ol !== "none" && !/var\(/.test(ol)) t.outline = ol.replace(/\s+/g, " ");
    }
    const out = {};
    for (const k of Object.keys(found)) out[k] = Object.keys(found[k]).length ? found[k] : null;
    return out;
  }

  const BUTTON_SEL = 'button,[role="button"],input[type="button"],input[type="submit"],a[class*="btn" i],a[class*="button" i]';
  const INPUT_SEL = 'input:not([type]),input[type="text"],input[type="email"],input[type="password"],input[type="search"],input[type="number"],input[type="tel"],input[type="url"],textarea,select';
  const TAG_CLASS = /(^|[\s_-])(tag|badge|chip|pill|status)([\s_-]|$)/i;

  // ---------- extra collection ----------
  function breakpointList() {
    const m = new Map();
    const re = /(min|max)-width\s*:\s*([\d.]+)(px|em|rem)/gi;
    const re2 = /width\s*(?:>=|<=|>|<)\s*([\d.]+)(px|em|rem)/gi;
    const add = (val, unit) => {
      let v = parseFloat(val);
      if (unit !== "px") v *= 16;
      v = Math.round(v);
      if (v >= 320 && v <= 3000) inc(m, v);
    };
    const scan = list => {
      for (const r of list) {
        if (r.media && r.media.mediaText) {
          const t = r.media.mediaText;
          let k;
          re.lastIndex = 0;
          while ((k = re.exec(t))) add(k[2], k[3]);
          re2.lastIndex = 0;
          while ((k = re2.exec(t))) add(k[1], k[2]);
        }
        if (r.cssRules && r.cssRules.length) scan(r.cssRules);
      }
    };
    for (const sh of document.styleSheets) {
      const node = sh.ownerNode;
      if (node && (OWN_IDS.has(node.id) || (node.closest && node.closest("#__figma_capture_toolbar__")))) continue;
      try { scan(sh.cssRules); } catch { /* cross-origin sheet */ }
    }
    return top(m, 6).map(x => x[0]).sort((a, b) => a - b);
  }

  function collectExtras() {
    const vw = document.documentElement.clientWidth || innerWidth;
    const vh = innerHeight;
    const vArea = Math.max(vw * vh, 1);
    const bodyCs = getComputedStyle(document.body);
    const htmlCs = getComputedStyle(document.documentElement);
    const pageBg = solid(bodyCs.backgroundColor) || solid(htmlCs.backgroundColor) || [255, 255, 255];
    const pageFg = solid(bodyCs.color) || [0, 0, 0];

    const radius = new Map(), shadows = new Map(), sizes = new Map(), weights = new Map();
    const borderColors = new Map(), neutralText = new Map(), linkColors = new Map(), hueColors = new Map();
    const buttons = new Map(), inputs = new Map(), cards = new Map(), tags = new Map();
    let th = null, td = null, totalChars = 0;
    const inputEls = new Map();              // recipeKey -> element
    const buttonEls = new Map();             // recipeKey -> element
    const semHits = { success: new Map(), danger: new Map(), warning: new Map(), info: new Map() };
    let headEl = null, monoEl = null;

    const addHue = (c, w) => {
      if (!c || chroma(c) < 40 || !(w > 0)) return;
      const k = hex(c);
      const e = hueColors.get(k);
      if (e) e.w += w; else hueColors.set(k, { rgb: c, w });
    };

    const visited = walk(el => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const area = r.width * r.height;
      const bg = solid(cs.backgroundColor);
      const bd = borderOf(cs);
      const hasShadow = cs.boxShadow !== "none";
      const painted = (bg && !near(bg, pageBg)) || bd || hasShadow;

      if (area > 400) {
        addHue(bg, Math.min(area, vArea * 3) / vArea * 100);
        if (bd) {
          inc(borderColors, hex(bd.c));
          addHue(bd.c, 2);
        }
        if (painted) {
          const rv = radiusOf(cs, r);
          if (rv) inc(radius, rv);
        }
        if (hasShadow) inc(shadows, cs.boxShadow.replace(/\s+/g, " ").trim());
      }

      // text
      let chars = 0;
      for (const n of el.childNodes) if (n.nodeType === 3) chars += n.nodeValue.trim().length;
      if (chars > 0) {
        const size = Math.round(parseFloat(cs.fontSize)) || 0;
        const weight = parseInt(cs.fontWeight) || 400;
        const fg = solid(cs.color);
        if (size) inc(sizes, size, chars);
        inc(weights, weight, chars);
        totalChars += chars;
        if (fg) {
          if (chroma(fg) < 40) inc(neutralText, hex(fg), chars);
          else addHue(fg, chars);
          if (el.tagName === "A" && !near(fg, pageFg)) inc(linkColors, hex(fg), chars);
        }
      }

      // components
      const tag = el.tagName;
      // fonts: first visible heading and first monospace text
      if (!headEl && /^H[1-3]$/.test(el.tagName) && chars > 0) headEl = el;
      if (!monoEl && chars > 0 && /^(CODE|PRE|KBD|SAMP)$/.test(el.tagName)) monoEl = el;
      // semantic colors named by the page itself (class names), taken from painted bg or text
      if (area <= 40000 && typeof el.className === "string" && el.className) {
        const sm = SEM_CLASS.exec(el.className);
        if (sm) {
          const kind = SEM_KIND(sm[1]);
          const fgc = solid(cs.color);
          const cands = [];
          if (bg && chroma(bg) >= 40 && !near(bg, pageBg)) cands.push(bg);
          if (bd && chroma(bd.c) >= 60) cands.push(bd.c);
          if (fgc && chroma(fgc) >= 60) cands.push(fgc);
          for (const c of cands) if (SEM_HUE[kind](hue(c))) inc(semHits[kind], hex(c), 1 + chroma(c) / 255);
        }
      }
      if (area >= 300 && area <= 60000 && el.matches(BUTTON_SEL)) {
        const rc = recipe(cs, r);
        tally(buttons, rc);
        const bk = recipeKey(rc);
        if (!buttonEls.has(bk)) buttonEls.set(bk, el);
      }
      else if (area >= 300 && el.matches(INPUT_SEL)) {
        // Hidden/zero-size inner inputs were already skipped above; wrapped controls borrow the wrapper's box.
        const ic = controlRecipe(el, cs, r);
        tally(inputs, ic);
        const ik = recipeKey(ic);
        if (!inputEls.has(ik)) inputEls.set(ik, el);
      }
      else if (area <= 8000 && area >= 150 && typeof el.className === "string" && TAG_CLASS.test(el.className)
        && chars > 0 && chars <= 24) tally(tags, recipe(cs, r));
      else if (area > 3000 && r.height >= 56 && r.width <= vw * 0.95 && el.children.length >= 1 && painted && radiusOf(cs, r)
        && tag !== "BODY" && tag !== "HTML") tally(cards, recipe(cs, r));
      if (!th && tag === "TH") th = recipe(cs, r);
      if (!td && tag === "TD") td = recipe(cs, r);
    });

    // type scale: sizes carrying at least 1% of text, max 8 steps, ascending
    const sizeList = top(sizes, 8).filter(([, w]) => w >= totalChars * 0.01).map(x => x[0]).sort((a, b) => a - b);
    const weightList = top(weights, 3).map(x => x[0]).sort((a, b) => a - b);

    // shadows ascending by blur radius
    const blurOf = s => {
      const m = [...s.matchAll(/(-?[\d.]+)px/g)].map(x => parseFloat(x[1]));
      return m.length >= 3 ? m[2] : (m[0] || 0);
    };
    const shadowList = top(shadows, 3).map(x => x[0]).sort((a, b) => blurOf(a) - blurOf(b));

    const radiusList = top(radius, 5).map(x => x[0]).sort((a, b) => {
      if (a === "full") return 1;
      if (b === "full") return -1;
      return a - b;
    });

    // surface roles. Secondary text must be legible on the page background, otherwise
    // it is a header/inverse color (e.g. white text on a blue bar), not a body role.
    const contrastOn = (a, b) => {
      const L = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const x1 = L(a), x2 = L(b);
      return (Math.max(x1, x2) + 0.05) / (Math.min(x1, x2) + 0.05);
    };
    const parseHex6 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const neutralTop = top(neutralText, 6).map(x => x[0]);
    const primaryText = hex(pageFg);
    const muted = neutralTop.find(h => h !== primaryText && contrastOn(parseHex6(h), pageBg) >= 3) || null;
    const surface = {
      background: hex(pageBg),
      text: primaryText,
      muted,
      border: top(borderColors, 1)[0] ? top(borderColors, 1)[0][0] : null,
      link: top(linkColors, 1)[0] ? top(linkColors, 1)[0][0] : null,
    };

    // Semantic colors: prefer colors the page itself names (class contains success/error/warning/info),
    // fall back to hue bucketing of painted colors.
    const bucket = test => {
      const hit = [...hueColors.entries()].filter(([, e]) => test(hue(e.rgb)) && chroma(e.rgb) >= 60).sort((a, b) => b[1].w - a[1].w)[0];
      return hit ? { hex: hit[0], rgb: hit[1].rgb } : null;
    };
    const hueFallback = {
      danger: h => h >= 345 || h < 15,
      warning: h => h >= 15 && h < 60,
      success: h => h >= 85 && h < 170,
      info: h => h >= 190 && h < 250,
    };
    const semantic = {};
    for (const k of ["success", "warning", "danger", "info"]) {
      const named = top(semHits[k], 1)[0];
      if (named) semantic[k] = { hex: named[0], rgb: parseHex6(named[0]), from: "class" };
      else {
        const b = bucket(hueFallback[k]);
        semantic[k] = b ? { ...b, from: "hue" } : null;
      }
    }

    // components. Buttons are grouped by kind (primary / secondary / ghost) first. Within a kind the
    // recipe with the most instances wins, but joined buttons (Space.Compact, button groups) lose their
    // inner corners and would report 0px: prefer a recipe with real rounding when it is almost as common.
    const classify = b => (b.bgChroma >= 40 ? "primary" : b.border ? "secondary" : "ghost");
    const buttonVariants = [];
    const byKind = new Map();
    for (const e of best(buttons, 40)) {
      const k = classify(e.v);
      if (!byKind.has(k)) byKind.set(k, []);
      byKind.get(k).push(e);
    }
    for (const k of ["primary", "secondary", "ghost"]) {
      const arr = byKind.get(k);
      if (!arr) continue;
      let pick = arr[0];
      if (pick.v.radius === "0px") {
        const rounded = arr.find(e => e.v.radius !== "0px" && e.n * 2 >= pick.n);
        if (rounded) pick = rounded;
      }
      const el = buttonEls.get(recipeKey(pick.v));
      let states = null;
      try { states = el ? stateStyles(el) : null; } catch { states = null; }
      buttonVariants.push({ kind: k, ...pick.v, n: pick.n, states });
    }

    const inputList = best(inputs, 1).map(e => ({ ...e.v, n: e.n, _el: inputEls.get(recipeKey(e.v)) }));
    if (inputList[0] && inputList[0]._el) {
      const inEl = inputList[0]._el;
      // focus/disabled rules frequently sit on the wrapper (affix-wrapper, outlined root).
      // Only wrappers that tightly enclose the control count; a surrounding card must not leak in.
      let st = null;
      try {
        const rr = inEl.getBoundingClientRect();
        const chain = [inEl, ...controlWrappers(inEl, rr.height, rr.width).map(x => x.el)];
        for (const p of chain) {
          const s = stateStyles(p);
          if (!st) st = s;
          else for (const key of ["hover", "focus", "disabled"]) if (!st[key] && s[key]) st[key] = s[key];
        }
      } catch { st = null; }
      inputList[0].states = st;
    }
    for (const i of inputList) delete i._el;

    // Fonts the page actually uses, with generic fallbacks, cleaned of subset/patch faces.
    const fonts = {
      body: fontStack(bodyCs.fontFamily),
      heading: headEl ? fontStack(getComputedStyle(headEl).fontFamily) : null,
      mono: monoEl ? fontStack(getComputedStyle(monoEl).fontFamily) : null,
    };

    // Brand color: filled primary button > link color > most prominent saturated surface.
    // Text-weighted statistics (used by the overview) let small status tags win, so decide here.
    let brand = null;
    const pb = buttonVariants.find(b => b.kind === "primary");
    if (pb && pb.bg) brand = { hex: pb.bg, from: "primary button" };
    else if (surface.link && hueColors.has(surface.link)) brand = { hex: surface.link, from: "link" };
    else {
      const surf = [...hueColors.entries()].sort((a, b) => b[1].w - a[1].w)[0];
      if (surf) brand = { hex: surf[0], from: "surface" };
    }

    return {
      brand,
      visited,
      truncated: visited >= MAX_VISIT,
      radius: radiusList,
      shadows: shadowList,
      typeSizes: sizeList,
      weights: weightList,
      breakpoints: breakpointList(),
      surface,
      semantic,
      fonts,
      components: {
        buttons: buttonVariants,
        inputs: inputList,
        cards: best(cards, 2).map(e => ({ ...e.v, n: e.n })),
        tags: best(tags, 2).map(e => ({ ...e.v, n: e.n })),
        tableHead: th,
        tableCell: td,
      },
    };
  }

  // ---------- fonts (Fonts tab) ----------
  // Families that came from @font-face (loaded web fonts), by cleaned lowercase name.
  function webFontNames() {
    const set = new Set();
    try {
      for (const f of document.fonts) {
        if (f.status !== "loaded" && f.status !== "loading") continue;
        const n = cleanFontName(f.family);
        if (n) set.add(n.toLowerCase());
      }
    } catch { /* document.fonts unavailable */ }
    return set;
  }

  // A family is "present" if it is a loaded web font, or if the browser renders text in it
  // differently from each generic fallback (the standard canvas width probe).
  let measureCtx = null;
  const availCache = new Map();
  function fontAvailable(name, web) {
    const key = name.toLowerCase();
    if (web.has(key)) return true;
    if (availCache.has(key)) return availCache.get(key);
    let hit = false;
    try {
      if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
      const probe = "mmmmmmmmmmlliWQ@0123456789\u4e2d\u6587\u3042";
      const q = '"' + name.replace(/"/g, "") + '"';
      for (const base of ["monospace", "serif", "sans-serif"]) {
        measureCtx.font = "72px " + base;
        const w0 = measureCtx.measureText(probe).width;
        measureCtx.font = "72px " + q + ", " + base;
        if (measureCtx.measureText(probe).width !== w0) { hit = true; break; }
      }
    } catch { hit = false; }
    availCache.set(key, hit);
    return hit;
  }

  // Resolves a computed font-family string to the family the browser actually renders.
  function familyInfo(raw, web, cache) {
    if (cache.has(raw)) return cache.get(raw);
    const stack = fontStack(raw);
    const real = stack.filter(n => !GENERIC.has(n.toLowerCase()));
    let name = real.find(n => fontAvailable(n, web));
    let missing = false;
    if (!name) {
      // None of the declared fonts exists here: show what the page asked for and flag it.
      if (real.length) { name = real[0]; missing = true; }
      else name = stack.find(n => /^(system-ui|ui-sans-serif|ui-serif|ui-monospace|ui-rounded)$/i.test(n))
        || stack.find(n => GENERIC_END.has(n.toLowerCase())) || "sans-serif";
    }
    const g = stack.find(n => GENERIC_END.has(n.toLowerCase()));
    const info = {
      name,
      css: fontCss(stack),
      generic: g ? g.toLowerCase() : (/mono|consolas|courier|menlo|code/i.test(name) ? "monospace" : null),
      web: web.has(name.toLowerCase()),
      missing,
    };
    cache.set(raw, info);
    return info;
  }

  const roundPx = v => { const n = parseFloat(v); return isFinite(n) ? Math.round(n * 10) / 10 : null; };
  function textStyle(cs) {
    const color = parseColor(cs.color);
    return {
      size: roundPx(cs.fontSize),
      weight: parseInt(cs.fontWeight) || 400,
      lh: cs.lineHeight === "normal" ? null : roundPx(cs.lineHeight),
      ls: cs.letterSpacing === "normal" ? 0 : roundPx(cs.letterSpacing),
      color: color ? hex(color) : null,
      italic: cs.fontStyle === "italic" || cs.fontStyle === "oblique",
    };
  }

  // Every font family used by visible text, with weights and distinct text styles.
  function fontCollector() {
    const web = webFontNames();
    const cache = new Map();
    const fams = new Map();
    let total = 0;
    function visit(el) {
      let chars = 0, sample = "";
      for (const n of el.childNodes) {
        if (n.nodeType !== 3) continue;
        const t = n.nodeValue.trim();
        if (t) { chars += t.length; if (!sample) sample = t; }
      }
      if (!chars) return;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const fi = familyInfo(cs.fontFamily, web, cache);
      const ts = textStyle(cs);
      let f = fams.get(fi.name);
      if (!f) { f = { ...fi, chars: 0, weights: new Map(), styles: new Map() }; fams.set(fi.name, f); }
      f.chars += chars;
      total += chars;
      inc(f.weights, ts.weight, chars);
      const key = [ts.size, ts.weight, ts.lh, ts.ls, ts.color, ts.italic].join("|");
      const s = f.styles.get(key);
      if (s) s.chars += chars;
      else f.styles.set(key, { ...ts, chars, sample: sample.slice(0, 24) });
    }
    function result(visited) {
      const families = [...fams.values()].sort((a, b) => b.chars - a.chars).map(f => {
        const styles = [...f.styles.values()].sort((a, b) => b.chars - a.chars);
        return {
          name: f.name, css: f.css, generic: f.generic, web: f.web, missing: f.missing,
          chars: f.chars, share: total ? Math.round(f.chars / total * 100) : 0,
          weights: [...f.weights.keys()].sort((a, b) => a - b),
          mainWeight: top(f.weights, 1)[0][0],
          styleCount: styles.length,
          styles: styles.slice(0, 12),
        };
      });
      return { families, totalChars: total, visited, truncated: visited >= MAX_VISIT };
    }
    return {visit, result};
  }

  function collectFonts() {
    const scan = fontCollector();
    return scan.result(walk(scan.visit));
  }

  // Use the same collector in both paths so exports and the interactive panel agree.
  async function collectFontsAsync(signal) {
    const scan = fontCollector();
    const walker = pageWalker();
    let visited = 0, start = performance.now();
    while (walker?.nextNode()) {
      if (++visited > MAX_VISIT) break;
      scan.visit(walker.currentNode);
      if (performance.now() - start >= 8) {
        await (globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)));
        signal?.throwIfAborted();
        start = performance.now();
      }
    }
    return scan.result(visited);
  }

  // Font facts for one element (hover tooltip). The web-font set and the per-stack
  // resolution are cached briefly, because this runs on every mouse move.
  let hoverWeb = null, hoverCache = new Map(), hoverAt = 0;
  function fontAt(el) {
    const now = Date.now();
    if (!hoverWeb || now - hoverAt > 2000) { hoverWeb = webFontNames(); hoverCache = new Map(); hoverAt = now; }
    const cs = getComputedStyle(el);
    const fi = familyInfo(cs.fontFamily, hoverWeb, hoverCache);
    const c = parseColor(cs.color);
    return {
      ...fi, ...textStyle(cs),
      color: c ? hex(c) : null,
      alpha: c ? Math.round(c[3] * 100) / 100 : 1,
    };
  }

  // ---------- rendering ----------
  const list = a => a.join(", ");
  const code = (k, v) => "`" + k + "=" + v + "`";
  const ratioOf = s => {
    if (!s || !s.lh || !s.size) return "normal";
    return (s.lh / s.size).toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  };
  const slugOf = s => (String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "web");

  function brandName(ctx) {
    const t = String(ctx.title || "").split(/\s[|\-–—·]\s|[|–—·]/)[0].trim();
    return (t && t.length <= 40 ? t : "") || ctx.host || "web app";
  }

  function recipeLine(label, o) {
    const parts = [];
    if (o.bg) parts.push(code("bg", o.bg));
    if (o.fg) parts.push(code("color", o.fg));
    if (o.border) parts.push(code("border", o.border));
    parts.push(code("radius", o.radius));
    if (o.padding) parts.push(code("padding", o.padding));
    parts.push(code("font", o.font));
    if (o.height) parts.push(code("height", o.height + "px"));
    if (o.shadow) parts.push(code("shadow", "yes"));
    const lines = ["- " + label + ": " + parts.join(", ")];
    const st = o.states;
    if (st) {
      for (const k of ["hover", "focus", "disabled"]) {
        const s = st[k];
        if (!s) continue;
        const p = [];
        if (s.bg) p.push(code("bg", s.bg));
        if (s.color) p.push(code("color", s.color));
        if (s.border) p.push(code("border", s.border));
        if (s.shadow) p.push(code("shadow", s.shadow));
        if (s.outline) p.push(code("outline", s.outline));
        if (p.length) lines.push("  - " + k + ": " + p.join(", "));
      }
    }
    return lines.join("\n");
  }

  const isIpHost = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h === "localhost" || /^\[.*\]$/.test(h);
  // Skill names must be lowercase letters/digits/hyphens, at most 64 chars.
  function skillName(ctx, brand) {
    let base = isIpHost(ctx.host || "") ? slugOf(brand) : slugOf(ctx.host || brand);
    if (base === "web" && ctx.host) base = slugOf(ctx.host);
    const suffix = "-design-system";
    return (base.slice(0, 64 - suffix.length).replace(/-+$/, "") || "web") + suffix;
  }

  function build(d, x, ctx) {
    const brand = brandName(ctx);
    const slug = slugOf(ctx.host || brand);
    const sname = skillName(ctx, brand);
    const L = [];
    const add = (...s) => L.push(...s);

    const roleKey = { "主色": "primary", "辅色": "secondary", "第三色": "tertiary", "中性色": "neutral" };
    // Brand color comes from collectExtras (primary button > link > surface); the overview's
    // text-weighted ranking is kept only for the remaining roles.
    const parseHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mixTo = (c, t, k) => c.map((v, i) => Math.round(v + (t[i] - v) * k));
    const roles = [];
    if (x.brand) {
      const rgb = parseHex(x.brand.hex);
      roles.push({
        key: "primary", hex: x.brand.hex, rgb,
        tints: [0.88, 0.72, 0.52, 0.32, 0.14].map(k => hex(mixTo(rgb, [255, 255, 255], k))),
        shades: [0.2, 0.4, 0.58, 0.74, 0.88].map(k => hex(mixTo(rgb, [0, 0, 0], k))),
      });
    }
    for (const r of (d.roles || [])) {
      const key = roleKey[r.name] || r.name;
      if (key === "primary") continue;
      if (roles.some(o => near(o.rgb, r.rgb))) continue;
      const taken = roles.filter(o => o.key !== "primary").length;
      roles.push({ ...r, key: key === "neutral" ? "neutral" : (taken === 0 ? "secondary" : "tertiary") });
    }
    const primary = roles.find(r => r.key === "primary");
    const gridWord = String(d.grid || "None").split(" • ")[0];
    const colsMatch = /(\d+)\s*列/.exec(d.grid || "");
    const cols = colsMatch ? colsMatch[1] : null;
    const head = d.head, body = d.body;
    // Cleaned font stacks (no subset/patch faces, no hashed next/font names, generic fallbacks kept).
    const fx = x.fonts || {};
    const own = f => (f && cleanFontName(f.family)) ? [cleanFontName(f.family)] : [];
    const bodyStack = (fx.body && fx.body.length) ? fx.body : (own(body).length ? own(body) : ["sans-serif"]);
    const headStack = (fx.heading && fx.heading.length) ? fx.heading : (own(head).length ? own(head) : bodyStack);
    const monoStack = fx.mono && fx.mono.length ? fx.mono : null;
    const sameFamily = primaryFont(headStack) === primaryFont(bodyStack);
    const bodyCss = fontCss(bodyStack), headCss = fontCss(headStack), monoCss = monoStack ? fontCss(monoStack) : null;

    // ----- visual style sentence -----
    const frame = { Open: "open, mostly borderless surfaces", Subtle: "subtle borders", Defined: "clearly defined borders", Boxed: "boxed, border-heavy surfaces" }[d.border] || "standard borders";
    const numericRadius = (x.radius || []).filter(v => v !== "full");
    const maxRadius = numericRadius.length ? Math.max(...numericRadius) : 0;
    const radiusWord = !x.radius.length ? "square" : maxRadius >= 12 ? "generously rounded" : maxRadius >= 6 ? "softly rounded" : maxRadius > 0 ? "slightly rounded" : "pill-shaped";
    const elevWord = x.shadows.length ? (x.shadows.length > 1 ? "layered shadows" : "a single shadow level") : "flat elevation";
    const motionWord = String((d.motion && d.motion.level) || "None").toLowerCase();

    add(`# ${brand} design system`, "");
    add("## Mission", "",
      `Provide implementation-ready, token-driven UI guidance for ${brand} so teams can ship web app interfaces that stay consistent, accessible, and fast to build.`, "");

    add("## Brand", "",
      `- Product / brand: ${brand}`,
      `- URL: ${ctx.url}`,
      "- Audience: not captured from the page (edit before use)",
      "- Product surface: web app", "");

    add("## Style Foundations", "",
      `- Visual style: ${frame}, ${radiusWord} corners, ${elevWord}, ${motionWord} motion`,
      `- Layout: ${code("layout.mode", d.layout)}, ${code("layout.contentWidth", d.width)}, ${code("layout.framing", d.border)}, ${code("layout.grid", gridWord)}${cols ? ", " + code("layout.columns", cols) : ""}`);
    if (head) {
      add(`- Heading system: ${code("font.family.heading", headCss)}, ${code("font.size.heading", Math.round(head.size) + "px")}, ${code("font.weight.heading", head.weight)}, ${code("font.lineHeight.heading", ratioOf(head))}, ${code("font.letterSpacing.heading", (head.ls || 0) + "em")}`);
    }
    if (body) {
      add(`- Body system: ${code("font.family.body", bodyCss)}, ${code("font.size.body", Math.round(body.size) + "px")}, ${code("font.weight.body", body.weight)}, ${code("font.lineHeight.body", ratioOf(body))} _(${sameFamily ? "single" : "dual"}-family system)_`);
      add(`- Primary font: ${code("font.family.primary", primaryFont(bodyStack))}, ${code("font.size.base", Math.round(body.size) + "px")}, ${code("font.weight.base", body.weight)}, ${code("font.lineHeight.base", body.lh ? Math.round(body.lh) + "px" : "normal")}`);
    }
    if (monoCss) add(`- Monospace: ${code("font.family.mono", monoCss)}`);
    if (x.typeSizes.length) add(`- Type scale: ${code("font.size.scale", "[" + x.typeSizes.map(v => v + "px").join(", ") + "]")}`);
    if (x.weights.length) add(`- Weights in use: ${code("font.weight.scale", "[" + x.weights.join(", ") + "]")}`);
    if (d.fontList && d.fontList.length) {
      const seenF = [];
      for (const f of d.fontList) { const n = cleanFontName(f.family); if (n && !seenF.includes(n)) seenF.push(n); }
      if (seenF.length) add(`- Font families observed: ${list(seenF.slice(0, 5))}`);
    }
    add("");

    // ----- color -----
    add("## Color System", "");
    for (const r of roles) add(`- ${code("color." + r.key, r.hex)}`);
    const s = x.surface;
    add(`- ${code("color.background", s.background)}`, `- ${code("color.text.primary", s.text)}`);
    if (s.muted) add(`- ${code("color.text.secondary", s.muted)}`);
    if (s.border) add(`- ${code("color.border", s.border)}`);
    if (s.link) add(`- ${code("color.link", s.link)}`);
    const sem = [], semInferred = [];
    for (const k of ["success", "warning", "danger", "info"]) {
      const c = x.semantic[k];
      if (!c) continue;
      if (primary && near(c.rgb, primary.rgb)) continue;
      sem.push(`${code("color." + k, c.hex)}${c.from === "hue" ? " _(inferred)_" : ""}`);
      if (c.from === "hue") semInferred.push(k);
    }
    if (sem.length) add(`- Semantic: ${list(sem)}${semInferred.length ? " _(inferred = guessed from hue because the page has no success/error/warning classes; verify before use)_" : ""}`);
    if (primary) {
      add(`- Primary tints: ${code("color.primary.tint", "[" + primary.tints.join(", ") + "]")}`);
      add(`- Primary shades: ${code("color.primary.shade", "[" + primary.shades.join(", ") + "]")}`);
    }
    if (d.palette && d.palette.length) add(`- Observed palette (by prominence): ${list(d.palette.slice(0, 12).map(c => "`" + c.hex + "`"))}`);
    add("");

    // ----- spacing / radius / elevation -----
    const sp = d.spacing || {};
    // Spacing base: the overview may report 2px when a few hairline values divide everything.
    // For implementation 4px (or 8px) is the usable unit when nearly all steps are multiples of it.
    const spScale = sp.scale || [];
    const multOf = n => spScale.length ? spScale.filter(v => v % n === 0).length / spScale.length : 0;
    const spBase = multOf(8) >= 0.7 ? 8 : multOf(4) >= 0.6 ? 4 : (sp.base && sp.base >= 4 ? sp.base : null);
    add("## Spacing, Radius, Elevation", "");
    if (spBase) add(`- Spacing base: ${code("space.base", spBase + "px")}${sp.base && spBase !== sp.base ? " _(finer values such as " + sp.base + "px also appear)_" : ""}`);
    else if (spScale.length) add("- Spacing base: none (values do not follow a single step; use the scale below)");
    if (sp.scale && sp.scale.length) add(`- Spacing scale: ${code("space.scale", "[" + sp.scale.map(v => v + "px").join(", ") + "]")}`);
    if (sp.gapList && sp.gapList.length) add(`- Layout gaps: ${code("space.gap", "[" + sp.gapList.map(v => v + "px").join(", ") + "]")}`);
    if (sp.padList && sp.padList.length) add(`- Card padding: ${code("space.cardPadding", "[" + sp.padList.map(v => v + "px").join(", ") + "]")}`);
    add(x.radius.length ? `- Radius: ${code("radius.scale", "[" + x.radius.map(fmtRadius).join(", ") + "]")}` : "- Radius: none observed (square corners)");
    if (x.shadows.length) x.shadows.forEach((sh, i) => add(`- Elevation ${i + 1}: ${code("elevation." + (i + 1), sh)}`));
    else add("- Elevation: none observed (flat)");
    add("");

    // ----- components -----
    const c = x.components;
    add("## Components", "");
    let any = false;
    for (const b of c.buttons) { add(recipeLine(b.kind[0].toUpperCase() + b.kind.slice(1) + " button", b)); any = true; }
    for (const i of c.inputs) { add(recipeLine("Input", i)); any = true; }
    c.cards.forEach((card, i) => { add(recipeLine(c.cards.length > 1 ? "Card " + (i + 1) : "Card", card)); any = true; });
    c.tags.forEach((t, i) => { add(recipeLine(c.tags.length > 1 ? "Tag / badge " + (i + 1) : "Tag / badge", t)); any = true; });
    if (c.tableHead) { add(recipeLine("Table header", c.tableHead)); any = true; }
    if (c.tableCell) { add(recipeLine("Table cell", c.tableCell)); any = true; }
    if (!any) add("- No standard components detected on this page state.");
    add("", "_Each value is the most frequent recipe seen for that component. Hover / focus / disabled lines come from readable stylesheet rules; where none are shown, the page defines none that could be read. Dark-mode variants are not captured._", "");

    // ----- copy-paste tokens -----
    const tok = [":root {"];
    const tv = (n, v) => tok.push(`  --${n}: ${v};`);
    if (primary) tv("color-primary", primary.hex);
    for (const r of roles) if (r.key !== "primary") tv("color-" + r.key, r.hex);
    tv("color-background", s.background);
    tv("color-text", s.text);
    if (s.muted) tv("color-text-muted", s.muted);
    if (s.border) tv("color-border", s.border);
    if (s.link) tv("color-link", s.link);
    for (const k of ["success", "warning", "danger", "info"]) {
      const cc = x.semantic[k];
      if (cc && !(primary && near(cc.rgb, primary.rgb))) tv("color-" + k, cc.hex);
    }
    tv("font-body", bodyCss);
    if (!sameFamily) tv("font-heading", headCss);
    if (monoCss) tv("font-mono", monoCss);
    for (const px of x.typeSizes) tv("font-size-" + px, px + "px");
    for (const px of (sp.scale || [])) tv("space-" + px, px + "px");
    for (const rv of x.radius) tv("radius-" + rv, rv === "full" ? "9999px" : rv + "px");
    x.shadows.forEach((sh, i) => tv("shadow-" + (i + 1), sh));
    tok.push("}");
    const tokenCss = tok.join("\n");
    add("## Design Tokens (CSS)", "",
      "Drop-in variables built from the values above. Map them into Tailwind or a theme object if the project uses one.", "",
      "```css", tokenCss, "```", "");

    // ----- motion -----
    const m = d.motion || {};
    add("## Motion", "");
    if (!m.level || m.level === "None") add("- No transitions or animations detected.");
    else {
      add(`- Level: ${code("motion.level", m.level)}, ${code("motion.duration", m.duration + "ms")}`);
      if (m.easing && m.easing.length) add(`- Easing: ${list(m.easing.map(e => "`" + e.name + (e.bez ? " cubic-bezier(" + e.bez.join(", ") + ")" : "") + "`"))}`);
      if (m.props && m.props.length) add(`- Animated properties: ${list(m.props)}`);
      add(`- Reduced motion handled: ${m.reduced ? "yes" : "no (add a prefers-reduced-motion fallback)"}`);
    }
    add("");

    // ----- icons -----
    const ic = d.iconInfo || {};
    add("## Iconography", "");
    if (ic.total) add(`- Library: ${ic.lib}, style: ${ic.style}, size: ${code("icon.size", ic.size)}, stroke: ${code("icon.stroke", ic.stroke)}`);
    else add("- No SVG icons detected.");
    add("");

    // ----- breakpoints -----
    add("## Breakpoints", "");
    add(x.breakpoints.length ? `- ${code("breakpoints", "[" + x.breakpoints.map(v => v + "px").join(", ") + "]")} _(read from stylesheet media queries)_` : "- No width media queries readable (cross-origin or container-query based).");
    add("");

    // ----- accessibility -----
    const ct = d.contrast || { list: [], pass: 0 };
    add("## Accessibility", "");
    if (ct.list.length) {
      add(`- Contrast: ${ct.pass}/${ct.list.length} observed text and background pairs meet WCAG AA (4.5:1 body, 3:1 large text).`);
      const failing = ct.list.filter(e => !e.pass).slice(0, 5);
      for (const e of failing) add(`  - Fails: text ${e.fgHex} on ${e.bgHex} is ${e.ratio.toFixed(2)}:1 (needs ${e.need}:1)${e.sample ? ', e.g. "' + e.sample.replace(/"/g, "'") + '"' : ""}`);
    } else add("- No text contrast pairs measured.");
    add("- Keep visible focus states on all interactive elements.", "");

    // ----- rules -----
    add("## Do / Don't", "",
      "Do", "",
      "- Use the tokens above instead of hard-coded values.",
      spBase ? `- Keep spacing on the ${spBase}px base scale.` : "- Keep spacing on the scale listed above.",
      "- Reuse the component recipes before inventing new variants.",
      "- Keep text contrast at or above WCAG AA.", "",
      "Don't", "",
      "- Don't introduce colors, radii, or shadows that are not in this document.",
      "- Don't mix heading and body font families beyond what is listed.",
      "- Don't rely on color alone to convey state.", "");

    add("## Provenance", "",
      `- Captured from ${ctx.url} on ${ctx.date} with Web to Figma ${VERSION}.`,
      `- Computed styles of ${x.visited}${x.truncated ? "+ (capped)" : ""} visible elements in the current page state, with the viewport at ${ctx.viewport}.`,
      "- Values are observed, not authored. Items marked _(inferred)_ are guesses and should be reviewed.", "");

    const design = L.join("\n");

    // ----- SKILL.md (self-contained: works even if DESIGN.md is not next to it) -----
    const q = [];
    if (primary) q.push(`- Primary color: \`${primary.hex}\``);
    q.push(`- Text / background: \`${s.text}\` on \`${s.background}\``);
    if (s.border) q.push(`- Border: \`${s.border}\``);
    if (body) q.push(`- Font: ${primaryFont(bodyStack)}, base ${Math.round(body.size)}px / ${body.weight}${!sameFamily ? "; headings use " + primaryFont(headStack) : ""}`);
    q.push(`- Spacing: ${spBase ? spBase + "px base" : "scale"}${sp.scale && sp.scale.length ? " (" + sp.scale.map(v => v + "px").join(", ") + ")" : ""}`);
    q.push(`- Radius: ${x.radius.length ? x.radius.map(fmtRadius).join(", ") : "square"}`);
    q.push(`- Motion: ${m.level && m.level !== "None" ? m.duration + "ms, " + ((m.easing && m.easing[0] && m.easing[0].name) || "default") : "none"}`);
    const compact = (label, o) => {
      if (!o) return null;
      const p = [];
      if (o.bg) p.push("bg " + o.bg);
      if (o.fg) p.push("text " + o.fg);
      if (o.border) p.push("border " + o.border);
      p.push("radius " + o.radius);
      if (o.padding) p.push("padding " + o.padding);
      p.push("font " + o.font);
      if (o.height) p.push("height " + o.height + "px");
      let line = "- " + label + ": " + p.join(", ");
      const st = o.states || {};
      for (const k of ["hover", "focus", "disabled"]) {
        const v = st[k];
        if (!v) continue;
        const bits = [];
        if (v.bg) bits.push("bg " + v.bg);
        if (v.color) bits.push("text " + v.color);
        if (v.border) bits.push("border " + v.border);
        if (v.outline) bits.push("outline " + v.outline);
        if (v.shadow) bits.push("shadow " + v.shadow);
        if (bits.length) line += "; " + k + ": " + bits.join(", ");
      }
      return line;
    };
    const cl = [];
    for (const b of c.buttons) cl.push(compact(b.kind[0].toUpperCase() + b.kind.slice(1) + " button", b));
    for (const i of c.inputs) cl.push(compact("Input", i));
    c.cards.slice(0, 1).forEach(card => cl.push(compact("Card", card)));
    c.tags.slice(0, 1).forEach(t => cl.push(compact("Tag / badge", t)));
    const compLines = cl.filter(Boolean);

    const skillDesc = `Apply the ${brand} UI design system (colors, typography, spacing, radius, shadows, component styles) when building or restyling pages, components, or CSS so the result matches ${ctx.host || brand}. Use for any frontend work that should look like ${brand}.`;
    const skill = [
      "---",
      `name: ${sname}`,
      `description: ${skillDesc}`,
      "---",
      "",
      `# ${brand} UI skill`,
      "",
      "Use this skill whenever you create or change UI that must match this product. Everything needed is below; `DESIGN.md` (if present next to this file) holds the full detail.",
      "",
      "## Workflow",
      "",
      "1. Put the CSS variables below in the project's global stylesheet (or map them into the existing theme / Tailwind config).",
      "2. Style every color, font, size, space, radius, and shadow with those variables. Do not hard-code values.",
      "3. Build components from the recipes below, including their hover, focus, and disabled styles.",
      "4. Before finishing, check text contrast (WCAG AA) and keyboard focus visibility.",
      "",
      "## Tokens",
      "",
      "```css",
      tokenCss,
      "```",
      "",
      ...(q.length ? ["## At a glance", "", ...q, ""] : []),
      ...(compLines.length ? ["## Component recipes", "", ...compLines, ""] : []),
      "## Rules",
      "",
      "- Do not hard-code values that exist as tokens.",
      "- Do not add colors, radii, or shadows that are not listed here.",
      "- Keep text contrast at WCAG AA or better and keep visible focus rings.",
      "- If something is not covered, follow the nearest documented pattern and say which assumption you made.",
      "",
      "## Checklist",
      "",
      "- [ ] Only the tokens above are used",
      "- [ ] Spacing comes from the spacing scale",
      "- [ ] Components follow the recipes, including states",
      "- [ ] Contrast and focus verified",
      "",
    ].join("\n");

    return { design, skill, brand, slug: sname.replace(/-design-system$/, "") };
  }

  window.__webToFigmaDesignMd = { version: VERSION, parseColor, collectExtras, build, collectFonts, collectFontsAsync, fontAt };
})();
