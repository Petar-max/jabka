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
function checksOldH(c) {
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
/* Моите данни: имейлът (и телефонът) се питат при първата кола и се ползват в запитванията до застрахователите. */
const EMRE = /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i;
const ME_F = [['email', 'Твоят имейл (за оферти от застрахователи)', 'email', { req: 1, half: 1 }], ['phone', 'Телефон (по избор)', 'tel', { half: 1 }]];
const meSave = o => { const e = (o.email || '').trim().toLowerCase(); if (!EMRE.test(e)) { toast('Провери имейла.'); return false; } S.settings.email = e; S.settings.phone = (o.phone || '').trim(); return true; };
A.me = () => form('Моите данни', [['name', 'Име (по избор)', 'text'], ...ME_F], { name: S.settings.name || '', email: S.settings.email || '', phone: S.settings.phone || '' }, async o => { if (!meSave(o)) return false; S.settings.name = o.name; await save(); toast('Запазено.'); }, '<p class="mut">Пазят се само на това устройство. Слагат се автоматично в запитванията за каско и гражданска, за да ти отговорят застрахователите.</p>');
const meH = () => `<h2>Моите данни</h2><div class="row"><div><b>${esc(S.settings.email || 'Няма имейл')}</b><span class="mut">${esc([S.settings.name, S.settings.phone].filter(Boolean).join(', ') || 'Офертите от застрахователи идват на този имейл')}</span></div>${btn('me', S.settings.email ? 'Промени' : 'Добави')}</div>`;
const gmailU = (to, subj, body) => `https://mail.google.com/mail/?view=cm&fs=1&${to.length > 1 ? 'bcc' : 'to'}=${encodeURIComponent(to.join(','))}&su=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
const isGmail = () => /@(gmail|googlemail)\.com$/i.test(S.settings.email || '');
A.carAdd = () => form('Добави кола', [['plate', 'Регистрационен номер', 'text', { req: 1 }], ['make', 'Марка (избери или напиши)', 'text', { half: 1 }], ['model', 'Модел (избери или напиши)', 'text', { half: 1 }], ...(S.settings.email ? [] : ME_F)], {}, async o => {
  const pl = normPlate(o.plate);
  if (!/^[A-Z0-9]{4,10}$/.test(pl)) { toast('Провери номера. Пиши го както е на табелата.'); return false; }
  if (S.cars.some(c => c.plate === pl)) { toast('Тази кола вече е в гаража.'); return false; }
  if (!S.settings.email && !meSave(o)) return false;
  const c = { id: uid(), name: '', plate: pl, make: o.make || '', model: o.model || '', year: 0, fuel: '', vin: '', km: 0, body: 'sedan', color: '#14181b', due: {}, oil: { everyKm: 10000, everyMonths: 12 } };
  S.cars.push(c); curCar = c.id; await save(); navigator.storage?.persist?.(); location.hash = '#/car/' + c.id;
  syncVignette(c.id).then(r => { toast(r?.s === 'ok' ? 'Намерена винетка до ' + fd(r.to) : 'Винетка: ' + (VIGT[r?.s] || 'няма данни')); if (!dlg.open && location.hash === '#/car/' + c.id) render(true); }).catch(() => toast('Колата е добавена. BGToll не отговори, ще опитам пак.'));
}, `<p class="mut">${S.settings.email ? 'Само номерът стига.' : 'Стигат номерът и имейлът – на имейла ще идват офертите от застрахователи.'} Винетката се взема автоматично, като номерът се изпраща към BGToll. За прегледа и застраховката регистрите искат ти да потвърдиш код за сигурност.</p>`);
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
const savedH = (c, k) => { const i = qInfo(c, k), s = k === 'go' ? instSum(c) : ''; return `<div class="card qs ${i.cls}" style="margin-bottom:12px"><b>Записано в приложението</b><br>${i.h}${c.chk?.[k] ? '<br>записано на ' + fd(c.chk[k]) : ''}${s ? '<br>' + s : ''}${k === 'go' ? `<div class="acts" style="margin:8px 0 0">${btn('doc', isDate(c.due?.go) ? 'Обнови от полицата' : 'Снимай полицата', c.id, 'sec', 'go')}${isDate(c.due?.go) ? btn('inst', 'Вноски', c.id, 'sec', 'go') : ''}</div>` : ''}</div>`; };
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
/* ---- Намери и купи: само Каско и Данък, плюс покупка на застраховка и винетка ---- */
function checksH(c) {
  const casco = `<div class="row"><div><b>Вземи оферта каско</b><span class="mut">${isDate(c.due?.casco) ? 'до ' + fd(c.due.casco) + ', ' + leftT(c.due.casco) : 'няма дата'}</span></div><div class="acts" style="margin:0">${btn('casco', 'Оферта', c.id, '')}</div></div>`;
  const t = c.taxCalc, tax = `<div class="row"><div><b>Данък</b><span class="mut">${isDate(c.due?.tax) ? 'плащане до ' + fd(c.due.tax) + ', ' + leftT(c.due.tax) : 'няма дата'}${t ? `<br>изчислен: <b>${eur(t.sum)}</b> на година, ${eur(t.sum * 0.95)} при плащане до 30 април` : ''}</span></div><div class="acts" style="margin:0">${t && t.sum > 0 ? btn('taxPay', 'Плати', c.id) : ''}${btn('taxCalc', t ? 'Преизчисли' : 'Изчисли', c.id, t ? 'sec' : '')}${btn('taxSet', isDate(c.due?.tax) ? 'Срок' : 'Добави срок', c.id, 'sec')}</div></div>`;
  return `<h2>Намери и купи</h2><div class="tiles buy2"><button class="tile" data-act="buyVig" data-id="${esc(c.id)}">${ic('road')}<span>Купи винетка<small>официално от BGToll</small></span></button><button class="tile" data-act="buyIns" data-id="${esc(c.id)}">${ic('shield')}<span>Купи застраховка<small>Гражданска отговорност</small></span></button><button class="tile" data-act="buyTyres" data-id="${esc(c.id)}">${ic('tyre')}<span>Купи гуми<small>${esc(c.tyre?.size || 'по твоя размер')}</small></span></button><button class="tile" data-act="buyBatt" data-id="${esc(c.id)}">${ic('bolt')}<span>Купи акумулатор<small>${battRec(c) ? battRec(c).ah + ' Ah препоръчан' : 'по избор'}</small></span></button></div>${casco}${tax}`;
}
/* Данък МПС = kW × ставка на общината × коефициент за възраст × екологичен коефициент. Електромобилите са освободени.
   Ставки 2026 г. в евро по общински наредби (София, Пловдив, Варна, Бургас, Русе, Стара Загора). */
const TAXB = [55, 74, 110, 150, 245], TAXC = {
  'София': [[0.17, 0.28, 0.62, 0.73, 0.94, 1.24], [1.4, 1.1, 1, 0.6, 0.4]],
  'Пловдив': [[0.28, 0.39, 0.83, 0.97, 0.97, 1.07], [1.1, 1, 0.9, 0.75, 0.55]],
  'Варна': [[0.49, 0.65, 0.8, 0.9, 0.97, 1.07], [1.1, 1, 0.8, 0.6, 0.4]],
  'Бургас': [[0.17, 0.28, 0.84, 0.94, 1.23, 1.61], [1.2, 1.1, 0.9, 0.6, 0.4]],
  'Русе': [[0.2, 0.33, 0.64, 0.74, 0.87, 1.12], [1.32, 1.1, 0.88, 0.63, 0.42]],
  'Стара Загора': [[0.26, 0.36, 0.77, 0.87, 0.9, 1.1], [1.1, 1, 0.9, 0.7, 0.5]]
};
const EUROS = { 0: 'Без, Евро 1 или Евро 2', 3: 'Евро 3', 4: 'Евро 4', 5: 'Евро 5', 6: 'Евро 6 / EEV' };
const ageK = y => { const a = new Date().getFullYear() - y + 1; return a <= 5 ? 2.3 : a <= 10 ? 1.5 : a <= 15 ? 1.3 : a <= 20 ? 1 : 1.1; };
function taxCalc(o) {
  if (/Електр/.test(o.fuel || '')) return { sum: 0, ev: 1 };
  const kw = +o.kw, T = TAXC[o.city] || [o.rates, o.eco]; if (!(kw > 0) || !o.year || !T[0]) return null;
  const b = TAXB.findIndex(x => kw <= x), rate = T[0][b < 0 ? 5 : b], e = T[1][{ 0: 0, 3: 1, 4: 2, 5: 3, 6: 4 }[o.euro] ?? 0], k = ageK(+o.year);
  return { sum: Math.round(kw * rate * k * e * 100) / 100, rate, k, e };
}
A.taxCalc = id => {
  const c = car(id), city = TAXC[c.taxCalc?.city] ? c.taxCalc.city : TAXC[S.settings.city] ? S.settings.city : 'София';
  form('Изчисли данъка', [['city', 'Община', 'select', { half: 1, opts: Object.fromEntries(Object.keys(TAXC).map(k => [k, k])) }], ['year', 'Година на производство', 'num', { half: 1 }], ['kw', 'Мощност', 'num', { half: 1 }], ['unit', 'в', 'select', { half: 1, opts: { kw: 'kW (киловата)', hp: 'к.с. (конски сили)' } }], ['euro', 'Екологична категория', 'select', { opts: EUROS }]],
    { city, year: c.year || '', kw: c.kw || '', unit: 'kw', euro: String(c.euro ?? (c.year >= 2015 ? 6 : c.year >= 2011 ? 5 : c.year >= 2006 ? 4 : c.year >= 2001 ? 3 : 0)) }, async v => {
      const kw = v.unit === 'hp' ? Math.round(v.kw * 0.7355 * 10) / 10 : v.kw, r = taxCalc({ ...v, kw, fuel: c.fuel });
      if (!r) { toast('Попълни мощност и година.'); return false; }
      c.kw = kw; c.euro = +v.euro; if (!c.year && v.year) c.year = +v.year;
      c.taxCalc = { sum: r.sum, city: v.city, t: today() };
      if (!isDate(c.due?.tax) || c.due.tax < today()) { const y = new Date().getFullYear(), d = `${y}-04-30` >= today() ? `${y}-04-30` : `${y + 1}-04-30`; (c.due ||= {}).tax = d; }
      await save(); toast(r.ev ? 'Електромобилите не плащат данък.' : 'Данък: ' + eur(r.sum) + ' на година');
    }, `<div id="taxRes"></div><p class="mut">Данъкът = kW × ставка на общината × коефициент за възраст × екологичен коефициент. Ставките са по наредбите на общините за 2026 г. Мощността (P, kW) е в талона, поле P.2. При плащане на цялата сума до 30 април има 5% отстъпка; иначе на две вноски до 30 юни и до 31 октомври. Точната сума е в данъчната служба на общината.</p>`);
  const f = $('form', dlg), calc = () => { const v = Object.fromEntries(['city', 'year', 'kw', 'unit', 'euro'].map(k => [k, f.elements[k].value])); const kw = num(v.kw) * (v.unit === 'hp' ? 0.7355 : 1), r = taxCalc({ ...v, kw, fuel: c.fuel }); $('#taxRes', dlg).innerHTML = r ? `<div class="note green" style="margin-top:0">${r.ev ? '<b>Електромобил – без данък</b>' : `<b style="font-size:22px">${eur(r.sum)}</b> на година<br>${eur(r.sum * 0.95)} при плащане до 30 април<br><span class="mut">${String(Math.round(kw * 10) / 10).replace(".", ",")} kW × ${String(r.rate).replace('.', ',')} € × ${String(r.k).replace('.', ',')} (възраст) × ${String(r.e).replace('.', ',')} (еко)</span>`}</div>` : ''; };
  f.addEventListener('input', calc); f.addEventListener('change', calc); calc();
};
/* Купи застраховка: онлайн от застрахователите (сайтовете им), без посредник. */
const INSURERS = [['Булстрад', 'https://www.bulstrad.bg/'], ['ДЗИ', 'https://www.dzi.bg/'], ['Алианц', 'https://www.allianz.bg/'], ['Дженерали', 'https://www.generali.bg/'], ['Армеец', 'https://www.armeec.bg/'], ['Лев Инс', 'https://www.lev-ins.com/bg'], ['Евроинс', 'https://www.euroins.bg/'], ['Бул Инс', 'https://www.bulins.com/'], ['ОЗК', 'https://www.ozk.bg/'], ['Уника', 'https://www.uniqa.bg/']];
A.buyIns = id => { const c = car(id); navigator.clipboard?.writeText(c.plate || '').catch(() => { });
  show(`<h2 style="margin-top:0">Купи „Гражданска отговорност“</h2><p>Избери застраховател – отваря се неговият сайт, където сключваш полицата онлайн. ${c.plate ? 'Номерът ' + plateH(c.plate) + ' е копиран.' : ''}</p><div class="acts">${btn('goAsk', 'Поискай оферта от всички', c.id, '')}</div><p class="mut" style="margin-top:0">Едно запитване до всички застрахователи – отговарят ти на телефона или имейла. Или избери сам:</p><div class="ins">${INSURERS.map(([n, u]) => `<a class="btn sec" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join('')}</div><p class="mut">Цената зависи от колата, възрастта ти и града – сравни 2–3 оферти. За плащането ще ти трябват талонът и данните ти. След това снимай полицата в „Застраховка“ и приложението ще ти напомня за вноските.</p><div class="acts">${btn('close', 'Затвори')}</div>`); };
A.buyVig = id => { const c = car(id); navigator.clipboard?.writeText(c.plate || '').catch(() => { });
  show(`<h2 style="margin-top:0">Купи винетка</h2><p>Купувай само от официалния оператор BGToll – така няма надценка.</p><div class="acts">${ext(['Купи онлайн в BGToll', 'https://web.bgtoll.bg/'], '')}${ext(['Приложение BG TOLL', 'https://www.bgtoll.bg/'])}</div><p class="mut">${c.plate ? 'Номерът е копиран – постави го на сайта. ' : ''}Може и на каса: бензиностанции и пунктовете на BGToll. Има еднодневна, уикенд, седмична, месечна, тримесечна и годишна винетка. След покупката натисни „Винетка“ в „Провери онлайн“ – датата се взима сама.</p><div class="acts">${btn('close', 'Затвори')}</div>`); };
/* Плащане на данъка: само през официални места. ЕГН се въвежда там, приложението не го пази. */
A.taxPay = id => {
  const c = car(id), t = c.taxCalc || {}, y = new Date().getFullYear(), disc = today() <= `${y}-04-30`;
  show(`<h2 style="margin-top:0">Плати данъка</h2>${t.sum ? `<div class="note green" style="margin-top:0"><b style="font-size:22px">${eur(disc ? t.sum * 0.95 : t.sum)}</b>${disc ? ` с 5% отстъпка до 30 април (без отстъпка ${eur(t.sum)})` : ' за годината'}<br><span class="mut">Изчислено за община ${esc(t.city || '')}. Точната сума виждаш при плащането.</span></div>` : ''}
  <div class="ins">${ext(['egov.bg – провери и плати', 'https://egov.bg/'], '')}${ext(['ePay.bg', 'https://www.epay.bg/'])}${ext(['Сайта на общината', { 'София': 'https://www.sofia.bg/', 'Пловдив': 'https://www.plovdiv.bg/', 'Варна': 'https://www.varna.bg/' }[t.city] || 'https://egov.bg/'])}${ext(['EasyPay – в брой', 'https://www.easypay.bg/site/'])}</div>
  <p class="mut">Най-лесно е през <b>egov.bg</b> → „Проверка на задължения“ (влизаш с електронен подпис, Evrotrust или B-Trust): виждаш точната сума за колата и плащаш с карта. Може и от онлайн банкирането си (Плащания → Местни данъци), в EasyPay или на касата на общината. ЕГН въвеждаш само на официалния сайт – приложението не го пази.</p>
  <div class="acts">${btn('taxPaid', 'Платих го', id)}${btn('close', 'Затвори', '', 'sec')}</div>`);
};
A.taxPaid = id => {
  const c = car(id), t = c.taxCalc || {}, y = new Date().getFullYear(), disc = today() <= `${y}-04-30`;
  form('Платих данъка', [['cost', 'Платена сума, €', 'num', { half: 1 }], ['date', 'Дата', 'date', { half: 1, max: today() }]], { cost: t.sum ? Math.round((disc ? t.sum * 0.95 : t.sum) * 100) / 100 : '', date: today() }, async o => {
    if (!isDate(o.date)) { toast('Въведи датата.'); return false; }
    if (o.cost > 0) S.entries.push({ id: uid(), carId: id, date: o.date, km: 0, type: 'tax', title: 'Данък МПС ' + o.date.slice(0, 4), place: t.city || '', cost: o.cost, period: 12, note: '', photos: [] });
    (c.due ||= {}).tax = `${+o.date.slice(0, 4) + 1}-04-30`;
    await save(); toast('Записано. Следващото напомняне е за 30 април ' + (+o.date.slice(0, 4) + 1) + ' г.');
  }, '<p class="mut">Плащането се записва в историята, а срокът се мести за догодина.</p>');
};
/* ---- Купи гуми и акумулатор: размерът е твоят или по избор; търсене по цена и магазини наблизо ---- */
const shopQ = q => [['eMAG', `https://www.emag.bg/search/${encodeURIComponent(q)}`], ['Pazaruvaj – най-ниски цени', `https://www.pazaruvaj.com/CategorySearch.php?st=${encodeURIComponent(q)}`], ['Google Пазаруване', `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`]];
async function nearShops(el, kind, q) {
  el.innerHTML = '<p class="mut">Търся най-близките…</p>';
  try {
    const P = pos(), L = kind ? (await places(kind, P)).slice(0, 5) : [];
    el.innerHTML = `<p class="mut" style="margin:0 0 6px">${mapPos ? 'Около теб' : 'Около ' + esc(nearCity(P))}${mapPos ? '' : ` · ${btn('shopLocate', 'Близо до мен', '', 'sec')}`}</p>${L.map(x => `<div class="row"><div><b>${esc(x.name)}</b><span class="mut">${x.km.toFixed(1).replace('.', ',')} км${esc([x.addr, x.hours].filter(Boolean).map(t => ', ' + t).join(''))}</span></div>${tel(x.phone) ? `<a class="btn" href="tel:${tel(x.phone)}">Обади се</a>` : ''}${ext(['Маршрут', gdir(x.la, x.lo)])}</div>`).join('')}<div class="acts">${ext(['Всички магазини на картата', gmap(q, P)], '')}</div><p class="mut">Наличността и цената провери по телефона – обади се, преди да тръгнеш.</p>`;
  } catch (e) { el.innerHTML = `<p class="note">${esc(e.message)}</p>`; }
}
A.shopLocate = async () => { try { mapPos = await locate(); const n = $('#near', dlg); if (n) nearShops(n, n.dataset.kind, n.dataset.q); } catch (e) { toast(e.message); } };
A.buyTyres = id => {
  const c = car(id), W = wheelInfo(c), uq = a => a.filter((x, i) => x && a.indexOf(x) === i);
  const T = uq([c.tyre?.size, ...W.flatMap(v => v.t), ...(tyreInfo(c) || []).flatMap(v => v.t)]);
  form('Купи гуми', [['size', 'Размер', 'text', { req: 1, half: 1 }], ['season', 'Сезон', 'select', { half: 1, opts: { 'летни': 'Летни', 'зимни': 'Зимни', 'всесезонни': 'Всесезонни' } }]], { size: T[0] || '', season: [10, 11, 0, 1, 2].includes(new Date().getMonth()) ? 'зимни' : 'летни' }, async () => false,
    `${T.length ? `<p class="mut" style="margin:0">${c.tyre?.size ? 'Твоят размер и препоръчаните' : 'Препоръчани за колата'} – натисни, за да избереш:</p><div class="tchips" style="margin:6px 0 10px">${T.slice(0, 6).map(x => `<button type="button" class="tchip" data-sz="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '<p class="mut">Размерът е на гумата или на стикера на шофьорската врата, например 205/55 R16.</p>'}<h3 style="margin:8px 0">По цена</h3><div class="ins" id="buyBy"></div><h3 style="margin:8px 0">Гумаджии наблизо</h3><div id="near" data-kind="tyres"></div>`);
  const f = $('form', dlg); $('.acts button', f).remove();
  const upd = () => { const s = f.elements.size.value.trim().toUpperCase().replace(/\s*Z?R\s*/, ' R'), q = `${s} ${f.elements.season.value} гуми`; $('#buyBy', dlg).innerHTML = s ? shopQ(q).map(x => ext(x)).join('') : ''; const n = $('#near', dlg); n.dataset.q = `гуми ${s}`; if (!n.dataset.done) { n.dataset.done = 1; nearShops(n, 'tyres', n.dataset.q); } };
  f.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => { f.elements.size.value = b.dataset.sz; upd(); });
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
};
/* Акумулатор: обичайният за класа на колата, горивото и годината; при Старт-Стоп EFB или AGM. */
const BATCLS = { s: 'Polo,Fabia,Ibiza,Corsa,Fiesta,Clio,206,207,208,C3,Yaris,i10,i20,Picanto,Rio,Panda,500,Punto,Swift,Micra,Logan,Sandero,Jazz,Up,Citigo,Aygo,Twingo,Clubman,Cooper,One,Adam,Agila,Ka,Spark,Matiz,Aveo,Kalos,107,108,C1,ForTwo,ForFour,Mii,Spring,Celerio,Alto,Ignis,Space Star,Colt,2', c: 'Golf,Octavia,Leon,A3,Astra,Focus,Megane,307,308,C4,Corolla,Auris,i30,Ceed,Civic,3,1 серия,A,B,Qashqai,Juke,Captur,Duster,Jetta,Scala,Rapid,Kamiq,Arona,T-Roc,T-Cross,Q2,Q3,Kuga,C-HR,ASX,Vitara,Stonic,Kona,Niro,XCeed,CLA,GLA,2 серия,X1,X2,Mokka,Crossland,2008,C3 Aircross,Jogger,Puma,Tipo,Bravo,Stilo,Golf Plus,Touran,Caddy,Berlingo,Partner,Kangoo,Doblo', l: 'Passat,Superb,A4,A5,A6,3 серия,4 серия,5 серия,C,E,Mondeo,Insignia,Avensis,6,Kodiaq,Karoq,Tiguan,Sportage,Tucson,RAV4,X3,X4,Q5,XC60,CR-V,CX-5,Outlander,X-Trail,Laguna,Talisman,Espace,508,407,3008,5008,C5,Arteon,CC,Sharan,Alhambra,Galaxy,S-Max,Santa Fe,Sorento,Forester,Outback,V60,S60,V70,XC40,GLC,GLK,Vectra,Signum,Zafira,Kadjar,Koleos', x: 'Touareg,Q7,Q8,X5,X6,X7,GLE,ML,GL,GLS,XC90,Land Cruiser,Transporter,Multivan,Vito,Viano,Sprinter,Transit,Crafter,Master,Ducato,Jumper,Boxer,Hilux,L200,Navara,Ranger,Amarok,Range Rover,Discovery,Defender,Cayenne,S,7 серия,A8,G,Grand Cherokee,Pajero' };
function battRec(c) {
  if (/Електр/.test(c.fuel || '')) return null;
  const m = nk(c.model), best = Object.keys(BATCLS).flatMap(k => BATCLS[k].split(',').map(x => [k, nk(x)])).filter(([, x]) => x && (m === x || (m.startsWith(x) && x.length > 1))).sort((a, b) => b[1].length - a[1].length)[0], cls = best ? best[0] : 'c', dz = /Дизел/.test(c.fuel || ''), y = +c.year || 0;
  const A = { s: [dz ? 60 : 44, dz ? 540 : 420], c: [dz ? 74 : 60, dz ? 680 : 540], l: [dz ? 80 : 74, dz ? 760 : 680], x: [95, 850] }[cls];
  const prem = ['BMW', 'Mercedes-Benz', 'Audi', 'Volvo', 'Land Rover', 'Jaguar', 'Porsche', 'Mini'].includes(carMake(c.make)), ss = y >= 2012 || /Хибрид/.test(c.fuel || '');
  const asia = ['Toyota', 'Lexus', 'Honda', 'Hyundai', 'Kia', 'Mazda', 'Nissan', 'Mitsubishi', 'Suzuki', 'Subaru'].includes(carMake(c.make));
  return { ah: A[0], en: A[1], t: ss ? (prem || cls === 'x' ? 'AGM' : 'EFB') : 'стандартен', asia };
}
A.buyBatt = id => {
  const c = car(id), r = battRec(c) || { ah: 60, en: 540, t: 'стандартен' };
  form('Купи акумулатор', [['ah', 'Капацитет', 'select', { half: 1, opts: Object.fromEntries([44, 52, 60, 64, 70, 74, 80, 90, 95, 100].map(x => [x, x + ' Ah'])) }], ['t', 'Вид', 'select', { half: 1, opts: { 'стандартен': 'Стандартен', 'EFB': 'EFB (Старт-Стоп)', 'AGM': 'AGM (Старт-Стоп)' } }]], { ah: String(r.ah), t: r.t }, async () => false,
    `${battRec(c) ? `<div class="note green" style="margin-top:0"><b>Препоръчан: ${r.ah} Ah, ${r.en} A${r.t !== 'стандартен' ? ', ' + r.t : ''}</b><br><span class="mut">Обичайно за ${esc([c.make, c.model].filter(Boolean).join(' ') || 'колата')}${c.year ? ' ' + c.year : ''}${c.fuel ? ', ' + esc(c.fuel.toLowerCase()) : ''}. ${r.t === 'стандартен' ? '' : 'Колата вероятно е със Старт-Стоп – не слагай обикновен акумулатор. '}${r.asia ? 'При японски и корейски коли полюсите често са тънки (JIS) – провери. ' : 'Обикновено плюсът е вдясно. '}Сравни с етикета на стария акумулатор: Ah, A (EN) и размер, или провери в каталога на производителя:</span><div class="acts" style="margin:8px 0 0">${ext(['Каталог VARTA – по кола', 'https://www.varta-automotive.com/bg-bg/battery-finder'])}${ext(['Banner', 'https://www.bannerbatterien.com/bg/Home'])}</div></div>` : ''}<h3 style="margin:8px 0">По цена</h3><div class="ins" id="buyBy"></div><h3 style="margin:8px 0">Магазини наблизо</h3><div id="near"></div>`);
  const f = $('form', dlg); $('.acts button', f).remove();
  const upd = () => { const q = `акумулатор ${f.elements.ah.value}Ah${f.elements.t.value === 'стандартен' ? ' ' + ({ 44: 420, 52: 470, 60: 540, 64: 610, 70: 640, 74: 680, 80: 740, 90: 800, 95: 800, 100: 830 }[f.elements.ah.value] || '') + 'A' : ' ' + f.elements.t.value}`; $('#buyBy', dlg).innerHTML = shopQ(q).map(x => ext(x)).join(''); const n = $('#near', dlg); n.dataset.q = 'акумулатори'; if (!n.dataset.done) { n.dataset.done = 1; nearBatt(n); } };
  f.addEventListener('change', upd); upd();
};
Object.assign(IC, { tyre: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v5M12 16v5M3 12h5M16 12h5', bolt: 'M5 7h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM7 7V5h3v2M14 7V5h3v2M8 13h3M15.500 11.500v3M14 13h3' });
/* Магазини за акумулатори наблизо: първо специализираните (акумулаторни центрове), после магазините за авточасти. */
function nearBatt(el) {
  const P = pos(), L = BATS.map(x => ({ ...x, km: dist(P, [x.la, x.lo]) })), B = L.filter(x => x.b && x.km < 80).sort((a, b) => a.km - b.km).slice(0, 5), C = L.filter(x => !x.b && x.km < 40).sort((a, b) => a.km - b.km).slice(0, 5);
  const row = x => `<div class="row"><div><b>${esc(x.n || 'Авточасти')}</b><span class="mut">${x.km.toFixed(1).replace('.', ',')} км${esc([x.a, x.h].filter(Boolean).map(t => ', ' + t).join(''))}</span></div>${tel(x.p) ? `<a class="btn" href="tel:${tel(x.p)}">Обади се</a>` : ''}${ext(['Маршрут', gdir(x.la, x.lo)])}</div>`;
  el.innerHTML = `<p class="mut" style="margin:0 0 6px">${mapPos ? 'Около теб' : 'Около ' + esc(nearCity(P))}${mapPos ? '' : ` · ${btn('battLocate', 'Близо до мен', '', 'sec')}`}</p>${B.length ? '<p style="margin:6px 0"><b>Магазини и центрове за акумулатори</b></p>' + B.map(row).join('') : ''}${C.length ? '<p style="margin:10px 0 6px"><b>Авточасти</b> <span class="mut">– повечето продават и акумулатори</span></p>' + C.map(row).join('') : ''}${!B.length && !C.length ? '<p class="mut">Няма магазини в списъка наблизо.</p>' : ''}
  <p class="mut" style="margin:10px 0 6px">Още на картата:</p><div class="ins">${['магазин за акумулатори', 'акумулаторен център', 'автомобилни акумулатори', 'авточасти'].map(q => ext([q[0].toUpperCase() + q.slice(1), gmap(q, P)])).join('')}</div><p class="mut">Списъкът е от © OpenStreetMap и не е пълен. Цената и наличността провери по телефона.</p>`;
}
A.battLocate = async () => { try { mapPos = await locate(); const n = $('#near', dlg); if (n) nearBatt(n); } catch (e) { toast(e.message); } };
/* Запитване за оферти до застрахователите (каско и гражданска): отговарят по телефон/имейл на клиента или с линк, който влиза в „Оферти“. */
const CASCO_INS = [['Алианц', 'office@allianz.bg'], ['Бул Инс', 'zastrahovam@bulins.bg'], ['Евроинс', 'contact@euroins.com'], ['Лев Инс', 'info@lev-ins.com'], ['ОЗК', 'headoffice@ozk.bg'], ['Уника', 'info@uniqa.bg'], ['Булстрад', '', 'https://online.bulstrad.bg/casco'], ['ДЗИ', '', 'https://www.dzi.bg/'], ['Дженерали', '', 'https://www.generali.bg/'], ['Армеец', '', 'https://www.armeec.bg/']];
const GO_WEB = { 'Булстрад': 'https://www.bulstrad.bg/' };
const INSK = { casco: { w: 'каско', W: 'Каско', ask: 'годишна премия, самоучастие, вноски' }, go: { w: 'гражданска отговорност', W: 'Гражданска', ask: 'годишна премия и вноски' } };
const insList = k => CASCO_INS.map(x => k === 'go' && x[2] ? [x[0], '', GO_WEB[x[0]] || x[2]] : x);
const insOK = (o, need) => { if (need && !(o.value > 0)) { toast('Въведи стойността на колата.'); return false; } if (!EMRE.test(o.email || '')) { toast('Напиши имейла си – там ще ти изпратят офертите.'); return false; } return true; };
const insMake = async (c, k, o, rows) => {
  const cn = [c.make, c.model, c.year, c.fuel, c.kw ? c.kw + ' kW' : ''].filter(Boolean).join(' ') || carName(c);
  const det = [`Кола: ${cn}`, c.vin ? `VIN: ${c.vin}` : '', c.plate ? `Рег. номер: ${c.plate}` : '', ...rows, `Отговор на: ${o.contact}`, o.note].filter(Boolean).join('\n');
  const r = { id: uid(), kind: k, title: INSK[k].W + ' – ' + carName(c), carId: c.id, city: o.city, note: det, contact: o.contact, photos: await addPhotos(o.photos), offers: [], sent: [], date: today() };
  S.requests.push(r); await save(); setTimeout(() => { location.hash = '#/req/' + r.id; setTimeout(() => A.cascoSend(r.id), 350); });
};
const insBtn = () => { const sb = $('form', dlg).querySelector('button:not([type=button]):not([data-act])'); if (sb) sb.textContent = 'Напред: изпрати до застрахователите'; };
const CONTACT = ['email', 'Твоят имейл – там идват офертите', 'email', { req: 1, half: 1 }], PHONE = ['phone', 'Телефон (по избор)', 'tel', { half: 1 }];
A.casco = id => {
  const c = car(id);
  form('Запитване за каско', [['photos', 'Снимка на талона (по избор)', 'photos'], ['value', 'Пазарна стойност на колата, €', 'num', { req: 1, half: 1 }], ['km', 'Километри', 'num', { half: 1 }], ['cover', 'Покритие', 'select', { opts: { 'Пълно каско': 'Пълно каско', 'Частично каско (кражба и тотална щета)': 'Частично (кражба и тотална щета)' } }], ['service', 'Ремонт при щета', 'select', { half: 1, opts: { 'в официален сервиз': 'В официален сервиз', 'в доверен сервиз': 'В доверен сервиз', 'по експертна оценка': 'По експертна оценка' } }], ['pay', 'Плащане', 'select', { half: 1, opts: { 'наведнъж': 'Наведнъж', 'на 2 вноски': 'На 2 вноски', 'на 4 вноски': 'На 4 вноски' } }], ['age', 'Възраст на водача', 'num', { half: 1 }], ['exp', 'Шофьорски стаж (години)', 'num', { half: 1 }], ['claims', 'Щети последните 3 г.', 'select', { half: 1, opts: { 'няма': 'Няма', '1': '1', '2 и повече': '2 и повече' } }], ['city', 'Град', 'text', { half: 1 }], CONTACT, PHONE, ['note', 'Още (аларма, гараж, допълнително оборудване…)', 'area']],
    { km: c.km || '', city: S.settings.city || '', claims: 'няма', email: S.settings.email || '', phone: S.settings.phone || '' }, async o => {
      if (!insOK(o, 1)) return false; meSave(o); o.contact = [o.email, o.phone].filter(Boolean).join(', ');
      await insMake(c, 'casco', o, [`Стойност: ${o.value} €`, o.km ? `Километри: ${o.km}` : '', `${o.cover}, ремонт ${o.service}, плащане ${o.pay}`, o.age ? `Водач: ${o.age} г., стаж ${o.exp || '?'} г., щети: ${o.claims}` : `Щети последните 3 г.: ${o.claims}`]);
    }, `<p class="mut">Снимката на талона (двете страни) помага на застрахователя да даде точна оферта. Данните отиват само до застрахователите, които избереш. Не пиши ЕГН – застрахователят ще го поиска при сключване.</p>${isDate(c.due?.casco) ? '<p class="mut">Каско до ' + fd(c.due.casco) + '.</p>' : ''}<div class="acts">${btn('doc', isDate(c.due?.casco) ? 'Имам каско – обнови от полицата' : 'Имам каско – снимай полицата', c.id, 'sec', 'casco')}</div>`);
  insBtn();
};
/* Гражданска: същото запитване до всички застрахователи. */
A.goAsk = id => {
  const c = car(id);
  form('Оферта за гражданска от всички', [['photos', 'Снимка на талона (препоръчително)', 'photos'], ['city', 'Град (по адреса на собственика)', 'text', { req: 1, half: 1 }], ['age', 'Възраст на собственика', 'num', { half: 1 }], ['claims', 'Щети по гражданска последните 3 г.', 'select', { half: 1, opts: { 'няма': 'Няма', '1': '1', '2 и повече': '2 и повече' } }], ['pay', 'Плащане', 'select', { half: 1, opts: { 'наведнъж': 'Наведнъж', 'на 2 вноски': 'На 2 вноски', 'на 4 вноски': 'На 4 вноски' } }], ['use', 'Ползване', 'select', { opts: { 'лично': 'Лично', 'служебно': 'Служебно', 'такси / под наем': 'Такси / под наем' } }], CONTACT, PHONE, ['note', 'Още (кога изтича сегашната, допълнителни покрития…)', 'area']],
    { city: S.settings.city || '', claims: 'няма', email: S.settings.email || '', phone: S.settings.phone || '', note: isDate(c.due?.go) ? 'Сегашната изтича на ' + fd(c.due.go) : '' }, async o => {
      if (!insOK(o)) return false; meSave(o); o.contact = [o.email, o.phone].filter(Boolean).join(', ');
      await insMake(c, 'go', o, [o.age ? `Собственик: ${o.age} г.` : '', `Щети последните 3 г.: ${o.claims}`, `Ползване: ${o.use}, плащане ${o.pay}`]);
    }, `<p class="mut">Цената на гражданската зависи от талона (мощност, обем), града и възрастта на собственика – затова снимката на талона помага. Не пиши ЕГН – застрахователят ще го поиска при сключване.</p>`);
  insBtn();
};
async function cascoText(r) { const K = INSK[r.kind] || INSK.casco, u = await link('q', { id: r.id, k: r.kind, t: r.title, c: r.city, car: '', n: r.note, s: '' }); return `Здравейте! Търся оферта за ${K.w}.\n\n${r.note}\nГрад: ${r.city}\n\n${r.contact ? `Моля, изпратете оферта (${K.ask}) на ${r.contact}` : `Моля, изпратете оферта (${K.ask})`} или през този линк:\n${u}\n\nБлагодаря!`; }
const insSubj = r => `Запитване за ${(INSK[r.kind] || INSK.casco).w} – ` + carName(car(r.carId));
function cascoSendH(r) {
  const L = insList(r.kind), em = L.filter(x => x[1]);
  return `<h2>Изпрати до застрахователите</h2><p class="mut">${r.auto ? `Изпратено автоматично на ${fd(r.auto)} ` : '„Автоматично“ изпраща веднага, без да отваряш пощата. '}${r.contact ? 'Застрахователите ще ти отговорят на ' + esc(r.contact) + ' или с линк – отвори го тук или го постави с „Постави линк с оферта“.' : 'Застрахователите отговарят с оферта през линк; отвори го тук или го постави с „Постави линк с оферта“.'}</p>
  <div class="acts">${r.auto ? '' : btn('insAuto', `Изпрати автоматично до всички (${em.length})`, r.id, '')}${isGmail() && !r.photos?.length ? btn('cascoGmail', 'От моя Gmail', r.id, 'sec') : ''}${btn('cascoAll', 'От моята поща', r.id, 'sec')}${btn('cascoShare', 'Сподели по друг начин', r.id, 'sec')}</div>
  ${L.map(([n, e], i) => `<div class="row"><div><b>${esc(n)}</b><span class="mut">${e ? esc(e) : 'онлайн форма на сайта'}${r.sent?.includes('ins' + i) ? ', изпратено' : ''}</span></div>${e ? btn('cascoOne', 'Имейл', r.id, 'sec', String(i)) : btn('cascoWeb', 'Отвори сайта', r.id, 'sec', String(i))}</div>`).join('')}`;
}
const cascoMark = async (r, ids) => { r.sent = [...new Set([...(r.sent || []), ...ids])]; await save(); render(); };
const mailGo = u => { if (window.natMail) return natMail(u); const a = document.createElement('a'); a.href = u; a.click(); };
/* Със снимка на талона: имейл линкът не може да носи снимка, затова се изпраща през „Сподели“ (Gmail, Viber…), а адресите се копират. */
const cascoFiles = async r => { const f = []; for (const [i, p] of (r.photos || []).entries()) f.push(await photoFile(p, `talon-${i + 1}.jpg`)); return f; };
const cascoMailOrShare = async (r, to, ids) => {
  const subj = insSubj(r), text = await cascoText(r);
  if (!r.photos?.length) { mailGo(`mailto:${to.length === 1 ? to[0] : ''}?${to.length > 1 ? 'bcc=' + to.join(',') + '&' : ''}subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text)}`); return cascoMark(r, ids); }
  try { await navigator.clipboard.writeText(to.join(', ')); } catch { }
  toast(to.length > 1 ? 'Адресите на застрахователите са копирани – постави ги в „До“ или „Скрито копие“.' : 'Адресът ' + to[0] + ' е копиран – постави го в „До“.');
  if (await shareText(subj + '\n\n' + text, await cascoFiles(r))) await cascoMark(r, ids);
};
A.cascoAll = async id => { const r = rq(id), em = insList(r.kind).map((x, i) => [x, i]).filter(([x]) => x[1]); await cascoMailOrShare(r, em.map(([x]) => x[1]), em.map(([, i]) => 'ins' + i)); };
A.cascoOne = async (id, i) => { const r = rq(id); await cascoMailOrShare(r, [insList(r.kind)[+i][1]], ['ins' + i]); };
A.cascoShare = async id => { const r = rq(id); await shareText(await cascoText(r), await cascoFiles(r)); };
A.cascoWeb = async (id, i) => { const r = rq(id), x = insList(r.kind)[+i], t = await cascoText(r); try { await navigator.clipboard.writeText(t); toast('Запитването е копирано – постави го във формата на сайта' + (r.photos?.length ? ' и прикачи снимката на талона.' : '.')); } catch { } window.open(x[2], '_blank', 'noopener,noreferrer'); await cascoMark(r, ['ins' + i]); };
/* След попълването веднага се отваря изпращането – с ясни бутони. */
/* Автоматично изпращане през сървъра (Brevo): писмото тръгва от „Жабката“, отговорът на застрахователя отива директно на имейла на клиента. */
const INS_API = 'https://ubpaiygqplgsbtshogjl.supabase.co/functions/v1/jabka-insure', INS_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVicGFpeWdxcGxnc2J0c2hvZ2psIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQxNTY0NzcsImV4cCI6MjEwOTczMjQ3N30.ybLDRRun28EYUjgDeCjxi44sZNZ50HwG_z7ZnQth7Hk';
const INS_ERR = { limit: 'Днес вече са изпратени няколко запитвания от този имейл. Опитай утре или изпрати от пощата си.', bad_input: 'Провери имейла в „Моите данни“.', not_configured: 'Автоматичното изпращане още не е включено.', send_failed: 'Пощенският сървър не прие писмото.' };
A.insAuto = async id => {
  const r = rq(id); if (!r) return; const em = S.settings.email || (r.contact || '').split(',')[0].trim();
  if (!EMRE.test(em || '')) { toast('Първо добави имейла си.'); return A.me(); }
  const b = (dlg.open ? dlg : document).querySelector('[data-act="insAuto"]'); if (b) { b.disabled = true; b.textContent = 'Изпращам…'; }
  let res = {};
  try {
    const photos = []; for (const p of (r.photos || []).slice(0, 2)) { const d = await get(p); if (d) photos.push({ b64: d.split(',')[1] }); }
    const x = await fetch(INS_API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + INS_KEY, apikey: INS_KEY }, body: JSON.stringify({ email: em, phone: S.settings.phone || '', kind: r.kind, car: carName(car(r.carId)), text: await cascoText(r), photos }) });
    res = await x.json().catch(() => ({ error: 'send_failed' }));
  } catch { res = { error: 'net' }; }
  if (res.ok) {
    r.auto = today(); await cascoMark(r, insList(r.kind).map((x, i) => x[1] ? 'ins' + i : '').filter(Boolean));
    show(`<h2 style="margin-top:0">Изпратено ✓</h2><p>Запитването отиде до <b>${esc(res.sent.join(', '))}</b>${r.photos?.length ? ' заедно със снимката на талона' : ''}.</p><p>Застрахователите ще ти отговорят на <b>${esc(em)}</b>${S.settings.phone ? ' или на ' + esc(S.settings.phone) : ''}. Провери и папката „Спам“. Офертите можеш да запишеш тук с „Въведи оферта“ или да отвориш линка от тях – влизат подредени по цена.</p><p class="mut">Булстрад, ДЗИ, Дженерали и Армеец нямат публичен имейл – при тях натисни „Отвори сайта“ в списъка.</p><div class="acts">${btn('close', 'Готово', '', '')}</div>`);
    return;
  }
  toast((INS_ERR[res.error] || 'Няма връзка със сървъра.') + ' Изпрати от пощата си – бутонът е отдолу.');
  if (b) { if (['not_configured', 'send_failed', 'net'].includes(res.error)) b.remove(); else { b.disabled = false; b.textContent = 'Опитай пак'; } }
};
A.cascoSend = id => {
  const r = rq(id); if (!r) return; const n = insList(r.kind).filter(x => x[1]).length, ph = r.photos?.length, me = S.settings.email;
  const mail = isGmail() && !ph ? btn('cascoGmail', 'Изпрати от моя Gmail', id, 'sec') + btn('cascoAll', 'От друга поща на телефона', id, 'sec') : btn('cascoAll', 'От моята поща', id, 'sec');
  show(`<h2 style="margin-top:0">Изпрати запитването</h2><p>Запитването за ${(INSK[r.kind] || INSK.casco).w} е готово${ph ? ' заедно със снимката на талона' : ''}.${me ? ` Офертите ще дойдат на <b>${esc(me)}</b>.` : ''}</p>
  <div class="acts" style="flex-direction:column;align-items:stretch">${btn('insAuto', `✉ Изпрати автоматично до всички ${n}`, id, '')}${mail}${btn('cascoShare', 'Сподели – Viber, WhatsApp…', id, 'sec')}${btn('close', 'Избери застрахователи поотделно', '', 'sec')}</div>
  <p class="mut">„Автоматично“ изпраща веднага от „Жабката“ – не трябва нищо да натискаш в пощата. Застрахователите отговарят директно на ${me ? esc(me) : 'твоя имейл'}${S.settings.phone ? ' или на телефона' : ''}, а офертите записваш тук – подредени са по цена.</p>`);
};
A.cascoGmail = async id => { const r = rq(id), em = insList(r.kind).map((x, i) => [x, i]).filter(([x]) => x[1]); window.open(gmailU(em.map(([x]) => x[1]), insSubj(r), await cascoText(r)), '_blank', 'noopener,noreferrer'); await cascoMark(r, em.map(([, i]) => 'ins' + i)); };
