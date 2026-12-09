'use strict';
/* Марки и модели за падащите менюта. Може да се пише и нещо, което го няма тук. */
const MAKES = {
  'Abarth': '124 Spider,500,595,695,Punto',
  'Alfa Romeo': '145,146,147,156,159,166,4C,Brera,Giulia,Giulietta,GT,GTV,MiTo,Spider,Stelvio,Tonale',
  'Aston Martin': 'DB7,DB9,DB11,DB12,DBS,DBX,Rapide,Vanquish,Vantage',
  'Audi': '80,90,100,200,A1,A2,A3,A4,A4 Allroad,A5,A6,A6 Allroad,A7,A8,e-tron,e-tron GT,Q2,Q3,Q4 e-tron,Q5,Q6 e-tron,Q7,Q8,R8,RS3,RS4,RS5,RS6,RS7,S3,S4,S5,S6,S7,S8,SQ5,SQ7,SQ8,TT',
  'Bentley': 'Arnage,Bentayga,Continental GT,Flying Spur,Mulsanne',
  'BMW': '1 серия,2 серия,2 серия Active Tourer,2 серия Gran Coupe,3 серия,3 серия GT,4 серия,5 серия,5 серия GT,6 серия,7 серия,8 серия,i3,i4,i5,i7,iX,iX1,iX3,M2,M3,M4,M5,M8,X1,X2,X3,X4,X5,X6,X7,XM,Z3,Z4',
  'BYD': 'Atto 2,Atto 3,Dolphin,Han,Seal,Seal U,Sealion 7,Tang',
  'Cadillac': 'ATS,CTS,Escalade,SRX,XT4,XT5,XT6',
  'Chevrolet': 'Aveo,Camaro,Captiva,Corvette,Cruze,Epica,Kalos,Lacetti,Malibu,Matiz,Nubira,Orlando,Spark,Tahoe,Trax',
  'Chrysler': '300C,Grand Voyager,PT Cruiser,Sebring,Voyager',
  'Citroen': 'Berlingo,C-Crosser,C-Elysee,C1,C2,C3,C3 Aircross,C3 Picasso,C4,C4 Cactus,C4 Picasso,C4 X,C5,C5 Aircross,C5 X,C6,C8,DS3,DS4,DS5,Jumper,Jumpy,Nemo,Saxo,Xantia,Xsara,Xsara Picasso,ZX',
  'Cupra': 'Born,Formentor,Leon,Tavascan,Terramar',
  'Dacia': 'Dokker,Duster,Jogger,Lodgy,Logan,Logan MCV,Sandero,Sandero Stepway,Spring,Bigster',
  'Daewoo': 'Espero,Kalos,Lanos,Matiz,Nexia,Nubira,Tico',
  'Daihatsu': 'Charade,Cuore,Materia,Sirion,Terios,YRV',
  'Dodge': 'Avenger,Caliber,Challenger,Charger,Durango,Journey,Nitro,RAM',
  'DS': 'DS 3,DS 4,DS 5,DS 7,DS 9',
  'Ferrari': '296,488,812,California,F8,Portofino,Purosangue,Roma,SF90',
  'Fiat': '124 Spider,500,500L,500X,600,Bravo,Croma,Doblo,Ducato,Fiorino,Freemont,Grande Punto,Idea,Linea,Marea,Multipla,Panda,Punto,Punto Evo,Qubo,Scudo,Sedici,Seicento,Stilo,Tipo,Ulysse',
  'Ford': 'B-Max,C-Max,EcoSport,Edge,Escort,Explorer,Fiesta,Focus,Fusion,Galaxy,Ka,Ka+,Kuga,Mondeo,Mustang,Mustang Mach-E,Puma,Ranger,S-Max,Tourneo Connect,Tourneo Custom,Transit,Transit Connect,Transit Custom',
  'Honda': 'Accord,City,Civic,CR-V,CR-Z,e,FR-V,HR-V,Insight,Jazz,Legend,ZR-V',
  'Hyundai': 'Accent,Bayon,Coupe,Elantra,Getz,Grand Santa Fe,i10,i20,i30,i40,Ioniq,Ioniq 5,Ioniq 6,ix20,ix35,Kona,Matrix,Santa Fe,Sonata,Terracan,Trajet,Tucson,Veloster',
  'Infiniti': 'EX,FX,G,M,Q30,Q50,Q70,QX50,QX70',
  'Isuzu': 'D-Max,Trooper',
  'Jaguar': 'E-Pace,F-Pace,F-Type,I-Pace,S-Type,X-Type,XE,XF,XJ,XK',
  'Jeep': 'Avenger,Cherokee,Commander,Compass,Grand Cherokee,Renegade,Wrangler',
  'Kia': 'Carens,Carnival,Ceed,Cerato,EV3,EV6,EV9,Magentis,Niro,Opirus,Optima,Picanto,ProCeed,Rio,Sorento,Soul,Sportage,Stinger,Stonic,Venga,XCeed',
  'Lada': '110,111,112,2104,2105,2106,2107,Granta,Kalina,Niva,Priora,Samara,Vesta',
  'Lamborghini': 'Aventador,Gallardo,Huracan,Revuelto,Urus',
  'Lancia': 'Delta,Lybra,Musa,Phedra,Thesis,Ypsilon',
  'Land Rover': 'Defender,Discovery,Discovery Sport,Freelander,Range Rover,Range Rover Evoque,Range Rover Sport,Range Rover Velar',
  'Lexus': 'CT,ES,GS,IS,LBX,LC,LS,NX,RC,RX,RZ,UX',
  'Maserati': 'Ghibli,GranTurismo,Grecale,Levante,Quattroporte',
  'Mazda': '2,3,5,6,323,626,CX-3,CX-30,CX-5,CX-60,CX-7,CX-80,CX-9,MX-30,MX-5,Premacy,RX-8,Tribute',
  'Mercedes-Benz': 'A,B,C,CL,CLA,CLC,CLK,CLS,E,EQA,EQB,EQC,EQE,EQS,EQV,G,GL,GLA,GLB,GLC,GLE,GLK,GLS,ML,R,S,SL,SLC,SLK,Sprinter,V,Vaneo,Viano,Vito,X',
  'MG': 'HS,MG3,MG4,MG5,Marvel R,ZS,Cyberster',
  'Mini': 'Clubman,Cooper,Countryman,Coupe,One,Paceman,Roadster',
  'Mitsubishi': 'ASX,Carisma,Colt,Eclipse Cross,Galant,Grandis,L200,Lancer,Outlander,Pajero,Pajero Pinin,Space Star',
  'Nissan': 'Almera,Ariya,Juke,Leaf,Micra,Murano,Navara,Note,Pathfinder,Patrol,Primera,Pulsar,Qashqai,Qashqai+2,Terrano,Tiida,X-Trail,350Z,370Z',
  'Opel': 'Adam,Agila,Antara,Astra,Calibra,Cascada,Combo,Corsa,Crossland,Frontera,Grandland,Insignia,Karl,Meriva,Mokka,Movano,Omega,Signum,Tigra,Vectra,Vivaro,Zafira',
  'Peugeot': '106,107,108,206,207,208,2008,301,306,307,308,3008,406,407,408,5008,508,607,807,Bipper,Boxer,Expert,Partner,Rifter,Traveller',
  'Porsche': '911,Boxster,Cayenne,Cayman,Macan,Panamera,Taycan',
  'Renault': 'Arkana,Austral,Captur,Clio,Espace,Fluence,Grand Scenic,Kadjar,Kangoo,Koleos,Laguna,Latitude,Master,Megane,Modus,Rafale,Scenic,Symbol,Talisman,Thalia,Trafic,Twingo,Vel Satis,Zoe',
  'Rolls-Royce': 'Cullinan,Ghost,Phantom,Spectre,Wraith',
  'Rover': '25,45,75,200,400',
  'Saab': '9-3,9-5,900,9000',
  'Seat': 'Alhambra,Altea,Arona,Ateca,Cordoba,Exeo,Ibiza,Leon,Mii,Tarraco,Toledo',
  'Skoda': 'Citigo,Elroq,Enyaq,Fabia,Felicia,Kamiq,Karoq,Kodiaq,Octavia,Rapid,Roomster,Scala,Superb,Yeti',
  'Smart': 'ForFour,ForTwo,#1,#3',
  'SsangYong': 'Actyon,Korando,Kyron,Musso,Rexton,Tivoli',
  'Subaru': 'BRZ,Forester,Impreza,Legacy,Outback,Solterra,WRX,XV',
  'Suzuki': 'Alto,Baleno,Celerio,Grand Vitara,Ignis,Jimny,Liana,S-Cross,Splash,Swift,SX4,Vitara,Wagon R',
  'Tesla': 'Model 3,Model S,Model X,Model Y',
  'Toyota': 'Auris,Avensis,Aygo,Aygo X,bZ4X,C-HR,Camry,Celica,Corolla,Corolla Cross,Corolla Verso,GR86,Highlander,Hilux,iQ,Land Cruiser,Prius,Proace,RAV4,Supra,Urban Cruiser,Verso,Yaris,Yaris Cross',
  'Volkswagen': 'Amarok,Arteon,Beetle,Bora,Caddy,California,Caravelle,CC,Crafter,Eos,Fox,Golf,Golf Plus,Golf Sportsvan,ID.3,ID.4,ID.5,ID.7,ID. Buzz,Jetta,Lupo,Multivan,Passat,Passat CC,Phaeton,Polo,Scirocco,Sharan,T-Cross,T-Roc,Taigo,Tiguan,Touareg,Touran,Transporter,Up',
  'Volvo': 'C30,C40,C70,EX30,EX90,S40,S60,S80,S90,V40,V50,V60,V70,V90,XC40,XC60,XC70,XC90'
};
/* Свързва полетата „Марка“ и „Модел“ с падащи списъци. Моделите следват избраната марка. */
function wireMakes(f) {
  const mk = f?.elements?.make, md = f?.elements?.model; if (!mk || !md) return;
  const dl = (id, list) => { let d = document.getElementById(id); if (!d) { d = document.createElement('datalist'); d.id = id; f.append(d); } d.innerHTML = list.map(x => `<option value="${esc(x)}">`).join(''); return d; };
  dl('dlMake', Object.keys(MAKES)); mk.setAttribute('list', 'dlMake'); md.setAttribute('list', 'dlModel'); mk.autocomplete = md.autocomplete = 'off';
  const key = () => Object.keys(MAKES).find(k => k.toLowerCase() === mk.value.trim().toLowerCase());
  const upd = () => { const k = key(); if (k && mk.value !== k) mk.value = k; dl('dlModel', k ? MAKES[k].split(',') : []); };
  mk.addEventListener('input', upd); mk.addEventListener('change', upd); upd();
}
/* Обичайни фабрични размери на гуми и джанти по модел (поколение по години).
   Ред: 'години|гуми|болтове|централен отвор'. Точният размер за конкретната кола е на стикера на вратата на шофьора. */
const TYRES = {
  'Volkswagen|Golf': ['-2003|175/80 R14,195/65 R15,205/55 R16|5x100|57.1', '2004-|195/65 R15,205/55 R16,225/45 R17,225/40 R18|5x112|57.1'],
  'Volkswagen|Passat': ['1997-|195/65 R15,205/55 R16,215/55 R16,235/45 R17,235/40 R18|5x112|57.1'],
  'Volkswagen|Polo': ['|165/70 R14,185/60 R15,195/55 R16,215/45 R17|5x100|57.1'],
  'Volkswagen|Tiguan': ['|215/65 R16,235/55 R17,235/50 R18,255/45 R19|5x112|57.1'],
  'Volkswagen|Touran': ['|195/65 R15,205/55 R16,225/45 R17|5x112|57.1'],
  'Volkswagen|Caddy': ['2004-|195/65 R15,205/55 R16|5x112|57.1'],
  'Volkswagen|Touareg': ['-2017|235/65 R17,255/55 R18,275/45 R19|5x130|71.6', '2018-|255/55 R19,285/45 R20|5x112|66.6'],
  'Volkswagen|Transporter': ['2003-|205/65 R16C,215/65 R16C,235/55 R17|5x120|65.1'],
  'Volkswagen|Multivan': ['2003-|215/65 R16C,235/55 R17,255/45 R18|5x120|65.1'],
  'Volkswagen|Sharan': ['2010-|205/60 R16,225/50 R17|5x112|57.1'],
  'Skoda|Octavia': ['-2004|175/80 R14,195/65 R15,205/55 R16|5x100|57.1', '2004-|195/65 R15,205/55 R16,225/45 R17,225/40 R18|5x112|57.1'],
  'Skoda|Fabia': ['|165/70 R14,185/60 R15,195/50 R16|5x100|57.1'],
  'Skoda|Superb': ['2008-|205/55 R16,215/55 R17,235/45 R18|5x112|57.1'],
  'Skoda|Kodiaq': ['|215/65 R17,235/55 R18,235/50 R19|5x112|57.1'],
  'Skoda|Rapid': ['|175/70 R14,185/60 R15|5x100|57.1'],
  'Seat|Leon': ['2005-|195/65 R15,205/55 R16,225/45 R17|5x112|57.1'],
  'Seat|Ibiza': ['|165/70 R14,185/60 R15,215/45 R16|5x100|57.1'],
  'Audi|A3': ['2003-|205/55 R16,225/45 R17,225/40 R18|5x112|57.1'],
  'Audi|A4': ['2001-2007|205/55 R16,225/45 R17,235/40 R18|5x112|57.1', '2008-|205/60 R16,225/50 R17,245/40 R18|5x112|66.6'],
  'Audi|A6': ['2004-2010|225/55 R16,225/50 R17,245/45 R18|5x112|57.1', '2011-|225/55 R17,245/45 R18,255/40 R19|5x112|66.6'],
  'Audi|Q5': ['|235/65 R17,235/60 R18,255/45 R20|5x112|66.6'],
  'Audi|Q7': ['-2014|235/60 R18,255/55 R18,275/45 R20|5x130|71.6', '2015-|255/55 R19,285/45 R20|5x112|66.6'],
  'BMW|1 серия': ['2004-2019|195/55 R16,205/55 R16,225/45 R17|5x120|72.6', '2019-|205/55 R16,225/45 R17|5x112|66.6'],
  'BMW|3 серия': ['2005-2011|205/55 R16,225/45 R17,225/40 R18|5x120|72.6', '2012-2018|205/60 R16,225/50 R17,225/45 R18|5x120|72.6', '2019-|225/50 R17,225/45 R18|5x112|66.6'],
  'BMW|5 серия': ['2003-2009|225/55 R16,245/45 R17,245/40 R18|5x120|72.6', '2010-2016|225/55 R17,245/45 R18|5x120|72.6', '2017-|225/55 R17,245/45 R18|5x112|66.6'],
  'BMW|X3': ['2004-2017|225/60 R17,245/50 R18|5x120|72.6', '2017-|225/60 R18,245/50 R19|5x112|66.6'],
  'BMW|X5': ['2007-2018|255/55 R18,255/50 R19|5x120|74.1', '2018-|265/50 R19,275/45 R20|5x112|66.6'],
  'Mercedes-Benz|A': ['2004-2012|185/65 R15,195/55 R16|5x112|66.6', '2012-|205/55 R16,225/45 R17,225/40 R18|5x112|66.6'],
  'Mercedes-Benz|C': ['2007-|205/55 R16,225/45 R17,225/40 R18|5x112|66.6'],
  'Mercedes-Benz|E': ['2002-|225/55 R16,245/45 R17,245/40 R18|5x112|66.6'],
  'Mercedes-Benz|ML': ['2005-|255/55 R18,255/50 R19|5x112|66.6'],
  'Mercedes-Benz|GLE': ['|255/55 R18,255/50 R19,275/45 R20|5x112|66.6'],
  'Mercedes-Benz|Vito': ['2003-|205/65 R16C,225/55 R17C|5x112|66.6'],
  'Mercedes-Benz|Sprinter': ['2006-|205/75 R16C,235/65 R16C|6x130|84.1'],
  'Opel|Astra': ['2004-2009|195/65 R15,205/55 R16,225/45 R17|5x110|65.1', '2009-2021|205/60 R16,215/60 R16,225/50 R17|5x105|56.6', '2022-|205/55 R16,225/45 R17|5x108|65.1'],
  'Opel|Corsa': ['2006-2019|185/70 R14,185/65 R15,195/55 R16|4x100|56.6', '2019-|195/55 R16,205/45 R17|4x108|65.1'],
  'Opel|Insignia': ['2008-2017|225/55 R17,245/45 R18|5x120|67.1'],
  'Ford|Focus': ['2004-|195/65 R15,205/55 R16,215/50 R17,235/40 R18|5x108|63.4'],
  'Ford|Fiesta': ['2008-|175/65 R14,195/60 R15,195/50 R16|4x108|63.4'],
  'Ford|Mondeo': ['2007-|215/55 R16,235/45 R17|5x108|63.4'],
  'Ford|Kuga': ['|235/55 R17,235/50 R18|5x108|63.4'],
  'Ford|Transit': ['2006-|215/65 R16C,235/65 R16C|5x160|65.1'],
  'Renault|Clio': ['2005-|185/65 R15,195/55 R16|4x100|60.1'],
  'Renault|Megane': ['2002-2008|195/65 R15,205/55 R16|4x100|60.1', '2008-|195/65 R15,205/55 R16,205/50 R17|5x114.3|66.1'],
  'Renault|Captur': ['|205/60 R16,205/55 R17|4x100|60.1'],
  'Dacia|Logan': ['|185/65 R15,185/70 R14|4x100|60.1'],
  'Dacia|Sandero': ['|185/65 R15,205/55 R16|4x100|60.1'],
  'Dacia|Duster': ['|215/65 R16,215/60 R17|5x114.3|66.1'],
  'Peugeot|206': ['|175/65 R14,185/55 R15|4x108|65.1'],
  'Peugeot|207': ['|185/65 R15,195/55 R16|4x108|65.1'],
  'Peugeot|208': ['|185/65 R15,195/55 R16,205/45 R17|4x108|65.1'],
  'Peugeot|307': ['|195/65 R15,205/55 R16|4x108|65.1'],
  'Peugeot|308': ['-2020|205/55 R16,225/45 R17|4x108|65.1'],
  'Peugeot|3008': ['2016-|215/65 R17,225/55 R18|5x108|65.1'],
  'Citroen|C3': ['|185/65 R15,195/55 R16|4x108|65.1'],
  'Citroen|C4': ['-2020|195/65 R15,205/55 R16,225/45 R17|4x108|65.1'],
  'Citroen|Berlingo': ['-2018|205/65 R15|4x108|65.1'],
  'Toyota|Corolla': ['2007-|195/65 R15,205/55 R16,225/45 R17|5x114.3|60.1'],
  'Toyota|Auris': ['|195/65 R15,205/55 R16|5x114.3|60.1'],
  'Toyota|Yaris': ['|175/65 R14,185/60 R15|4x100|54.1'],
  'Toyota|RAV4': ['2006-|225/65 R17,235/55 R18|5x114.3|60.1'],
  'Toyota|Avensis': ['2003-|205/55 R16,225/45 R17|5x114.3|60.1'],
  'Toyota|C-HR': ['|215/60 R17,225/50 R18|5x114.3|60.1'],
  'Toyota|Land Cruiser': ['2009-|265/65 R17,265/60 R18|6x139.7|106.1'],
  'Toyota|Hilux': ['2005-|265/65 R17|6x139.7|106.1'],
  'Honda|Civic': ['2006-|195/65 R15,205/55 R16,225/45 R17|5x114.3|64.1'],
  'Honda|CR-V': ['2007-|225/65 R17,235/60 R18|5x114.3|64.1'],
  'Honda|Jazz': ['|175/65 R15,185/55 R16|4x100|56.1'],
  'Honda|Accord': ['2003-|215/55 R17,225/50 R17|5x114.3|64.1'],
  'Hyundai|i10': ['|165/65 R14,175/65 R14|4x100|54.1'],
  'Hyundai|i20': ['|185/65 R15,195/55 R16|4x100|54.1'],
  'Hyundai|i30': ['|195/65 R15,205/55 R16,225/45 R17|5x114.3|67.1'],
  'Hyundai|Tucson': ['|225/60 R17,225/55 R18|5x114.3|67.1'],
  'Hyundai|Santa Fe': ['|235/65 R17,235/60 R18|5x114.3|67.1'],
  'Kia|Picanto': ['|165/60 R14,175/50 R15|4x100|54.1'],
  'Kia|Rio': ['|185/65 R15,195/55 R16|4x100|54.1'],
  'Kia|Ceed': ['|195/65 R15,205/55 R16,225/45 R17|5x114.3|67.1'],
  'Kia|Sportage': ['2010-|225/60 R17,235/55 R18|5x114.3|67.1'],
  'Nissan|Micra': ['|165/70 R14,175/60 R15|4x100|60.1'],
  'Nissan|Juke': ['|215/55 R17,225/45 R18|5x114.3|66.1'],
  'Nissan|Qashqai': ['|215/65 R16,215/60 R17,215/55 R18|5x114.3|66.1'],
  'Nissan|X-Trail': ['2007-|225/65 R17,225/55 R18|5x114.3|66.1'],
  'Mazda|3': ['|205/55 R16,205/50 R17,215/45 R18|5x114.3|67.1'],
  'Mazda|6': ['2008-|225/55 R17,225/45 R19|5x114.3|67.1'],
  'Mazda|CX-5': ['|225/65 R17,225/55 R19|5x114.3|67.1'],
  'Fiat|500': ['|175/65 R14,185/55 R15|4x98|58.1'],
  'Fiat|Panda': ['2003-|175/65 R14|4x98|58.1'],
  'Fiat|Punto': ['2005-|175/65 R15,185/65 R15|4x100|56.6'],
  'Suzuki|Swift': ['|175/65 R15,185/55 R16|4x100|54.1'],
  'Suzuki|Vitara': ['2015-|215/60 R16,215/55 R17|5x114.3|60.1'],
  'Mitsubishi|ASX': ['|215/65 R16,215/60 R17|5x114.3|67.1'],
  'Mitsubishi|Outlander': ['|215/70 R16,225/55 R18|5x114.3|67.1'],
  'Mitsubishi|L200': ['2006-|245/70 R16|6x139.7|67.1'],
  'Volvo|XC60': ['|235/60 R18,235/55 R19|5x108|63.4'],
  'Volvo|XC90': ['2015-|235/60 R18,235/55 R19,275/45 R20|5x108|63.4'],
  'Tesla|Model 3': ['|235/45 R18,235/40 R19|5x114.3|64.1'],
  'Tesla|Model Y': ['|255/45 R19,255/40 R20|5x114.3|64.1'],
  'Lada|Niva': ['|175/80 R16,185/75 R16|5x139.7|98.5'],
  'Lada|2107': ['|175/70 R13|4x98|58.6']
};
/* Размерите за марката и модела; ако годината е известна, само за нейното поколение. */
function tyreInfo(c) {
  const k = carKey(TYRES, c); if (!k) return null;
  const all = TYRES[k].map(s => { const [y, t, p, cb] = s.split('|'), [a, b] = y.split('-'); return { a: +a || 0, b: +b || 9999, y, t: t.split(','), p, cb }; });
  const m = c.year ? all.filter(v => c.year >= v.a && c.year <= v.b) : [];
  return m.length ? m : all;
}
/* Фабричните джанти от отворената база ANKUSI (wheels.js), за годината на колата ±1. */
function wheelInfo(c) {
  if (typeof WHEELS === 'undefined') return [];
  const k = carKey(WHEELS, c); if (!k) return [];
  const all = WHEELS[k].map(s => { const [y, p, cb, w, t] = s.split('|'), [a, b] = y.split('-').map(Number); return { a, b, p, cb, w: w ? w.split(',') : [], t: t ? t.split(',') : [] }; });
  return c.year ? all.filter(v => c.year >= v.a - 1 && c.year <= v.b + 1) : all.slice(-3);
}
function tyreOldH(c) {
  if (!c.make && !c.model && !c.tyre) return '';
  const W = wheelInfo(c), L = tyreInfo(c) || [], name = esc([c.make, c.model].filter(Boolean).join(' '));
  const yr = (a, b) => a === b ? `${a} г.` : `${a}–${b} г.`;
  const tyFor = y => (tyreInfo({ ...c, year: c.year || y }) || []).flatMap(v => v.t).filter((x, i, A) => A.indexOf(x) === i);
  const body = W.length
    ? W.map(v => { const t = v.t.length ? v.t : tyFor(v.a); return `<p style="margin:0 0 12px"><b>${yr(v.a, v.b)}</b><br>Гуми: ${t.length ? t.map(esc).join(' · ') : 'виж стикера на вратата'}<br>Джанти: ${v.w.length ? v.w.map(esc).join(' · ') : 'фабрични'}<br>Болтове ${esc(v.p)}${v.cb ? `, централен отвор ${esc(v.cb)} мм` : ''}</p>`; }).join('')
    : L.map(v => `<p style="margin:0 0 12px">${v.y && (L.length > 1 || !c.year) ? `<b>${v.a && v.b < 9999 ? yr(v.a, v.b) : v.a ? 'от ' + v.a + ' г.' : 'до ' + v.b + ' г.'}</b><br>` : ''}Гуми: ${v.t.map(esc).join(' · ')}<br>Болтове ${esc(v.p)}, централен отвор ${esc(v.cb)} мм</p>`).join('');
  const mine = c.tyre?.size || c.tyre?.rim ? `<div class="note green" style="margin:10px 0 0"><b>Твоите гуми:</b> ${esc([c.tyre.size, c.tyre.rim].filter(Boolean).join(', '))}</div>` : '';
  return `<h2>Гуми и джанти</h2><div class="card">${body ? `<p style="margin:0 0 10px"><b>Препоръчани от производителя за ${name}${c.year ? ' (' + c.year + ')' : ''}</b></p>${body}<p class="mut" style="margin:0">${W.length ? 'Джанти: <a href="https://ankusiwheels.com/wheel-fitment-dataset/" target="_blank" rel="noopener noreferrer">ANKUSI Wheel Fitment Dataset</a> (CC BY 4.0). ' : ''}При различни версии на модела провери и стикера на рамката на шофьорската врата.${c.year ? '' : ' Въведи годината на колата за по-точни размери.'}</p>` : `<p class="mut" style="margin:0">Нямам данни за ${name || 'тази кола'}. Размерът е на стикера на рамката на шофьорската врата или на гумата (например 205/55 R16).</p>`}${mine}<div class="acts" style="margin-bottom:0">${btn('tyreSet', c.tyre?.size ? 'Промени моите гуми' : 'Запиши моите гуми', c.id, 'sec')}</div></div>`;
}
/* Намира марката и модела и когато са писани на ръка: „Mercedes Gle“, „мерцедес gle“, „VW Golf 7“. */
const MAKEAL = { mercedes: 'Mercedes-Benz', мерцедес: 'Mercedes-Benz', mb: 'Mercedes-Benz', benz: 'Mercedes-Benz', vw: 'Volkswagen', фолксваген: 'Volkswagen', бмв: 'BMW', шкода: 'Skoda', škoda: 'Skoda', ауди: 'Audi', опел: 'Opel', форд: 'Ford', рено: 'Renault', пежо: 'Peugeot', ситроен: 'Citroen', citroën: 'Citroen', тойота: 'Toyota', хонда: 'Honda', хюндай: 'Hyundai', хюндаи: 'Hyundai', киа: 'Kia', нисан: 'Nissan', мазда: 'Mazda', фиат: 'Fiat', дачия: 'Dacia', дача: 'Dacia', лада: 'Lada', сеат: 'Seat', волво: 'Volvo', мицубиши: 'Mitsubishi', сузуки: 'Suzuki', тесла: 'Tesla', порше: 'Porsche', алфа: 'Alfa Romeo', jeep: 'Jeep', джип: 'Jeep', ленд: 'Land Rover', landrover: 'Land Rover', мини: 'Mini', субару: 'Subaru', лексус: 'Lexus', шевролет: 'Chevrolet', ягуар: 'Jaguar', смарт: 'Smart', дайхатсу: 'Daihatsu', деу: 'Daewoo' };
const nk = s => String(s || '').toLowerCase().replace(/[\s\-_.]+|klasse|class|класа|серия|series|er$/g, '');
function carMake(m) {
  const t = String(m || '').trim().toLowerCase(), n = nk(t); if (!n) return '';
  if (MAKEAL[t] || MAKEAL[n] || MAKEAL[t.split(/\s/)[0]]) return MAKEAL[t] || MAKEAL[n] || MAKEAL[t.split(/\s/)[0]];
  return Object.keys(MAKES).find(k => nk(k) === n) || Object.keys(MAKES).find(k => nk(k).startsWith(n) && n.length >= 3) || '';
}
function carKey(T, c) {
  const mk = carMake(c.make); if (!mk) return '';
  const n = nk(c.model), ks = Object.keys(T).filter(k => k.startsWith(mk + '|')); if (!n) return '';
  return ks.find(k => nk(k.split('|')[1]) === n) || ks.filter(k => { const m = nk(k.split('|')[1]); return m && n.startsWith(m); }).sort((a, b) => b.length - a.length)[0] || '';
}
/* Препоръчано двигателно масло: вискозитет и одобрение на производителя, по марка, гориво и година.
   Зависи от двигателя, затова се показва като насока заедно с напомняне за сервизната книжка. */
function oilRec(c) {
  const mk = carMake(c.make), y = +c.year || 0, f = String(c.fuel || ''), dz = /Дизел/.test(f), ev = /Електр/.test(f);
  if (ev || ['Tesla', 'BYD'].includes(mk) && !/Хибрид/.test(f)) return { e: 1 };
  const P = (v, s) => ({ v, s });
  switch (mk) {
    case 'Volkswagen': case 'Audi': case 'Skoda': case 'Seat': case 'Cupra':
      return y && y < 2004 ? (dz ? P('5W-40', 'VW 505.01 / 505.00') : P('5W-40', 'VW 502.00')) : y >= 2019 && !dz ? P('0W-20 или 5W-30', 'VW 508.00 / 504.00') : P('5W-30 LongLife', 'VW 504.00 / 507.00');
    case 'BMW': case 'Mini': return y && y < 2004 ? P('5W-30 / 0W-40', 'BMW Longlife-01') : P('5W-30', 'BMW Longlife-04');
    case 'Mercedes-Benz': case 'Smart': return dz && (!y || y >= 2007) ? P('5W-30', 'MB 229.51 / 229.52') : P('5W-30 / 5W-40', 'MB 229.5');
    case 'Opel': return !y || y >= 2011 ? P('5W-30', 'GM dexos2') : P('5W-30', 'GM-LL-A-025 / GM-LL-B-025');
    case 'Ford': return dz ? P('5W-30', 'Ford WSS-M2C913-D / M2C950-A') : y >= 2012 ? P('5W-20', 'Ford WSS-M2C948-B') : P('5W-30', 'Ford WSS-M2C913-D');
    case 'Renault': case 'Dacia': return y >= 2019 ? P('5W-30', 'Renault RN17') : dz ? P('5W-30', 'Renault RN0720') : P('5W-40', 'Renault RN0700 / RN0710');
    case 'Nissan': return dz ? P('5W-30', 'ACEA C4 (Renault RN0720)') : P('5W-30', 'ACEA A5 / API SN');
    case 'Peugeot': case 'Citroen': case 'DS': return !dz && y >= 2014 ? P('0W-30', 'PSA B71 2312') : P('5W-30', 'PSA B71 2290');
    case 'Fiat': case 'Alfa Romeo': case 'Lancia': case 'Abarth': case 'Jeep': return dz ? P('5W-30', 'Fiat 9.55535-S1') : P('5W-40', 'Fiat 9.55535-H2');
    case 'Toyota': case 'Lexus': return dz ? P('5W-30', 'ACEA C2') : P(y >= 2010 || /Хибрид/.test(f) ? '0W-20' : '5W-30', 'API SN / ILSAC GF-5');
    case 'Honda': return dz ? P('0W-30', 'ACEA C2') : P('0W-20', 'API SN / ILSAC GF-5');
    case 'Mazda': return dz ? P('5W-30', 'ACEA C3') : P(y >= 2012 ? '0W-20' : '5W-30', 'API SN / ILSAC GF-5');
    case 'Hyundai': case 'Kia': return dz ? P('5W-30', 'ACEA C3') : P('5W-30', 'ACEA A5 / API SN');
    case 'Volvo': return y >= 2014 ? P('0W-20', 'Volvo VCC RBS0-2AE') : P('5W-30', 'ACEA A5/B5');
    case 'Subaru': case 'Suzuki': return dz ? P('5W-30', 'ACEA C3') : P('0W-20', 'API SN');
    case 'Mitsubishi': return dz ? P('5W-30', 'ACEA C3') : P('5W-30', 'API SN');
    case 'Land Rover': case 'Jaguar': return dz ? P('5W-30', 'Jaguar Land Rover STJLR.03.5007') : P('0W-20 / 5W-20', 'Jaguar Land Rover STJLR.03.5004');
    case 'Porsche': return P('0W-40 / 5W-40', 'Porsche A40');
    case 'Lada': return P('5W-40 / 10W-40', 'API SL / ACEA A3');
    case 'Chevrolet': case 'Daewoo': case 'Cadillac': return P('5W-30', 'GM dexos2');
    default: return mk ? (dz ? P('5W-30', 'ACEA C3') : P('5W-30', 'ACEA A3/B4')) : null;
  }
}
function oilRecH(c) {
  const r = oilRec(c); if (!r) return '';
  return r.e ? `<p class="mut" style="margin:10px 0 0">Електрическа кола – няма двигателно масло.</p><div class="acts" style="margin-bottom:0">${btn('evGo', 'Зарядни станции наблизо', '', '')}</div>`
    : `<div class="note green" style="margin:10px 0 0"><b>Препоръчано масло: ${esc(r.v)}</b><br>Одобрение: ${esc(r.s)}<br>${oilCap(c) ? `Количество (с филтъра): обичайно ${esc(oilCap(c))} л, според двигателя<br>` : ""}${c.oil?.l ? `<b>Ти слагаш: ${esc(String(c.oil.l).replace(".", ","))} л</b><br>` : ""}<span class="mut">Точното масло за двигателя е в сервизната книжка${c.year && c.fuel ? "" : ". Въведи година и гориво за по-точна препоръка"}. Или го провери по двигател в подборника на производител на масла:</span>${OILGUIDE()}</div>`;
}
/* Обичайно количество двигателно масло с филтъра, в литри: 'бензин|дизел'. Зависи от двигателя. */
const OILCAP = {
  'Volkswagen|Golf': '3,6–5,7|4,3–5,2', 'Volkswagen|Passat': '3,6–5,7|4,3–5,5', 'Volkswagen|Polo': '2,8–4,0|3,6–4,3', 'Volkswagen|Tiguan': '4,0–5,7|4,3–5,5', 'Volkswagen|Touran': '3,6–4,7|4,3–4,6', 'Volkswagen|Caddy': '3,6–4,5|4,3–4,6', 'Volkswagen|Touareg': '6,8–8,5|7,0–8,2', 'Volkswagen|Transporter': '4,5–5,7|5,5–7,0',
  'Skoda|Octavia': '3,6–5,7|4,3–5,2', 'Skoda|Fabia': '2,8–4,0|3,6–4,3', 'Skoda|Superb': '3,6–5,7|4,3–5,5', 'Skoda|Kodiaq': '4,0–5,7|4,3–5,5', 'Skoda|Rapid': '2,8–4,0|3,6–4,3',
  'Seat|Leon': '3,6–5,7|4,3–5,2', 'Seat|Ibiza': '2,8–4,0|3,6–4,3',
  'Audi|A3': '3,6–5,7|4,3–5,2', 'Audi|A4': '4,0–6,4|4,3–6,7', 'Audi|A6': '4,6–6,4|5,2–8,0', 'Audi|Q5': '4,6–6,4|5,2–7,5', 'Audi|Q7': '6,4–8,5|7,0–8,5',
  'BMW|1 серия': '4,25–5,0|5,0–5,2', 'BMW|3 серия': '4,25–6,5|5,0–5,7', 'BMW|5 серия': '4,25–6,5|5,2–7,5', 'BMW|X3': '4,25–6,5|5,2–7,5', 'BMW|X5': '5,0–8,5|5,2–8,0',
  'Mercedes-Benz|A': '4,5–5,8|4,5–6,0', 'Mercedes-Benz|C': '5,5–6,5|6,0–7,5', 'Mercedes-Benz|E': '5,5–8,0|6,5–8,0', 'Mercedes-Benz|ML': '6,5–8,0|7,0–8,5', 'Mercedes-Benz|GLE': '6,5–8,0|7,0–8,5', 'Mercedes-Benz|Vito': '6,5–8,0|6,5–8,5', 'Mercedes-Benz|Sprinter': '|8,5–11,5',
  'Opel|Astra': '3,5–4,5|4,5–5,4', 'Opel|Corsa': '3,0–4,0|3,2–4,5', 'Opel|Insignia': '4,0–5,0|4,5–5,7',
  'Ford|Focus': '4,1–4,3|3,8–5,6', 'Ford|Fiesta': '3,75–4,1|3,8–4,0', 'Ford|Mondeo': '4,1–5,4|5,5–6,1', 'Ford|Kuga': '4,1–5,4|5,5–6,1', 'Ford|Transit': '|6,2–7,0',
  'Renault|Clio': '3,6–4,8|4,5–4,8', 'Renault|Megane': '4,3–5,2|4,5–5,6', 'Renault|Captur': '3,6–4,8|4,5–4,8', 'Dacia|Logan': '3,6–4,8|4,5–4,8', 'Dacia|Sandero': '3,6–4,8|4,5–4,8', 'Dacia|Duster': '4,3–5,0|4,5–5,6',
  'Peugeot|206': '3,2–4,25|3,75–4,25', 'Peugeot|207': '3,2–4,25|3,75–4,25', 'Peugeot|208': '3,2–4,25|3,75–4,25', 'Peugeot|307': '3,5–4,25|3,75–5,25', 'Peugeot|308': '3,5–4,25|3,75–5,25', 'Peugeot|3008': '3,5–4,25|3,75–5,25', 'Citroen|C3': '3,2–4,25|3,75–4,25', 'Citroen|C4': '3,5–4,25|3,75–5,25',
  'Toyota|Corolla': '3,7–4,4|4,8–6,3', 'Toyota|Auris': '3,7–4,4|4,8–6,3', 'Toyota|Yaris': '3,1–4,2|3,9', 'Toyota|RAV4': '4,2–4,6|5,9–6,3', 'Toyota|Avensis': '4,2|5,9', 'Toyota|C-HR': '4,2–4,4|',
  'Hyundai|i20': '3,3–3,6|5,3', 'Hyundai|i30': '3,6–4,8|5,3', 'Hyundai|Tucson': '4,0–4,8|5,9', 'Kia|Rio': '3,3–3,6|5,3', 'Kia|Ceed': '3,6–4,8|5,3', 'Kia|Sportage': '4,0–4,8|5,9',
  'Nissan|Qashqai': '4,3–4,6|4,5–5,5', 'Nissan|Juke': '4,3–4,6|4,5', 'Mazda|3': '4,2–4,5|5,1', 'Mazda|6': '4,2–4,5|5,1', 'Mazda|CX-5': '4,2–4,5|5,1', 'Honda|Civic': '3,5–4,2|5,1', 'Honda|CR-V': '3,7–4,4|5,1',
  'Fiat|Punto': '2,8–3,1|3,9', 'Fiat|Panda': '2,8–3,1|3,0', 'Fiat|500': '2,8–3,1|3,0', 'Suzuki|Swift': '3,1|', 'Suzuki|Vitara': '3,6|4,7', 'Volvo|XC60': '5,9|5,9', 'Volvo|XC90': '5,9|5,9', 'Lada|Niva': '3,75|'
};
function oilCap(c) { const k = carKey(OILCAP, c); if (!k) return ''; const [p, d] = OILCAP[k].split('|'); return /Дизел/.test(c.fuel || '') ? d : !c.fuel ? [p, d].filter(Boolean).join(' (бензин) / ') + (p && d ? ' (дизел)' : '') : p; }

/* ---- масло в скоростната кутия ---- */
const GBOXS = { manual: 'ръчна', auto: 'автоматична', dct: 'DSG / двоен съединител', cvt: 'вариатор (CVT)' };
const GBOX = { manual: 'Ръчна', auto: 'Автоматична', dct: 'Робот с двоен съединител (DSG, PowerShift, EDC)', cvt: 'Вариатор (CVT)' };
function gearRec(c, t) {
  const mk = carMake(c.make), P = (s, l) => ({ s, l });
  const G = {
    vw: { manual: P('VW G 052 171 / G 060 726 (75W)', '1,7–2,3 л'), auto: P('VW G 055 025 (ATF)', '7–9 л при пълна смяна, 4–5 л при частична'), dct: P('VW G 052 182 (DSG 6, мокър) / G 052 512 (DSG 7, сух)', '5,2 л (DSG 6) / 1,7 л (DSG 7)'), cvt: P('VW G 052 180 (Multitronic)', '7–8 л') },
    bmw: { manual: P('BMW MTF-LT-2 / MTF-LT-3', '1,0–1,5 л'), auto: P('ZF Lifeguard 6 (6HP) / ZF Lifeguard 8 (8HP)', '7–9 л при пълна смяна'), dct: P('BMW DCTF-1', '6,5 л') },
    mb: { manual: P('MB 235.10 (75W-80)', '1,5–2,0 л'), auto: P('MB 236.14 (7G-Tronic) / MB 236.17 (9G-Tronic)', '6–9 л при пълна смяна'), dct: P('MB 236.21 (7G-DCT)', '5,5 л') },
    opel: { manual: P('GM 1940004 (75W-85)', '1,6–2,0 л'), auto: P('Dexron VI', '6–8 л при пълна смяна') },
    ford: { manual: P('Ford WSS-M2C200-D2 (75W)', '1,9–2,0 л'), auto: P('Ford Mercon LV', '6–8 л при пълна смяна'), dct: P('Ford WSS-M2C936-A (PowerShift)', '1,7 л (сух) / 6,5 л (мокър)') },
    ren: { manual: P('Elf Tranself NFJ 75W-80', '2,0–2,5 л'), auto: P('Elf Renaultmatic D3 / Nissan Matic-S', '6–7 л'), dct: P('Elf Tranself DCT (EDC)', '1,8–2,0 л'), cvt: P('Nissan CVT NS-2 / NS-3', '6,5–8 л') },
    psa: { manual: P('Total Transmission BV 75W-80', '1,9–2,0 л'), auto: P('Total Fluid AT42 / AISIN AW-1', '6–7 л') },
    toy: { manual: P('Toyota MTF LV 75W', '1,8–2,4 л'), auto: P('Toyota ATF WS', '6–8 л'), cvt: P('Toyota CVT Fluid FE', '6,5–7,5 л') },
    hon: { manual: P('Honda MTF', '1,5–2,0 л'), auto: P('Honda ATF DW-1', '3–4 л при частична смяна'), cvt: P('Honda HCF-2', '3,5–4 л') },
    hk: { manual: P('API GL-4 75W-85', '1,6–2,0 л'), auto: P('Hyundai/Kia ATF SP-IV', '6–7 л'), dct: P('SAE 70W API GL-4 (DCT)', '1,6–2,0 л'), cvt: P('Hyundai/Kia CVT Fluid', '6–7 л') },
    maz: { manual: P('Mazda 75W-80', '1,8–2,3 л'), auto: P('Mazda ATF FZ', '7–8 л') },
    vol: { manual: P('Volvo 75W-80', '1,9 л'), auto: P('Volvo ATF 3309 / AW-1', '7 л') },
    fiat: { manual: P('Tutela ZC 75 Synth / Tutela Transmission Gear Synth', '1,7–2,0 л'), auto: P('Tutela ATF', '6–7 л'), dct: P('Tutela Transmission DCT', '1,8–2,0 л') }
  }, M = { Volkswagen: 'vw', Audi: 'vw', Skoda: 'vw', Seat: 'vw', Cupra: 'vw', BMW: 'bmw', Mini: 'bmw', 'Mercedes-Benz': 'mb', Smart: 'mb', Opel: 'opel', Chevrolet: 'opel', Ford: 'ford', Renault: 'ren', Dacia: 'ren', Nissan: 'ren', Peugeot: 'psa', Citroen: 'psa', DS: 'psa', Toyota: 'toy', Lexus: 'toy', Honda: 'hon', Hyundai: 'hk', Kia: 'hk', Mazda: 'maz', Volvo: 'vol', Fiat: 'fiat', 'Alfa Romeo': 'fiat', Lancia: 'fiat', Jeep: 'fiat', Abarth: 'fiat' };
  const D = { manual: P('API GL-4 75W-80 / 75W-90', '1,5–2,5 л'), auto: P('ATF по спецификацията на производителя', '6–9 л при пълна смяна'), dct: P('течност за двоен съединител по спецификацията на производителя', '1,7–6,5 л'), cvt: P('CVT течност на производителя', '5–8 л') };
  return (G[M[mk]] || {})[t] || D[t];
}
function gearRecH(c, t) { const r = gearRec(c, t); return r ? `<div class="note green" style="margin:10px 0 0"><b>Препоръчано за кутия: ${esc(GBOXS[t])}</b><br>Масло: ${esc(r.s)}<br>Количество: ${esc(r.l)}<br><span class="mut">Точното е в сервизната книжка или по кода на кутията, или в подборника на производител на масла:</span>${OILGUIDE()}</div>` : ''; }
function gearCard(c) {
  if (/Електр/.test(c.fuel || '')) return '';
  const g = c.gear; if (!g?.km) return `<button class="row nav" style="width:100%;text-align:left;font-weight:600" data-act="gearSet" data-id="${esc(c.id)}">${ic('oil')}<div>Запиши смяна на масло в скоростната кутия</div></button>`;
  const next = g.km + (g.every || 40000), left = next - (c.km || 0), pc = Math.max(0, Math.min(100, left / (g.every || 40000) * 100)), lvl = left <= 0 ? 'red' : left <= 2000 ? 'amber' : 'green';
  return `<div class="card"><div style="display:flex;gap:10px;align-items:center;font-size:20px;font-weight:600">${ic('oil')}<span>${left >= 0 ? kmf(left) + ' до масло на кутията' : 'Маслото на кутията е просрочено с ' + kmf(-left)}</span></div><div class="prog ${lvl}"><i style="width:${pc}%"></i></div><p class="mut" style="margin:10px 0 0">Кутия: ${esc(GBOXS[g.t] || '')}. Следваща смяна при ${kmf(next)}. Последна: ${kmf(g.km)}${isDate(g.date) ? ', ' + fd(g.date) : ''}${g.l ? ', ' + esc(String(g.l).replace('.', ',')) + ' л' : ''}${g.oil ? ', ' + esc(g.oil) : ''}</p>${gearRecH(c, g.t || 'manual')}<div class="acts" style="margin-bottom:0">${btn('gearSet', 'Смених маслото на кутията', c.id)}</div></div>`;
}
/* Официалните подборници на производителите на масла: точно масло, литри и масло за кутията по двигател. */
const OILGUIDE = () => `<div class="acts" style="margin:8px 0 0">${ext(['Точно за моя двигател: LIQUI MOLY', 'https://www.liqui-moly.com/en/service/oil-guide.html'])}${ext(['Motul', 'https://www.motul.com/en-BG/lubricants'])}</div>`;
/* Гуми и джанти – компактна карта с рисунка на колелото: броят болтове е като на джантата, размерът е на гумата. */
function wheelSvg(size, lugs) {
  const n = Math.max(3, Math.min(8, +lugs || 5)), R = [...Array(n)].map((_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2; return `<circle cx="${(60 + 15 * Math.cos(a)).toFixed(1)}" cy="${(60 + 15 * Math.sin(a)).toFixed(1)}" r="3.2" fill="#0d1013"/>`; }).join('');
  const spokes = [...Array(n)].map((_, i) => `<rect x="57" y="22" width="6" height="22" rx="3" fill="#aab4bc" transform="rotate(${(i / n * 360 + 180 / n).toFixed(1)} 60 60)"/>`).join('');
  const tread = [...Array(36)].map((_, i) => `<rect x="58.5" y="3" width="3" height="7" rx="1" fill="#2a3036" transform="rotate(${i * 10} 60 60)"/>`).join('');
  return `<svg class="whl" viewBox="0 0 120 120" width="96" role="img" aria-label="Колело ${esc(size || '')}"><circle cx="60" cy="60" r="57" fill="#14181c"/>${tread}<circle cx="60" cy="60" r="47" fill="#1d2227"/><path id="tyt" d="M24 60a36 36 0 0 1 72 0" fill="none"/><text font-size="9" font-weight="700" fill="#cfd6db" letter-spacing="1"><textPath href="#tyt" startOffset="50%" text-anchor="middle">${esc(size || '')}</textPath></text><circle cx="60" cy="60" r="31" fill="#5b6670"/><circle cx="60" cy="60" r="28" fill="#2b3238"/>${spokes}<circle cx="60" cy="60" r="20" fill="#c9d1d7"/>${R}<circle cx="60" cy="60" r="6" fill="#0d1013"/></svg>`;
}
function tyreH(c) {
  if (!c.make && !c.model && !c.tyre) return '';
  const W = wheelInfo(c), L = tyreInfo(c) || [], uq = a => a.filter((x, i) => x && a.indexOf(x) === i);
  const T = uq([...W.flatMap(v => v.t), ...(W.length ? W.flatMap(v => (tyreInfo({ ...c, year: c.year || v.a }) || []).flatMap(x => x.t)) : L.flatMap(v => v.t))]);
  const last = W[W.length - 1] || null, pcd = last?.p || L[L.length - 1]?.p || '', cb = last?.cb || L[L.length - 1]?.cb || '', rim = last?.w?.[0] || '';
  const main = c.tyre?.size || T[0] || '', lugs = (pcd.match(/^(\d+)x/) || [])[1];
  const chips = T.filter(x => x !== main).slice(0, 4).map(x => `<span class="tchip">${esc(x)}</span>`).join('');
  const spec = [pcd ? `<span><b>${esc(pcd.replace('x', '×'))}</b>болтове</span>` : '', cb ? `<span><b>${esc(cb)}</b>отвор, мм</span>` : '', (c.tyre?.rim || rim) ? `<span><b>${esc(c.tyre?.rim || rim)}</b>джанта</span>` : ''].join('');
  const old = tyreOldH(c).replace(/^<h2>Гуми и джанти<\/h2><div class="card">/, '').replace(/<div class="note green"[\s\S]*$/, '').replace(/<div class="acts"[\s\S]*$/, '');
  return `<div class="card tyres2"><div class="tyhd"><span>Гуми и джанти</span>${c.tyre?.size ? '<span class="tag green">твоите</span>' : main ? '<span class="tag">препоръчани</span>' : ''}</div><div class="tyrow">${wheelSvg(main, lugs)}<div style="min-width:0;flex:1">${main ? `<div class="tybig">${esc(main)}</div>` : '<div class="tybig" style="font-size:15px;font-weight:600">Размерът на гумите е на стикера на шофьорската врата</div>'}${chips ? `<div class="tchips">${chips}</div>` : ''}${spec ? `<div class="tspec">${spec}</div>` : ''}</div></div><div class="tyft">${btn('tyreSet', c.tyre?.size ? 'Моите гуми' : 'Запиши моите гуми', c.id, 'sec')}<details class="flrec"><summary>Всички размери по години</summary>${old}</details></div></div>`;
}
