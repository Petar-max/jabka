'use strict';
const NATIVE=/JabkaAndroid/.test(navigator.userAgent);
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID();
const num=v=>{const n=parseFloat(String(v??'').replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:0};
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date());
const dt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'');
const days=s=>Math.round((dt(s)-dt(today()))/864e5);
const addMonths=(s,n)=>{const d=dt(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d)};
const addDays=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const fd=s=>isDate(s)?s.split('-').reverse().join('.')+'\u00a0г.':'';
const eur=n=>new Intl.NumberFormat('bg-BG',{style:'currency',currency:'EUR'}).format(n);
const kmf=n=>new Intl.NumberFormat('bg-BG').format(Math.round(n))+' км';
const C2L={А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',У:'Y',Х:'X'};
const normPlate=s=>String(s||'').toUpperCase().replace(/[\s-]/g,'').replace(/[А-Я]/g,c=>C2L[c]||c);
const plateOk=p=>/^[ABEKMHOPCTYX]{1,2}[0-9ABEKMHOPCTYX]{6}$/.test(p);

/* ---- съхранение: IndexedDB на устройството ---- */
const blank=()=>({v:1,cars:[],entries:[],requests:[],shops:[],plates:[],appts:[],checks:[],settings:{city:'Пловдив'}});
let S=blank(),db;
const bc=new BroadcastChannel('jabka');
const p=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openDb(){const r=indexedDB.open('jabka',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');db=await p(r)}
const get=k=>p(db.transaction('kv').objectStore('kv').get(k));
const put=(k,v)=>new Promise((ok,no)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});
const rm=k=>p(db.transaction('kv','readwrite').objectStore('kv').delete(k));
const load=async()=>{S=Object.assign(blank(),await get('state')||{})};
const save=async()=>{await put('state',S);bc.postMessage(1);try{window.onSaved?.()}catch{}};
const photoOk=d=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d||'');
async function shrink(file,max=1600){
  let im;try{im=await createImageBitmap(file)}catch{throw Error('Снимката не може да се прочете. Пробвай с JPG или PNG.')}
  const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.max(1,im.width*k);c.height=Math.max(1,im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}
async function addPhoto(file){const id='ph:'+uid();await put(id,await shrink(file));return id}
async function addPhotos(fl){const o=[];for(const f of fl||[])o.push(await addPhoto(f));return o}
async function photoFile(id,name){const b=atob((await get(id)).split(',')[1]);return new File([Uint8Array.from(b,c=>c.charCodeAt(0))],name,{type:'image/jpeg'})}

/* ---- линкове с данни след #, които не стигат до сървър ---- */
async function pack(o){const s=new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const a=new Uint8Array(await new Response(s).arrayBuffer());let t='';for(const b of a)t+=String.fromCharCode(b);return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')}
async function unpack(t){if(t.length>60000)throw Error('дълъг линк');const a=Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const r=new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let n=0,parts=[];
  for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>400000){r.cancel();throw Error('твърде голям')}parts.push(value)}
  return JSON.parse(await new Blob(parts).text())}
const link=async(k,o)=>(NATIVE?'https://petar-max.github.io/jabka/':location.href.split('#')[0])+'#/z/'+k+'/'+await pack(o);
const isLocal=()=>['localhost','127.0.0.1'].includes(location.hostname);

/* ---- срокове ---- */
const DUE={vignette:'Винетка',go:'Гражданска отговорност',casco:'Каско',inspection:'Технически преглед',tax:'Данък'};
function dues(c){const o=[];
  for(const k in DUE)if(isDate(c.due?.[k])){const n=days(c.due[k]);o.push({k,car:c,name:DUE[k],date:c.due[k],n,txt:dayTxt(n),lvl:n<0||n<=7?'red':n<=30?'amber':'green'})}
  for(const k in c.inst||{}){const x=(Array.isArray(c.inst[k])?c.inst[k]:[]).filter(x=>!x.paid&&isDate(x.d)).sort((a,b)=>a.d<b.d?-1:1)[0];if(x&&DUE[k]){const n=days(x.d);o.push({k:"inst"+k,car:c,name:"Вноска "+DUE[k],date:x.d,n,txt:dayTxt(n),lvl:n<0||n<=7?"red":n<=30?"amber":"green"})}}
  const oil=c.oil;
  if(oil&&(isDate(oil.date)||oil.km)){
    const date=isDate(oil.date)?addMonths(oil.date,oil.everyMonths||12):'',n=date?days(date):9999;
    const nextKm=oil.km?oil.km+(oil.everyKm||10000):0,left=nextKm?nextKm-(c.km||0):1e9;
    // по-спешното от двете: дата или километри
    const byKm=left<=0?-1:left<=500?7:left<=1500?30:9998;
    const lvl=n<0||left<=0||n<=7||left<=500?'red':n<=30||left<=1500?'amber':'green';
    const t=[];if(nextKm)t.push(left>=0?'след '+kmf(left):'просрочено с '+kmf(-left));if(date)t.push(dayTxt(n));
    o.push({k:'oil',car:c,name:'Смяна на масло',date,n:Math.min(n,byKm),txt:t.join(' / '),nextKm,lvl})}
  const g=c.gear;
  if(g?.km){const nextKm=g.km+(g.every||40000),left=nextKm-(c.km||0);o.push({k:'gear',car:c,name:'Масло скоростна кутия',date:'',n:left<=0?-1:left<=1000?7:left<=3000?30:9998,txt:left>=0?'след '+kmf(left):'просрочено с '+kmf(-left),nextKm,lvl:left<=0||left<=1000?'red':left<=3000?'amber':'green'})}
  return o.sort((a,b)=>a.n-b.n)}
const dayTxt=n=>n<0?`изтече преди ${-n} ${n===-1?'ден':'дни'}`:n===0?'изтича днес':n===1?'изтича утре':`след ${n} дни`;
const allDues=()=>S.cars.flatMap(dues).sort((a,b)=>a.n-b.n);

/* ---- разходи ---- */
const TYPES={oil:'Смяна на масло',service:'Ремонт / обслужване',tyres:'Гуми',fuel:'Гориво',insurance:'Застраховка',tax:'Данък',vignette:'Винетка',other:'Друго'};
const FIXED=['insurance','tax','vignette'];
function costs(c){const from=addMonths(today(),-12),E=S.entries.filter(e=>e.carId===c.id&&e.date<=today());
  const cat={},vari=E.filter(e=>!FIXED.includes(e.type)&&e.date>=from&&e.cost>0);
  const first=vari.reduce((m,e)=>e.date<m?e.date:m,today()),months=Math.max(1,-days(first)/30.44);
  for(const e of vari)cat[e.type]=(cat[e.type]||0)+e.cost/months;
  for(const e of E)if(FIXED.includes(e.type)&&e.cost>0&&addMonths(e.date,e.period||12)>today())cat[e.type]=(cat[e.type]||0)+e.cost/(e.period||12);
  const month=Object.values(cat).reduce((a,b)=>a+b,0);
  const r=E.filter(e=>e.km>0).map(e=>({d:e.date,km:e.km}));if(c.km&&isDate(c.kmDate))r.push({d:c.kmDate,km:c.km});
  const w=r.filter(x=>x.d>=from).sort((a,b)=>a.d<b.d?-1:1),f=w[0],l=w[w.length-1];
  const dd=f&&l?-days(f.d)+days(l.d):0,perMonth=dd>=14&&l.km-f.km>=100?(l.km-f.km)/dd*30.44:0;
  return{cat,month,kmMonth:perMonth,perKm:perMonth&&month?month/perMonth:0}}

/* ---- календар ---- */
function ics(list){const z=t=>String(t).replace(/[\;,]/g,m=>'\\'+m).replace(/\r?\n/g,'\\n');
  const fold=s=>{let o='',n=0;for(const ch of s){const b=new Blob([ch]).size;if(n+b>73){o+='\r\n ';n=1}o+=ch;n+=b}return o};
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Jabka//BG'];
  for(const e of list){const d=e.date.replace(/-/g,'');L.push('BEGIN:VEVENT','UID:'+e.id+'@jabka','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),e.time?`DTSTART:${d}T${e.time.replace(':','')}00`:'DTSTART;VALUE=DATE:'+d,fold('SUMMARY:'+z(e.title)));
    if(e.place)L.push(fold('LOCATION:'+z(e.place)));
    for(const a of e.time?['-P1D','-PT2H']:['-P14D','-P3D'])L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Reminder','TRIGGER:'+a,'END:VALARM');L.push('END:VEVENT')}
  L.push('END:VCALENDAR');download('srokove.ics',new Blob([L.join('\r\n')],{type:'text/calendar'}))}
function download(n,b){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

/* ---- VIN ---- */
const WMI={WVW:'Volkswagen',WV1:'Volkswagen',WV2:'Volkswagen',WAU:'Audi',WUA:'Audi',WBA:'BMW',WBS:'BMW M',WBY:'BMW',WDB:'Mercedes-Benz',WDD:'Mercedes-Benz',WDC:'Mercedes-Benz',W1K:'Mercedes-Benz',W1N:'Mercedes-Benz',W0L:'Opel',W0V:'Opel',WP0:'Porsche',WP1:'Porsche',WF0:'Ford',WMW:'MINI',WME:'smart',TMB:'Škoda',VSS:'SEAT',VF1:'Renault',VF3:'Peugeot',VF7:'Citroën',UU1:'Dacia',ZFA:'Fiat',ZAR:'Alfa Romeo',ZFF:'Ferrari',SAL:'Land Rover',SAJ:'Jaguar',YV1:'Volvo',YS3:'Saab',JTD:'Toyota',JTE:'Toyota',SB1:'Toyota',JHM:'Honda',SHH:'Honda',JN1:'Nissan',SJN:'Nissan',JMZ:'Mazda',JF1:'Subaru',KMH:'Hyundai',TMA:'Hyundai',KNA:'Kia',U5Y:'Kia',TSM:'Suzuki','1GY':'Cadillac','1G6':'Cadillac','1GN':'Chevrolet','1GC':'Chevrolet','1FA':'Ford','1FT':'Ford','1FM':'Ford','1C4':'Chrysler / Jeep / Dodge','5YJ':'Tesla',LRW:'Tesla',XP7:'Tesla'};
const CTRY=[[/^[1457]/,'САЩ'],[/^2/,'Канада'],[/^3/,'Мексико'],[/^J/,'Япония'],[/^K/,'Южна Корея'],[/^L/,'Китай'],[/^W/,'Германия'],[/^S[A-M]/,'Великобритания'],[/^VF/,'Франция'],[/^VS/,'Испания'],[/^Z/,'Италия'],[/^TM/,'Чехия'],[/^Y[S-W]/,'Швеция'],[/^U[U]/,'Румъния'],[/^U[5]/,'Словакия']];
const normVin=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/[OQ]/g,'0').replace(/I/g,'1');
function checkDigit(v){const m='0123456789X',val=c=>/\d/.test(c)?+c:{A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9}[c]||0;
  const w=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];return m[[...v].reduce((a,c,i)=>a+val(c)*w[i],0)%11]===v[8]}
function vinInfo(v){const na=/^[1-5]/.test(v);return{ok:/^[A-HJ-NPR-Z0-9]{17}$/.test(v),make:WMI[v.slice(0,3)]||'',country:(CTRY.find(x=>x[0].test(v))||[])[1]||'',na,digit:na&&v.length===17?checkDigit(v):null}}
const fetchT=async(u,ms=20000)=>{const r=await fetch(u,{signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error(r.status);return r.json()};
let ocrW={};
async function ocr(img,kind,say,mode='11'){
  if(!window.Tesseract){say('Зареждам разчитането…');await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>no(Error('Няма връзка с интернет за разчитането.'));document.head.append(s)})}
  const lang=kind==='vin'||kind==='km'?'eng':'bul';
  if(!ocrW[lang])ocrW[lang]=await Tesseract.createWorker(lang,1,{logger:m=>m.status==='recognizing text'&&say('Разчитам… '+Math.round(m.progress*100)+'%')});
  const w=ocrW[lang];
  if(kind==='vin')await w.setParameters({tessedit_char_whitelist:'ABCDEFGHJKLMNPRSTUVWXYZ0123456789',tessedit_pageseg_mode:'11'});
  if(kind==='km')await w.setParameters({tessedit_char_whitelist:'0123456789., kmKM',tessedit_pageseg_mode:mode});
  return(await w.recognize(img)).data.text}
async function readVin(file,say){
  if('BarcodeDetector'in window)try{const c=await new BarcodeDetector().detect(await createImageBitmap(file));for(const b of c){const m=normVin(b.rawValue).match(/[A-HJ-NPR-Z0-9]{17}/);if(m)return m[0]}}catch{}
  const t=await ocr(await shrink(file,2200),'vin',say),cand=[];
  for(const l of t.split('\n').concat(t.replace(/\n/g,''))){const n=normVin(l);for(let i=0;i+17<=n.length;i++){const v=n.slice(i,i+17);if(/\d{4}$/.test(v)&&/[A-Z]/.test(v))cand.push(v)}}
  const score=v=>{const i=vinInfo(v);return(i.make?4:0)+(i.country?1:0)+(i.digit?3:0)};
  return cand.sort((a,b)=>score(b)-score(a))[0]||''}
function readInvoice(t){const o={},T=t.replace(/(\d)[ ](?=\d{3}\b)/g,'$1');
  const d=T.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b/);if(d){const s=`${d[3]}-${pad(d[2])}-${pad(d[1])}`;if(+d[2]<=12&&+d[1]<=31&&s<=today())o.date=s}
  const k=T.match(/(\d{4,6})\s*(?:км|km)(?![а-яa-z])/i)||T.match(/(?:километри|километраж|пробег|км|km)\D{0,8}(\d{4,6})/i);if(k)o.km=+k[1];
  const a=[...T.matchAll(/(?:за плащане|общо|всичко|сума)[^\d\n]{0,20}(\d+[.,]\d\d)/gi)].map(m=>num(m[1]));if(a.length)o.cost=Math.max(...a);return o}

/* ---- места ---- */
const CITY={София:[42.6977,23.3219],Пловдив:[42.1438,24.7496],Варна:[43.2141,27.9147],Бургас:[42.5048,27.4626],Русе:[43.8356,25.9657],'Стара Загора':[42.4258,25.6345],Плевен:[43.417,24.6067],Сливен:[42.6858,26.329],Добрич:[43.5726,27.8273],Шумен:[43.2706,26.9229],Перник:[42.6052,23.0378],Хасково:[41.9344,25.5554],Ямбол:[42.4842,26.5035],Пазарджик:[42.1928,24.3336],Благоевград:[42.0209,23.0943],'Велико Търново':[43.0757,25.6172],Враца:[43.2102,23.5529],Габрово:[42.8742,25.3187],Асеновград:[42.0125,24.8772],Видин:[43.9962,22.8679],Казанлък:[42.6244,25.3929],Кюстендил:[42.2839,22.6911],Кърджали:[41.6338,25.3777],Монтана:[43.4085,23.2257],Ловеч:[43.137,24.7142],Силистра:[44.1167,27.2667],Търговище:[43.2512,26.5722],Разград:[43.5333,26.5167],Смолян:[41.5774,24.7011]};
const PL={tyres:['Гумаджии','вулканизатор гуми'],repair:['Сервизи','автосервиз'],mobile:['Мобилни вулканизатори','мобилен вулканизатор'],tow:['Пътна помощ','пътна помощ'],gtp:['Технически преглед','пункт за технически преглед'],ev:['Зарядни станции','зарядна станция за електромобили']};
const OSM={tyres:1,repair:1,gtp:1,ev:1};
const dist=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const cache={};
async function places(kind,pos){const key=kind+pos;if(kind==='ev')return cache[key]||=evNear(pos);return cache[key]||=PLACES.filter(x=>x.k===kind||(kind==='tyres'&&x.t)).map(x=>({id:x.i,name:x.n||NONAME[kind],phone:x.p,addr:x.a,hours:x.h,la:x.la,lo:x.lo,km:dist(pos,[x.la,x.lo])})).filter(x=>x.km<40).sort((a,b)=>a.km-b.km).slice(0,40)}
const NONAME={tyres:'Гумаджия',repair:'Автосервиз',gtp:'Пункт за преглед',ev:'Зарядна станция'};
const gmapPin=(la,lo,z=15)=>`https://maps.google.com/maps?q=${Number(la).toFixed(5)},${Number(lo).toFixed(5)}&z=${z}&hl=bg&output=embed`;
const gmapQ=(q,pos,z=13)=>`https://maps.google.com/maps?q=${encodeURIComponent(q)}&ll=${pos[0].toFixed(4)},${pos[1].toFixed(4)}&z=${z}&hl=bg&output=embed`;
const gmap=(q,pos)=>`https://www.google.com/maps/search/${encodeURIComponent(q)}/@${pos[0].toFixed(4)},${pos[1].toFixed(4)},13z`;
const gdir=(la,lo)=>`https://www.google.com/maps/dir/?api=1&destination=${Number(la)},${Number(lo)}`;
const tel=s=>String(s||'').replace(/[^\d+]/g,'');
const intl=s=>{let t=tel(s).replace(/^\+/,'').replace(/^00/,'');return t.startsWith('0')?'359'+t.slice(1):t};
const locate=()=>new Promise((ok,no)=>{if(!navigator.geolocation)return no(Error('Устройството не дава местоположение.'));const g=navigator.geolocation,y=p=>ok([p.coords.latitude,p.coords.longitude]),bad=e=>no(Error(e&&e.code===1?'Няма разрешение за местоположение. '+(NATIVE?'Разреши го: Настройки → Приложения → Жабката → Разрешения → Местоположение.':/iPhone|iPad|iPod/.test(navigator.userAgent)?'Разреши го: Настройки → Поверителност и сигурност → Услуги за местоположение → Safari (или Жабката) → Докато се използва.':'Разреши го от иконата до адреса на сайта и опитай пак.'):'Не успях да намеря къде си. Включи местоположението (GPS) на телефона или избери град.'));g.getCurrentPosition(y,e=>e.code===1?bad(e):g.getCurrentPosition(y,bad,{enableHighAccuracy:false,maximumAge:600000,timeout:20000}),{enableHighAccuracy:true,maximumAge:60000,timeout:10000})});

/* ---- покупка ---- */
const CHECK=[['Документи и номер',[['vinmatch','VIN на рамата съвпада с талона',5],['plate','Табелката и стикерите с VIN не са пипани',5],['owner','Продавачът е собственик или има пълномощно',5],['lien','Проверено за запор, залог и лизинг',5],['history','Има фактури или сервизна книжка с километри',2],['gtp','Има валиден технически преглед',2]]],
['Купе и рама',[['paint','Боята е еднаква, фугите са равни',2],['weld','Няма следи от заварки и изправяне на надлъжници',5],['rust','Няма корозия по праговете и пода',3],['airbag','Лампата на въздушните възглавници светва и угасва',5]]],
['Двигател и скорости',[['cold','Студеният старт е равен и без странен шум',3],['smoke','Няма син, бял или гъст черен дим',4],['leak','Няма течове отдолу',3],['cool','Няма масло в антифриза и обратно',5],['gear','Скоростите превключват без удар и превъртане',4],['lamp','Няма светещи лампи, проверено с диагностика',3]]],
['Пробен ход',[['steer','Колата върви направо, воланът не трепери',3],['brake','Спира равно, без вибрация',4],['susp','Окачването не тропа',2],['tyre','Гумите са с дълбок грайфер и равномерно износени',2],['elec','Климатик, стъкла и електроника работят',1]]]];
function verdict(x){const all=CHECK.flatMap(g=>g[1]),a=x.ans||{},bad=all.filter(i=>a[i[0]]==='bad'),unk=all.filter(i=>!a[i[0]]),sig=[];
  const age=new Date().getFullYear()-(x.year||0);let w=bad.reduce((s,i)=>s+i[2],0);
  if(x.year&&x.km&&age>0){const y=x.km/age;if(age>=6&&y<6000){w+=2;sig.push(`Средно ${kmf(y)} на година е необичайно малко. Искай фактури или протоколи от прегледи, които доказват километрите.`)}else if(y>30000){w+=2;sig.push(`Средно ${kmf(y)} на година е много. Очаквай по-голямо износване.`)}}
  if(x.digit===false){w+=3;sig.push('Контролната цифра на VIN не излиза. Провери дали номерът е преписан точно; ако е, не продължавай без преглед.')}
  if(x.decMake&&x.make&&!x.decMake.toLowerCase().includes(x.make.toLowerCase())&&!x.make.toLowerCase().includes(x.decMake.toLowerCase())){w+=3;sig.push(`VIN показва ${x.decMake}, а обявената марка е ${x.make}.`)}
  if(x.decYear&&x.year&&Math.abs(x.decYear-x.year)>1){w+=2;sig.push(`VIN показва моделна година ${x.decYear}, а е обявена ${x.year}.`)}
  const roll=x.regKm&&x.km&&x.regKm>x.km;if(roll)sig.push(`Отчетените при преглед километри (${kmf(x.regKm)}) са повече от обявените (${kmf(x.km)}). Това е силен знак за върнат километраж.`);
  if(x.regGtp&&x.regGtp<today()){w+=2;sig.push('По справката на ИААА прегледът е изтекъл на '+fd(x.regGtp)+'.')}
  if(x.recalls?.length)sig.push(`Намерени са ${x.recalls.length} кампании за изтегляне за този модел в САЩ. Питай дилър кои са изпълнени по този VIN.`);
  const crit=bad.filter(i=>i[2]>=5);let t,l;
  if(crit.length||roll){l='red';t='Не купувай, преди сериозните проблеми да бъдат изяснени'}
  else if(w>=8){l='red';t='Висок риск по това, което си отбелязал'}
  else if(unk.length>all.length/2){l='amber';t='Още няма достатъчно данни за становище'}
  else if(w>=3||unk.some(i=>i[2]>=5)){l='amber';t='Има въпроси за изясняване преди капаро'}
  else{l='green';t='Няма отбелязани сериозни сигнали. Следващата стъпка е преглед в сервиз'}
  return{t,l,bad,unk,sig,n:all.length}}
/* Зарядни станции: първо бързите (DC или от 50 kW), после останалите; във всяка група най-близките първи. */
const evFast=x=>x.d||x.kw>=50;
function evNear(pos){const L=EVS.map(x=>({id:x.i,name:x.n||NONAME.ev,op:x.o||'',addr:x.a,hours:x.h,la:x.la,lo:x.lo,kw:x.kw,s:x.s,fee:x.f,fast:evFast(x),km:dist(pos,[x.la,x.lo])}));let N=L.filter(x=>x.km<40);if(N.length<5)N=L.filter(x=>x.km<120);return N.sort((a,b)=>(b.fast-a.fast)||(a.km-b.km)).slice(0,40)}
