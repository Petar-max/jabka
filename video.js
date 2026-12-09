'use strict';
/* ---------- Видеа от регистратора ----------
   Файлът се пази като Blob в IndexedDB ('vd:<id>'), описанията – отделно в 'videos'.
   Не влизат в „Запази копие“ (твърде големи), затова при възстановяване не се пипат. */
let VIDS = null, vidUrl = '';
async function vids() {
  if (VIDS) return VIDS;
  VIDS = (await get('videos')) || [];
  // видеа на изтрити коли
  const gone = VIDS.filter(v => !car(v.carId)); if (gone.length) { for (const v of gone) await rm('vd:' + v.id); VIDS = VIDS.filter(v => car(v.carId)); await put('videos', VIDS); }
  return VIDS;
}
const saveVids = () => put('videos', VIDS);
const vsize = b => b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const vdur = s => !s ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} мин`;
function vidsH(c) {
  return `<h2>Видеа от регистратора</h2><div id="vids" data-car="${esc(c.id)}"><p class="mut">Зареждам…</p></div>
  <div class="acts"><label class="btn sec" style="position:relative">${ic('cam')}Качи видео<input type="file" accept="video/*" multiple id="vidIn" data-car="${esc(c.id)}" aria-label="Качи видео от регистратора" style="position:absolute;inset:0;opacity:0"></label></div>`;
}
async function fillVids(root) {
  const box = $('#vids', root); if (!box) return;
  const L = (await vids()).filter(v => v.carId === box.dataset.car).sort((a, b) => a.date < b.date ? 1 : -1);
  box.innerHTML = L.length ? L.map(v => `<button class="row vrow" data-act="vid" data-id="${esc(v.id)}">${v.thumb ? `<img alt="" src="${v.thumb}">` : `<span class="vph">${ic('cam')}</span>`}<div><b>${esc(v.title || 'Видео')}</b><span class="mut">${esc([fd(v.date), vdur(v.dur), vsize(v.size)].filter(Boolean).join(' · '))}</span>${v.note ? `<span class="mut">${esc(v.note)}</span>` : ''}</div></button>`).join('')
    : '<p class="mut">Тук пазиш записи от камерата в колата – при катастрофа, щета или спор. Видеата стоят само на този телефон и не влизат в „Запази копие“.</p>';
}
const _fillPhotos = fillPhotos;
fillPhotos = async root => { await _fillPhotos(root); await fillVids(root); };
// Кадър за картинката и продължителност
const vidMeta = f => new Promise(ok => {
  const v = document.createElement('video'), u = URL.createObjectURL(f), out = r => { clearTimeout(t); URL.revokeObjectURL(u); ok(r); };
  const t = setTimeout(() => out({ dur: 0, thumb: '' }), 15000);
  v.muted = true; v.playsInline = true; v.preload = 'metadata';
  v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 0) / 3); };
  v.onseeked = () => { try { const w = 320, h = Math.round(w * (v.videoHeight || 180) / (v.videoWidth || 320)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(v, 0, 0, w, h); out({ dur: v.duration || 0, thumb: cv.toDataURL('image/jpeg', .7) }); } catch { out({ dur: v.duration || 0, thumb: '' }); } };
  v.onerror = () => out({ dur: 0, thumb: '' });
  v.src = u;
});
document.addEventListener('change', async e => {
  const inp = e.target; if (inp.id !== 'vidIn' || !inp.files.length) return;
  const carId = inp.dataset.car, F = [...inp.files].filter(f => /^video\//.test(f.type) || /\.(mp4|mov|avi|mkv|ts|3gp|webm)$/i.test(f.name)); inp.value = '';
  if (!F.length) return toast('Избери видео файл.');
  const need = F.reduce((s, f) => s + f.size, 0);
  try { const q = await navigator.storage?.estimate?.(); if (q?.quota && q.quota - q.usage < need * 1.1) return toast(`Няма място: трябват ${vsize(need)}, свободни са ${vsize(q.quota - q.usage)}.`); } catch { }
  navigator.storage?.persist?.();
  await vids(); let n = 0;
  for (const f of F) {
    toast(`Записвам видео ${++n} от ${F.length}…`);
    const id = uid(), m = await vidMeta(f), d = f.lastModified ? iso(new Date(f.lastModified)) : today();
    try { await put('vd:' + id, f); } catch { toast('Видеото не се записа. Може да няма място.'); break; }
    VIDS.push({ id, carId, title: '', note: '', name: f.name || 'video.mp4', type: f.type || 'video/mp4', size: f.size, date: d, ...m });
    await saveVids();
  }
  toast(n > 1 ? `Записани са ${n} видеа.` : 'Видеото е записано.'); await render(true);
});
const vid = id => VIDS?.find(v => v.id === id);
A.vid = async id => {
  await vids(); const v = vid(id); if (!v) return;
  const b = await get('vd:' + id); if (!b) return toast('Файлът на видеото липсва.');
  if (vidUrl) URL.revokeObjectURL(vidUrl); vidUrl = URL.createObjectURL(b);
  show(`<h2 style="margin-top:0">${esc(v.title || 'Видео')}</h2><video class="full" controls playsinline src="${vidUrl}"></video>
  <p class="mut">${esc([carName(car(v.carId)), fd(v.date), vdur(v.dur), vsize(v.size)].filter(Boolean).join(' · '))}${v.note ? '<br>' + esc(v.note) : ''}</p>
  <div class="acts">${btn('vidShare', 'Изпрати', id)}${btn('vidSave', 'Запази във файл', id, 'sec')}${btn('vidEdit', 'Опиши', id, 'sec')}${btn('vidDel', 'Изтрий', id, 'del')}${btn('close', 'Затвори', '', 'sec')}</div>`);
};
const vidFile = async v => { const b = await get('vd:' + v.id); return b && new File([b], v.name, { type: v.type || b.type || 'video/mp4' }); };
A.vidShare = async id => { const v = vid(id), f = v && await vidFile(v); if (!f) return; toast('Подготвям видеото…'); await shareText(`${v.title || 'Видео от регистратора'} – ${carName(car(v.carId))}, ${fd(v.date)}`, [f]); };
A.vidSave = async id => { const v = vid(id), f = v && await vidFile(v); if (!f) return; toast('Записвам файла…'); await download(v.name, f); };
A.vidEdit = id => { const v = vid(id); if (!v) return; form('Опиши видеото', [['title', 'Заглавие, например „Удар на паркинга“'], ['date', 'Дата', 'date', { req: 1, max: today() }], ['note', 'Бележка', 'area']], v, async o => { Object.assign(v, { title: o.title, date: o.date, note: o.note }); await saveVids(); toast('Записано'); }); };
A.vidDel = id => { const v = vid(id); if (!v) return; confirmD(`Да изтрия ли видеото „${v.title || v.name}“ (${vsize(v.size)})? Това не може да се върне.`, 'Изтрий', async () => { await rm('vd:' + id); VIDS = VIDS.filter(x => x.id !== id); await saveVids(); toast('Изтрито'); }); };
dlg.addEventListener('close', () => { if (vidUrl) { URL.revokeObjectURL(vidUrl); vidUrl = ''; } });
