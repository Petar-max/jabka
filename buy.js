'use strict';
/* ---- Проверка преди покупка: воден оглед в шест стъпки ---- */
const ST = { ok: 'Изглежда добре', bad: 'Има проблем', svc: 'За сервиз', none: 'Не е проверено' };
const SRC = { seller: 'от продавача', me: 'от личен оглед', doc: 'от документ', shop: 'от сервиз' };
const STEPN = { pre: 'Преди огледа', look: 'Оглед на място', drive: 'Пробно каране', shop: 'Проверка в сервиз', pay: 'Преди да платиш' };
const SRC0 = { pre: 'seller', look: 'me', drive: 'me', shop: 'shop', pay: 'doc' };
const auto = x => x.gear === 'auto', comb = x => x.fuel !== 'Електричество', elp = x => ['Електричество', 'Хибрид'].includes(x.fuel);
/* [ключ, проверка, какво да гледаш, тежест, условие] */
const CKL = {
  pre: [['hist2', 'Сервизна история и фактури с километри', 'Добави ги по-горе. Датите и километрите трябва да растат заедно.', 2], ['hit', 'Имала ли е удар и какво е ремонтирано', 'Попитай направо и поискай снимки отпреди ремонта.', 3], ['drink', 'Харчи ли масло или антифриз', 'Питай колко долива и на колко километра.', 4, comb], ['next', 'Какво предстои за смяна', 'Масло, ремък, спирачки, гуми. Впиши цената, ако я знаеш.', 1], ['coldok', 'Уговорен е студен старт', 'Помоли колата да не се пали преди теб.', 2], ['shopok', 'Продавачът е съгласен на преглед в твой сервиз', 'При отказ е по-добре да пропуснеш колата.', 5], ['auct', 'Търсене на VIN за стари снимки от търг', 'За внос от САЩ или Канада. Чистият отчет може да пропусне щети, които не са отчетени.', 4, x => /^[1-5]/.test(x.vin || '') || x.imp === 'us']],
  look: [['vinmatch', 'VIN по колата съвпада с документите', 'Свери рамата, табелката и талона знак по знак.', 5], ['plate', 'Табелката и стикерите с VIN не са пипани', 'Гледай за драскотини, лепило и нови нитове.', 5], ['paint', 'Боята е еднаква и фугите са равни', 'Пребоядисана врата може да е козметика. Сравни с другата страна.', 2], ['bolts', 'Болтовете не са развивани', 'Калници, капак, врати и предно табло: драскана боя по главите на болтовете.', 3], ['weld', 'Няма ремонт по колони, прагове и носещи елементи', 'Следи от заварки и изправяне искат специализиран оглед.', 5], ['rust', 'Няма корозия по прагове, под и калници', 'Погледни и под стелките и резервната гума.', 3], ['cold', 'Студеният старт е равен, без продължително тракане', 'Слушай първите секунди и гледай празния ход.', 3, comb], ['smoke', 'Няма дим, който продължава след загряване', 'Син, гъст бял или черен дим е за сервиз.', 4, comb], ['lamp', 'Предупредителните лампи светват и угасват', 'Лампа, която изобщо не светва при контакт, също е проблем.', 4], ['airbag', 'Лампата на въздушните възглавници светва и угасва', '', 5], ['leak', 'Няма течове отдолу и в двигателя', '', 3], ['cool', 'Няма масло в антифриза и обратно', 'Отваряй само при студен двигател.', 5, comb], ['tyre', 'Гумите са с дълбок грайфер и износени равномерно', 'Неравномерното износване може да сочи геометрия или удар.', 2], ['cable', 'Кабелът и портът за зареждане са здрави', '', 2, elp]],
  drive: [['dr', 'Включва D и R на място без забавяне и удар', 'С крак на спирачката, на студено и на топло.', 4, auto], ['gear', 'Превключва плавно след загряване', 'Плавно потегляне и ускорение, без ритане и превъртане.', 4], ['light', 'Не придърпва и не тресе при леко подаване на газ', 'Запиши скоростта и оборотите, за да го повтори механикът.', 4, auto], ['clutch', 'Съединителят не приплъзва и не тресе', '', 3, x => x.gear === 'manual'], ['steer', 'Не дърпа настрани', 'На безопасен равен участък.', 3], ['brake', 'Не тресе при спиране', 'Спирай само когато зад теб няма коли.', 4], ['vib', 'Не вибрира при по-висока разрешена скорост', '', 2], ['susp', 'Окачването не тропа', '', 2], ['ac', 'Климатикът студи и топли', '', 1], ['elec', 'Камери, парктроник, стъкла и екрани работят', '', 1], ['trunk', 'Електрическият багажник работи', '', 1, x => x.awd === 'yes'], ['air', 'Въздушното окачване се вдига и не пада', 'Виж и как стои след престой.', 4, x => x.air === 'yes'], ['ev', 'Пробегът и мощността на батерията са нормални', 'Сравни показания пробег с процента заряд.', 4, elp]],
  shop: [['lift', 'Подемник: рама, под и следи от удар', '', 5], ['diag', 'Диагностика на всички модули', 'Двигател, кутия, ABS, въздушни възглавници.', 4], ['ready', 'Самопроверките на двигателя са завършени', 'Ако не са, питай дали скоро са трити грешки или е разкачан акумулатор.', 3, comb], ['play', 'Няма луфтове в окачване и кормилна', '', 3], ['leak2', 'Няма течове и корозия отдолу', '', 3], ['awd', '4×4 системата работи', '', 4, x => x.awd === 'yes'], ['airs', 'Въздушното окачване няма течове', '', 4, x => x.air === 'yes'], ['batt', 'Измерено състояние на батерията', '', 5, elp], ['fix', 'Оценка на предишните ремонти', '', 3], ['written', 'Писмена разбивка: веднага и по-късно', 'Снимай протокола към тази точка.', 2]],
  pay: [['owner', 'Продава собственикът или човек с пълномощно', 'Свери с талона и личната карта.', 5], ['lien', 'Проверено за залог, запор и лизинг', '', 5], ['gtp', 'Има валиден технически преглед', '', 2], ['contract', 'В договора са реалната цена, километри и дефекти', '', 3], ['both', 'Двете части на талона и всички ключове са налице', '', 2]]
};
const items = x => Object.entries(CKL).flatMap(([s, L]) => L.filter(i => !i[4] || i[4](x)).map(i => ({ s, k: i[0], t: i[1], h: i[2], w: i[3] })));
const nt = (x, k) => (x.notes ||= {})[k] ||= {};
const stOf = (x, k) => x.ans?.[k] && x.ans[k] !== 'none' ? x.ans[k] : 'none';
const recs = x => [...(x.records || [])].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.km - b.km);
/* Разминавания в историята */
function recFlags(x) {
  const R = recs(x).filter(r => r.km > 0), F = [];
  for (let i = 1; i < R.length; i++) if (R[i].km < R[i - 1].km) F.push(`Километрите намаляват: ${kmf(R[i - 1].km)} на ${fd(R[i - 1].date)} и ${kmf(R[i].km)} на ${fd(R[i].date)}.`);
  const m = R.reduce((a, r) => Math.max(a, r.km), 0); if (x.km && m > x.km) F.push(`Има запис с ${kmf(m)}, а обявените са ${kmf(x.km)}.`);
  for (let i = 1; i < R.length; i++) if (gap(R[i - 1].date, R[i].date) > 760) F.push(`Няма записи между ${fd(R[i - 1].date)} и ${fd(R[i].date)}.`);
  return F;
}
const verdict0 = verdict;
verdict = x => {
  const I = items(x), by = s => I.filter(i => stOf(x, i.k) === s), bad = by('bad'), svc = by('svc'), unk = by('none'), sig = [...verdict0({ ...x, ans: {} }).sig, ...recFlags(x)];
  const back = recFlags(x).some(f => !f.startsWith('Няма записи')) || (x.regKm && x.km && x.regKm > x.km), crit = bad.filter(i => i.w >= 5);
  const susp = x.digit === false || sig.some(s => /^VIN показва|прегледът е изтекъл|необичайно малко/.test(s));
  let t, l;
  if (stOf(x, 'vinmatch') === 'bad') { l = 'red'; t = 'VIN не съвпада. Не плащай, преди да се изясни'; }
  else if (back) { l = 'red'; t = 'Километрите не излизат. Не плащай, преди да се изясни'; }
  else if (crit.length) { l = 'red'; t = 'Не купувай, преди сериозните проблеми да бъдат изяснени'; }
  else if (bad.reduce((s, i) => s + i.w, 0) >= 10) { l = 'red'; t = 'Висок риск по това, което си отбелязал'; }
  else if (unk.length > I.length / 2) { l = 'amber'; t = 'Още няма достатъчно данни за становище'; }
  else if (svc.length) { l = 'amber'; t = 'Има неща за сервиз преди капаро'; }
  else if (bad.length || susp || unk.some(i => i.w >= 4)) { l = 'amber'; t = 'Има въпроси за изясняване преди капаро'; }
  else { l = 'green'; t = 'Няма отбелязани сериозни сигнали'; }
  return { t, l, bad, svc, unk, sig, n: I.length, I };
};
/* Общо = само числа с потвърдена цена; останалото стои отделно. */
function buyCost(x) {
  const c = x.costs || {}, f = items(x).filter(i => ['bad', 'svc'].includes(stOf(x, i.k))), w = f.filter(i => num(x.notes?.[i.k]?.cost) > 0), rep = w.reduce((s, i) => s + num(x.notes[i.k].cost), 0);
  return { price: num(x.price), first: num(c.first), tyres: num(c.tyres), other: num(c.other), rep, w, open: f.filter(i => !(num(x.notes?.[i.k]?.cost) > 0)), total: num(x.price) + num(c.first) + num(c.tyres) + num(c.other) + rep };
}
const ckName = x => [x.make, x.model, x.year || ''].filter(Boolean).join(' ') || x.vin || 'Кола без име';
const DEC = { talk: 'Преговарям', again: 'Повторна проверка', skip: 'Пропускам', bought: 'Купена' };
V.buy = () => `<h1>Проверка преди покупка</h1><p>Добави кола от обява, мини през водения оглед и виж какво остава за изясняване и колко реално ще струва.</p><div class="acts">${btn('checkNew', 'Добави кола', '', '')}${S.checks.length > 1 ? '<a class="btn sec" href="#/cmp">Сравни две коли</a>' : ''}</div><a class="row nav" href="#/guide">${ic('guide')}<div>Наръчник: най-важното при покупка</div></a>${[...S.checks].reverse().map(x => { const v = verdict(x), c = buyCost(x); return `<a class="row" href="#/check/${x.id}"><div><b>${esc(ckName(x))}</b><span class="mut">${esc([x.price ? 'общо ' + eur(c.total) : '', x.km ? kmf(x.km) : '', DEC[x.decision] || ''].filter(Boolean).join(', '))}</span></div><span class="tag ${v.l}">${v.n - v.unk.length}/${v.n} проверени</span></a>`; }).join('')}`;
V.check = id => {
  const x = ck(id); if (!x) return V.none(); const v = verdict(x), c = buyCost(x), i = x.vin ? vinInfo(x.vin) : null, R = recs(x), fl = recFlags(x);
  const step = (n, s) => { const L = v.I.filter(q => q.s === s), d = L.filter(q => stOf(x, q.k) !== 'none').length, b = L.filter(q => stOf(x, q.k) === 'bad').length; return `<a class="row nav" href="#/walk/${id}/${s}"><div><b>${n}. ${STEPN[s]}</b><span class="mut">${d} от ${L.length} проверени${b ? ', проблеми: ' + b : ''}</span></div></a>`; };
  return `<h1>${esc(ckName(x))}</h1><p class="mut">${esc([x.engine, x.gear === 'auto' ? 'автоматик' : x.gear === 'manual' ? 'ръчна кутия' : '', x.km ? kmf(x.km) : '', x.price ? eur(num(x.price)) : ''].filter(Boolean).join(', '))}</p>${listing(x.url) ? ext(['Отвори обявата', listing(x.url)]) : ''}
  <div class="note ${v.l === 'amber' ? '' : v.l}"><b>${v.t}</b>${v.sig.length ? `<ul>${v.sig.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</div>
  <h2>1. Кола и VIN</h2>${x.vin ? `<p><b style="font-size:20px;letter-spacing:.04em;overflow-wrap:anywhere">${esc(x.vin)}</b><br>${i.ok ? esc([i.make, i.country, i.na ? (i.digit ? 'контролната цифра е вярна' : 'контролната цифра не излиза') : ''].filter(Boolean).join(', ')) : 'VIN трябва да има 17 знака, без I, O и Q.'}</p>${x.vinOk ? '<p class="mut">VIN е потвърден от теб.</p>' : ''}` : '<p>Снимай VIN от автомобила или талона и го потвърди.</p>'}${x.decTxt ? `<p>${esc(x.decTxt)}</p>` : ''}
  <div class="acts"><label class="btn pickb ${x.vin ? 'sec' : ''}">Снимай VIN<input type="file" accept="image/*" capture="environment" data-vin="${id}" aria-label="Снимай VIN сега"></label><label class="btn sec pickb">Качи от снимки<input type="file" accept="image/*" data-vin="${id}" aria-label="Качи снимка на VIN"></label>${btn('checkEdit', 'Данни за колата', id)}</div><span id="ocr" class="mut"></span>
  ${i?.ok ? `<div class="acts">${btn('decode', 'Разчети VIN', id)}${btn('evin', 'Преглед и километри от ИААА', id, 'sec', 'check|' + id)}${ext(['Търси VIN в Google', 'https://www.google.com/search?q=' + encodeURIComponent('"' + x.vin + '"')])}</div>` : ''}${x.regKm || x.regGtp ? `<p>ИААА: ${esc([x.regKm ? kmf(x.regKm) : '', x.regGtp ? 'преглед до ' + fd(x.regGtp) : ''].filter(Boolean).join(', '))}</p>` : ''}
  ${x.recalls?.length ? `<details><summary>Кампании за изтегляне за модела в САЩ: ${x.recalls.length}</summary><ul>${x.recalls.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="mut">От NHTSA, на английски. За конкретния VIN питай дилър.</p></details>` : ''}
  <h2>История</h2>${R.map(r => `<div class="row"><div><b>${esc(r.what || 'Запис')}</b><span class="mut">${esc([fd(r.date), r.km ? kmf(r.km) : '', SRC[r.src]].filter(Boolean).join(', '))}</span>${thumbs(r.photos)}</div>${btn('rec', 'Отвори', id, 'sec', r.id)}</div>`).join('') || '<p>Добави фактури или VIN отчет. Подреждам ги по дата и маркирам разминавания.</p>'}${fl.map(f => `<p class="note ${f.startsWith('Няма') ? '' : 'red'}">${esc(f)}</p>`).join('')}<div class="acts">${btn('rec', 'Добави фактура или отчет', id)}</div>
  <h2>Воден оглед</h2>${step(2, 'pre')}${step(3, 'look')}${step(4, 'drive')}${step(5, 'shop')}${shopH(x)}${step(6, 'pay')}
  <h2>Решение</h2>${reportH(x, v, c)}
  <div class="acts">${Object.entries(DEC).slice(0, 3).map(([k, t]) => `<button data-act="dec" data-id="${id}" data-x="${k}" class="${x.decision === k ? '' : 'sec'}" aria-pressed="${x.decision === k}">${t}</button>`).join('')}${btn('checkBuy', 'Купих колата', id, '')}</div>
  <p class="mut">Становището е по това, което си отбелязал, и не потвърждава състоянието или историята на колата.</p><div class="acts">${btn('checkDel', 'Изтрий проверката', id, 'del')}</div>`;
};
const listing = u => { try { const p = new URL(u); return /^https?:$/.test(p.protocol) ? p.href : ''; } catch { return ''; } };
function shopH(x) {
  const s = S.shops.find(q => q.id === x.shop), l = verdict(x).svc.length + verdict(x).bad.length;
  return `<div class="card"><b>Сервиз за прегледа</b><p class="mut" style="margin:4px 0 0">${s ? esc([s.name, s.phone].filter(Boolean).join(', ')) : 'Избери сервиз, който познава двигателя и кутията.'}</p><div class="acts" style="margin-bottom:0">${S.shops.length ? btn('ckShop', s ? 'Смени' : 'Избери', x.id) : ''}<a class="btn sec" href="#/map">Сервизи наблизо</a>${s && tel(s.phone) ? `<a class="btn sec" href="tel:${tel(s.phone)}">Обади се</a>` : ''}${btn('bookCheck', 'Запиши час', x.id)}${l ? btn('ckList', 'Прати списък на сервиза', x.id, '') : ''}</div></div>`;
}
const noteLine = (x, i) => { const n = x.notes?.[i.k] || {}, own = [n.n, n.when ? 'кога: ' + n.when : ''].filter(Boolean).join(', '); return own ? `„${own}“ към точка „${i.t}“` : `Точка „${i.t}“`; };
function reportH(x, v, c) {
  const open = [...c.open, ...v.unk.filter(i => i.w >= 4)], now = c.w.filter(i => x.notes[i.k].pr !== 'later'), later = c.w.filter(i => x.notes[i.k].pr === 'later');
  const r = (t, n) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:4px 0"><span>${esc(t)}</span><b style="white-space:nowrap">${eur(n)}</b></div>`;
  return `${stOf(x, 'vinmatch') === 'bad' ? '<div class="note red"><b>VIN не съвпада с документите. Не плащай и не давай капаро.</b></div>' : ''}<div class="card">${r('Цена по обявата', c.price)}${r('Първоначално обслужване', c.first)}${r('Гуми и спирачки', c.tyres)}${c.other ? r('Прехвърляне и такси', c.other) : ''}${now.map(i => r(i.t, num(x.notes[i.k].cost))).join('')}${later.map(i => r(i.t + ' (може да чака)', num(x.notes[i.k].cost))).join('')}<hr style="border:0;border-top:1px solid var(--line)"><p class="mut" style="margin:6px 0">Общо по потвърдените разходи</p><div class="tot">${eur(c.total)}</div>${btn('ckCost', 'Въведи разходи', x.id)}</div>
  ${open.length ? `<div class="note"><b>За доуточняване преди капаро</b><ul style="padding-left:20px;margin:8px 0 0">${open.map(i => `<li>${esc(noteLine(x, i))} <span class="mut">(${ST[stOf(x, i.k)].toLowerCase()}${stOf(x, i.k) === 'none' ? '' : ', ' + (SRC[x.notes?.[i.k]?.src] || SRC[SRC0[i.s]])})</span></li>`).join('')}</ul></div>` : ''}`;
}
/* една проверка на екран */
V.walk = id => {
  const x = ck(id); if (!x) return V.none(); const [, , , s, n_] = location.hash.split('/'), L = items(x).filter(i => i.s === s); if (!L.length) return V.none();
  if (n_ === undefined) { const f = Math.max(0, L.findIndex(i => stOf(x, i.k) === 'none')); return walkH(x, s, L, f); }
  return walkH(x, s, L, Math.min(L.length - 1, Math.max(0, parseInt(n_) || 0)));
};
function walkH(x, s, L, n) {
  const i = L[n], o = x.notes?.[i.k] || {}, st = stOf(x, i.k), prob = ['bad', 'svc'].includes(st);
  return `<p class="mut"><a href="#/check/${x.id}">${esc(ckName(x))}</a><br>${STEPN[s]}, ${n + 1} от ${L.length}</p><div class="prog" style="margin:0 0 20px;background:var(--card2)"><i style="width:${(n + 1) / L.length * 100}%"></i></div><h1>${esc(i.t)}</h1>${i.h ? `<p>${esc(i.h)}</p>` : ''}
  <div class="st4">${Object.entries(ST).map(([k, t]) => `<button data-act="wSt" data-id="${x.id}" data-x="${i.k}|${k}" aria-pressed="${st === k}" class="sec s-${k}">${t}</button>`).join('')}</div>
  <div id="wk" data-c="${x.id}" data-k="${i.k}"><div class="f2">${fieldH(['n', 'Бележка', 'area'], o.n)}${s === 'drive' && prob ? fieldH(['when', 'Кога се появява (скорост, обороти, топло/студено)', 'text'], o.when) : ''}${prob ? fieldH(['cost', 'Цена за ремонт (€)', 'num', { half: 1 }], o.cost) + fieldH(['pr', 'Спешност', 'select', { half: 1, opts: { now: 'Веднага', later: 'Може да чака' } }], o.pr || 'now') : ''}${fieldH(['src', 'Откъде е информацията', 'select', { opts: SRC }], o.src || SRC0[s])}${photoBox('wp', 'Снимка към точката', {})}</div>${thumbs(o.photos)}${o.photos?.length ? `<div class="acts">${btn('wDelPh', 'Махни последната снимка', x.id, 'del', i.k)}</div>` : ''}</div>
  <div class="acts">${n ? `<a class="btn sec" href="#/walk/${x.id}/${s}/${n - 1}">Назад</a>` : ''}${n < L.length - 1 ? `<a class="btn" href="#/walk/${x.id}/${s}/${n + 1}">Напред</a>` : `<a class="btn" href="#/check/${x.id}">Готово</a>`}<a class="btn sec" href="#/check/${x.id}">Към колата</a></div>`;
}
function wGrab() { const w = $('#wk'); if (!w) return null; const x = ck(w.dataset.c); if (!x) return null; const o = nt(x, w.dataset.k); for (const e of $$('[name]', w)) o[e.name] = e.name === 'cost' ? num(e.value) : e.value.trim(); return x; }
document.addEventListener('change', async e => { if (e.target.closest('#wk') && e.target.name) { if (wGrab()) await save(); } });
document.addEventListener('click', e => { if (e.target.closest('#app a') && wGrab()) save(); }, true);
document.addEventListener('picked', async e => {
  const w = e.target.closest?.('#wk'); if (!w || e.target.dataset.pick !== 'wp') return; const F = e.target._files; e.target._files = [];
  try { wGrab(); const x = ck(w.dataset.c), ids = await addPhotos(F), o = nt(x, w.dataset.k); o.photos = [...(o.photos || []), ...ids]; await save(); if (w.isConnected) { const y = scrollY; await render(true); scrollTo(0, y); } toast('Снимката е запазена'); } catch (z) { toast(z.message); }
});
A.wSt = async (id, v) => { const [k, s] = v.split('|'), x = ck(id); wGrab(); (x.ans ||= {})[k] = s; if (s === 'none') delete x.ans[k]; const w = location.hash.split('/'); await save(); if (w.length < 5) { const L = items(x).filter(i => i.s === w[3]); history.replaceState(null, '', `#/walk/${id}/${w[3]}/${L.findIndex(i => i.k === k)}`); } const y = scrollY; await render(true); scrollTo(0, y); $(`[data-x="${v}"]`)?.focus({ preventScroll: true }); };
A.wDelPh = async (id, k) => { wGrab(); const o = nt(ck(id), k), p = o.photos.pop(); await rm(p); await save(); await render(true); };
A.rec = (id, rid) => {
  const x = ck(id), r = x.records?.find(q => q.id === rid);
  form('Фактура или отчет', [['photos', 'Снимка', 'photos'], ['date', 'Дата', 'date', { req: 1, half: 1, max: today() }], ['km', 'Километри', 'num', { half: 1 }], ['what', 'Какво е записано'], ['src', 'Източник', 'select', { opts: { doc: 'документ', seller: 'продавача', shop: 'сервиз' } }]], r || { src: 'doc' }, async o => {
    const p = await addPhotos(o.photos), n = { ...o, km: Math.round(o.km), photos: [...(r?.photos || []), ...p] }; if (r) Object.assign(r, n); else (x.records ||= []).push({ ...n, id: uid() }); await save();
  }, `${r ? thumbs(r.photos) : ''}<div class="acts"><button type="button" class="sec" data-act="readRec">Разчети снимката</button>${r ? btn('recDel', 'Изтрий', id, 'del', rid) : ''}</div><p id="ocr" class="mut"></p>`);
  fillPhotos(dlg);
};
A.readRec = async () => { const f = $('form', dlg), file = picked(f, 'photos')[0], say = t => { const e = $('#ocr', dlg); if (e) e.textContent = t; }; if (!file) return toast('Първо избери снимка.'); try { const r = readInvoice(await ocr(await shrink(file, 2000), 'inv', say)); if (!f.isConnected) return; if (r.date) f.elements.date.value = r.date; if (r.km) f.elements.km.value = r.km; say(r.date || r.km ? 'Провери датата и километрите.' : 'Не разчетох данните. Въведи ги ръчно.'); } catch (z) { say(z.message || 'Разчитането не успя.'); } };
A.recDel = async (id, rid) => { const x = ck(id), r = x.records.find(q => q.id === rid); for (const p of r.photos || []) await rm(p); x.records = x.records.filter(q => q.id !== rid); await save(); closeD(); await render(true); };
const YN = { '': 'Не знам', yes: 'Да', no: 'Не' };
A.checkEdit = id => {
  const x = ck(id);
  form('Данни за колата', [['url', 'Линк към обявата'], ['price', 'Цена по обявата (€)', 'num', { half: 1 }], ['km', 'Обявени километри', 'num', { half: 1 }], ['make', 'Марка', 'text', { half: 1 }], ['model', 'Модел', 'text', { half: 1 }], ['year', 'Година', 'num', { half: 1 }], ['engine', 'Двигател', 'text', { half: 1 }], ['fuel', 'Гориво', 'select', { half: 1, opts: { '': 'Не знам', Бензин: 'Бензин', Дизел: 'Дизел', 'Бензин/газ': 'Бензин/газ', Хибрид: 'Хибрид', Електричество: 'Електричество' } }], ['gear', 'Скоростна кутия', 'select', { half: 1, opts: { '': 'Не знам', auto: 'Автоматична', manual: 'Ръчна' } }], ['awd', '4×4', 'select', { half: 1, opts: YN }], ['air', 'Въздушно окачване', 'select', { half: 1, opts: YN }], ['imp', 'Внос', 'select', { opts: { '': 'Не знам', bg: 'Нова от България', eu: 'Европа', us: 'САЩ или Канада', other: 'Друга държава' } }], ['vin', 'VIN, 17 знака']], x, async o => {
    if (o.url && !listing(o.url)) { toast('Линкът трябва да започва с https://'); return false; }
    const v = normVin(o.vin); if (v !== x.vin) x.vinOk = false; setVin(x, v); if (v.length === 17) x.vinOk = true; delete o.vin; Object.assign(x, o); await save();
  });
};
A.checkNew = async () => { const x = { id: uid(), date: today(), ans: {}, notes: {}, records: [], vin: '' }; S.checks.push(x); await save(); location.hash = '#/check/' + x.id; setTimeout(() => A.checkEdit(x.id), 250); };
A.checkDel = id => confirmD('Да изтрия ли проверката с бележките и снимките? Това не може да се върне.', 'Изтрий', async () => { for (const p of ckPhotos(ck(id))) await rm(p); S.checks = S.checks.filter(x => x.id !== id); await save(); location.hash = '#/buy'; });
const ckPhotos = x => [...Object.values(x.notes || {}), ...(x.records || [])].flatMap(o => o?.photos || []);
A.ckCost = id => { const x = ck(id); form('Разходи', [['price', 'Цена по обявата', 'num', { half: 1 }], ['first', 'Първоначално обслужване', 'num', { half: 1 }], ['tyres', 'Гуми и спирачки', 'num', { half: 1 }], ['other', 'Прехвърляне и такси', 'num', { half: 1 }]], { price: x.price, ...x.costs }, async o => { x.price = o.price; delete o.price; x.costs = o; await save(); }, '<p class="mut">Ремонтите се добавят от точките с въведена цена.</p>'); };
A.ckShop = id => form('Сервиз за прегледа', [['s', 'Сервиз', 'select', { opts: Object.fromEntries(S.shops.map(s => [s.id, s.name])) }]], { s: ck(id).shop }, async o => { ck(id).shop = o.s; await save(); });
A.bookCheck = id => { const x = ck(id); A.appt('', '', { what: 'Преглед преди покупка: ' + ckName(x), place: S.shops.find(s => s.id === x.shop)?.name || '' }); };
A.ckList = async id => { const x = ck(id), v = verdict(x); await shareText(`Преглед преди покупка: ${ckName(x)}${x.engine ? ', ' + x.engine : ''}${x.km ? ', ' + kmf(x.km) : ''}\n${x.vin ? 'VIN: ' + x.vin + '\n' : ''}\nМоля да проверите:\n${[...v.bad, ...v.svc].map((i, n) => `${n + 1}. ${noteLine(x, i)}`).join('\n')}\n\nМоля и за подемник, диагностика на всички модули и писмена разбивка кое е спешно и кое може да чака.`); };
A.dec = async (id, k) => { const x = ck(id); x.decision = x.decision === k ? '' : k; await save(); await render(true); };
A.checkBuy = async id => {
  const x = ck(id); if (!x.make && !x.model) return toast('Първо въведи марка и модел.'); if (x.vin && S.cars.some(c => c.vin === x.vin)) return toast('Тази кола вече е в гаража.');
  const go = async () => {
    const c = { id: uid(), name: '', plate: '', make: x.make || '', model: x.model || '', year: x.year || 0, km: x.km || 0, kmDate: x.km ? today() : '', vin: x.vin || '', fuel: x.fuel || '', body: x.awd === 'yes' ? 'suv' : 'sedan', color: '#14181b', due: x.regGtp ? { inspection: x.regGtp } : {}, oil: { everyKm: 10000, everyMonths: 12 } };
    S.cars.push(c); for (const r of x.records || []) { S.entries.push({ id: uid(), carId: c.id, date: r.date, km: r.km, type: 'service', title: r.what || 'Запис отпреди покупката', cost: 0, period: 12, place: '', note: 'Преди покупката, ' + (SRC[r.src] || ''), photos: r.photos || [] }); r.photos = []; }
    x.decision = 'bought'; curCar = c.id; await save(); location.hash = '#/car/' + c.id; toast('Колата е в гаража. Добави номера, документите и маслото.');
  };
  const v = verdict(x); if (v.l !== 'red') return go(); confirmD(v.t + '. Да добавя ли колата в гаража въпреки това?', 'Да, купих я', go);
};
/* сравнение на две */
let cmp = [];
V.cmp = () => {
  const L = S.checks; if (L.length < 2) return '<h1>Сравнение</h1><p>Нужни са поне две коли.</p><a class="btn" href="#/buy">Към колите</a>';
  let a = ck(cmp[0]) || L[L.length - 1], b = ck(cmp[1]); if (!b || b === a) b = [...L].reverse().find(x => x !== a); cmp = [a.id, b.id];
  const sel = (n, x) => `<select data-cmp="${n}" aria-label="Кола ${n + 1}">${L.map(q => `<option value="${esc(q.id)}" ${q === x ? 'selected' : ''}>${esc(ckName(q))}</option>`).join('')}</select>`, X = [a, b].map(x => ({ x, v: verdict(x), c: buyCost(x) }));
  const row = (t, f) => `<tr><th scope="row">${t}</th>${X.map(q => `<td>${f(q)}</td>`).join('')}</tr>`;
  return `<h1>Сравнение</h1><div class="f2" style="margin-bottom:14px">${sel(0, a)}${sel(1, b)}</div><table class="cmp"><tbody>${row('Цена', q => q.c.price ? eur(q.c.price) : 'няма')}${row('Разходи', q => eur(q.c.total - q.c.price))}${row('Общо', q => `<b>${eur(q.c.total)}</b>`)}${row('Километри', q => q.x.km ? kmf(q.x.km) : 'няма')}${row('Година', q => esc(q.x.year || 'няма'))}${row('Проверени', q => `${q.v.n - q.v.unk.length} от ${q.v.n}`)}${row('Проблеми', q => q.v.bad.length)}${row('За сервиз', q => q.v.svc.length)}${row('Без цена', q => q.c.open.length)}${row('Становище', q => `<span class="tag ${q.v.l}" style="white-space:normal;display:inline-block">${q.v.t}</span>`)}${row('Решение', q => DEC[q.x.decision] || 'няма')}</tbody></table><p class="mut">Сумата е вярна само за точките с въведена цена. Сравнявай и колко е проверено.</p><div class="acts">${X.map(q => `<a class="btn sec" href="#/check/${q.x.id}">${esc(ckName(q.x))}</a>`).join('')}</div>`;
};
document.addEventListener('change', e => { const n = e.target.dataset.cmp; if (n === undefined) return; cmp[+n] = e.target.value; if (cmp[0] === cmp[1]) cmp[1 - n] = ''; if (!cmp[0]) cmp[0] = S.checks.find(x => x.id !== cmp[1])?.id; render(true); });
