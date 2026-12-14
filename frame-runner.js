(async () => {
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  if (!window.figma?.serializeForDesign) {
    throw new Error(
      "window.figma.serializeForDesign is not available. capture.js may not have loaded."
    );
  }

  const options = window.__webToFigmaFrameCaptureOptions || {};
  const iconCompat = options.enhanceSvg ? window.__webToFigmaIconCompat : null;
  const originalX = window.scrollX;
  const originalY = window.scrollY;

  try {
    if (Number.isInteger(options.captureWidth)) {
      const style = document.createElement("style");
      style.id = "__web_to_figma_capture_viewport_style__";
      style.setAttribute("data-h2d-ignore", "true");
      style.setAttribute("data-figma-capture-ignore", "true");
      style.textContent = `html,body{width:${options.captureWidth}px!important;min-width:${options.captureWidth}px!important}html{overflow-y:scroll!important;scrollbar-width:none!important}html::-webkit-scrollbar{width:0!important;height:0!important}`;
      (document.head || document.documentElement).appendChild(style);
      await delay(100);
    }
    if (iconCompat?.begin) await iconCompat.begin();

    const root = document.scrollingElement || document.documentElement;
    const scrollStep = Math.max(400, Math.floor(window.innerHeight * 0.8));
    const scrollHeight = Math.max(
      root?.scrollHeight || 0,
      document.body?.scrollHeight || 0
    );

    for (let y = 0; y < scrollHeight; y += scrollStep) {
      window.scrollTo(0, y);
      await delay(300);
    }

    await delay(800);
    window.scrollTo(originalX, originalY);

    const images = Array.from(document.images || []);
    await Promise.allSettled(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
              setTimeout(resolve, 10000);
            })
      )
    );

    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, delay(3000)]);
    }

    await delay(500);
    const payload = await window.figma.serializeForDesign("body");
    if (typeof payload !== "string" || payload.length === 0) {
      throw new Error("Frame serialization returned an empty payload");
    }

    window.__webToFigmaFramePayload = payload;
    return {
      success: true,
      length: payload.length,
      title: document.title || "",
      url: location.href,
    };
  } finally {
    window.scrollTo(originalX, originalY);
    delete window.__webToFigmaFrameCaptureOptions;
    document.getElementById("__web_to_figma_capture_viewport_style__")?.remove();
    if (iconCompat?.end) iconCompat.end();
  }
})();
