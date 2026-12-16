(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_CSS = 180, MAX_BYTES = 8 * 1024 * 1024;
  const normalize = value => String(value || '').trim().replace(/^['"]|['"]$/g, '').toLowerCase();
  const families = value => (String(value).match(/"[^"]*"|'[^']*'|[^,]+/g) || []).map(normalize);
  const urls = value => [...String(value).matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)].map(m=>m[2]);
  let session;

  function timed(promise, ms = 5000) {
    let timer;
    return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('font resource timeout')),ms)})]).finally(()=>clearTimeout(timer));
  }
  async function resource(url) {
    const job = window.__webToFigmaCaptureOptions;
    const signal = job?.controller?.signal;
    signal?.throwIfAborted();
    if (session.resources.has(url)) return session.resources.get(url);
    const promise = (async()=>{
      try {
        const timeout = AbortSignal.timeout(4500);
        const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout, credentials: 'omit' });
        if(!response.ok)throw Error(`HTTP ${response.status}`);
        const bytes=new Uint8Array(await response.arrayBuffer());
        if(bytes.length>MAX_BYTES)throw Error('font resource too large');
        return bytes;
      } catch(error) {
        signal?.throwIfAborted();
        if(url.startsWith('data:')||!globalThis.chrome?.runtime?.sendMessage)throw error;
        const request = chrome.runtime.sendMessage({type:'FIGMA_CAPTURE_FETCH_ASSET',url});
        const response = await timed(job?.waitForResource ? job.waitForResource(request) : request);
        if(!response?.ok||!response.base64||response.base64.length>MAX_BYTES*1.4)throw Error('font proxy failed');
        return Uint8Array.from(atob(response.base64),c=>c.charCodeAt(0));
      }
    })();
    session.resources.set(url,promise);
    return promise;
  }

  function readCss(text, base, faces, imports) {
    // Imported sheets must be discovered before CSSStyleSheet.replaceSync,
    // which intentionally discards @import rules in constructed sheets.
    const clean=text.replace(/\/\*[\s\S]*?\*\//g,'');
    for(const match of clean.matchAll(/@import\s+(?:url\(\s*(['"]?)([^'"\s)]+)\1\s*\)|['"]([^'"]+)['"])/gi)) {
      try { imports.push(new URL(match[2]||match[3],base).href); } catch {}
    }
    const sheet=new CSSStyleSheet();
    sheet.replaceSync(clean.replace(/@import\s+[^;]+;/gi,''));
    function visit(rules) {
      for(const rule of rules) {
        if(rule.type===CSSRule.FONT_FACE_RULE) {
          const src=urls(rule.style.getPropertyValue('src')).map(u=>{try{return new URL(u,base).href}catch{return null}}).filter(Boolean);
          if(src.length)faces.push({family:normalize(rule.style.fontFamily),weight:rule.style.fontWeight||'normal',style:rule.style.fontStyle||'normal',range:rule.style.getPropertyValue('unicode-range'),sources:src});
        } else if(rule.cssRules) {
          if(rule.conditionText&&rule.type===CSSRule.MEDIA_RULE&&!matchMedia(rule.conditionText).matches)continue;
          visit(rule.cssRules);
        }
      }
    }
    visit(sheet.cssRules);
  }

  async function discover(captureRoots) {
    const roots=[document,...captureRoots.filter(r=>r instanceof ShadowRoot)];
    const sheets=[];
    for(const r of roots)sheets.push(...r.querySelectorAll('style,link[rel="stylesheet"]'));
    const imported=[],faces=[];
    for(const el of sheets.filter(e=>e.tagName==='STYLE')) {
      try{readCss(el.textContent,document.baseURI,faces,imported)}catch{session.stats.cssFailures++}
    }
    const linked=sheets.filter(e=>e.tagName==='LINK').map(e=>e.href);
    const priority=u=>/icon|font/i.test(u)?0:/index|style|main|theme/i.test(u)?1:2;
    const pending=[...imported,...linked].sort((a,b)=>priority(a)-priority(b));
    const seen=new Set();
    // Most applications import fonts from their base stylesheets. Avoid fetching
    // every business component sheet once all requested families were found.
    while(pending.length&&seen.size<MAX_CSS) {
      window.__webToFigmaCaptureOptions?.controller?.signal.throwIfAborted();
      const batch=[];
      while(pending.length&&batch.length<6&&seen.size<MAX_CSS){const url=pending.shift();if(!seen.has(url)){seen.add(url);batch.push(url)}}
      const loaded=await Promise.allSettled(batch.map(async url=>({url,text:new TextDecoder().decode(await resource(url))})));
      const next=[];
      for(const result of loaded) {
        if(result.status==='rejected'){session.stats.cssFailures++;continue}
        try{readCss(result.value.text,result.value.url,faces,next)}catch{session.stats.cssFailures++}
      }
      pending.unshift(...next);
    }
    session.stats.cssCount+=seen.size;
    return faces;
  }

  function covers(range, cp) {
    if(!range)return true;
    return range.split(',').some(part=>{
      const match=/U\+([\da-f?]+)(?:-([\da-f]+))?/i.exec(part.trim());
      if(!match)return false;
      const a=parseInt(match[1].replaceAll('?','0'),16),b=parseInt(match[2]||match[1].replaceAll('?','f'),16);
      return cp>=a&&cp<=b;
    });
  }

  async function parseFace(face) {
    for(const url of face.sources) {
      if(/\.svg(?:[?#]|$)/i.test(url))continue;
      try {
        if(!session.fonts.has(url))session.fonts.set(url,resource(url).then(bytes=>globalThis.__webToFigmaFontParser.parse(bytes)));
        return await session.fonts.get(url);
      } catch {session.stats.fontFailures++}
    }
    return null;
  }

  async function outline(style, glyph) {
    const cp=glyph.codePointAt(0);
    for(const family of families(style.fontFamily)) {
      const faces=session.faces.filter(f=>f.family===family&&covers(f.range,cp)).reverse();
      // Match CSS face style/weight first; glyph coverage then selects among
      // same-family split files, including Lingxing's multiple iconfont faces.
      const weight=String(style.fontWeight==='400'?'normal':style.fontWeight);
      faces.sort((a,b)=>Number(b.weight===weight&&b.style===style.fontStyle)-Number(a.weight===weight&&a.style===style.fontStyle));
      for(const face of faces) {
        const font=await parseFace(face);
        if(!font?.hasGlyphForCodePoint(cp))continue;
        const source=font.glyphForCodePoint(cp);
        const d=source.path.toSVG();
        if(!source.id||!d)continue;
        return {font,glyph:source,d};
      }
    }
    return null;
  }

  function begin(roots) {
    session={roots,resources:new Map(),fonts:new Map(),faces:[],stats:{cssCount:0,cssFailures:0,fontFailures:0,vectorCount:0,unresolvedCount:0}};
  }

  async function create(element, style, glyph, measurePlacement) {
    if(!session||!globalThis.__webToFigmaFontParser)return null;
    session.discovery ||= discover(session.roots).then(faces=>{session.faces=faces});
    await session.discovery;
    const result=await outline(style,glyph);
    if(!result){session.stats.unresolvedCount++;return null}
    const {font,glyph:source,d}=result;
    // Measure after font loading: a pseudo glyph is not the whole button.
    // Its baseline and axes come from the browser's own inline layout.
    const placement=measurePlacement?.();
    if(!placement)return null;
    const fontSize=parseFloat(style.fontSize)||18,scale=fontSize/font.unitsPerEm;
    const svg=document.createElementNS(SVG_NS,'svg');
    svg.setAttribute('xmlns',SVG_NS);
    const width=source.advanceWidth*scale,height=(font.ascent-font.descent)*scale;
    if(width<=0||height<=0)return null;
    if(placement.atEnd){placement.origin.x-=width*placement.xAxis.x;placement.origin.y-=width*placement.xAxis.y;}
    svg.setAttribute('width',String(width));svg.setAttribute('height',String(height));
    svg.setAttribute('viewBox','0 0 '+width+' '+height);
    svg.setAttribute('data-web-to-figma-generated-icon','font-icon');
    svg.setAttribute('aria-hidden','true');
    svg.style.cssText='all:initial!important;display:block!important;position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;margin:0!important;padding:0!important;border:0!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;box-sizing:content-box!important;transform-origin:0 0!important;transform:none!important;translate:none!important;rotate:none!important;scale:none!important;zoom:1!important;overflow:visible!important;pointer-events:none!important;';
    svg.style.setProperty('width',width+'px','important');
    svg.style.setProperty('height',height+'px','important');
    const path=document.createElementNS(SVG_NS,'path');
    const baseline=font.ascent*scale;
    path.setAttribute('d',d);path.setAttribute('fill',style.color);
    path.setAttribute('transform','translate(0 '+baseline+') scale('+scale+' '+(-scale)+')');
    svg.append(path);
    // Keep placement transforms off the SVG resource itself: they are captured
    // as DOM geometry, and must not be applied again inside its serialized image.
    const host=document.createElement('span');
    host.setAttribute('data-web-to-figma-generated-icon','font-icon-host');
    host.setAttribute('aria-hidden','true');
    host.style.cssText=svg.style.cssText;
    host.style.setProperty('width',width+'px','important');host.style.setProperty('height',height+'px','important');
    host.append(svg);
    // Absolute coordinates may belong to an ancestor, with scroll/zoom/transform.
    // Calibrate that coordinate system without changing the host's positioning.
    element.append(host);
    try {
      host.style.setProperty('width','0px','important');host.style.setProperty('height','0px','important');
      const origin=host.getBoundingClientRect();
      host.style.setProperty('left','100px','important');const px=host.getBoundingClientRect();
      host.style.setProperty('left','0px','important');host.style.setProperty('top','100px','important');const py=host.getBoundingClientRect();
      const ax=(px.x-origin.x)/100,ay=(px.y-origin.y)/100,bx=(py.x-origin.x)/100,by=(py.y-origin.y)/100;
      const det=ax*by-ay*bx;
      if(!Number.isFinite(det)||Math.abs(det)<1e-8)throw Error('Unmeasurable icon coordinate system');
      const local=(x,y)=>({x:(by*x-bx*y)/det,y:(ax*y-ay*x)/det});
      const x=local(placement.xAxis.x,placement.xAxis.y),y=local(placement.yAxis.x,placement.yAxis.y);
      const p=local(placement.origin.x-baseline*placement.yAxis.x-origin.x,placement.origin.y-baseline*placement.yAxis.y-origin.y);
      host.style.setProperty('top',p.y+'px','important');host.style.setProperty('left',p.x+'px','important');
      host.style.setProperty('width',width+'px','important');host.style.setProperty('height',height+'px','important');
      host.style.setProperty('transform','matrix('+[x.x,x.y,y.x,y.y,0,0].join(',')+')','important');
    } catch {
      host.remove();return null;
    }
    session.stats.vectorCount++;
    return host;
  }

  globalThis.__webToFigmaFontIcons={version:'1.6.7',begin,create,stats:()=>({...session?.stats}),end:()=>{session=null}};
})();
