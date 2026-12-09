'use strict';
const LINKS = {
  vignette: ['Провери винетка', 'https://check.bgtoll.bg/'],
  go: ['Провери застраховка', 'https://www.guaranteefund.org/bg/информационен-център-и-справки/услуги/проверка-за-валидна-застраховка-грaждaнскa-отговорност-на-автомобилистите'],
  inspection: ['Провери преглед', 'https://rta.government.bg/services/check-inspection/index.html'],
  mvr: ['Портал на МВР', 'https://e-uslugi.mvr.bg/'],
  buyv: ['Купи винетка', 'https://web.bgtoll.bg/']
};
const ext = ([t, u], cls = 'sec') => `<a class="btn ${cls}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
const app = $('#app'), dlg = $('#dlg');
const car = id => S.cars.find(c => c.id === id);
const carName = c => c ? (c.name || [c.make, c.model].filter(Boolean).join(' ') || c.plate) : 'без кола';
const plateH = p => p ? `<span class="plate">${esc(p)}</span>` : '';
const btn = (act, label, id = '', cls = 'sec', x = '') => `<button class="${cls}" data-act="${act}" data-id="${esc(id)}" data-x="${esc(x)}">${label}</button>`;
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4500); }
function show(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
const closeD = () => { if (dlg.open) dlg.close(); };


/* ---- избор на снимка: камера или галерия ---- */
const photoBox = (k, label, o) => `<div class="pbox ${o.half ? '' : 'w'}" data-pick="${k}" ${o.one ? 'data-one="1"' : ''}><b>${label}</b><div class="acts"><label class="btn ${o.req ? '' : 'sec'} pickb">${ic('cam')}Снимай сега<input type="file" accept="image/*" capture="environment" data-src="cam" aria-label="${esc(label)}: снимай сега"></label><label class="btn sec pickb">Качи от снимки<input type="file" accept="image/*" ${o.one ? '' : 'multiple'} data-src="lib" aria-label="${esc(label)}: качи от снимки"></label></div><div class="thumbs pth"></div></div>`;
const picked = (f, k) => $(`[data-pick="${k}"]`, f)?._files || [];
document.addEventListener('change', e => {
  const box = e.target.dataset.src && e.target.closest('[data-pick]'); if (!box) return;
  const L = [...e.target.files], cam = e.target.dataset.src === 'cam'; e.target.value = ''; if (!L.length) return;
  for (const x of L) x._cam = cam && (NATIVE || Date.now() - x.lastModified < 6e5);
  box._files = box.dataset.one ? [L[0]] : [...(box._files || []), ...L]; drawPicked(box);
  box.dispatchEvent(new CustomEvent('picked', { detail: box._files[0], bubbles: true }));
});
function drawPicked(box) {
  for (const i of $$('img', box)) URL.revokeObjectURL(i.src);
  $('.pth', box).innerHTML = box._files.map((x, n) => `<button type="button" class="pdel" data-unpick="${n}" aria-label="Махни снимка ${n + 1}"><img alt="" src="${URL.createObjectURL(x)}"><span>×</span></button>`).join('');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-unpick]'); if (!b) return; const box = b.closest('[data-pick]'); box._files = box._files.filter((_, n) => n !== +b.dataset.unpick); drawPicked(box); });
/* ---- формуляр: [ключ, надпис, тип, настройки] ---- */
function fieldH([k, label, type = 'text', o = {}], v) {
  const at = `name="${k}" ${o.req ? 'required' : ''}`;
  let i;
  if (type === 'select') i = `<select ${at}>${Object.entries(o.opts).map(([a, b]) => `<option value="${esc(a)}" ${String(v ?? '') === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  else if (type === 'area') i = `<textarea ${at} maxlength="1500">${esc(v)}</textarea>`;
  else if (type === 'photos') return photoBox(k, label, o);
  else if (type === 'num') i = `<input ${at} inputmode="decimal" pattern="[0-9\\s.,]*" value="${esc(v || '')}">`;
  else i = `<input ${at} type="${type}" maxlength="200" value="${esc(v)}" ${o.max ? `max="${o.max}"` : ''}>`;
  return `<label class="${o.half ? '' : 'w'}">${label}${i}</label>`;
}
function form(title, fields, val, onSave, extra = '') {
  show(`<h2 style="margin-top:0">${esc(title)}</h2><form><div class="f2">${fields.map(f => fieldH(f, val[f[0]])).join('')}</div>${extra}<div class="acts"><button>Запази</button><button type="button" class="sec" data-act="close">Отказ</button></div></form>`);
  const f = $('form', dlg); wireMakes(f);
  f.onsubmit = async e => {
    e.preventDefault();
    const b = $('.acts button', f); if (b.disabled) return; b.disabled = true;
    const o = {};
    for (const [k, , t] of fields) o[k] = t === 'photos' ? picked(f, k) : t === 'num' ? num(f.elements[k].value) : f.elements[k].value.trim();
    try { const r = await onSave(o); if (r !== false) { closeD(); render(); } }
    catch (x) { toast(x.name === 'QuotaExceededError' ? 'Няма място на устройството за тази снимка.' : 'Не се запази: ' + x.message); }
    b.disabled = false;
  };
}
const confirmD = (text, label, fn) => {
  show(`<p>${esc(text)}</p><div class="acts"><button class="del" id="yes">${esc(label)}</button><button class="sec" data-act="close">Отказ</button></div>`);
  $('#yes').onclick = async () => { await fn(); closeD(); render(); };
};
const thumbs = ids => ids?.length ? `<div class="thumbs">${ids.map(i => `<img alt="Снимка" data-ph="${esc(i)}" data-act="photo" data-id="${esc(i)}">`).join('')}</div>` : '';
async function fillPhotos(root = document) { for (const i of $$('[data-ph]', root)) { const d = await get(i.dataset.ph); if (photoOk(d)) i.src = d; else i.remove(); } }
const tag = d => `<span class="tag ${d.lvl}">${esc(d.txt)}</span>`;

/* ================= ЕКРАНИ ================= */
const V = {};
V.garage = () => {
  if (!S.cars.length) return `<h1>Всичко за колата на едно място</h1><p>Сроковете, сервизната история и фактурите стоят тук. Данните се пазят на това устройство.</p><div class="acts">${btn('carAdd', 'Добави по номер', '', '')}${btn('demo', 'Разгледай с примерна кола')}</div>${installH()}`;
  return homeH();
};
const SHADES = ['#8fc7e0', '#ffc24b', '#7fd8a6', '#c9a0e8', '#ff9a8f', '#62c9c4', '#a7b0b6', '#d8b98a'];
V.car = id => {
  const c = car(id); if (!c) return V.none();
  const E = S.entries.filter(e => e.carId === id).sort((a, b) => a.date < b.date ? 1 : -1), k = costs(c), keys = Object.keys(k.cat);
  return `${stage(c)}<p class="mut" style="margin-top:8px">${esc([c.make, c.model, c.year, c.fuel].filter(Boolean).join(', '))}${c.vin ? `<br>VIN ${esc(c.vin)}` : ''}</p>
  ${zoneTop()}${oilCard(c)}${gearCard(c)}${tiles(c)}<div class="acts">${btn('views', 'Снимки на колата', id)}${btn('passport', 'Паспорт за продажба', id)}${btn('carEdit', 'Редактирай', id)}</div>
  ${renewH(c)}${quickH(c)}${vidsH(c)}${checksH(c)}${tyreH(c)}
  <h2>Колко ми струва</h2>${k.month ? `<div class="card"><div class="tot">${eur(k.month)}</div><p>средно на месец${k.perKm ? `, <b>${eur(k.perKm)} на километър</b> при ${kmf(k.kmMonth)} месечно` : ''}</p><div class="bar" aria-hidden="true">${keys.map(t => `<i style="flex:${k.cat[t]};background:${SHADES[Object.keys(TYPES).indexOf(t)]}"></i>`).join('')}</div>${keys.map(t => `<div style="display:flex;justify-content:space-between"><span><i style="display:inline-block;width:12px;height:12px;margin-right:8px;background:${SHADES[Object.keys(TYPES).indexOf(t)]}"></i>${TYPES[t]}</span><b>${eur(k.cat[t])}</b></div>`).join('')}<p class="mut" style="margin-top:10px">Последните 12 месеца. Застраховки, данък и винетка се разпределят по срока им.${k.perKm ? '' : ' За цена на километър са нужни два километража с поне 14 дни разлика.'}</p></div>` : '<p>Добави гориво, ремонт или застраховка и ще видиш разхода на месец и на километър.</p>'}
  <h2>Сервизна история</h2>${E.map(e => `<div class="row"><div><b>${esc(e.title || TYPES[e.type])}</b><span class="mut">${esc([fd(e.date), e.km ? kmf(e.km) : '', e.place].filter(Boolean).join(', '))}${e.note ? '<br>' + esc(e.note) : ''}</span>${thumbs(e.photos)}</div><b>${e.cost ? eur(e.cost) : ''}</b>${btn('entry', 'Отвори', id, 'sec', e.id)}</div>`).join('') || '<p>Още няма записи. Снимай последната фактура и започни от нея.</p>'}
  <div class="acts">${btn('carDel', 'Изтрий колата', id, 'del')}</div>`;
};
let mapPos = null, mapKind = 'tyres', mapCity = null;
const pos = () => mapPos || CITY[mapCity || S.settings.city] || CITY['Пловдив'];
const citySel = () => `<select id="city" aria-label="Град">${mapPos ? '<option value="" selected>Моето местоположение</option>' : ''}${Object.keys(CITY).map(c => `<option ${!mapPos && c === S.settings.city ? 'selected' : ''}>${c}</option>`).join('')}</select>`;
const mapH = (seg = 1) => `<div style="display:flex;gap:8px"><div style="flex:1">${citySel()}</div>${btn('locate', 'Близо до мен', '', '')}</div>
  ${seg ? `<div class="seg">${Object.entries(PL).map(([k, v]) => `<button data-act="kind" data-id="${k}" aria-pressed="${k === mapKind}">${v[0]}</button>`).join('')}</div>` : ''}
  <iframe id="gm" title="Карта на Google" src="${esc(seg ? gmapPin(...pos(), 13) : gmapQ(PL[mapKind][1], pos()))}"></iframe><div class="acts">${ext(['Всички в Google Карти', gmap(PL[mapKind][1], pos())], '')}</div><div id="plist"></div>`;
V.map = () => `<h1>Сервизи наблизо</h1>${mapH()}${shopsH()}`;
const shopsH = () => `<h2>Моите сервизи</h2><p class="mut">До тях изпращаш запитване. Запази ги от списъка или ги въведи с телефон.</p>${S.shops.map(s => `<div class="row"><div><b>${esc(s.name)}</b><span class="mut">${esc([s.city, s.phone].filter(Boolean).join(', '))}</span></div>${tel(s.phone) ? `<a class="btn sec" href="tel:${tel(s.phone)}">Обади се</a>` : ''}${btn('shop', 'Редактирай', s.id)}</div>`).join('')}<div class="acts">${btn('shop', 'Добави сервиз')}</div>`;
V.sos = () => `<h1>Помощ на пътя</h1><div class="note red">При пострадали или опасност се обади на 112. Сложи жилетка и триъгълник и изчакай зад мантинелата.</div><div class="acts"><a class="btn" href="tel:112">Обади се на 112</a>${btn('shareLoc', 'Сподели къде съм')}</div>${(['tow', 'mobile', 'tyres', 'repair'].includes(mapKind) ? 0 : mapKind = 'tow', mapH())}`;
async function fillPlaces() {
  const el = $('#plist'); if (!el) return; const k = mapKind, P = pos();
  if (!OSM[k]) { el.innerHTML = '<p class="mut">За тази услуга натисни „Всички в Google Карти“. Там виждаш телефон, работно време и оценки.</p>'; return; }
  el.innerHTML = '<p class="mut">Търся най-близките…</p>';
  try {
    const L = await places(k, P); if (!el.isConnected || k !== mapKind || P + '' !== pos() + '') return;
    el.innerHTML = (k === 'ev' ? '<p class="mut">Първо са бързите зарядни (DC, от 50 kW), после останалите. Във всяка група най-близките са първи.</p>' : '') + L.slice(0, 30).map(x => `<div class="row"><div><b>${esc(x.name)}</b>${k === 'ev' ? ` <span class="tag ${x.fast ? 'green' : ''}">${x.fast ? 'бързо' : 'бавно'}${x.kw ? ' ' + x.kw + ' kW' : ''}</span>` : ''}<span class="mut">${x.km.toFixed(1).replace('.', ',')} км${esc([x.op, x.s, x.addr, x.hours, x.fee === 'no' ? 'безплатно' : ''].filter(Boolean).map(t => ', ' + t).join(''))}</span></div>${tel(x.phone) ? `<a class="btn" href="tel:${tel(x.phone)}">Обади се</a>` : ''}${btn('pin', 'На картата', x.id)}${ext(['Маршрут', gdir(x.la, x.lo)])}${btn('savePlace', 'Запази', x.id)}</div>`).join('') + (k === 'ev' ? '<p class="mut">Зарядните станции са от © OpenStreetMap към 09.12.2026 г. Списъкът може да е непълен, а някоя станция да не работи. Провери в приложението на оператора, преди да тръгнеш.</p>' : '<p class="mut">Списъкът е от © OpenStreetMap към 01.12.2026 г. и е непълен. Обади се, преди да тръгнеш.</p>') || '';
    if (L.length && !location.hash.startsWith('#/gtp/')) A.pin(L[0].id, 'keep');
    if (!L.length) el.innerHTML = '<p class="mut">Няма обекти в списъка до 40 км. Натисни „Всички в Google Карти“.</p>';
  } catch (e) { if (el.isConnected) el.innerHTML = `<p class="note">${esc(e.message)}</p>${btn('retry', 'Опитай пак')}`; }
}
V.offers = () => `<h1>Едно запитване, няколко оферти</h1><p>Снимай гумата, лампата или повредата. Изпрати към сервизите, които избереш, и сравни цена и свободен час.</p><div class="acts">${btn('req', 'Ново запитване', '', '')}</div>${[...S.requests].reverse().map(r => `<a class="row" href="#/req/${r.id}"><div><b>${esc(r.title)}</b><span class="mut">${esc(r.city)}, ${esc(carName(car(r.carId)))}</span></div><span class="tag ${r.chosen ? 'green' : r.offers.length ? 'amber' : ''}">${r.chosen ? 'избрана оферта' : r.offers.length === 1 ? '1 оферта' : r.offers.length + ' оферти'}</span></a>`).join('')}`;
V.req = id => {
  const r = S.requests.find(x => x.id === id); if (!r) return V.none();
  const L = S.shops.filter(s => !s.city || s.city === r.city), O = [...r.offers].sort((a, b) => (a.price || 1e9) - (b.price || 1e9)), best = O.find(o => o.price);
  return `<h1>${esc(r.title)}</h1><p>${esc(r.city)}, ${esc(carName(car(r.carId)))}${r.note ? '<br>' + esc(r.note) : ''}</p>${thumbs(r.photos)}
  <h2>Оферти</h2>${O.map(o => `<div class="row ${o === best ? 'best' : ''}"><div><b>${esc(o.shop)}</b><span class="mut">${esc([o.date ? fd(o.date) : '', o.time, o.note].filter(Boolean).join(', '))}${o.manual ? ', въведена от теб' : ''}</span></div><b style="font-size:22px">${o.price ? eur(o.price) : 'по договаряне'}</b>${r.chosen === o.id ? '<span class="tag green">избрана</span>' : btn('choose', 'Избери', id, '', o.id)}${tel(o.phone) ? `<a class="btn sec" href="tel:${tel(o.phone)}">Обади се</a>` : ''}</div>`).join('') || '<p>Още няма отговори.</p>'}
  <div class="acts">${btn('offerManual', 'Въведи оферта по телефона', id)}${btn('offerPaste', 'Постави линк с оферта', id)}</div>
  <h2>Изпрати до сервизи</h2>${isLocal() ? '<p class="note">Приложението още работи само на този компютър. Сервизите ще могат да отварят линка, след като бъде качено в интернет.</p>' : ''}
  ${L.map(s => `<div class="row"><div><b>${esc(s.name)}</b><span class="mut">${esc(s.phone)}${r.sent?.includes(s.id) ? ', отворено за изпращане' : ''}</span></div>${tel(s.phone) ? btn('wa', 'WhatsApp', id, 'sec', s.id) : ''}${btn('send', 'Сподели със снимка', id, '', s.id)}</div>`).join('') || `<p>Нямаш запазени сервизи за ${esc(r.city)}.</p>`}
  <div class="acts">${btn('shop', 'Добави сервиз')}<a class="btn sec" href="#/map">Намери на картата</a>${btn('reqDel', 'Изтрий', id, 'del')}</div>`;
};
V.buy = () => `<h1>Преди да купиш кола</h1><p>Снимай номера на рамата, мини през огледа и виж становище по това, което си отбелязал.</p><div class="acts">${btn('checkNew', 'Нова проверка', '', '')}</div>${[...S.checks].reverse().map(x => { const v = verdict(x); return `<a class="row" href="#/check/${x.id}"><div><b>${esc([x.make, x.model, x.year].filter(Boolean).join(' ') || x.vin || 'Нова проверка')}</b><span class="mut">${fd(x.date)}</span></div><span class="tag ${v.l}">${v.bad.length ? 'проблеми: ' + v.bad.length : 'неотговорени: ' + v.unk.length}</span></a>`; }).join('')}`;
V.check = id => {
  const x = S.checks.find(c => c.id === id); if (!x) return V.none();
  const v = verdict(x), i = x.vin ? vinInfo(x.vin) : null;
  return `<h1>${esc([x.make, x.model, x.year].filter(Boolean).join(' ') || 'Оглед на кола')}</h1>
  <div class="note ${v.l === 'amber' ? '' : v.l}"><b>${v.t}</b>${v.sig.length || v.bad.length ? `<ul>${v.sig.map(s => `<li>${esc(s)}</li>`).join('')}${v.bad.map(b => `<li>Проблем: ${esc(b[1].charAt(0).toLowerCase() + b[1].slice(1))}</li>`).join('')}</ul>` : ''}<p class="mut">Отговорено: ${v.n - v.unk.length} от ${v.n}. Това е помощ по твоите отговори и не потвърждава състоянието или историята на колата.</p></div>
  <div class="acts">${btn('checkEdit', 'VIN, модел и километри', id)}${btn('decode', 'Разчети VIN', id, i?.ok ? '' : 'sec')}${btn('bookCheck', 'Запази преглед в сервиз', id)}${btn('checkBuy', 'Купих я, в гаража', id)}</div>
  <h2>Номер на рамата</h2>${x.vin ? `<p><b style="font-size:21px;letter-spacing:.05em;overflow-wrap:anywhere">${esc(x.vin)}</b><br>${i.ok ? esc([i.make, i.country, i.na ? (i.digit ? 'контролната цифра е вярна' : 'контролната цифра не излиза') : 'за европейски VIN контролната цифра не е задължителна'].filter(Boolean).join(', ')) : 'VIN трябва да има 17 знака, без I, O и Q.'}</p>` : '<p>Снимай VIN отблизо, по възможност от табелката или талона.</p>'}
  ${x.decTxt ? `<p>${esc(x.decTxt)}</p>` : ''}<div class="acts"><label class="btn pickb">Снимай сега<input type="file" accept="image/*" capture="environment" data-vin="${id}" aria-label="Снимай VIN сега"></label><label class="btn sec pickb">Качи от снимки<input type="file" accept="image/*" data-vin="${id}" aria-label="Качи снимка на VIN"></label></div><span id="ocr" class="mut"></span>
  ${x.recalls?.length ? `<details><summary>Кампании за изтегляне за модела в САЩ: ${x.recalls.length}</summary><ul>${x.recalls.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="mut">Текстът е на английски, от NHTSA. Важи за модела; за конкретния VIN питай дилър.</p></details>` : ''}
  <h2>Официални справки</h2>${x.regKm || x.regGtp ? `<p>ИААА: ${esc([x.regKm ? kmf(x.regKm) : '', x.regGtp ? 'преглед до ' + fd(x.regGtp) : ''].filter(Boolean).join(', '))}</p>` : ''}<div class="acts">${btn('evin', 'Преглед и километри по VIN', id, x.vin?.length === 17 ? '' : 'sec', 'check|' + id)}${ext(LINKS.inspection)}${ext(LINKS.go)}${ext(LINKS.vignette)}</div>
  ${CHECK.map(g => `<h2>${g[0]}</h2>${g[1].map(q => `<div class="row"><div>${q[1]}</div><div class="seg" style="margin:0">${[['ok', 'Да'], ['bad', 'Не']].map(([k, t]) => `<button data-act="ans" data-id="${id}" data-x="${q[0]}:${k}" aria-pressed="${x.ans?.[q[0]] === k}" aria-label="${esc(q[1])}: ${t}">${t}</button>`).join('')}</div></div>`).join('')}`).join('')}
  <div class="acts">${btn('checkDel', 'Изтрий проверката', id, 'del')}</div>`;
};
V.more = () => `<h1>КАТ и данни</h1><p>Подаването на заявления и изборът на номер стават в портала на МВР, където може да е нужен електронен подпис. Тук пазиш номерата и часовете си.</p><div class="acts">${ext(LINKS.mvr, '')}${ext(LINKS.buyv)}</div>
  <h2>Желани номера</h2>${S.plates.map(x => `<div class="row"><div>${plateH(x.text)}<span class="mut" style="display:block">${esc([x.status, x.note].filter(Boolean).join(', '))}</span></div>${btn('plateCopy', 'Копирай', x.id)}${btn('plate', 'Редактирай', x.id)}</div>`).join('') || '<p>Запази комбинациите, които искаш да провериш. Това не ги резервира в КАТ.</p>'}<div class="acts">${btn('plate', 'Добави номер')}</div>
  <h2>Записани часове</h2>${[...S.appts].sort((a, b) => a.date < b.date ? -1 : 1).map(a => `<div class="row"><div><b>${esc(a.what)}</b><span class="mut">${esc([fd(a.date), a.time, a.place].filter(Boolean).join(', '))}</span></div>${btn('apptIcs', 'В календара', a.id)}${btn('appt', 'Редактирай', a.id)}</div>`).join('') || '<p>Запиши часа си за КАТ, преглед или сервиз.</p>'}<div class="acts">${btn('appt', 'Добави час')}</div>
  <h2>Данни</h2><p>Всичко е само на това устройство и в този браузър. Ако ги изчистиш, данните се губят, затова пази копие.</p><div class="acts">${btn('backup', 'Запази копие')}<label class="btn sec" style="position:relative">Възстанови<input type="file" accept=".json,application/json" id="restore" style="position:absolute;inset:0;opacity:0" aria-label="Възстанови копие"></label></div>`;
V.none = () => '<h1>Няма такъв запис</h1><p>Може да е изтрит или да е на друго устройство.</p><a class="btn" href="#/">Към гаража</a>';

/* ---- отворени линкове: запитване, оферта, паспорт ---- */
const str = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : '';
const rowsP = L => (Array.isArray(L) ? L : []).slice(0, 300).map(e => `<div class="row"><div><b>${esc(str(e.t))}</b><span class="mut">${esc([fd(str(e.d)), num(e.k) ? kmf(num(e.k)) : '', str(e.p), str(e.n, 1500)].filter(Boolean).join(', '))}</span></div>${num(e.c) ? `<b>${eur(num(e.c))}</b>` : ''}</div>`).join('');
async function openLink(kind, data) {
  let o; try { o = await unpack(data); if (!o || typeof o !== 'object') throw 0; } catch { return '<h1>Линкът е непълен</h1><p>Помоли да ти го изпратят отново.</p>'; }
  if (kind === 'p') return `<h1>${esc(str(o.name))}</h1><p>${esc(str(o.info, 600))}</p><p class="note">Данните са въведени от собственика и не са проверени от приложението. Снимка към ${esc(fd(str(o.d)))}</p><h2>Обслужвания</h2>${rowsP(o.e) || '<p>Няма избрани записи.</p>'}`;
  if (kind === 'q') { setTimeout(() => shopForm(o)); return `<h1>Запитване за оферта</h1><div class="card"><h2 style="margin:0">${esc(str(o.t))}</h2><p>${esc(str(o.c))}, ${esc(str(o.car))}</p><p>${esc(str(o.n, 1500))}</p><p class="mut">Снимките са в съобщението, с което е изпратен линкът.</p></div><h2>Твоята оферта</h2><form id="sf"><div class="f2">${[['shop', 'Сервиз', 'text', { req: 1 }], ['phone', 'Телефон', 'tel', { half: 1 }], ['price', 'Цена в евро', 'num', { half: 1 }], ['date', 'Свободна дата', 'date', { half: 1 }], ['time', 'Час', 'time', { half: 1 }], ['note', 'Какво включва', 'area']].map(f => fieldH(f, f[0] === 'shop' ? str(o.s) : '')).join('')}</div><button>Изпрати офертата</button></form><div id="sfo"></div>`; }
  if (kind === 'o') {
    const r = S.requests.find(x => x.id === o.r); if (!r) return '<h1>Получена оферта</h1><p>Запитването не е в този браузър. Копирай линка, отвори Жабката там, където си направил запитването, и избери „Постави линк с оферта“.</p>';
    pending = { id: uid(), shop: str(o.shop, 100), phone: tel(str(o.phone, 30)), price: Math.max(0, num(o.price)), date: isDate(o.date) ? o.date : '', time: /^\d\d:\d\d$/.test(o.time) ? o.time : '', note: str(o.note, 500), key: str(o.key, 60) };
    return `<h1>Оферта от ${esc(pending.shop)}</h1><p>За: ${esc(r.title)}</p><div class="card"><div class="tot">${pending.price ? eur(pending.price) : 'По договаряне'}</div><p>${esc([fd(pending.date), pending.time, pending.note].filter(Boolean).join(', '))}</p></div><p class="mut">Името на сервиза е въведено от подателя. Приеми само ако познаваш кой ти изпрати линка.</p><div class="acts">${btn('offerAdd', 'Добави при офертите', r.id, '')}</div>`;
  }
  return V.none();
}
let pending;
function shopForm(o) {
  const f = $('#sf'); if (!f) return; const key = uid();
  f.onsubmit = async e => {
    e.preventDefault(); const v = k => f.elements[k].value.trim();
    const u = await link('o', { r: str(o.id), key, shop: v('shop'), phone: v('phone'), price: num(v('price')), date: v('date'), time: v('time'), note: v('note') });
    const t = `Оферта от ${v('shop')}: ${num(v('price')) ? eur(num(v('price'))) : 'по договаряне'}${v('date') ? ', ' + fd(v('date')) + ' ' + v('time') : ''}\n${u}`;
    $('#sfo').innerHTML = `<div class="note green">Офертата е готова. Върни я на клиента в същия чат.</div><textarea readonly aria-label="Текст на офертата">${esc(t)}</textarea><div class="acts"><button id="so1">Сподели</button></div>`;
    $('#so1').onclick = () => shareText(t);
  };
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Копирано'); } catch { show(`<p>Копирай текста:</p><textarea readonly>${esc(t)}</textarea><div class="acts">${btn('close', 'Затвори')}</div>`); } }
async function shareText(text, files) {
  const d = { text }; if (files?.length && navigator.canShare?.({ files })) d.files = files;
  if (navigator.share) try { await navigator.share(d); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  await copy(text); if (files?.length) { for (const f of files) download(f.name, f); toast('Текстът е копиран, снимките са изтеглени. Изпрати ги заедно.'); } return true;
}

/* ================= ДЕЙСТВИЯ ================= */
const A = {};
A.close = closeD;
A.photo = async id => { const d = await get(id); if (photoOk(d)) show(`<img class="full" alt="Снимка" src="${d}"><div class="acts">${btn('close', 'Затвори')}</div>`); };
A.carEdit = id => {
  const c = car(id) || {};
  form(id ? 'Редакция' : 'Нова кола', [['name', 'Име, например „Ескалейд“'], ['plate', 'Регистрационен номер', 'text', { half: 1 }], ['km', 'Километраж', 'num', { half: 1 }], ['make', 'Марка', 'text', { half: 1 }], ['model', 'Модел', 'text', { half: 1 }], ['year', 'Година', 'num', { half: 1 }], ['fuel', 'Гориво', 'select', { half: 1, opts: { '': 'Избери', Бензин: 'Бензин', Дизел: 'Дизел', 'Бензин/газ': 'Бензин/газ', Хибрид: 'Хибрид', Електричество: 'Електричество' } }], ['body', 'Каросерия', 'select', { half: 1, opts: BODYN }], ['color', 'Цвят', 'select', { half: 1, opts: COL }], ['vin', 'VIN']], c, async o => {
    if (!o.name && !o.make && !o.plate) { toast('Въведи име, марка или номер.'); return false; }
    const ph = c.photo || '';
    const np = normPlate(o.plate), old = c.plate, n = { ...c, ...o, photo: ph, plate: normPlate(o.plate), vin: normVin(o.vin), kmDate: o.km !== c.km ? today() : c.kmDate };
    if (id && np !== old) { n.vig = null; n.chk = {}; n.how = {}; n.inst = {}; n.demo = false; n.due = { ...n.due, vignette: '', go: '', inspection: '' }; }
    if (id) Object.assign(c, n); else { n.id = uid(); n.due = {}; n.oil = { everyKm: 10000, everyMonths: 12 }; S.cars.push(n); location.hash = '#/car/' + n.id; navigator.storage?.persist?.(); }
    await save();
  });
};
A.carDel = id => confirmD(`Да изтрия ли ${carName(car(id))} заедно с цялата история и снимки? Това не може да се върне.`, 'Изтрий', async () => {
  for (const e of S.entries.filter(e => e.carId === id)) for (const p of e.photos || []) await rm(p);
  for (const p of [car(id).photo, ...Object.values(car(id).views || {})]) if (p) await rm(p);
  S.cars = S.cars.filter(c => c.id !== id); S.entries = S.entries.filter(e => e.carId !== id); await save(); location.hash = '#/';
});
// Смяна на масло: километри, дата и след колко километра да напомня. По време напомня винаги след 1 година.
A.oilSet = id => {
  const c = car(id), o = c.oil || {}, ev = [10000, 15000, 20000].includes(o.everyKm) ? o.everyKm : 10000;
  form('Смяна на масло', [['photo', 'Снимка на километража (по избор)', 'photos', { one: 1 }], ['km', 'Сменено при (км)', 'num', { req: 1, half: 1 }], ['date', 'Сменено на дата', 'date', { req: 1, half: 1, max: today() }], ['every', 'Напомни ми след', 'select', { half: 1, opts: { 10000: '10 000 км или 1 година', 15000: '15 000 км или 1 година', 20000: '20 000 км или 1 година' } }], ['l', 'Колко литра (по избор)', 'num', { half: 1 }]], { km: o.km || '', date: o.date || today(), every: String(ev), l: o.l || '' }, async v => {
    if (!(v.km > 0 && v.km < 2e6)) { toast('Въведи километрите при смяната.'); return false; }
    if (!isDate(v.date) || v.date > today()) { toast('Въведи датата на смяната.'); return false; }
    const km = Math.round(v.km), per = +v.every || 10000; c.oil = { ...o, km, date: v.date, everyKm: per, everyMonths: 12, l: v.l > 0 && v.l < 30 ? v.l : o.l || 0 };
    if (v.photo.length) S.entries.push({ id: uid(), carId: id, date: v.date, km, type: 'oil', title: 'Смяна на масло', place: '', cost: 0, period: 12, note: '', photos: await addPhotos(v.photo) });
    if (km >= (c.km || 0)) { c.km = km; c.kmDate = v.date; }
    await save(); toast('Записано. Следваща смяна при ' + kmf(km + per) + ' или до ' + fd(addMonths(v.date, 12)) + '.');
  }, '<div id="oilNext"></div><p id="ocr" class="mut">Снимката не е задължителна. Ако снимаш таблото, километрите и датата се попълват сами и снимката остава в историята.</p>' + oilRecH(c));
  const f = $('form', dlg); if (oilCap(c)) f.elements.l.placeholder = oilCap(c).split(' ')[0];
  const calc = () => { const km = Math.round(num(f.elements.km.value)), per = +f.elements.every.value, d = f.elements.date.value; $('#oilNext', dlg).innerHTML = km > 0 || isDate(d) ? `<div class="note green" style="margin-top:0"><b>Следваща смяна</b><br>${[km > 0 ? 'при ' + kmf(km + per) : '', isDate(d) ? 'или до ' + fd(addMonths(d, 12)) : ''].filter(Boolean).join('<br>')}</div>` : ''; };
  f.addEventListener('input', calc); f.addEventListener('change', calc); calc(); wirePhoto(c.km || 0, calc);
};
A.due = id => { const c = car(id), o = c.oil || {}; form('Срокове', [...Object.entries(DUE).map(([k, n]) => [k, n + (k === 'tax' ? ' до' : ' важи до'), 'date', { half: 1 }]), ['everyKm', 'Смяна на всеки (км)', 'num', { half: 1 }], ['everyMonths', 'или на всеки (месеца)', 'num', { half: 1 }]], { ...c.due, everyKm: o.everyKm || 10000, everyMonths: o.everyMonths || 12 }, async v => {
  c.due = Object.fromEntries(Object.keys(DUE).map(k => [k, v[k]])); c.oil = { ...o, everyKm: v.everyKm || 10000, everyMonths: Math.min(120, Math.max(1, Math.round(v.everyMonths || 12))) }; await save();
}); };
A.entry = (cid, eid) => {
  const c = car(cid), e = S.entries.find(x => x.id === eid);
  form(e ? 'Запис' : 'Нов запис', [['photos', 'Снимка на фактура или таблото', 'photos'], ['type', 'Вид', 'select', { opts: TYPES }], ['date', 'Дата', 'date', { req: 1, half: 1, max: today() }], ['km', 'Километри', 'num', { half: 1 }], ['cost', 'Цена в евро', 'num', { half: 1 }], ['period', 'Важи месеца', 'num', { half: 1 }], ['title', 'Какво е направено'], ['place', 'Сервиз / място'], ['note', 'Бележка', 'area']], e || { type: 'service', date: today(), period: 12 }, async o => {
    if (o.type === 'oil' && !o.photos.length && !e?.photos?.length) { toast('За смяна на масло е нужна снимка.'); return false; }
    if (o.type === 'oil' && !o.km) { toast('Въведи километрите при смяната на масло.'); return false; }
    const was = e?.type, ph = await addPhotos(o.photos), n = { ...o, period: Math.min(120, Math.max(1, Math.round(o.period || 12))), photos: [...(e?.photos || []), ...ph] };
    if (e) Object.assign(e, n); else S.entries.push({ ...n, id: uid(), carId: cid });
    if (o.km > (c.km || 0)) { c.km = o.km; c.kmDate = o.date; }
    if (o.type === 'oil' || was === 'oil') oilSync(c);
    await save();
  }, `${e ? thumbs(e.photos) : ''}<div class="acts"><button type="button" class="sec" data-act="readInv">Разчети фактурата</button>${e ? btn('entryDel', 'Изтрий записа', eid, 'del') : ''}</div><p id="ocr" class="mut">„Важи месеца“ е за винетка, застраховка и данък. Разчетеното винаги се проверява.</p>`);
  fillPhotos(dlg);
};
A.readInv = async () => {
  const f = $('form', dlg), file = picked(f, 'photos')[0]; if (!file) return toast('Първо избери снимка на фактурата.');
  const say = t => { const e = $('#ocr', dlg); if (e) e.textContent = t; };
  try { const r = readInvoice(await ocr(await shrink(file, 2000), 'inv', say)); if (!f.isConnected) return; for (const k in r) f.elements[k].value = r[k]; say(Object.keys(r).length ? 'Попълних каквото разчетох. Провери датата, километрите и сумата.' : 'Не разчетох данните. Въведи ги ръчно; снимката остава към записа.'); } catch (x) { say(x.message || 'Разчитането не успя.'); }
};
A.entryDel = id => { const e = S.entries.find(x => x.id === id); confirmD('Да изтрия ли записа и снимките му?', 'Изтрий', async () => { for (const p of e.photos || []) await rm(p); S.entries = S.entries.filter(x => x.id !== id); if (e.type === 'oil' && car(e.carId)) oilSync(car(e.carId)); await save(); }); };
A.ics = () => ics(allDues().filter(d => d.date).map(d => ({ id: d.car.id + d.k, date: d.date, title: `${d.name}: ${carName(d.car)}` })));
A.notif = async () => { const r = await Notification.requestPermission(); if (r === 'granted') { await notify(true); toast('Известията са включени при отваряне. За напомняне и при затворено приложение добави сроковете в календара.'); } render(); };
async function notify(force) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || (!force && S.settings.notified === today())) return;
  const L = allDues().filter(d => d.n <= 14); if (!L.length) return;
  const reg = await navigator.serviceWorker?.ready; await reg?.showNotification('Наближаващи срокове', { body: L.slice(0, 4).map(d => `${d.name}, ${carName(d.car)}: ${d.txt}`).join('\n'), icon: 'icon.svg', tag: 'due' });
  S.settings.notified = today(); await save();
}
A.locate = async () => { try { mapPos = await locate(); render(); } catch (e) { toast(e.message); } };
A.kind = k => { mapKind = k; render(); };
A.pin = (id, x) => { const p = cache[mapKind + pos()]?.find(y => y.id === id), g = $('#gm'); if (!p || !g) return; g.src = gmapPin(p.la, p.lo); if (x !== 'keep') g.scrollIntoView({ block: 'center' }); };
A.retry = () => fillPlaces();
A.shareLoc = async () => { try { const [a, b] = await locate(); await shareText(`Имам нужда от помощ. Тук съм: https://www.google.com/maps?q=${a.toFixed(6)},${b.toFixed(6)}`); } catch (e) { toast(e.message); } };
const nearCity = P => Object.entries(CITY).sort((x, y) => dist(x[1], P) - dist(y[1], P))[0][0];
A.savePlace = id => { const x = cache[mapKind + pos()]?.find(y => y.id === id); if (x) A.shop('', '', { name: x.name, phone: x.phone, city: nearCity([x.la, x.lo]) }); };
A.shop = (id, _, pre) => { const s = S.shops.find(x => x.id === id); form('Сервиз', [['name', 'Име', 'text', { req: 1 }], ['phone', 'Телефон', 'tel'], ['city', 'Град', 'select', { opts: Object.fromEntries(Object.keys(CITY).map(c => [c, c])) }]], s || pre || { city: S.settings.city }, async o => { if (s) Object.assign(s, o); else S.shops.push({ ...o, id: uid() }); await save(); toast('Сервизът е запазен'); }, s ? btn('shopDel', 'Изтрий', id, 'del') : ''); };
A.shopDel = async id => { S.shops = S.shops.filter(s => s.id !== id); await save(); closeD(); render(); };
A.req = cid => {
  form('Ново запитване', [['photos', 'Снимка на проблема', 'photos'], ['kind', 'Какво ти трябва', 'select', { opts: { 'Ремонт на гума': 'Ремонт на гума', 'Смяна на гуми': 'Смяна на гуми', 'Светеща лампа': 'Светеща лампа', 'Повреда / ремонт': 'Повреда / ремонт', 'Смяна на масло': 'Смяна на масло', 'Преглед преди покупка': 'Преглед преди покупка' } }], ['carId', 'Кола', 'select', { half: 1, opts: { ...Object.fromEntries(S.cars.map(c => [c.id, carName(c)])), '': 'Друга кола' } }], ['city', 'Град', 'select', { half: 1, opts: Object.fromEntries(Object.keys(CITY).map(c => [c, c])) }], ['note', 'Опиши накратко (за гума: размер и къде е спукана)', 'area']], { carId: cid || S.cars[0]?.id || '', city: S.settings.city }, async o => {
    const r = { id: uid(), title: o.kind, carId: o.carId, city: o.city, note: o.note, photos: await addPhotos(o.photos), offers: [], sent: [], date: today() }; S.requests.push(r); await save(); location.hash = '#/req/' + r.id;
  });
};
const rq = id => S.requests.find(r => r.id === id);
async function reqText(r, s) { const c = car(r.carId), cn = c ? [c.make, c.model, c.year, c.fuel].filter(Boolean).join(' ') || c.name : ''; const u = await link('q', { id: r.id, t: r.title, c: r.city, car: cn, n: r.note, s: s.name }); return `Здравейте! Търся оферта: ${r.title}, ${r.city}${cn ? ', ' + cn : ''}.${r.note ? '\n' + r.note : ''}\nЦена и свободен час може да въведете тук:\n${u}`; }
const markSent = async (r, s) => { r.sent = [...new Set([...(r.sent || []), s.id])]; await save(); render(); };
A.wa = async (id, sid) => { const r = rq(id), s = S.shops.find(x => x.id === sid), w = window.open('about:blank'); if (w) w.opener = null; const u = `https://wa.me/${intl(s.phone)}?text=${encodeURIComponent(await reqText(r, s))}`; if (w) w.location.href = u; else location.href = u; if (r.photos.length) toast('Прикачи снимките и в чата.'); await markSent(r, s); };
A.send = async (id, sid) => { const r = rq(id), s = S.shops.find(x => x.id === sid), f = []; for (const [i, p] of r.photos.entries()) f.push(await photoFile(p, `snimka-${i + 1}.jpg`)); if (await shareText(await reqText(r, s), f)) await markSent(r, s); };
A.offerManual = id => form('Оферта', [['shop', 'Сервиз', 'text', { req: 1 }], ['phone', 'Телефон', 'tel', { half: 1 }], ['price', 'Цена в евро', 'num', { half: 1 }], ['date', 'Дата', 'date', { half: 1 }], ['time', 'Час', 'time', { half: 1 }], ['note', 'Какво включва', 'area']], {}, async o => { rq(id).offers.push({ ...o, id: uid(), manual: true }); await save(); });
A.offerPaste = id => form('Постави линка с оферта', [['u', 'Линк или цялото съобщение', 'area', { req: 1 }]], {}, async o => { const m = o.u.match(/#\/z\/o\/([\w-]+)/); if (!m) { toast('Тук няма линк с оферта.'); return false; } location.hash = '#/z/o/' + m[1]; });
A.offerAdd = async id => { if (!pending) return; const r = rq(id); r.offers = r.offers.filter(o => !pending.key || o.key !== pending.key); r.offers.push(pending); pending = null; await save(); location.hash = '#/req/' + id; };
A.choose = async (id, oid) => { const r = rq(id), o = r.offers.find(x => x.id === oid); r.chosen = oid; if (o.date) { S.appts = S.appts.filter(a => a.reqId !== id); S.appts.push({ id: uid(), reqId: id, what: r.title, date: o.date, time: o.time, place: o.shop }); } await save(); render(); toast(o.date ? 'Часът е записан. Потвърди го със сервиза по телефона.' : 'Избрана. Уговори час по телефона.'); };
A.reqDel = id => confirmD('Да изтрия ли запитването с офертите?', 'Изтрий', async () => { for (const p of rq(id).photos) await rm(p); S.requests = S.requests.filter(r => r.id !== id); await save(); location.hash = '#/offers'; });
const ck = id => S.checks.find(c => c.id === id);
A.checkNew = async () => { const x = { id: uid(), date: today(), ans: {}, vin: '' }; S.checks.push(x); await save(); location.hash = '#/check/' + x.id; };
A.checkEdit = id => { const x = ck(id); form('Обявената кола', [['vin', 'VIN, 17 знака'], ['make', 'Марка', 'text', { half: 1 }], ['model', 'Модел', 'text', { half: 1 }], ['year', 'Година', 'num', { half: 1 }], ['km', 'Километри', 'num', { half: 1 }]], x, async o => { setVin(x, normVin(o.vin)); Object.assign(x, { make: o.make, model: o.model, year: o.year, km: o.km }); await save(); }); };
function setVin(x, v) { if (v !== x.vin) { delete x.regKm; delete x.regGtp; delete x.decMake; delete x.decYear; delete x.decTxt; delete x.recalls; } x.vin = v; const i = vinInfo(v); x.digit = i.ok && i.na ? i.digit : null; }
A.decode = async id => {
  const x = ck(id), i = vinInfo(x.vin || ''); if (!i.ok) return toast('Първо снимай или въведи VIN със 17 знака.');
  const vin = x.vin; toast('Питам базата на NHTSA…');
  try {
    const r = (await fetchT(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`)).Results[0]; if (x.vin !== vin) return;
    x.decMake = r.Make || i.make; x.decYear = i.na ? num(r.ModelYear) : 0;
    const dec = [r.Make, r.Model, i.na ? r.ModelYear : '', r.BodyClass, r.DisplacementL ? num(r.DisplacementL).toFixed(1) + ' л' : '', r.EngineCylinders ? r.EngineCylinders + ' цил.' : '', r.FuelTypePrimary, r.PlantCountry].filter(Boolean);
    x.decTxt = dec.length > 2 ? 'По VIN: ' + dec.join(', ') : 'Базата няма подробности за този VIN. Това е обичайно за европейски коли; провери при официален дилър.';
    x.make ||= r.Make || i.make; x.model ||= r.Model || ''; x.year ||= x.decYear;
    if (i.na && r.Model) try { const c = await fetchT(`https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(r.Make)}&model=${encodeURIComponent(r.Model)}&modelYear=${r.ModelYear}`); x.recalls = (c.results || []).slice(0, 40).map(q => `${q.Component}: ${String(q.Summary).slice(0, 260)}`); } catch { x.recalls = null; toast('Кампаниите за изтегляне не се заредиха. Опитай пак.'); }
    await save(); render();
  } catch { toast('Базата не отговаря. Опитай пак след малко.'); }
};
A.ans = async (id, v) => { const x = ck(id), [k, a] = v.split(':'); x.ans ||= {}; if (x.ans[k] === a) delete x.ans[k]; else x.ans[k] = a; await save(); const y = scrollY; await render(true); scrollTo(0, y); $(`[data-x="${v}"]`)?.focus({ preventScroll: true }); };
A.checkDel = id => confirmD('Да изтрия ли проверката?', 'Изтрий', async () => { S.checks = S.checks.filter(x => x.id !== id); await save(); location.hash = '#/buy'; });
A.checkBuy = async id => { const x = ck(id), c = { id: uid(), name: '', plate: '', make: x.make || '', model: x.model || '', year: x.year || 0, km: x.km || 0, kmDate: x.km ? today() : '', vin: x.vin, fuel: '', due: {}, oil: { everyKm: 10000, everyMonths: 12 } }; if (!c.make && !c.model) return toast('Първо въведи марка и модел.'); if (c.vin && S.cars.some(y => y.vin === c.vin)) return toast('Тази кола вече е в гаража.'); S.cars.push(c); await save(); location.hash = '#/car/' + c.id; };
A.bookCheck = id => { const x = ck(id); A.appt('', '', { what: 'Преглед преди покупка: ' + [x.make, x.model].filter(Boolean).join(' ') }); };
A.plate = id => { const x = S.plates.find(p => p.id === id); form('Желан номер', [['text', 'Номер, например PB1234AB', 'text', { req: 1 }], ['status', 'Състояние', 'select', { opts: { 'за проверка': 'За проверка', 'свободен при проверка': 'Свободен при проверка', 'зает': 'Зает', 'заявен в КАТ': 'Заявен в КАТ', 'мой': 'Мой' } }], ['note', 'Бележка']], x || {}, async o => { const t = normPlate(o.text); if (!plateOk(t)) { toast('Въведи област, 4 цифри и 2 букви (PB1234AB) или област и 6 знака по избор.'); return false; } if (x) Object.assign(x, o, { text: t }); else S.plates.push({ ...o, text: t, id: uid() }); await save(); }, x ? `<button type="button" class="del" data-act="plateDel" data-id="${esc(id)}">Изтрий</button>` : ''); };
A.plateDel = async id => { S.plates = S.plates.filter(p => p.id !== id); await save(); closeD(); render(); };
A.plateCopy = id => copy(S.plates.find(p => p.id === id).text);
A.appt = (id, _, pre) => { const a = S.appts.find(x => x.id === id); form('Час', [['what', 'За какво', 'text', { req: 1 }], ['date', 'Дата', 'date', { req: 1, half: 1 }], ['time', 'Час', 'time', { half: 1 }], ['place', 'Място']], a || pre || { what: 'КАТ, регистрация' }, async o => { if (a) Object.assign(a, o); else S.appts.push({ ...o, id: uid() }); await save(); toast('Запазено тук. Часът трябва да е потвърден и от самата служба или сервиз.'); }, a ? `<button type="button" class="del" data-act="apptDel" data-id="${esc(id)}">Изтрий</button>` : ''); };
A.apptDel = async id => { S.appts = S.appts.filter(p => p.id !== id); await save(); closeD(); render(); };
A.apptIcs = id => { const a = S.appts.find(x => x.id === id); ics([{ id: a.id, date: a.date, time: a.time, title: a.what, place: a.place }]); };
A.passport = id => {
  const c = car(id), E = S.entries.filter(e => e.carId === id && !FIXED.includes(e.type) && e.type !== 'fuel').sort((a, b) => a.date < b.date ? 1 : -1);
  show(`<h2 style="margin-top:0">Паспорт за продажба</h2><p>Избери какво вижда купувачът. Изпратеният линк не може да бъде отменен.</p><form id="pf"><label><input type="checkbox" name="vin">Покажи VIN</label><label><input type="checkbox" name="plate">Покажи рег. номер</label><label><input type="checkbox" name="cost">Покажи цените</label>${E.map(e => `<label><input type="checkbox" name="e" value="${esc(e.id)}" checked>${esc(e.title || TYPES[e.type])}, ${fd(e.date)}${e.photos?.length ? `<span style="display:block;margin:4px 0 0 30px;font-weight:400"><input type="checkbox" name="ph" value="${esc(e.id)}">и снимките (фактурите може да съдържат лични данни)</span>` : ''}</label>`).join('')}<div class="acts"><button type="button" data-act="passLink" data-id="${id}">Сподели линк</button><button type="button" class="sec" data-act="passFile" data-id="${id}">Файл със снимки</button><button type="button" class="sec" data-act="close">Отказ</button></div><p class="mut">Линкът е без снимки. Файлът съдържа избраните снимки и се отваря във всеки браузър.${isLocal() ? ' Линкът ще работи за други след качване в интернет.' : ''}</p></form>`);
};
function passData(id) { const f = $('#pf'), c = car(id), on = n => f.elements[n].checked, ids = n => $$(`input[name=${n}]:checked`, f).map(i => i.value), sel = ids('e'), ph = ids('ph'); const E = S.entries.filter(e => sel.includes(e.id)).sort((a, b) => a.date < b.date ? 1 : -1); return { E, ph, o: { name: [c.make, c.model, c.year || ''].filter(Boolean).join(' ') || c.name, info: [c.fuel, c.km ? kmf(c.km) : '', on('plate') && c.plate, on('vin') && c.vin ? 'VIN ' + c.vin : ''].filter(Boolean).join(', '), d: today(), e: E.map(e => ({ t: e.title || TYPES[e.type], d: e.date, k: e.km, p: e.place, n: e.note, c: on('cost') ? e.cost : 0 })) } }; }
A.passLink = async id => { const d = passData(id); await shareText(`Сервизна история на ${d.o.name}\n${await link('p', d.o)}`); };
A.passFile = async id => {
  const { E, ph, o } = passData(id); let h = '';
  for (const [i, e] of E.entries()) { h += `<section><h2>${esc(o.e[i].t)}</h2><p>${esc([fd(e.date), e.km ? kmf(e.km) : '', e.place, o.e[i].c ? eur(o.e[i].c) : '', e.note].filter(Boolean).join(', '))}</p>`; if (ph.includes(e.id)) for (const p of e.photos) { const d = await get(p); if (photoOk(d)) h += `<img alt="Снимка към записа" src="${d}">`; } h += '</section>'; }
  download('pasport.html', new Blob([`<!doctype html><html lang="bg"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(o.name)}</title><style>body{font:17px/1.5 sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#1d262b}section{border-top:1px solid #ccc}img{max-width:100%}</style><h1>${esc(o.name)}</h1><p>${esc(o.info)}</p><p>Данните са въведени от собственика. Към ${fd(o.d)}</p>${h}</html>`], { type: 'text/html' })); closeD();
};
A.backup = async () => { const photos = {}; for (const id of photoIds(S)) { const d = await get(id); if (d) photos[id] = d; } download(`jabka-${today()}.json`, new Blob([JSON.stringify({ app: 'jabka', state: S, photos })], { type: 'application/json' })); };
const photoIds = s => [...s.cars.flatMap(c => [c.photo, ...Object.values(c.views || {})]), ...s.entries.flatMap(e => e.photos || []), ...s.requests.flatMap(r => r.photos || []), ...s.checks.flatMap(x => [...Object.values(x.notes || {}), ...(x.records || [])].flatMap(o => o?.photos || []))].filter(Boolean);
async function restore(file) {
  let j; try { j = JSON.parse(await file.text()); const s = j.state; if (j.app !== 'jabka' || s.v !== 1 || !['cars', 'entries', 'requests', 'shops', 'plates', 'appts', 'checks'].every(k => Array.isArray(s[k]) && s[k].every(x => /^[\w-]{1,60}$/.test(x.id)))) throw 0; if (!s.checks.every(x => (x.records || []).every(r => /^[\w-]{1,60}$/.test(r.id)))) throw 0; if (![...s.cars, ...s.entries, ...s.requests, ...s.checks.flatMap(x => [...Object.values(x.notes || {}), ...(x.records || [])])].every(x => [x.photo, ...(x.photos || []), ...Object.values(x.views || {})].every(p => !p || /^ph:[\w-]{1,60}$/.test(p)))) throw 0; } catch { return toast('Това не е копие от Жабката.'); }
  confirmD(`Копието има ${j.state.cars.length} коли. То ще замени всичко, което е сега на устройството.`, 'Замени', async () => { const old = photoIds(S); for (const [k, d] of Object.entries(j.photos || {})) if (/^ph:[\w-]{1,60}$/.test(k) && photoOk(d)) await put(k, d); S = Object.assign(blank(), j.state); await save(); for (const k of old) if (!photoIds(S).includes(k)) await rm(k); toast('Възстановено'); });
}
A.demo = async () => {
  const c = { id: uid(), demo: true, name: 'Ескалейд (пример)', plate: 'PB1234AB', make: 'Cadillac', model: 'Escalade', year: 2015, fuel: 'Бензин/газ', body: 'suv', color: '#14181b', km: 148200, kmDate: today(), vin: '', due: { vignette: addDays(today(), 5), go: addDays(today(), 24), inspection: addDays(today(), 96), tax: addDays(today(), 190) }, oil: { date: addMonths(today(), -7), km: 139500, everyKm: 10000, everyMonths: 12 } };
  S.cars.push(c); const e = (m, km, type, title, cost, place = '') => S.entries.push({ id: uid(), carId: c.id, date: addMonths(today(), -m), km, type, title, cost, place, period: 12, photos: [] });
  e(7, 139500, 'oil', 'Масло и филтри', 165, 'Примерен сервиз'); e(5, 142000, 'tyres', 'Комплект летни гуми', 720); e(3, 144800, 'fuel', 'Гориво', 110); e(1, 147100, 'fuel', 'Гориво', 115); e(6, 0, 'insurance', 'Гражданска отговорност', 260); e(8, 0, 'vignette', 'Годишна винетка', 50);
  await save(); location.hash = '#/car/' + c.id;
};

/* ================= ПУСКАНЕ ================= */
const NAV = [['', 'Гараж', 'car'], ['map', 'Карта', 'map'], ['offers', 'Оферти', 'offers'], ['buy', 'Покупка', 'buy'], ['zone', 'Зона', 'park'], ['more', 'КАТ', 'more']];
let seq = 0;
async function render(keep) {
  const n = ++seq, [, v = '', a = '', b = ''] = location.hash.split('/');
  const cur = { car: '', gtp: '', req: 'offers', check: 'buy', walk: 'buy', cmp: 'buy' }[v] ?? v;
  $('#nav').innerHTML = NAV.map(([k, t, i]) => `<a href="#/${k}" ${k === cur ? 'aria-current="page"' : ''}>${ic(i)}${t}</a>`).join('');
  const h = v === 'z' ? await openLink(a, b) : (Object.hasOwn(V, v || 'garage') ? V[v || 'garage'] : V.none)(a);
  if (n !== seq) return; app.innerHTML = h; wireHome(); await fillPhotos(app); if (n === seq && !keep) fillPlaces();
}
addEventListener('hashchange', () => { closeD(); render(); scrollTo(0, 0); app.focus({ preventScroll: true }); });
document.addEventListener('click', async e => { const b = e.target.closest('[data-act]'); if (!b || !Object.hasOwn(A, b.dataset.act)) return; if (b.tagName === 'BUTTON' && b.closest('form')) e.preventDefault(); try { await A[b.dataset.act](b.dataset.id, b.dataset.x); } catch (x) { console.error(x); toast('Не стана: ' + (x.message || 'опитай пак')); } });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'city' && t.value) { mapPos = null; S.settings.city = t.value; await save(); render(); }
  if (t.id === 'restore' && t.files[0]) { const f = t.files[0]; t.value = ''; restore(f); }
  if (t.dataset.vin && t.files[0]) {
    const x = ck(t.dataset.vin), say = m => { const o = $('#ocr', app); if (o) o.textContent = m; };
    try { const v = await readVin(t.files[0], say); t.value = ''; if (!v) return say('Не разчетох 17 знака. Снимай по-отблизо и без отблясък или го въведи ръчно.'); form('Провери разчетения VIN', [['vin', 'Сравни всеки знак със снимката', 'text', { req: 1 }]], { vin: v }, async o => { setVin(x, normVin(o.vin)); x.vinOk = true; await save(); }); say(''); } catch (z) { say(z.message || 'Разчитането не успя.'); }
  }
});
bc.onmessage = async () => { await load(); if (!dlg.open && !location.hash.startsWith('#/z/') && !$('#app').contains(document.activeElement)) render(); };
(async () => {
  if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true }));
  try { await openDb(); await load(); } catch { app.innerHTML = '<h1>Няма достъп до паметта</h1><p>Изключи частния режим на браузъра и отвори отново.</p>'; return; }
  await render(); syncAll(); window.onSaved?.(); window.natSharedCheck?.(); if (!NATIVE && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { }); notify();
})();
