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
