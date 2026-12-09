'use strict';
/* ---- полица и протокол от снимка или PDF ---- */
const DOC = { go: 'Гражданска отговорност', casco: 'Каско', inspection: 'Технически преглед' };
const PDFV = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
let pdfLib;
async function pdfjs() {
  if (!pdfLib) {
    const L = await import(PDFV + 'legacy/build/pdf.min.mjs'), r = await fetch(PDFV + 'legacy/build/pdf.worker.min.mjs');
    if (!r.ok) throw Error('Няма връзка с интернет за четенето на PDF.');
    L.GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })), { type: 'module' });
    pdfLib = L;
  }
  return pdfLib;
}
const canvasFile = async (c, n) => new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .88))], n, { type: 'image/jpeg' });
/* PDF: първо вграденият текст; сканиран PDF се разчита като снимка. */
async function readPdf(file, say) {
  const L = await pdfjs(); let doc;
  try { doc = await L.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, cMapUrl: PDFV + 'cmaps/', cMapPacked: true }).promise; }
  catch (e) { throw Error(e.name === 'PasswordException' ? 'PDF файлът е с парола. Направи снимка на страницата.' : 'PDF файлът не може да се прочете.'); }
  let text = ''; const pages = [], n = Math.min(doc.numPages, 4);
  for (let i = 1; i <= n; i++) {
    say(`Чета страница ${i} от ${n}…`);
    const p = await doc.getPage(i); let t = '', y = null;
    for (const it of (await p.getTextContent()).items) { if (y !== null && Math.abs(it.transform[5] - y) > 3) t += '\n'; y = it.transform[5]; t += it.str + ' '; }
    const v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(2.2, 2000 / Math.max(v0.width, v0.height)) }), c = document.createElement('canvas');
    c.width = v.width; c.height = v.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
    if (pages.length < 2) pages.push(await canvasFile(c, `str-${i}.jpg`));
    if ((t.match(/[А-яA-z]/g) || []).length < 40) t = await ocr(c.toDataURL('image/png'), 'doc', say);
    text += t + '\n';
  }
  await doc.destroy(); return { text, pages };
}
async function readDocs(files, say) {
  let text = '', pages = [];
  for (const f of files) {
    if (f.size > 25e6) throw Error('Файлът е по-голям от 25 MB.');
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) { const r = await readPdf(f, say); text += r.text; pages.push(...r.pages); }
    else { text += await ocr(await shrink(f, 2400), 'doc', say) + '\n'; pages.push(f); }
  }
  return { text, pages: pages.slice(0, 4) };
}
/* Всички дати с околния текст */
function datesIn(text) {
  const T = text.replace(/\b(20\d\d)-(\d\d)-(\d\d)\b/g, '$3.$2.$1').replace(/\s+/g, ' ');
  return [...T.matchAll(/(?<!\d)(\d{1,2}) ?[.\/-] ?(\d{1,2}) ?[.\/-] ?(20\d\d)(?!\d)/g)].map(m => ({ s: `${m[3]}-${pad(m[2])}-${pad(m[1])}`, b: T.slice(Math.max(0, m.index - 70), m.index).toLowerCase(), a: T.slice(m.index + m[0].length, m.index + m[0].length + 40).toLowerCase(), i: m.index })).filter(x => iso(dt(x.s)) === x.s);
}
const gap = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
/* Сума до датата на вноската (в евро; левове не се приемат). */
const instAmt = s => { const m = s.match(/(\d{1,5}(?:[ .]\d{3})*[.,]\d\d)\s*(€|eur|евро|лв)?/i); return m && !/лв/i.test(m[2] || '') ? num(m[1].replace(/[ .](?=\d{3}\b)/g, '')) : 0; };
/* Полица: периодът е двойка дати с година разлика; така не се бърка с датата на издаване. */
function readPolicy(text) {
  const D = datesIn(text), U = [...new Set(D.map(x => x.s))].sort(), o = { inst: [] }; let best = null;
  for (const a of U) for (const b of U) {
    const g = gap(a, b); if (g < 362 || g > 367) continue;
    const A_ = D.filter(x => x.s === a), B = D.filter(x => x.s === b);
    let s = 0; if (A_.some(x => /(от|начал\S*|считано)\D{0,25}$/.test(x.b))) s += 3; if (B.some(x => /(до|край\S*|изтича\S*|крайна)\D{0,25}$/.test(x.b))) s += 3;
    if (B.some(x => A_.some(y => x.i > y.i && x.i - y.i < 80))) s += 2; if (B.some(x => /23[:.]59|24[:.]00/.test(x.b.slice(-25) + x.a.slice(0, 20)))) s += 1;
    if (!best || s > best.s || (s === best.s && b > best.b)) best = { a, b, s };
  }
  if (best) { o.start = best.a; o.end = best.b; }
  else { const e = D.filter(x => /(до|край\S*|изтича\S*|валидн\S* до)\D{0,20}$/.test(x.b)).map(x => x.s).sort().pop(); if (e) o.end = e; }
  if (o.end) {
    const from = o.start || addMonths(o.end, -12), seen = new Map();
    for (const x of D) if (x.s > from && x.s < o.end && gap(from, x.s) > 25 && /вноск|падеж|разсроч|платим/.test(x.b + x.a)) seen.set(x.s, seen.get(x.s) || instAmt(x.a) || instAmt(x.b.slice(-30)));
    o.inst = [...seen.keys()].sort().slice(0, 11); o.instA = Object.fromEntries(seen);
  }
  const m = [...text.replace(/\s+/g, ' ').matchAll(/(?:обща (?:дължима )?(?:сума|премия)|общо дължимо|крайна премия|дължима премия|всичко)[^\d]{0,25}(\d[\d ]*[.,]\d\d)\s*(€|eur|евро|лв)?/gi)].filter(x => !/лв/i.test(x[2] || ''));
  if (m.length) o.cost = num(m[m.length - 1][1]);
  return o;
}
/* Протокол от преглед */
function readProtocol(text) {
  const D = datesIn(text), T = text.replace(/\s+/g, ' '), o = {};
  const due = D.filter(x => /(следващ\S*|валид\S* до|не по-късно от|до)[^\d]{0,45}$/.test(x.b)).map(x => x.s).sort();
  o.date = due.pop() || D.map(x => x.s).filter(s => s > today()).sort().pop() || '';
  const done = D.map(x => x.s).filter(s => s <= today() && (!o.date || s < o.date)).sort(); o.done = done.pop() || '';
  const k = T.match(/(?:километр\S*|километраж|пробег|одометър|изминат\S*(?: \S+){0,2})\D{0,25}(\d{1,3}(?:[ .]\d{3})+|\d{4,7})(?!\d)/i) || T.match(/(?<![\d.,])(\d{1,3}(?: \d{3})+|\d{4,7})\s*(?:км|km)(?![а-яa-z\/])/i);
  if (k) o.km = +k[1].replace(/\D/g, '');
  const v = T.toUpperCase().replace(/[А-Я]/g, c => C2L[c] || c).match(/(?<![A-Z0-9])[A-HJ-NPR-Z0-9]{17}(?![A-Z0-9])/g)?.find(x => /\d{4}$/.test(x) && /[A-Z]/.test(x)); if (v) o.vin = v;
  return o;
}
const guessDoc = t => /протокол за .{0,40}преглед|периодичен преглед|технически преглед|техническа изправност/i.test(t.replace(/\s+/g, ' ')) && !/застрахов/i.test(t) ? 'inspection' : /каско/i.test(t) && !/гражданска отговорност/i.test(t) ? 'casco' : /гражданска|застрахов|полица/i.test(t) ? 'go' : '';
const hasPlate = (t, p) => !!p && t.toUpperCase().replace(/[А-Я]/g, c => C2L[c] || c).replace(/[^A-Z0-9]/g, '').includes(p);

A.doc = (id, k) => {
  show(`<h2 style="margin-top:0">${DOC[k]}</h2><p>${k === 'inspection' ? 'Снимай протокола от пункта. Чета до кога важи, километрите и VIN.' : 'Снимай полицата или качи PDF от застрахователя. Чета началото, края и вноските.'}</p>${photoBox('doc', 'Документ', { req: 1 })}<label class="btn sec pickb" style="width:100%">Качи PDF<input type="file" accept="application/pdf" id="docPdf" aria-label="Качи PDF"></label><p id="ocr" class="mut" style="margin-top:12px">Документът се чете на устройството ти и не се изпраща никъде.</p><div class="acts"><button id="docGo" hidden>Прочети</button>${btn('reg', 'От регистъра', id, 'sec', k === 'casco' ? '' : k)}${btn('docManual', 'Въведи ръчно', id, 'sec', k)}${btn('close', 'Отказ')}</div>`);
  if (k === 'casco' || !car(id).plate) $('[data-act="reg"]', dlg)?.remove();
  $('[data-pick="doc"]', dlg).addEventListener('picked', () => { $('#docGo').hidden = false; });
  $('#docGo').onclick = () => docRun(id, k, picked(dlg, 'doc'));
  $('#docPdf').onchange = e => { const f = e.target.files[0]; if (f) docRun(id, k, [f]); };
};
A.docManual = (id, k) => docForm(id, k, '', []);
let docSeq = 0;
async function docRun(id, k, files) {
  const n = ++docSeq, el = $('#ocr', dlg), go = $('#docGo', dlg), say = t => { if (el?.isConnected) el.textContent = t; };
  if (!files.length) return say('Първо снимай или качи документ.');
  if (go) go.disabled = true; say('Чета документа…');
  try { const r = await readDocs(files, say); if (n === docSeq && el?.isConnected) docForm(id, k, r.text, r.pages); }
  catch (e) { say(e.message || 'Документът не се прочете.'); if (go) go.disabled = false; }
}
function docForm(id, k, text, pages) {
  const c = car(id); if (!c) return;
  const warn = [], isG = k === 'inspection', g = text ? guessDoc(text) : '', r = isG ? readProtocol(text) : readPolicy(text);
  if (text && c.plate && !hasPlate(text, c.plate)) warn.push(`Не намерих номер ${c.plate} в документа. Провери дали е за тази кола.`);
  if (g && g !== k) warn.push(`Документът прилича на: ${DOC[g]}.`);
  const end = isG ? r.date : r.end;
  if (text && !end) warn.push('Не намерих крайна дата. Въведи я ръчно.');
  if (end && end < today()) warn.push('Тази дата вече е минала.');
  if (end && isDate(c.due?.[k]) && end < c.due[k]) warn.push(`Вече е записана по-късна дата: ${fd(c.due[k])}.`);
  if (isG && r.vin && c.vin && r.vin !== c.vin) warn.push('VIN в документа е различен от записания.');
  const F = isG ? [['date', 'Валиден до', 'date', { req: 1, half: 1 }], ['done', 'Дата на прегледа', 'date', { half: 1, max: today() }], ['km', 'Километри', 'num', { half: 1 }], ['cost', 'Цена в евро', 'num', { half: 1 }], ...(!c.vin ? [['vin', 'VIN']] : [])]
    : [['start', 'Начало', 'date', { half: 1 }], ['end', 'Край', 'date', { req: 1, half: 1 }], ['cost', 'Обща цена в евро', 'num', { half: 1 }], ['n', 'Вноски', 'select', { half: 1, opts: { 1: 'Платена наведнъж', 2: '2 вноски', 3: '3 вноски', 4: '4 вноски', 12: '12 вноски' } }]];
  const inst = r.inst || [], val = { ...r, n: String([2, 3, 4, 12].find(x => x >= inst.length + 1 && inst.length) || 1) };
  form(DOC[k], F, val, async o => {
    const R = isG ? [] : instRows(), e = isG ? o.date : o.end;
    if (!isG && o.start && o.start >= o.end) { toast('Краят трябва да е след началото.'); return false; }
    if (!isG && instBad(R, +o.n, o.start, o.end)) return false;
    const ph = await addPhotos(pages), key = k + e, old = S.entries.find(x => x.carId === id && x.doc === key);
    c.due ||= {}; c.due[k] = e; (c.chk ||= {})[k] = today(); (c.how ||= {})[k] = 'doc'; delete c.renew?.[k];
    if (!isG) { const was = c.inst?.[k] || []; (c.inst ||= {})[k] = R.map(x => ({ d: x.d, a: x.a, paid: was.find(y => y.d === x.d)?.paid ?? x.d < addDays(today(), -30) })); }
    const en = { carId: id, doc: key, date: (isG ? o.done : o.start && o.start <= today() ? o.start : '') || today(), km: isG ? o.km : 0, type: isG ? 'other' : 'insurance', title: DOC[k], cost: o.cost, period: 12, place: '', note: isG ? '' : `Валидна до ${fd(e)}` };
    if (old) Object.assign(old, en, { photos: ph.length ? [...(old.photos || []), ...ph] : old.photos }); else S.entries.push({ ...en, id: uid(), photos: ph });
    if (isG) { if (o.vin) { c.vin = normVin(o.vin); c.make ||= vinInfo(c.vin).make; } if (o.km > 0 && o.done && o.done >= (c.kmDate || '') && o.km >= (c.km || 0)) { c.km = Math.round(o.km); c.kmDate = o.done; } }
    await save(); toast('Записано. Ще ти напомня навреме.');
  }, `${isG ? '' : '<div id="instL"></div>'}${warn.map(w => `<p class="note">${esc(w)}</p>`).join('')}<p class="mut">${text ? 'Сравни датите с документа, преди да запазиш.' : ''}</p>`);
  if (isG) return;
  const f = $('form', dlg), A0 = r.instA || {}, draw = (useRead) => {
    const n = +f.elements.n.value, s = f.elements.start.value || (f.elements.end.value ? addMonths(f.elements.end.value, -12) : '');
    $('#instL', dlg).innerHTML = instRowsH(Array.from({ length: Math.max(0, n - 1) }, (_, i) => { const d = useRead && inst[i] ? inst[i] : s ? addMonths(s, Math.round(12 / n * (i + 1))) : ''; return { d, a: A0[d] || (o0(f) && n > 1 ? Math.round(o0(f) / n * 100) / 100 : '') }; })) + (n > 1 && !(useRead && inst.length === n - 1) ? '<p class="note">Датите на вноските са сметнати на равни периоди. Поправи ги по полицата.</p>' : '');
  };
  f.elements.n.addEventListener('change', () => draw(false));
  f.elements.start.addEventListener('change', () => { if (!inst.length) draw(false); });
  draw(true);
}
/* ---- вноски и подновяване ---- */
A.paid = async (id, v) => { const c = car(id), [k, d] = v.split('|'), x = c.inst?.[k]?.find(i => i.d === d); if (!x) return; x.paid = true; await save(); await render(true); toast('Отбелязано като платена'); };
A.renewYes = (id, k) => A.doc(id, k);
A.renewNo = async (id, k) => { (car(id).renew ||= {})[k] = today(); await save(); await render(true); toast('Ще те попитам пак утре.'); };
function renewH(c) {
  return Object.keys(DOC).filter(k => isDate(c.due?.[k]) && days(c.due[k]) <= 30 && c.renew?.[k] !== today()).map(k => { const n = days(c.due[k]); return `<div class="note ${n < 0 ? 'red' : ''}"><b>${k === 'inspection' ? 'Мина ли преглед' : 'Поднови ли'}: ${DOC[k]}?</b><br>${n < 0 ? 'Изтече' : 'Изтича'} на ${fd(c.due[k])}.<div class="acts" style="margin-bottom:0">${btn('renewYes', 'Да, добави документ', c.id, '', k)}${btn('renewNo', 'Още не', c.id, 'sec', k)}</div></div>`; }).join('');
}
const instH = c => Object.entries(c.inst || {}).flatMap(([k, L]) => L.filter(x => !x.paid).map(x => ({ k, d: x.d, a: x.a }))).sort((a, b) => a.d < b.d ? -1 : 1).map(x => `<div class="row"><div><b>Вноска ${esc(DOC[x.k] || '')}</b><span class="mut">${fd(x.d)}${x.a ? ', ' + eur(x.a) : ''}, ${dayTxt(days(x.d)).replace('изтича', 'падеж').replace('изтече', 'просрочена')}</span></div>${btn('paid', 'Платих я', c.id, 'sec', x.k + '|' + x.d)}</div>`).join('');
/* Редове за вноските след първата: дата, сума и (при редакция) платена ли е. */
const ordBg = i => i + (i === 2 ? '-ра' : '-та');
const instRowsH = (rows, edit) => rows.length ? `<b>Следващи вноски</b>${rows.map((r, i) => `<div class="f2 irow" style="margin:6px 0">
  <label>${ordBg(i + 2)} вноска<input type="date" data-k="d" aria-label="Дата на ${ordBg(i + 2)} вноска" value="${esc(r.d || '')}"></label>
  <label>Сума, €<input type="text" inputmode="decimal" data-k="a" aria-label="Сума на ${ordBg(i + 2)} вноска" value="${r.a ? esc(String(r.a).replace('.', ',')) : ''}"></label>
  ${edit ? `<label style="grid-column:1/-1;display:flex;gap:8px;align-items:center"><input type="checkbox" data-k="p" ${r.paid ? 'checked' : ''} style="width:auto"> Платена</label>` : ''}</div>`).join('')}` : '';
const instRows = () => $$('.irow', dlg).map(r => ({ d: $('[data-k=d]', r).value, a: Math.max(0, num($('[data-k=a]', r).value) || 0), paid: !!$('[data-k=p]', r)?.checked })).sort((a, b) => a.d < b.d ? -1 : 1);
const o0 = f => num(f.elements.cost?.value) || 0;
function instBad(R, n, start, end) {
  const L = R.map(x => x.d);
  if (L.some(d => !isDate(d)) || L.length !== n - 1) { toast('Въведи датите на всички вноски.'); return true; }
  if (L.some(d => (end && d >= end) || (start && d <= start))) { toast('Вноските трябва да са между началото и края.'); return true; }
  if (new Set(L).size !== L.length) { toast('Две вноски са с една и съща дата.'); return true; }
  return false;
}
/* Кратко описание: цяла или на вноски, колко са платени и коя е следващата. */
function instSum(c, k = 'go') {
  const L = c.inst?.[k];
  if (!Array.isArray(L)) return '';
  if (!L.length) return 'Платена наведнъж (цяла)';
  const paid = L.filter(x => x.paid).length + 1, nx = L.filter(x => !x.paid).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  return `На ${L.length + 1} вноски, платени ${paid} от ${L.length + 1}` + (nx ? `<br>Следваща вноска: <b style="display:inline">${fd(nx.d)}${nx.a ? ', ' + eur(nx.a) : ''}</b>` : '<br>Всички вноски са платени');
}
/* Вноските на ръка, без нова снимка на полицата. */
A.inst = (id, k = 'go') => {
  const c = car(id), L = (c.inst?.[k] || []).slice().sort((a, b) => a.d < b.d ? -1 : 1), end = c.due?.[k], start = isDate(end) ? addMonths(end, -12) : '';
  const opts = { 1: 'Цяла (платена наведнъж)', 2: '2 вноски', 3: '3 вноски', 4: '4 вноски', 12: '12 вноски' }, n0 = Array.isArray(c.inst?.[k]) ? L.length + 1 : 1;
  form('Вноски: ' + DOC[k], [['n', 'Как е платена', 'select', { opts }]], { n: String(opts[n0] ? n0 : 1) }, async o => {
    const R = instRows();
    if (instBad(R, +o.n, start, end)) return false;
    (c.inst ||= {})[k] = R.map(x => ({ d: x.d, a: x.a, paid: x.paid }));
    await save(); toast('Вноските са записани. Ще ти напомня преди всяка.');
  }, `<div id="instL"></div><p class="mut">${isDate(end) ? `Застраховката важи до ${fd(end)}. ` : ''}Първата вноска се плаща при сключването и не се пише тук. Ще ти напомням преди всяка следваща.</p>`);
  const f = $('form', dlg), draw = keep => {
    const n = +f.elements.n.value;
    $('#instL', dlg).innerHTML = instRowsH(Array.from({ length: n - 1 }, (_, i) => keep && L[i] ? L[i] : { d: start ? addMonths(start, Math.round(12 / n * (i + 1))) : '', a: '', paid: false }), true);
  };
  f.elements.n.addEventListener('change', () => draw(+f.elements.n.value === n0));
  draw(true);
};
/* ---- документ, споделен от друго приложение ---- */
async function sharedDoc(file) {
  if (!S.cars.length) return toast('Първо добави кола по номер, после сподели документа пак.');
  show('<h2 style="margin-top:0">Споделен документ</h2><p id="ocr">Чета документа…</p><div class="acts">' + btn('close', 'Отказ') + '</div>');
  const el = $('#ocr', dlg), say = t => { if (el.isConnected) el.textContent = t; };
  try {
    const r = await readDocs([file], say); if (!el.isConnected || !dlg.open) return;
    const own = S.cars.filter(c => hasPlate(r.text, c.plate)), g = guessDoc(r.text);
    if (own.length === 1 && g) return docForm(own[0].id, g, r.text, r.pages);
    form('Споделен документ', [['c', 'За коя кола', 'select', { opts: Object.fromEntries(S.cars.map(c => [c.id, carName(c)])) }], ['k', 'Какво е', 'select', { opts: DOC }]], { c: own[0]?.id || curCar, k: g || 'go' }, async o => { setTimeout(() => docForm(o.c, o.k, r.text, r.pages)); });
  } catch (e) { say(e.message || 'Документът не се прочете.'); }
}
/* ---- официална справка по VIN (ИААА) ---- */
const EVIN = 'https://public-eis.rta.government.bg/public-vehicle-check/vin-check';
const evinTarget = v => { const [t, id] = v.split('|'); return t === 'check' ? ck(id) : car(id); };
A.evin = (_, v) => {
  const x = evinTarget(v); if (!x?.vin || x.vin.length !== 17) return toast('Първо въведи VIN със 17 знака.');
  show(`<h2 style="margin-top:0">Справка по VIN</h2><ol style="padding-left:22px"><li>Отвори портала и постави VIN.</li><li>Натисни „търсене“ и направи снимка на екрана.</li><li>Върни се и я добави.</li></ol><p style="text-align:center;overflow-wrap:anywhere"><b>${esc(x.vin)}</b></p><div class="acts"><button data-act="evinOpen" data-x="${esc(v)}">Копирай VIN и отвори</button></div><h2>Резултат</h2><div class="acts"><label class="btn sec pickb">Качи снимка на екрана<input type="file" accept="image/*" id="evImg" aria-label="Снимка на резултата"></label>${btn('evinMan', 'Въведи', '', 'sec', v)}</div><p id="ocr" class="mut">Порталът е на ИА „Автомобилна администрация“. Дава валидност на прегледа и отчетени километри.</p><div class="acts">${btn('close', 'Затвори')}</div>`);
  $('#evImg').onchange = async e => {
    const f = e.target.files[0], el = $('#ocr', dlg), say = t => { if (el.isConnected) el.textContent = t; }; if (!f) return;
    try { const t = await ocr(await shrink(f, 2400), 'doc', say); if (!el.isConnected) return; const p = readProtocol(t); evinForm(v, { date: p.date, km: p.km }); } catch (q) { say(q.message || 'Снимката не се разчете.'); }
  };
};
A.evinOpen = async (_, v) => { const w = navigator.clipboard?.writeText(evinTarget(v).vin); window.open(EVIN, '_blank', 'noopener,noreferrer'); try { await w; } catch { } };
A.evinMan = (_, v) => evinForm(v, {});
function evinForm(v, r) {
  const x = evinTarget(v), chk = v.startsWith('check');
  form('Резултат от справката', [['date', 'Преглед валиден до', 'date', { half: 1 }], ['km', 'Последно отчетени км', 'num', { half: 1 }]], r, async o => {
    if (!o.date && !o.km) { toast('Въведи поне едно от двете.'); return false; }
    const km = Math.round(o.km);
    if (chk) { x.regKm = km || 0; x.regGtp = o.date; } else { if (o.date) { (x.due ||= {}).inspection = o.date; (x.chk ||= {}).inspection = today(); (x.how ||= {}).inspection = 'evin'; } x.regKm = km || x.regKm || 0; }
    await save();
    const said = x.km || 0; toast(km && said && km > said ? 'Внимание: отчетените километри са повече от въведените!' : 'Записано');
  }, '<p class="mut">Сравни със снимката, преди да запазиш.</p>');
}
