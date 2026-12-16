/**
 * CMS only, in the browser: takes a speaker's photo or her YouTube cover, removes the background
 * and returns her cut out, ready to sit at the C-suite table. Nothing is sent anywhere; the model
 * (46 MB, public/cutout) is downloaded once and then kept by the browser.
 */
const DIR = '/cutout/';
const SIZE = 1024; // what the model reads
const GRID = 256; // for finding the one person
const TALLEST = 1.6; // height for each 1 of width: a full-length photo is cut at the waist or knee

let session;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('The background remover did not load. Check the internet and try again.'));
    document.head.appendChild(s);
  });
}

function getSession() {
  if (!session) {
    session = (async () => {
      if (!window.ort) await loadScript(`${DIR}ort.wasm.min.js`);
      const { ort } = window;
      ort.env.wasm.wasmPaths = `${window.location.origin}${DIR}`;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = true; // in a worker, so the page does not freeze
      return ort.InferenceSession.create(`${window.location.origin}${DIR}person.onnx`, { executionProviders: ['wasm'] });
    })();
    session.catch(() => {
      session = null; // the next try starts again
    });
  }
  return session;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That picture could not be opened.'));
    img.src = src;
  });
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

/** The speaker's side of a C-Suite League cover: the left 42%. */
async function coverCanvas(videoId) {
  const at = (name) => loadImage(`https://i.ytimg.com/vi/${videoId}/${name}.jpg`);
  let img = await at('maxresdefault').catch(() => null);
  let top = 0;
  if (!img || img.naturalWidth < 640) {
    img = await at('hqdefault');
    top = img.naturalHeight / 8; // 4:3, with a black band above and below
  }
  const w = img.naturalWidth * 0.42;
  const h = img.naturalHeight - top * 2;
  const [c, ctx] = canvasOf(w, h);
  ctx.drawImage(img, 0, top, w, h, 0, 0, c.width, c.height);
  return c;
}

async function fileCanvas(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const [c, ctx] = canvasOf(img.naturalWidth * k, img.naturalHeight * k);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** How much of each point is her, 0 to 1, SIZE × SIZE. */
async function findPerson(photo) {
  const s = await getSession();
  const [, ctx] = canvasOf(SIZE, SIZE);
  ctx.drawImage(photo, 0, 0, SIZE, SIZE);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  const n = SIZE * SIZE;
  const input = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < 3; k += 1) input[i + k * n] = data[i * 4 + k] / 255 - 0.5;
  }
  const out = await s.run({ [s.inputNames[0]]: new window.ort.Tensor('float32', input, [1, 3, SIZE, SIZE]) });
  const mask = out[s.outputNames[0]].data;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < n; i += 1) {
    if (mask[i] < lo) lo = mask[i];
    if (mask[i] > hi) hi = mask[i];
  }
  const her = new Float32Array(n);
  for (let i = 0; i < n; i += 1) her[i] = (mask[i] - lo) / (hi - lo || 1);
  return her;
}

/** Every square whose whole 3 x 3 neighbourhood is on (shrink), or any of it is (grow). */
function spread(on, grid, grow) {
  const out = new Uint8Array(on.length);
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      let hit = !grow;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          // Past the edge of the photo she simply goes on.
          const yy = Math.max(0, Math.min(grid - 1, y + dy));
          const xx = Math.max(0, Math.min(grid - 1, x + dx));
          const v = on[yy * grid + xx];
          hit = grow ? hit || v : hit && v;
        }
      }
      out[y * grid + x] = hit ? 1 : 0;
    }
  }
  return out;
}

/**
 * Keeps the largest solid shape only, so a logo or specks in the background do not come along,
 * even when they touch her. Thin parts close to her (hair, fingers) stay.
 */
export function largestShape(her, size = SIZE, grid = GRID) {
  const step = size / grid;
  const filled = new Uint16Array(grid * grid);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (her[y * size + x] > 0.5) filled[Math.floor(y / step) * grid + Math.floor(x / step)] += 1;
    }
  }
  const on = spread(Uint8Array.from(filled, (c) => (c >= step * step * 0.8 ? 1 : 0)), grid, false);
  const label = new Int32Array(grid * grid);
  let best = 0;
  let bestCount = 0;
  let next = 0;
  for (let i = 0; i < on.length; i += 1) {
    if (!on[i] || label[i]) continue;
    next += 1;
    label[i] = next;
    const stack = [i];
    let count = 0;
    while (stack.length) {
      const p = stack.pop();
      count += 1;
      const x = p % grid;
      [x > 0 ? p - 1 : -1, x < grid - 1 ? p + 1 : -1, p - grid, p + grid].forEach((q) => {
        if (q >= 0 && q < on.length && on[q] && !label[q]) {
          label[q] = next;
          stack.push(q);
        }
      });
    }
    if (count > bestCount) {
      bestCount = count;
      best = next;
    }
  }
  let body = Uint8Array.from(label, (l) => (best && l === best ? 1 : 0));
  for (let k = 0; k < 3; k += 1) body = spread(body, grid, true);
  return { share: bestCount / on.length, has: (x, y) => body[Math.floor(y / step) * grid + Math.floor(x / step)] === 1 };
}

/**
 * @param {{ videoId?: string, file?: File }} from her YouTube cover, or a photo of her
 * @returns {Promise<{ file: File, uri: string, ratio: number }>} her cut-out; revoke `uri` when done
 */
export async function cutOutSpeaker({ videoId, file }) {
  const photo = file ? await fileCanvas(file) : await coverCanvas(videoId);
  const her = await findPerson(photo);
  const shape = largestShape(her);
  if (shape.share < 0.05) throw new Error('No person was found in this picture. Try a clear photo of her alone.');

  // Her outline, with a slightly tight edge so no old background shows around her.
  const [maskCanvas, maskCtx] = canvasOf(SIZE, SIZE);
  const mask = maskCtx.createImageData(SIZE, SIZE);
  let [x0, y0, x1, y1] = [SIZE, SIZE, 0, 0];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const i = y * SIZE + x;
      const a = shape.has(x, y) ? Math.max(0, Math.min(1, (her[i] - 0.35) * 1.8)) : 0;
      mask.data[i * 4 + 3] = a * 255;
      if (a > 0.3) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) throw new Error('No person was found in this picture. Try a clear photo of her alone.');
  maskCtx.putImageData(mask, 0, 0);
  const [cut, cutCtx] = canvasOf(photo.width, photo.height);
  cutCtx.drawImage(photo, 0, 0);
  cutCtx.globalCompositeOperation = 'destination-in';
  cutCtx.drawImage(maskCanvas, 0, 0, cut.width, cut.height);

  const sx = (x0 / SIZE) * cut.width;
  const sy = (y0 / SIZE) * cut.height;
  const sw = ((x1 - x0) / SIZE) * cut.width;
  const sh = Math.min(((y1 - y0) / SIZE) * cut.height, sw * TALLEST);
  const k = Math.min(1.5, 720 / sh);
  const [done, doneCtx] = canvasOf(sw * k, sh * k);
  doneCtx.drawImage(cut, sx, sy, sw, sh, 0, 0, done.width, done.height);
  const blob = await new Promise((r) => done.toBlob(r, 'image/webp', 0.88));
  if (!blob) throw new Error('The picture could not be made. Try another photo.');
  const ext = blob.type === 'image/webp' ? 'webp' : 'png';
  return {
    file: new File([blob], `speaker-cutout.${ext}`, { type: blob.type }),
    uri: URL.createObjectURL(blob),
    ratio: done.width / done.height,
  };
}
