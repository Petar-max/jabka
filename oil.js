'use strict';
/* ---- километраж и дата от снимка ---- */
/* Дата на заснемане от EXIF (най-ранната записана), иначе от файла. Чете се от оригинала, преди смаляване. */
async function photoDate(file) {
  if (file._cam) return { date: today(), src: 'cam' };
  const t = new TextDecoder('latin1').decode(await file.slice(0, 262144).arrayBuffer());
  const L = [...t.matchAll(/(20\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/g)].map(m => `${m[1]}-${m[2]}-${m[3]}`).filter(s => iso(dt(s)) === s && s <= today()).sort();
  if (L.length) return { date: L[0], src: 'exif' };
  return { date: file.lastModified && iso(new Date(file.lastModified)) <= today() ? iso(new Date(file.lastModified)) : today(), src: 'file' };
}
/* Всички възможни показания в текст; празно число, ако няма надеждно. */
function readKm(text, prev) {
  const C = [];
  for (const line of text.split('\n')) {
    for (const m of line.matchAll(/(?<![\d.,])(\d{1,3}(?:[ .,]\d{3}){1,2}|\d{4,7})(?![\d]|[.,]\d)/g)) {
      const raw = m[1], n = +raw.replace(/\D/g, '');
      if (n < 1000 || n > 1999999) continue;
      C.push({ n, s: (/^\s*(km|км)/i.test(line.slice(m.index + raw.length)) ? 4 : 0) + (n >= 10000 ? 2 : 0) + (prev ? (n >= prev && n <= prev + 60000 ? 6 : n < prev ? -3 : 0) : 0) - (n >= 2000 && n <= 2099 ? 4 : 0) });
    }
  }
  C.sort((a, b) => b.s - a.s || b.n - a.n);
  return C.length && C[0].s > 0 ? C[0].n : 0;
}
/* Черно-бяло с контраст; тъмните табла се обръщат, защото разчитането очаква тъмен текст. */
async function kmCanvas(file, flip) {
  const im = await createImageBitmap(file), k = Math.min(2, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = im.width * k; c.height = im.height * k;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, h = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 4) h[p[i] = Math.max(p[i], p[i + 1], p[i + 2])]++;
  const n = p.length / 4, at = q => { let s = 0; for (let i = 0; i < 256; i++) if ((s += h[i]) >= n * q) return i; return 255; };
  const lo = at(.02), hi = Math.max(lo + 1, at(.995)), dark = at(.5) < 110, inv = dark !== !!flip;
  for (let i = 0; i < p.length; i += 4) { let v = Math.max(0, Math.min(255, (p[i] - lo) * 255 / (hi - lo))); if (inv) v = 255 - v; p[i] = p[i + 1] = p[i + 2] = v; }
  x.putImageData(d, 0, 0); return c.toDataURL('image/png');
}
async function kmFromPhoto(file, prev, say) {
  const A_ = [];
  for (const flip of [false, true]) for (const mode of ['11', '6']) {
    const n = readKm(await ocr(await kmCanvas(file, flip), 'km', say, mode), prev);
    if (n) { A_.push(n); if (A_.filter(v => v === n).length > 1) return n; }
  }
  if (!A_.length) return 0;
  return prev ? A_.find(n => n >= prev && n <= prev + 60000) || A_[0] : A_[0];
}
/* Закача разчитането към формуляр с полета photo, km и date. */
function wirePhoto(prev, after) {
  const f = $('form', dlg), say = t => { const o = $('#ocr', dlg); if (o && f.isConnected) o.textContent = t; }; let seq = 0;
  $('[data-pick="photo"]', f).addEventListener('picked', async e => {
    const file = e.detail; if (!file) return; const n = ++seq;
    const keepKm = f.elements.km.value, keepD = f.elements.date.value;
    try {
      const d = await photoDate(file); if (n !== seq || !f.isConnected) return;
      f.elements.date.value = d.date; after?.();
      const dTxt = d.src === 'cam' ? `Снимано сега, ${fd(d.date)}` : d.src === 'exif' ? `Датата ${fd(d.date)} е от снимката.` : `Снимката няма записана дата, взех ${fd(d.date)} от файла. Провери я.`;
      say(dTxt + ' Разчитам километрите…');
      const km = await kmFromPhoto(file, prev, t => say(dTxt + ' ' + t)); if (n !== seq || !f.isConnected) return;
      if (f.elements.km.value !== keepKm) return say(dTxt + ' Оставих километрите, които въведе.');
      if (km) { f.elements.km.value = km; say(`${dTxt} Разчетох ${kmf(km)}. Сравни с таблото.`); } else say(dTxt + ' Не разчетох километрите. Въведи ги ръчно.');
      after?.();
    } catch (e) { if (n === seq) say((e.message || 'Снимката не се разчете.') + ' Въведи километрите ръчно.'); }
  });
  return f;
}
const PHOTOF = ['photo', 'Снимка на километража', 'photos', { one: 1, req: 1 }];
/* ---- смяна на масло ---- */
/* Напомнянето следва най-новата смяна в историята, и след поправка или изтриване. */
function oilSync(c) {
  const l = S.entries.filter(e => e.carId === c.id && e.type === 'oil' && e.km > 0).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.km - a.km)[0];
  c.oil = { everyKm: 10000, everyMonths: 12, ...c.oil, date: l ? l.date : '', km: l ? Math.round(l.km) : 0 };
}
// Само километри и дата (по желание на потребителя); старата пълна форма остава като A.oilFull.
A.oil = id => A.oilSet(id);
A.oilFull = id => {
  const c = car(id), ev = c.oil?.everyKm || 10000, std = [10000, 15000].includes(ev);
  form('Смених маслото', [PHOTOF, ['km', 'Километри при смяната', 'num', { req: 1, half: 1 }], ['date', 'Дата на смяната', 'date', { req: 1, half: 1, max: today() }], ['ev', 'Смяна на всеки', 'select', { half: 1, opts: { 10000: '10 000 км', 15000: '15 000 км', x: 'По мой избор' } }], ['own', 'Колко километра', 'num', { half: 1 }], ['place', 'Сервиз / масло', 'text', { half: 1 }], ['cost', 'Цена в евро', 'num', { half: 1 }]],
    { date: today(), ev: std ? String(ev) : 'x', own: std ? '' : ev }, async o => {
      if (!o.photo.length) { toast('Нужна е снимка на километража. Снимай сега или качи от снимки.'); return false; }
      const per = o.ev === 'x' ? Math.round(o.own) : +o.ev;
      if (!(per >= 500 && per <= 100000)) { toast('Въведи на колко километра: между 500 и 100 000.'); return false; }
      if (!(o.km > 0 && o.km < 2e6)) { toast('Въведи километрите от таблото.'); return false; }
      if (o.date > today()) { toast('Датата на смяната не може да е в бъдещето.'); return false; }
      const km = Math.round(o.km), older = isDate(c.oil?.date) && o.date < c.oil.date;
      S.entries.push({ id: uid(), carId: id, date: o.date, km, type: 'oil', title: 'Смяна на масло', place: o.place, cost: o.cost, period: 12, note: '', photos: await addPhotos(o.photo) });
      if (!older) c.oil = { date: o.date, km, everyKm: per, everyMonths: 12 };
      if (km >= (c.km || 0)) { c.km = km; c.kmDate = o.date; }
      await save();
      setTimeout(() => older ? toast('Записано в историята. По-новата смяна остава за напомнянето.') : oilDone(id));
    }, '<div id="oilCalc"></div><p id="ocr" class="mut">Снимката е задължителна. Снимай таблото отблизо и без отблясък. Датата и километрите се попълват от снимката.</p>');
  const calc = () => {
    const v = n => f.elements[n].value, per = v('ev') === 'x' ? Math.round(num(v('own'))) : +v('ev'), km = Math.round(num(v('km')));
    f.elements.own.closest('label').hidden = v('ev') !== 'x';
    $('#oilCalc', dlg).innerHTML = per > 0 && (km > 0 || isDate(v('date'))) ? `<div class="note green" style="margin-top:0"><b>Следваща смяна</b><br>${[km > 0 ? `при ${kmf(km + per)}` : '', isDate(v('date')) ? `или до ${fd(addMonths(v('date'), 12))}` : ''].filter(Boolean).join('<br>')}</div>` : '';
  };
  const f = wirePhoto(c.km || 0, calc); f.addEventListener('input', calc); f.addEventListener('change', calc); calc();
};
function oilDone(id) {
  const c = car(id), o = c.oil, d = dues(c).find(x => x.k === 'oil');
  show(`<h2 style="margin-top:0">Маслото е записано</h2><p>Сменено на ${fd(o.date)} при ${kmf(o.km)}.</p><div class="card"><span class="mut">Следваща смяна при</span><div class="tot">${kmf(d.nextKm)}</div><p style="margin:0">или до <b>${fd(d.date)}</b>, което дойде първо</p></div>${c.km > o.km ? `<p>Сега колата е на ${kmf(c.km)}.</p>` : ''}<p class="mut">За сигнал по километри обновявай километража, например веднъж месечно.</p><div class="acts">${btn('oilIcs', 'Датата в календара', id)}${btn('close', 'Готово', '', '')}</div>`);
}
A.oilIcs = id => { const d = dues(car(id)).find(x => x.k === 'oil'); ics([{ id: id + 'oil', date: d.date, title: `Смяна на масло: ${carName(car(id))} (или при ${kmf(d.nextKm)})` }]); };
/* Обновяване на километража, също от снимка */
A.km = id => {
  const c = car(id);
  form('Километраж', [PHOTOF, ['km', 'Колко показва таблото', 'num', { req: 1, half: 1 }], ['date', 'Към дата', 'date', { req: 1, half: 1, max: today() }]], { date: today() }, async o => {
    const km = Math.round(o.km); if (!(km > 0 && km < 2e6)) { toast('Въведи километрите от таблото.'); return false; }
    if (o.date > today()) { toast('Датата не може да е в бъдещето.'); return false; }
    const old = isDate(c.kmDate) && o.date < c.kmDate, less = !old && km < (c.km || 0);
    if (!old) { c.km = km; c.kmDate = o.date; }
    S.entries.push({ id: uid(), carId: id, date: o.date, km, type: 'other', title: 'Отчетен километраж', cost: 0, photos: await addPhotos(o.photo) });
    await save();
    const d = dues(c).find(x => x.k === 'oil');
    toast(old ? 'Записано в историята. По-новият километраж остава.' : less ? 'По-малко е от предишния километраж. Записано е, провери го.' : d?.nextKm && c.km >= d.nextKm ? 'Време е за смяна на масло!' : d?.nextKm ? `До смяна на масло: ${kmf(d.nextKm - c.km)}` : 'Записано');
  }, '<p id="ocr" class="mut">Снимай таблото и километрите ще се попълнят.</p>');
  wirePhoto(c.km || 0);
};
