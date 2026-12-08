/* ================= СНИМКИ НА КОЛАТА: ОТПРЕД, ОТСТРАНИ, ОТЗАД =================
   Колата се изрязва направо в телефона с MediaPipe (Apache 2.0). Снимката не се праща никъде;
   от интернет идват само програмата и моделите (около 10 MB, веднъж). */
const MPV = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MPM = 'https://storage.googleapis.com/mediapipe-models/';
let segP, vPend;
function seg() {
  return segP ||= (async () => {
    const mp = await import(MPV + '/vision_bundle.mjs'), fs = await mp.FilesetResolver.forVisionTasks(MPV + '/wasm');
    const o = p => ({ baseOptions: { modelAssetPath: MPM + p, delegate: 'CPU' }, outputCategoryMask: false, outputConfidenceMasks: true });
    return {
      dl: await mp.ImageSegmenter.createFromOptions(fs, { ...o('image_segmenter/deeplab_v3/float32/1/deeplab_v3.tflite'), runningMode: 'IMAGE' }),
      mt: await mp.InteractiveSegmenter.createFromOptions(fs, o('interactive_segmenter/magic_touch/float32/1/magic_touch.tflite'))
    };
  })().catch(e => { segP = null; console.error(e); throw Error('Изрязването иска интернет първия път. Опитай пак.'); });
}
// Маските се копират и освобождават веднага, иначе паметта на телефона се пълни.
const masks = (r, idx) => { try { return idx.map(i => r.confidenceMasks[i].getAsFloat32Array().slice()); } finally { r.close?.(); } };

async function prepImg(file) {
  let im; try { im = await createImageBitmap(file); } catch { throw Error('Снимката не може да се прочете. Пробвай с JPG или PNG.'); }
  const k = Math.min(1, 1280 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); im.close?.(); return cv;
}

// Най-голямото петно над прага в груба мрежа: връща клетките му, рамка и точка вътре в него.
function blob(p, W, H, s, thr, seed) {
  const gw = Math.ceil(W / s), gh = Math.ceil(H / s), on = new Uint8Array(gw * gh), lab = new Int32Array(gw * gh), q = new Int32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) on[y * gw + x] = p[Math.min(H - 1, y * s) * W + Math.min(W - 1, x * s)] > thr;
  let best = 0, bestN = 0, n = 0;
  const fill = st => { let h = 0, t = 0, c = 0; q[t++] = st; lab[st] = ++n; while (h < t) { const i = q[h++]; c++; const x = i % gw, y = (i / gw) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1]) if (j >= 0 && on[j] && !lab[j]) { lab[j] = n; q[t++] = j; } } return c; };
  if (seed) { const i = Math.min(gh - 1, (seed.y / s) | 0) * gw + Math.min(gw - 1, (seed.x / s) | 0); if (!on[i]) return null; fill(i); best = 1; }
  else for (let i = 0; i < on.length; i++) if (on[i] && !lab[i]) { const c = fill(i); if (c > bestN) { bestN = c; best = n; } }
  if (!best) return null;
  let x0 = gw, y0 = gh, x1 = 0, y1 = 0, sx = 0, sy = 0, c = 0;
  for (let i = 0; i < lab.length; i++) if (lab[i] === best) { const x = i % gw, y = (i / gw) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += x; sy += y; c++; }
  // Точка в петното, най-близо до центъра му (при извита форма центърът може да е извън колата).
  let cx = sx / c, cy = sy / c, bd = 1e9, pt = null;
  for (let i = 0; i < lab.length; i++) if (lab[i] === best) { const x = i % gw, y = (i / gw) | 0, d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; pt = { x: x * s, y: y * s }; } }
  return { gw, s, keep: i => lab[i] === best, box: [x0 * s, y0 * s, (x1 + 1) * s, (y1 + 1) * s], pt, part: c / (gw * gh) };
}

// Изрязва колата. Без точка я търси сама; с точка (докосване) взима предмета под пръста.
async function cutCar(cv, pt) {
  const { dl, mt } = await seg(), W = cv.width, H = cv.height;
  let box = [0, 0, W, H];
  if (!pt) {
    const [car, bus] = masks(dl.segment(cv), [7, 6]); for (let i = 0; i < car.length; i++) if (bus[i] > car[i]) car[i] = bus[i];
    const b = blob(car, W, H, 4, .5); if (!b || b.part < .01) throw Error('Не намерих кола. Докосни колата на снимката.');
    pt = b.pt; box = b.box;
  }
  const [m] = masks(mt.segment(cv, { keypoint: { x: pt.x / W, y: pt.y / H } }), [0]);
  const b = blob(m, W, H, 2, .5, pt); if (!b) throw Error('Не стана. Докосни по-навътре в колата.');
  const pad = .06 * Math.max(W, H), [x0, y0, x1, y1] = box, g = b.gw;
  const near = (x, y) => { const cx = (x / 2) | 0, cy = (y / 2) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = (cy + dy) * g + cx + dx; if (i >= 0 && b.keep(i)) return true; } return false; };
  const x = cv.getContext('2d'), d = x.getImageData(0, 0, W, H);
  let a0 = W, b0 = H, a1 = 0, b1 = 0;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = y * W + xx, inb = xx > x0 - pad && xx < x1 + pad && y > y0 - pad && y < y1 + pad;
    const a = inb && near(xx, y) ? Math.min(1, Math.max(0, (m[i] - .3) / .4)) : 0;
    d.data[i * 4 + 3] = a * 255; if (a > .1) { if (xx < a0) a0 = xx; if (xx > a1) a1 = xx; if (y < b0) b0 = y; if (y > b1) b1 = y; }
  }
  if (a1 <= a0 || b1 <= b0) throw Error('Не стана. Докосни колата на снимката.');
  const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(d, 0, 0);
  const k = Math.min(1, 1000 / Math.max(a1 - a0, b1 - b0)), o = document.createElement('canvas');
  o.width = Math.round((a1 - a0 + 1) * k); o.height = Math.round((b1 - b0 + 1) * k);
  o.getContext('2d').drawImage(tmp, a0, b0, a1 - a0 + 1, b1 - b0 + 1, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}

/* ---------- Екрани ---------- */
const vbg = (inner, big) => `<div class="vbg${big ? ' big' : ''}">${inner}</div>`;
A.views = id => {
  const c = car(id); if (!c) return; const v = c.views || {};
  show(`<h2>Снимки на колата</h2><p class="mut">Снимай колата отпред, отстрани и отзад. Приложението изрязва само колата и я слага на нашия фон. Снимката остава в телефона.</p>
  <div class="vgrid">${Object.entries(VIEWS).map(([k, t]) => `<div class="vslot">${vbg(v[k] ? `<img alt="${t}" data-ph="${esc(v[k])}" class="${c.raw?.[k] ? 'raw' : ''}">` : ic('car'))}<b>${t}</b><div class="acts"><label class="btn pickb">${ic('cam')}Снимай<input type="file" accept="image/*" capture="environment" data-view="${k}" data-car="${esc(id)}" aria-label="${t}: снимай"></label><label class="btn sec pickb">Качи<input type="file" accept="image/*" data-view="${k}" data-car="${esc(id)}" aria-label="${t}: качи от снимки"></label>${v[k] ? btn('viewDel', 'Махни', id, 'del', k) : ''}</div></div>`).join('')}</div>
  <div class="acts">${btn('close', 'Готово', '', '')}</div>`);
  fillPhotos(dlg);
};
function viewShow() {
  const p = vPend, t = VIEWS[p.k];
  show(`<h2>${t}</h2>${p.busy ? `<div class="vbg big"><p class="vmsg">Изрязвам колата…${segP ? '' : '<br><span class="mut">Първия път сваля около 10 MB.</span>'}</p></div>` : p.d ? vbg(`<img alt="Изрязаната кола" src="${p.d}">`, 1) : `<p class="card warn">${esc(p.err)}</p>`}
  <p class="mut">${p.d ? 'Хванало ли е само колата? Ако не, докосни колата на снимката отдолу.' : 'Докосни колата на снимката отдолу.'}</p>
  <img id="vorig" class="vorig" alt="Снимката. Докосни колата." src="${p.src}">
  <div class="acts">${p.d ? btn('viewOk', 'Запази', '', '') : ''}${btn('viewRaw', 'Без изрязване')}${btn('views', 'Отказ', p.id)}</div>`);
}
async function viewRun(pt) {
  vPend.busy = true; vPend.err = ''; viewShow();
  try { vPend.d = await cutCar(await prepImg(vPend.file), pt); } catch (e) { vPend.d = ''; vPend.err = e.message; }
  vPend.busy = false; if (dlg.open && vPend) viewShow();
}
async function viewPick(id, k, file) {
  const cv = await prepImg(file);
  vPend = { id, k, file, src: cv.toDataURL('image/jpeg', .8) }; await viewRun();
}
async function viewStore(d, raw) {
  const { id, k } = vPend, c = car(id); if (!c) return;
  const ph = 'ph:' + uid(); await put(ph, d);
  c.views ||= {}; c.raw ||= {}; if (c.views[k]) await rm(c.views[k]);
  c.views[k] = ph; if (raw) c.raw[k] = true; else delete c.raw[k]; c.view = k;
  vPend = null; await save(); render(true); A.views(id);
}
A.viewOk = () => vPend?.d && viewStore(vPend.d);
A.viewRaw = async () => { if (!vPend) return; await viewStore(await shrink(vPend.file), true); };
A.viewDel = async (id, k) => { const c = car(id); if (!c?.views?.[k]) return; await rm(c.views[k]); delete c.views[k]; if (c.raw) delete c.raw[k]; await save(); render(true); A.views(id); };
A.viewSet = async (id, k) => { const c = car(id); if (!c?.views?.[k]) return A.views(id); c.view = k; await save(); render(true); };
document.addEventListener('change', async e => {
  const t = e.target; if (!t.dataset?.view || !t.files?.[0] || !Object.hasOwn(VIEWS, t.dataset.view)) return;
  const f = t.files[0]; t.value = '';
  try { await viewPick(t.dataset.car, t.dataset.view, f); } catch (x) { toast(x.message || 'Не стана'); }
});
document.addEventListener('click', e => {
  const im = e.target.closest('#vorig'); if (!im || !vPend || vPend.busy) return;
  const r = im.getBoundingClientRect(), W = im.naturalWidth, H = im.naturalHeight;
  viewRun({ x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H });
});
