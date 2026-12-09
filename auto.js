'use strict';
/* ---- добавяне само по номер и справки ---- */
const REG = {
  // Globi показва данните на ИААА без код от картинка; официалният сайт остава като резервен.
  inspection: { name: 'Технически преглед', who: 'Globi.bg (данни от ИААА)', url: 'https://globi.bg/tools/annual-technical-inspection', how: 'Натисни „Провери ГТП“.', alt: LINKS.inspection[1] },
  go: { name: 'Гражданска отговорност', who: 'Гаранционен фонд', url: LINKS.go[1], how: 'Натисни „Натисни за проверка“ и после „Провери“.' },
  vignette: { name: 'Винетка', who: 'BGToll', url: 'https://check.bgtoll.bg/#/', how: 'Натисни „Проверка“.' }
};
/* BGToll: единственият от трите регистъра без код за сигурност */
async function vignette(plate) {
  const j = await fetchT('https://check.bgtoll.bg/check/vignette/plate/BG/' + encodeURIComponent(plate), 15000);
  if (j?.vignette) {
    const to = String(j.vignette.validityDateTo || '').slice(0, 10), from = String(j.vignette.validityDateFrom || '').slice(0, 10);
    if (j.vignette.exempt === true) return { s: 'exempt' };
    if (!isDate(to) || normPlate(j.vignette.licensePlateNumber) !== plate) throw Error('неочакван отговор');
    return { s: j.vignette.statusBoolean === false ? 'inactive' : 'ok', to, from };
  }
  if (/noVignette/.test(j?.status?.message || '')) return { s: 'none' };
  throw Error('няма отговор');
}
async function syncVignette(id) {
  const c = car(id); if (!c?.plate || c.demo) return null;
  const plate = c.plate, r = await vignette(plate), n = car(id);
  if (!n || n.plate !== plate) return null;
  n.vig = { ...r, t: Date.now() };
  n.due ||= {};
  // Не съкращава бъдеща дата, въведена на ръка (например нова винетка, която още не важи в BGToll).
  const cur = n.due.vignette;
  if (r.to && !(isDate(cur) && cur > r.to && cur >= today())) { n.due.vignette = r.to; (n.how ||= {}).vignette = 'bgtoll'; }
  await save(); return r;
}
let syncing = false;
async function syncAll() {
  if (syncing || !navigator.onLine) return; syncing = true; let ch = false;
  try { for (const id of S.cars.filter(c => c.plate && !c.demo && Date.now() - (c.vig?.t || 0) > 20 * 36e5).map(c => c.id)) try { if (await syncVignette(id)) ch = true; } catch { } }
  finally { syncing = false; }
  if (ch && !dlg.open && /^(#\/?|#\/car\/.*)?$/.test(location.hash)) render(true);
}
const VIGT = { ok: 'взета автоматично от BGToll', none: 'няма намерена валидна винетка в BGToll', inactive: 'BGToll показва неактивна винетка', exempt: 'освободен от винетка по BGToll' };
function checksH(c) {
  const ago = c.vig ? Math.floor((Date.now() - c.vig.t) / 864e5) : 0;
  const when = c.vig ? (ago < 1 ? 'проверено днес' : ago === 1 ? 'проверено вчера' : `проверено преди ${ago} дни`) : 'още не е проверено';
  const one = k => `<div class="row"><div><b>${DOC[k]}</b><span class="mut">${isDate(c.due?.[k]) ? 'до ' + fd(c.due[k]) + ', ' + leftT(c.due[k]) : 'няма дата'}${c.chk?.[k] ? `<br>${c.how?.[k] ? 'от ' + DSRC[c.how[k]] + ', ' : ''}записано ${fd(c.chk[k])}` : ''}${k === 'go' && instSum(c) ? '<br>' + instSum(c) : ''}</span></div><div class="acts" style="margin:0">${btn('doc', isDate(c.due?.[k]) ? 'Обнови' : 'Снимай документ', c.id, isDate(c.due?.[k]) || k === 'casco' ? 'sec' : '', k)}${k === 'go' && isDate(c.due?.go) ? btn('inst', 'Вноски', c.id, 'sec', 'go') : ''}</div></div>`;
  const man = !c.demo && isDate(c.due?.vignette) && c.due.vignette !== c.vig?.to;
  return `<h2>Документи и справки</h2><div class="row"><div><b>Винетка</b><span class="mut">${isDate(c.due?.vignette) ? 'до ' + fd(c.due.vignette) + (man ? ', въведена на ръка' : '') : 'няма дата'}${c.demo ? '<br>примерна кола, без справка' : c.plate ? '<br>BGToll: ' + (c.vig ? `${VIGT[c.vig.s] || ''}, ${when}` : when) : ''}</span></div><div class="acts" style="margin:0">${c.demo || !c.plate ? '' : btn('vig', 'Провери в BGToll', c.id)}${btn('vigSet', 'Промени датата', c.id, c.demo || !c.plate ? '' : 'sec')}</div></div>${one('go')}${instH(c)}${one('inspection')}${one('casco')}${c.demo ? '' : `<div class="row"><div><b>Данък</b><span class="mut">${isDate(c.due?.tax) ? 'до ' + fd(c.due.tax) + ', ' + leftT(c.due.tax) : 'няма дата'}</span></div>${btn('taxSet', isDate(c.due?.tax) ? 'Промени' : 'Добави', c.id, 'sec')}</div>`}${c.vin?.length === 17 ? `<div class="row"><div><b>Справка по VIN</b><span class="mut">преглед и километри от ИААА${c.regKm ? '<br>отчетени ' + kmf(c.regKm) : ''}</span></div>${btn('evin', 'Отвори', c.id, 'sec', 'car|' + c.id)}</div>` : ''}`;
}
// Ръчна винетка: избираш вида и от кога, датата до се смята сама (може и да се пише направо).
const VIGK = { year: ['Годишна', 12], quarter: ['Тримесечна', 3], month: ['Месечна', 1], week: ['Седмична', 0], weekend: ['Уикенд', 0] };
const vigTo = (k, from) => !isDate(from) || !VIGK[k] ? '' : k === 'week' ? addDays(from, 6) : k === 'weekend' ? addDays(from, 2) : addDays(addMonths(from, VIGK[k][1]), -1);
A.vigSet = id => {
  const c = car(id); if (!c) return;
  form('Винетка', [['kind', 'Вид', 'select', { half: 1, opts: { '': 'Избери', ...Object.fromEntries(Object.entries(VIGK).map(([k, v]) => [k, v[0]])) } }], ['from', 'Важи от', 'date', { half: 1 }], ['to', 'Важи до', 'date', { req: 1, half: 1 }], ['cost', 'Цена в евро (за разходите)', 'num', { half: 1 }]],
    { from: today(), to: c.due?.vignette || '' }, async o => {
      if (!isDate(o.to)) { toast('Въведи до кога важи.'); return false; }
      if (isDate(o.from) && o.from > o.to) { toast('„Важи до“ е преди „Важи от“.'); return false; }
      c.due ||= {}; c.due.vignette = o.to; (c.how ||= {}).vignette = 'hand';
      if (o.cost > 0) S.entries.push({ id: uid(), carId: id, type: 'vignette', title: ((VIGK[o.kind] || [])[0] || '') + ' винетка', date: isDate(o.from) && o.from <= today() ? o.from : today(), km: 0, cost: o.cost, period: Math.max(1, (VIGK[o.kind] || [, 12])[1] || 1), place: '', note: '', photos: [] });
      await save(); toast('Винетка до ' + fd(o.to));
    }, `<p class="mut">Избери вида и от кога важи – датата „до“ се попълва сама. Точната дата виждаш в BGToll или на касовата бележка.</p>`);
  const f = $('form', dlg), upd = () => { const t = vigTo(f.elements.kind.value, f.elements.from.value); if (t) f.elements.to.value = t; };
  f.elements.kind.onchange = upd; f.elements.from.onchange = upd;
};
A.vig = async id => {
  toast('Проверявам винетката…');
  try { const r = await syncVignette(id); if (r) toast(r.s === 'ok' ? 'Винетка до ' + fd(r.to) : 'Винетка: ' + VIGT[r.s]); await render(true); } catch { toast('BGToll не отговаря. Опитай по-късно.'); }
};
A.carAdd = () => form('Добави кола', [['plate', 'Регистрационен номер', 'text', { req: 1 }], ['make', 'Марка (избери или напиши)', 'text', { half: 1 }], ['model', 'Модел (избери или напиши)', 'text', { half: 1 }]], {}, async o => {
  const pl = normPlate(o.plate);
  if (!/^[A-Z0-9]{4,10}$/.test(pl)) { toast('Провери номера. Пиши го както е на табелата.'); return false; }
  if (S.cars.some(c => c.plate === pl)) { toast('Тази кола вече е в гаража.'); return false; }
  const c = { id: uid(), name: '', plate: pl, make: o.make || '', model: o.model || '', year: 0, fuel: '', vin: '', km: 0, body: 'sedan', color: '#14181b', due: {}, oil: { everyKm: 10000, everyMonths: 12 } };
  S.cars.push(c); curCar = c.id; await save(); navigator.storage?.persist?.(); location.hash = '#/car/' + c.id;
  syncVignette(c.id).then(r => { toast(r?.s === 'ok' ? 'Намерена винетка до ' + fd(r.to) : 'Винетка: ' + (VIGT[r?.s] || 'няма данни')); if (!dlg.open && location.hash === '#/car/' + c.id) render(true); }).catch(() => toast('Колата е добавена. BGToll не отговори, ще опитам пак.'));
}, '<p class="mut">Само номерът стига. Винетката се взема автоматично, като номерът се изпраща към BGToll. За прегледа и застраховката регистрите искат ти да потвърдиш код за сигурност.</p>');
/* дата от текст или снимка на екрана от официалната справка */
function readReg(k, text) {
  const T = text.replace(/\b(20\d\d)-(\d\d)-(\d\d)\b/g, '$3.$2.$1').replace(/\s+/g, ' '), D = [...T.matchAll(/(\d{1,2})\s?[.\/-]\s?(\d{1,2})\s?[.\/-]\s?(20\d\d)/g)].map(m => ({ i: m.index, e: m.index + m[0].length, s: `${m[3]}-${pad(m[2])}-${pad(m[1])}` })).filter(x => iso(dt(x.s)) === x.s);
  const near = D.filter(x => /(валид\S* до|изтек\S* на|крайна дата|до дата|край|до|преглед|изтича)\s*:?\s*$/i.test(T.slice(Math.max(0, x.i - 30), x.i)));
  const L = (near.length ? near : D).map(x => x.s).filter(s => s < addMonths(today(), 40)).sort();
  // без надпис „до“ не приемаме минала дата: тя може да е дата на справката
  const date = near.length ? L[L.length - 1] : L.filter(s => s > today()).pop();
  const v = (T.toUpperCase().match(/(?:VIN|РАМА)[^A-Z0-9]{0,12}([A-HJ-NPR-Z0-9]{17})\b/) || [])[1] || '';
  return { date: date || '', vin: v };
}
A.reg = async (id, k) => {
  const c = car(id), R = REG[k];
  // В браузъра (iPhone, или Android без приложението) чужд сайт не може да се попълни и прочете отвътре:
  // номерът се копира, а датата се взима от снимка на екрана, която се разчита на телефона.
  const andr = /Android/i.test(navigator.userAgent);
  show(`<h2 style="margin-top:0">${R.name}</h2>${k === 'vignette' ? '' : savedH(c, k)}
  ${andr ? `<div class="note"><b>Има по-лесен начин:</b> в приложението „Жабката“ за Android номерът се попълва сам и датата се записва сама. <a href="svali/" target="_blank" rel="noopener">Свали приложението</a></div>` : ''}
  <p style="text-align:center">${plateH(c.plate)}</p>
  <ol style="padding-left:22px;line-height:1.5"><li>Натисни <b>„Копирай номера и отвори“</b>.</li><li>На сайта натисни <b>задържано в полето за номер</b> и избери <b>„Постави“</b>. ${R.how}</li><li>Когато видиш резултата, <b>направи снимка на екрана</b>${ios ? ' (страничния бутон и бутона за звук едновременно)' : ' (бутона за захранване и намаляване на звука едновременно)'}.</li><li>Върни се тук и натисни <b>„Добави снимката“</b>. Датата се намира сама.</li></ol>
  <div class="acts"><button data-act="regOpen" data-id="${esc(id)}" data-x="${k}">Копирай номера и отвори</button></div>${R.alt ? `<p class="mut">Ако сайтът не работи, провери на <a href="${esc(R.alt)}" target="_blank" rel="noopener noreferrer">официалния сайт на ИААА</a> (там има код от картинка).</p>` : ''}
  <h2 id="regRes">Резултат</h2><div class="acts"><label class="btn" style="position:relative;margin:0">Добави снимката<input type="file" accept="image/*" id="regImg" aria-label="Добави снимката на екрана с резултата" style="position:absolute;inset:0;opacity:0"></label>${btn('regPaste', 'Постави текста', id, 'sec', k)}${btn('regDate', 'Въведи дата', id, 'sec', k)}</div><p class="mut" id="ocr">Справката е от ${R.who}. Снимката се разчита на телефона ти и не се изпраща никъде.</p><div class="acts">${btn('close', 'Затвори')}</div>`);
  $('#regImg').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const say = t => { const o = $('#ocr', dlg); if (o) o.textContent = t; };
    try { const r = readReg(k, await ocr(await shrink(f, 2200), 'reg', say)); if (!dlg.open) return; if (!r.date) return say('Не намерих дата на снимката. Пробвай „Въведи дата“.'); regForm(id, k, r); } catch (x) { say(x.message || 'Разчитането не успя.'); }
  };
};
let regAway = null;
A.regOpen = async (id, k) => { regAway = [id, k]; const w = navigator.clipboard?.writeText(car(id).plate); window.open(REG[k].url, '_blank', 'noopener,noreferrer'); try { await w; toast('Номерът е копиран – постави го на сайта'); } catch { } };
// Връщане от сайта: ако резултатът е копиран, се взима сам; иначе се показва къде да се добави снимката.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !regAway || !dlg.open || !$('#regRes', dlg)) return;
  const [id, k] = regAway, say = t => { const o = $('#ocr', dlg); if (o) o.textContent = t; };
  $('#regRes', dlg).scrollIntoView({ block: 'start', behavior: 'smooth' });
  say('Добави снимката на екрана с резултата – датата ще се намери сама.');
  let t = ''; try { t = await navigator.clipboard.readText(); } catch { }
  const r = t && normPlate(t) !== car(id)?.plate ? readReg(k, t) : {};
  if (r.date && dlg.open) { regAway = null; regForm(id, k, r); }
});
A.regDate = (id, k) => regForm(id, k, { date: car(id).due?.[k] || '', how: 'hand' });
A.regPaste = async (id, k) => {
  let t = ''; try { t = await navigator.clipboard.readText(); } catch { }
  const r = t ? readReg(k, t) : {}; if (r.date) return regForm(id, k, r);
  form('Постави резултата', [['t', 'Текст от справката', 'area', { req: 1 }]], {}, async o => { const q = readReg(k, o.t); if (!q.date) { toast('Не намерих дата в текста.'); return false; } setTimeout(() => regForm(id, k, q)); });
};
function regForm(id, k, r) {
  form(REG[k].name, [['date', 'Валидна до (провери я)', 'date', { req: 1 }], ...(r.vin && !car(id).vin ? [['vin', 'VIN от справката']] : [])], r, async o => {
    const c = car(id); c.due ||= {}; c.due[k] = o.date; (c.chk ||= {})[k] = today(); (c.how ||= {})[k] = r.how || 'reg';
    if (o.vin) { c.vin = normVin(o.vin); c.make ||= vinInfo(c.vin).make; }
    await save(); toast('Записано. Ще ти напомня навреме.');
  });
}
/* ---- инсталиране ---- */
let installEv;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
addEventListener('appinstalled', () => { installEv = null; render(true); });
const installH = () => NATIVE ? (natNotif() ? '' : `<button class="row nav" style="width:100%;text-align:left;font-weight:600" data-act="notif">${ic('warn')}<div>Включи напомнянията</div></button>`) : standalone() ? '' : `<button class="row nav" style="width:100%;text-align:left;font-weight:600" data-act="install">${ic('plus')}<div>Инсталирай на телефона</div></button>`;
A.install = async () => {
  if (installEv) { const e = installEv; installEv = null; await e.prompt(); return; }
  show(`<h2 style="margin-top:0">Инсталирай Жабката</h2>${ios ? '<ol><li>Отвори страницата в Safari.</li><li>Натисни бутона „Споделяне“ (квадрат със стрелка).</li><li>Избери „Към начален екран“ и „Добавяне“.</li></ol><p>На iPhone инсталираното приложение има отделна памет от Safari. Инсталирай го, преди да добавяш коли, или прехвърли данните със „Запази копие“ от екрана КАТ.</p>' : '<ol><li>Отвори страницата в Chrome.</li><li>Натисни ⋮ горе вдясно.</li><li>Избери „Инсталиране“ или „Добавяне към началния екран“.</li></ol>'}<div class="acts">${btn('close', 'Разбрах', '', '')}</div>`);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && db) syncAll(); });

/* ---------- Бързи проверки: преглед, застраховка, винетка, глоби ---------- */
Object.assign(IC, { shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5', fine: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3', road: 'M8 3 4 21M16 3l4 18M12 5v3M12 11v3M12 17v3' });
const FINES = 'https://e-uslugi.mvr.bg/services/obligations';
const DSRC = { bgtoll: 'BGToll', reg: 'официален регистър', doc: 'снимка на документа', hand: 'въведено на ръка', evin: 'справка по VIN' };
const leftT = d => { const n = days(d); return n < 0 ? 'изтекла' : n === 0 ? 'изтича днес' : n === 1 ? 'остава 1 ден' : `остават ${n} дни`; };
// Какво знаем за винетка, застраховка и преглед – показва се направо върху бутоните.
function qInfo(c, k) {
  const to = c.due?.[k], v = k === 'vignette' ? c.vig : null;
  if (!isDate(to)) return v?.s === 'exempt' ? { cls: 'ok', h: '<b class="lt">Освободена</b>' } : v?.s === 'none' ? { cls: 'bad', h: '<b class="lt">Няма валидна</b>' } : { cls: '', h: 'Няма данни<br>натисни за проверка' };
  const n = days(to), src = k === 'vignette' && v?.s === 'ok' && v.to === to ? 'BGToll' : c.demo ? 'пример' : c.how?.[k] ? DSRC[c.how[k]] : '';
  const from = k === 'vignette' && v?.to === to && isDate(v.from) ? 'от ' + fd(v.from) + ' ' : '';
  const nx = k === 'go' ? (c.inst?.go || []).filter(x => !x.paid).sort((a, b) => a.d < b.d ? -1 : 1)[0] : null, iw = nx && days(nx.d) <= 7;
  return { cls: n < 0 ? 'bad' : n <= 30 || iw ? 'warn' : 'ok', h: `${from}до ${fd(to)}<br><b class="lt">${leftT(to)}</b>${nx ? '<br>вноска ' + fd(nx.d) : k === 'go' && Array.isArray(c.inst?.go) ? '<br>цяла' : ''}${src ? '<br>' + src : ''}` };
}
function quickH(c) {
  const t = (act, icn, label, i) => `<button class="tile" data-act="${act}" data-id="${esc(c.id)}">${ic(icn)}<span>${label}<small class="qs ${i.cls}">${i.h}</small></span></button>`;
  return `<h2>Провери онлайн</h2><div class="tiles q4">${t('qIns', 'ok', 'Преглед', qInfo(c, 'inspection'))}${t('qGo', 'shield', 'Застраховка', qInfo(c, 'go'))}${t('qVig', 'road', 'Винетка', qInfo(c, 'vignette'))}${t('fines', 'fine', 'Глоби', { cls: '', h: 'портал на МВР' })}</div>`;
}
// Записаните данни най-горе в прозореца за справка.
const savedH = (c, k) => { const i = qInfo(c, k), s = k === 'go' ? instSum(c) : ''; return `<div class="card qs ${i.cls}" style="margin-bottom:12px"><b>Записано в приложението</b><br>${i.h}${c.chk?.[k] ? '<br>записано на ' + fd(c.chk[k]) : ''}${s ? '<br>' + s : ''}${k === 'go' && isDate(c.due?.go) ? `<div class="acts" style="margin:8px 0 0">${btn('inst', 'Вноски', c.id, 'sec', 'go')}</div>` : ''}</div>`; };
const needPlate = id => { const c = car(id); if (c?.plate) return c; toast('Първо добави регистрационния номер.'); A.carEdit(id); return null; };
// Преглед: валидност + пунктове наблизо (като картата за гумаджии)
A.qIns = id => { location.hash = '#/gtp/' + id; };
A.qInsReg = id => needPlate(id) && A.reg(id, 'inspection');
let gtpLoc = false;
V.gtp = id => {
  const c = car(id); if (!c) return V.none();
  mapKind = 'gtp';
  if (!mapPos && !gtpLoc) { gtpLoc = true; setTimeout(() => locate().then(p => { mapPos = p; if (location.hash.startsWith('#/gtp/') && !dlg.open) render(); }).catch(() => { })); }
  return `<h1>Технически преглед</h1><p style="text-align:center">${plateH(c.plate)}</p>${savedH(c, 'inspection')}
  <div class="acts">${btn('qInsReg', 'Провери валидността в ИААА', id)}${btn('doc', 'Снимай талона', id, 'sec', 'inspection')}</div>
  <h2>Пунктове за преглед наблизо</h2>${mapH(0)}`;
};
A.qGo = id => needPlate(id) && A.reg(id, 'go');
// Винетка: проверява веднага в BGToll, показва резултата и дава бутон към официалната страница.
A.qVig = async id => {
  const c = needPlate(id); if (!c) return;
  show(`<h2 style="margin-top:0">Винетка</h2><p style="text-align:center">${plateH(c.plate)}</p><div class="card" id="vigRes" role="status">Проверявам в BGToll…</div>
  <div class="acts"><button data-act="vigOpen" data-id="${esc(id)}">Отвори в BGToll</button>${btn('vigSet', 'Промени датата', id)}${btn('close', 'Затвори')}</div>
  <p class="mut">Проверката е в официалната система BGToll. При „Отвори в BGToll“ номерът се копира – постави го, ако не е попълнен.</p>`);
  let h;
  try {
    const r = c.demo ? await vignette(c.plate) : await syncVignette(id);
    h = !r ? 'Номерът се смени по време на проверката. Опитай пак.'
      : r.s === 'ok' ? `<b style="color:var(--green)">Има валидна винетка</b><br>${r.from ? 'от ' + fd(r.from) + ' ' : ''}до <b>${fd(r.to)}</b>${c.demo ? '' : `<br><span class="mut">${car(id)?.due?.vignette === r.to ? 'Датата е записана.' : 'В приложението остава твоята по-късна дата ' + fd(car(id)?.due?.vignette) + ' Смени я от „Промени датата“, ако е грешна.'}</span>`}`
      : r.s === 'exempt' ? 'Колата е освободена от винетка.'
      : r.s === 'inactive' ? `<b style="color:var(--amber)">Винетката е неактивна</b>${r.to ? '<br>до ' + fd(r.to) : ''}`
      : '<b style="color:var(--red)">Няма валидна винетка за този номер.</b><br>Ако току-що си купил, провери пак след малко.';
    if (!c.demo) render(true);
  } catch { h = 'BGToll не отговаря в момента. Натисни „Отвори в BGToll“.'; }
  const box = dlg.open && $('#vigRes', dlg); if (box) box.innerHTML = h;
};
A.vigOpen = async id => { const w = navigator.clipboard?.writeText(car(id).plate); window.open(REG.vignette.url, '_blank', 'noopener,noreferrer'); try { await w; } catch { } };
A.fines = id => {
  const c = needPlate(id); if (!c) return;
  show(`<h2 style="margin-top:0">Глоби</h2><p>Проверката е в портала на МВР. Освен номера там се иска и твоето <b>ЕГН</b> – въвеждаш го само на сайта на МВР, приложението не го пази.</p>
  <ol style="padding-left:22px"><li>Избери „Физическо лице“ и въведи ЕГН.</li><li>При „Допълнителни данни“ избери „Регистрационен номер на МПС“ и постави номера.</li><li>Натисни „Провери“.</li></ol>
  <p style="text-align:center">${plateH(c.plate)}</p><div class="acts"><button data-act="finesOpen" data-id="${esc(id)}">Копирай номера и отвори МВР</button>${btn('close', 'Затвори')}</div>
  <p class="mut">Ако имаш фиш или постановление, можеш да го провериш и платиш там по номера му.</p>`);
};
A.finesOpen = async id => { const w = navigator.clipboard?.writeText(car(id).plate); window.open(FINES, '_blank', 'noopener,noreferrer'); try { await w; } catch { } };
A.taxSet = id => { const c = car(id); form('Данък', [['tax', 'Срок за плащане', 'date', { req: 1 }]], { tax: c.due?.tax || '' }, async o => { if (!isDate(o.tax)) { toast('Въведи дата.'); return false; } (c.due ||= {}).tax = o.tax; await save(); toast('Записано. Ще ти напомня навреме.'); }); };
/* „Моите гуми“: препоръчаните от производителя размери се избират с едно натискане, може и на ръка. */
A.tyreSet = id => {
  const c = car(id), W = wheelInfo(c), uq = a => a.filter((x, i) => x && a.indexOf(x) === i);
  const T = uq([...W.flatMap(v => v.t), ...(tyreInfo(c) || []).flatMap(v => v.t)]), R = uq(W.flatMap(v => v.w));
  const chips = (n, L) => L.length ? `<div class="acts" style="margin:4px 0 12px">${L.map(x => `<button type="button" class="sec" data-pick="${n}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '';
  form('Моите гуми', [['size', 'Размер на гумите', 'text'], ['rim', 'Джанти', 'text']], c.tyre || {}, async o => { c.tyre = o.size || o.rim ? { size: o.size.toUpperCase().replace(/\s*Z?R\s*/, ' R'), rim: o.rim } : undefined; await save(); },
    T.length || R.length ? `<p style="margin:0 0 6px"><b>Препоръчани от производителя</b>${c.year ? '' : ' (въведи годината за по-точни)'}</p>${T.length ? '<p class="mut" style="margin:0">Гуми – натисни, за да избереш:</p>' + chips('size', T) : ''}${R.length ? '<p class="mut" style="margin:0">Джанти:</p>' + chips('rim', R) : ''}` : `<p class="mut">Нямам препоръчани размери за тази кола. Размерът е на стикера на рамката на шофьорската врата или на гумата.</p>`);
  const f = $('form', dlg); f.elements.size.placeholder = T[0] || '205/55 R16'; f.elements.rim.placeholder = R[0] || '7Jx16 ET45';
  f.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { f.elements[b.dataset.pick].value = b.dataset.v; });
};
A.evGo = () => { mapKind = 'ev'; location.hash = '#/map'; render(); };
/* Масло в скоростната кутия: вид кутия, кога е сменено, след колко км да напомня, литри и масло. */
A.gearSet = id => {
  const c = car(id), g = c.gear || {}, t0 = g.t || (c.gearT || 'manual');
  form('Масло в скоростната кутия', [['t', 'Вид кутия', 'select', { opts: GBOX }], ['km', 'Сменено при (км)', 'num', { req: 1, half: 1 }], ['date', 'Сменено на дата', 'date', { half: 1, max: today() }], ['every', 'Напомни ми след', 'select', { half: 1, opts: { 20000: '20 000 км', 40000: '40 000 км', 60000: '60 000 км' } }], ['l', 'Колко литра', 'num', { half: 1 }], ['oil', 'Какво масло е сложено', 'text']],
    { t: t0, km: g.km || '', date: g.date || today(), every: String(g.every || (t0 === 'manual' ? 60000 : 40000)), l: g.l || '', oil: g.oil || '' }, async v => {
      if (!(v.km > 0 && v.km < 2e6)) { toast('Въведи километрите при смяната.'); return false; }
      if (v.date && (!isDate(v.date) || v.date > today())) { toast('Провери датата на смяната.'); return false; }
      const km = Math.round(v.km), per = +v.every || 40000;
      c.gear = { t: v.t, km, date: v.date, every: per, l: v.l > 0 && v.l < 30 ? v.l : 0, oil: v.oil };
      if (km >= (c.km || 0)) { c.km = km; if (v.date) c.kmDate = v.date; }
      await save(); toast('Записано. Следваща смяна на маслото на кутията при ' + kmf(km + per) + '.');
    }, '<div id="gearNext"></div><div id="gearRec"></div>');
  const f = $('form', dlg), calc = () => {
    const t = f.elements.t.value, r = gearRec(c, t), km = Math.round(num(f.elements.km.value));
    $('#gearRec', dlg).innerHTML = gearRecH(c, t); f.elements.oil.placeholder = r.s; f.elements.l.placeholder = r.l.split(' ')[0];
    $('#gearNext', dlg).innerHTML = km > 0 ? `<div class="note green" style="margin-top:0"><b>Следваща смяна</b><br>при ${kmf(km + +f.elements.every.value)}</div>` : '';
  };
  f.addEventListener('input', calc); f.addEventListener('change', calc); calc();
};
/* Синя зона най-горе на колата, със синя икона P. */
const zoneTop = () => `<a class="tile zonetop" href="#/zone">${ic('park')}<span>Синя зона<small class="qs">плати паркинг с SMS</small></span></a>`;
