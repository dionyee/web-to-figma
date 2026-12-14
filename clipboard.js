chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "FIGMA_CAPTURE_CLIPBOARD_PING") {
    sendResponse({ ready: true });
    return false;
  }
  if (message?.type === "FIGMA_CAPTURE_CLIPBOARD_PREFETCH_INTERNAL") {
    prepareImageUrl(message.url, message.referrer)
      .then(() => sendResponse({ ok: true }))
      .catch(error => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }
  if (message?.type !== "FIGMA_CAPTURE_CLIPBOARD_WRITE_INTERNAL") return;
  (async () => {
    try {
      if (typeof message.text === "string") {
        await writeText(message.text);
      } else if (typeof message.url === "string") {
        const imageBlob = await prepareImageUrl(message.url, message.referrer);
        await writeImageBlob(imageBlob);
      } else {
        if (typeof message.mimeType !== "string" || !message.mimeType.toLowerCase().startsWith("image/") || typeof message.base64 !== "string") {
          throw new Error("图片剪贴板数据无效");
        }
        await writeImage(message.base64, message.mimeType);
      }
      sendResponse({ ok: true });
    } catch (error) {
      sendResponse({ ok: false, error: String(error?.message || error) });
    }
  })();
  return true;
});

async function writeText(text) {
  let apiError;
  try {
    if (navigator.clipboard?.writeText) {
      await withShortTimeout(navigator.clipboard.writeText(text));
      return;
    }
  } catch (error) { apiError = error; }
  const input = document.querySelector("#clipboard-text");
  input.value = text;
  input.select();
  if (!document.execCommand("copy")) {
    throw new Error(apiError ? `${apiError.message}；浏览器回退复制也被拒绝` : "浏览器拒绝了剪贴板写入");
  }
}

async function writeImage(base64, mimeType) {
  if (base64.length > 8 * 1024 * 1024) throw new Error("图片数据过大，无法复制");
  const imageBytes = decodeBase64(base64);
  const sourceBlob = new Blob([imageBytes], { type: detectMimeType(imageBytes, mimeType) });
  await writeImageBlob(sourceBlob);
}

const DIRECT_CLIPBOARD_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

async function writeImageBlob(sourceBlob) {
  const sourceType = sourceBlob.type.toLowerCase();
  if (DIRECT_CLIPBOARD_IMAGE_TYPES.has(sourceType)) {
    try {
      await writeNativeImage(sourceBlob, sourceType);
      return;
    } catch (error) {
      if (error?.message === "剪贴板 API 响应超时") {
        throw new Error("剪贴板写入响应超时，请重试");
      }
      if (sourceType === "image/png") throw error;
    }
  }

  const pngBlob = sourceType === "image/png" ? sourceBlob : await toPng(sourceBlob);
  try {
    await writeNativeImage(pngBlob, "image/png");
  } catch (error) {
    if (error?.message === "剪贴板 API 响应超时") {
      throw new Error("剪贴板写入响应超时，请重试");
    }
    throw new Error(`浏览器拒绝写入图片剪贴板：${error?.message || error}`);
  }
}

async function writeNativeImage(blob, mimeType) {
  if (!navigator.clipboard?.write || typeof ClipboardItem !== "function") {
    return writeImageViaCopyCommand(blob);
  }
  try {
    await withShortTimeout(navigator.clipboard.write([new ClipboardItem({ [mimeType]: blob })]));
  } catch (error) {
    // 离屏文档永远没有焦点，navigator.clipboard.write 会报 "Document is not focused"，改用 execCommand 回退
    if (/not focused|NotAllowed|denied/i.test(String(error?.message || error))) {
      await writeImageViaCopyCommand(blob);
      return;
    }
    throw error;
  }
}

async function writeImageViaCopyCommand(blob) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(blob);
  });
  const surface = document.querySelector("#clipboard-surface");
  surface.replaceChildren();
  const image = new Image();
  image.src = dataUrl;
  await withTimeout(image.decode(), 3000, "图片解码超时");
  surface.append(image);
  surface.focus();
  const range = document.createRange();
  range.selectNode(image);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  let copied = false;
  const handler = event => {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/html", `<img src="${dataUrl}" alt="image">`);
    copied = true;
    event.preventDefault();
  };
  document.addEventListener("copy", handler, true);
  try {
    if (!document.execCommand("copy") || !copied) throw new Error("浏览器拒绝了图片复制");
  } finally {
    document.removeEventListener("copy", handler, true);
    selection.removeAllRanges();
    surface.replaceChildren();
  }
}

const preparedImages = new Map();
const pendingImages = new Map();
let preparedImageBytes = 0;
const PREPARED_IMAGE_CACHE_LIMIT = 20 * 1024 * 1024;
const PREPARED_IMAGE_ITEM_LIMIT = 10 * 1024 * 1024;
const IMAGE_FETCH_TIMEOUT = 5000;
const IMAGE_MAX_BYTES = 20 * 1024 * 1024;

function prepareImageUrl(url, referrer) {
  if (typeof url !== "string") return Promise.reject(new Error("图片地址无效"));
  let parsed;
  try { parsed = new URL(url); } catch { return Promise.reject(new Error("图片地址无效")); }
  if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password) {
    return Promise.reject(new Error("仅支持复制网页图片"));
  }
  const cached = preparedImages.get(parsed.href);
  if (cached) {
    preparedImages.delete(parsed.href);
    preparedImages.set(parsed.href, cached);
    return Promise.resolve(cached);
  }
  if (pendingImages.has(parsed.href)) return pendingImages.get(parsed.href);
  const pending = fetchImage(parsed.href, referrer)
    .then(blob => {
      if (blob.size <= PREPARED_IMAGE_ITEM_LIMIT) {
        while (preparedImageBytes + blob.size > PREPARED_IMAGE_CACHE_LIMIT && preparedImages.size) {
          const [oldUrl, oldBlob] = preparedImages.entries().next().value;
          preparedImages.delete(oldUrl);
          preparedImageBytes -= oldBlob.size;
        }
        preparedImages.set(parsed.href, blob);
        preparedImageBytes += blob.size;
      }
      return blob;
    })
    .finally(() => pendingImages.delete(parsed.href));
  pendingImages.set(parsed.href, pending);
  return pending;
}

async function fetchImage(url, referrer) {
  let source;
  try {
    source = new URL(referrer);
    if (source.protocol !== "https:" && source.protocol !== "http:") source = null;
  } catch { source = null; }
  const sameOrigin = Boolean(source && source.origin === new URL(url).origin);
  const attempts = source ? [true, false] : [false];
  let lastError;
  for (let attempt = 0; attempt < attempts.length; attempt++) {
    const withReferrer = attempts[attempt];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT);
    try {
      const options = {
        credentials: sameOrigin ? "include" : "omit",
        signal: controller.signal,
      };
      if (withReferrer) {
        options.referrer = source.href;
        options.referrerPolicy = "strict-origin-when-cross-origin";
      }
      const response = await fetch(url, options);
      if (!response.ok) {
        await response.body?.cancel();
        lastError = new Error(`图片读取失败（HTTP ${response.status}）`);
        if (attempt < attempts.length - 1 && [401, 403].includes(response.status)) continue;
        throw lastError;
      }
      const declaredSize = Number(response.headers.get("content-length")) || 0;
      if (declaredSize > IMAGE_MAX_BYTES) {
        await response.body?.cancel();
        throw new Error("图片超过 20 MB，无法复制");
      }
      return await readLimitedBlob(response);
    } catch (error) {
      if (error?.message === "图片超过 20 MB，无法复制") throw error;
      lastError = error?.name === "AbortError" ? new Error("图片读取超时（单次尝试 5 秒）") : error;
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error("图片读取失败");
}

async function readLimitedBlob(response) {
  const type = (response.headers.get("content-type") || "application/octet-stream").split(";")[0].trim();
  if (!response.body?.getReader) {
    const blob = await response.blob();
    if (blob.size > IMAGE_MAX_BYTES) throw new Error("图片超过 20 MB，无法复制");
    return blob;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > IMAGE_MAX_BYTES) {
        await reader.cancel();
        throw new Error("图片超过 20 MB，无法复制");
      }
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
  return new Blob(chunks, { type });
}

function detectMimeType(bytes, declaredType) {
  const ascii = (start, end) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return "image/gif";
  return (declaredType || "application/octet-stream").split(";")[0].trim().toLowerCase();
}

async function toPng(blob) {
  if (blob.type === "image/png") return blob;
  let bitmap, source, release = () => {};
  try {
    if (typeof createImageBitmap === "function") {
      const bitmapPromise = createImageBitmap(blob);
      try {
        bitmap = await withTimeout(bitmapPromise, 3500, "图片解码超时");
        source = bitmap;
        release = () => bitmap.close();
      } catch (error) {
        bitmapPromise.then(value => value.close(), () => {});
        if (error?.message !== "图片解码超时") bitmap = null;
        else throw error;
      }
    }
    if (!source) {
      const objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.src = objectUrl;
      try {
        await withTimeout(image.decode(), 3500, "图片解码超时");
        source = image;
        release = () => URL.revokeObjectURL(objectUrl);
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw new Error(error?.message === "图片解码超时" ? error.message : "浏览器无法解码此图片格式");
      }
    }
    const width = source.width || source.naturalWidth;
    const height = source.height || source.naturalHeight;
    if (width * height > 32_000_000) throw new Error("图片尺寸过大，无法复制");
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("图片转换画布不可用");
    context.drawImage(source, 0, 0);
    return await withTimeout(new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error("图片转换失败")), "image/png");
    }), 5000, "图片转换超时");
  } finally {
    release();
  }
}

function withShortTimeout(promise) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("剪贴板 API 响应超时")), 1200); }),
  ]).finally(() => clearTimeout(timer));
}

function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

function decodeBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
