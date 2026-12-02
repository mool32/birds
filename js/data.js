/* ── корпус ────────────────────────────────────────────────────
   Правило: утверждение о СМЫСЛЕ допускается только со ссылкой на
   эксперимент, где измеряли реакцию получателя. Класс описывает
   конкретный звук на этой странице, а не важность открытия.

   Разметка нот получена измерением, не на глаз: ноты D длиннее
   150 мс (у тональных 38-54), тип тональной ноты — по стартовой
   частоте (≥5.5 кГц → A, 4.1-5.5 → B, ниже → C).
   Пороги: Campbell 2015/2016, U. Alberta; полосы: Courter 2020.
   ──────────────────────────────────────────────────────────── */

export const GRADES = {
  A: { n:4, label:'проверено экспериментом, повторено',
       hint:'Сигнал проигрывали, реакцию получателя измеряли, результат воспроизвели независимо.' },
  B: { n:3, label:'проверено экспериментом, одна работа',
       hint:'Реакцию получателя измеряли, но независимых повторений пока нет.' },
  C: { n:2, label:'запись показывает устройство, не смысл',
       hint:'Здесь честно видно, как сигнал устроен. Утверждение о смысле взято из статьи, где ставили опыт, — не из этой записи.' },
  D: { n:1, label:'структура измерима, смысл неизвестен',
       hint:'Устройство сигнала описать можем. Что он значит — не знает никто.' }
};

const ABC_D = [
  { id:'abc', label:'A · B · C', gloss:'вводные' },
  { id:'d',   label:'D',         gloss:'«ди»' }
];

export const SIGNALS = {

  /* ── 02 · гаичка ─────────────────────────────────────────── */
  chickFew: {
    file:'audio/chickadee-few.mp3', fmin:1500, fmax:9500, nfft:512, hop:64,
    species:'Poecile atricapillus · черношапочная гаичка',
    title:'A · B · C · D · D',
    gloss:'весь порядок нот в одном крике, и всего два «ди»',
    grade:'A',
    src:'Hailman, Ficken & Ficken 1985 — порядок нот; Templeton, Greene & Davis, Science 2005 — смысл их числа',
    by:'запись: Jonathon Jongsma, XC114086 · CC BY-SA 3.0',
    groups: ABC_D,
    marks:[
      { t0:0.130, t1:0.213, f0:5812, f1:9328, l:'A', g:'abc' },
      { t0:0.251, t1:0.325, f0:4969, f1:6891, l:'B', g:'abc' },
      { t0:0.343, t1:0.389, f0:4406, f1:6094, l:'C', g:'abc' },
      { t0:0.426, t1:0.611, f0:3141, f1:6094, l:'D', g:'d' },
      { t0:0.658, t1:0.848, f0:3234, f1:5906, l:'D', g:'d' }
    ]
  },

  chickMany: {
    file:'audio/chickadee-many.mp3', fmin:1500, fmax:9500, nfft:512, hop:64,
    species:'Poecile atricapillus · та же птица, та же запись',
    title:'семь «ди» подряд',
    gloss:'вводные те же, хвост длиннее втрое',
    grade:'A',
    src:'та же пара источников',
    by:'запись: Jonathon Jongsma, XC114086 · CC BY-SA 3.0',
    groups: ABC_D,
    marks:[
      { t0:0.131, t1:0.201, f0:5109, f1:8109, l:'B', g:'abc' },
      { t0:0.218, t1:0.279, f0:3984, f1:6234, l:'C', g:'abc' },
      { t0:0.303, t1:0.465, f0:2953, f1:6188, l:'1', g:'d' },
      { t0:0.516, t1:0.699, f0:3094, f1:6188, l:'2', g:'d' },
      { t0:0.749, t1:0.949, f0:2156, f1:6188, l:'3', g:'d' },
      { t0:0.993, t1:1.172, f0:3047, f1:6188, l:'4', g:'d' },
      { t0:1.212, t1:1.374, f0:3422, f1:4969, l:'5', g:'d' },
      { t0:1.420, t1:1.575, f0:3047, f1:6047, l:'6', g:'d' },
      { t0:1.640, t1:1.795, f0:3234, f1:5953, l:'7', g:'d' }
    ]
  },

  seet: {
    file:'audio/seet.mp3', fmin:4000, fmax:11000, nfft:1024, hop:64,
    species:'Parus major · большая синица',
    title:'seet',
    gloss:'тонкий свист на летящего ястреба: замри, не откликайся',
    grade:'C',
    src:'устройство и функция seet-сигналов: Marler 1955 и последующие работы; у гаички — Templeton & Greene',
    by:'запись: Marie-Lan Taÿ Pamart, XC516976 · CC BY-SA 4.0'
  },

  /* ── 03 · синица и порядок ───────────────────────────────── */
  tit: {
    file:'audio/tit.mp3', fmin:1500, fmax:9500, nfft:512, hop:64,
    species:'Parus major · большая синица',
    title:'два высоких, потом три широкополосных',
    gloss:'та же двухчастная сборка, что у японской синицы',
    grade:'C',
    src:'смысл комбинации ABC-D и опыт с обратным порядком: Suzuki, Wheatcroft & Griesser, Nature Communications 2016 (на Parus minor)',
    by:'запись: Benoît Van Hecke, XC531168 · CC BY-SA 4.0',
    groups:[{ id:'hi', label:'высокие', gloss:'до 9 кГц' },
            { id:'lo', label:'широкополосные', gloss:'полосатые' }],
    marks:[
      { t0:0.245, t1:0.420, f0:2800, f1:9300, l:'', g:'hi' },
      { t0:0.450, t1:0.580, f0:2500, f1:9200, l:'', g:'hi' },
      { t0:0.655, t1:0.775, f0:1600, f1:7000, l:'', g:'lo' },
      { t0:0.778, t1:0.895, f0:1600, f1:7000, l:'', g:'lo' },
      { t0:0.918, t1:1.030, f0:1600, f1:7000, l:'', g:'lo' }
    ]
  },

  /* ── 04 · дронго ─────────────────────────────────────────── */
  drongo: {
    file:'audio/drongo.mp3', fmin:900, fmax:8000, nfft:512, hop:64,
    species:'Dicrurus adsimilis · вилохвостый дронго',
    title:'свой голос и чужой, вперемешку',
    gloss:'в этом отрывке 12 выкриков: шесть гладких дуг — свои, шесть резких — чужие',
    grade:'A',
    src:'Flower, Gribble & Ridley, Science 2014; Flower 2011, Proc. R. Soc. B',
    by:'запись: Lynette Rudman, XC607698 · CC BY-NC-SA 4.0'
  },

  /* ── 05 · дельфины и киты ────────────────────────────────── */
  whistles: {
    plo:0.93,
    file:'audio/whistles.mp3', fmin:1800, fmax:16000, nfft:1024, hop:64,
    species:'Tursiops truncatus · афалина, Адриатика',
    title:'четыре разных свиста',
    gloss:'первый повторяет свою же дугу дважды — так и устроена подпись',
    grade:'C',
    src:'подписные свисты: Caldwell 1965; Janik, Sayigh & Wells, PNAS 2006; King & Janik, PNAS 2013',
    by:'Picciulin, Bolgan и др., Scientific Data 2023 · CC BY 4.0',
    groups:[{ id:'w', label:'по одному', gloss:'щёлкните любой' }],
    marks:[
      { t0:0.00, t1:1.312, f0:2200, f1:15200, l:'1', g:'w' },
      { t0:1.762, t1:2.513, f0:2200, f1:15200, l:'2', g:'w' },
      { t0:2.963, t1:3.442, f0:2200, f1:15200, l:'3', g:'w' },
      { t0:3.892, t1:4.503, f0:2200, f1:15200, l:'4', g:'w' }
    ]
  },

  coda1313: {
    plo:0.93,
    file:'audio/coda-1313.mp3', fmin:300, fmax:14000, nfft:512, hop:32,
    species:'Physeter macrocephalus · кашалот, Доминика',
    title:'кода 1+1+3',
    gloss:'паузы 289 · 280 · 176 · 139 мс — рисунок ускоряется',
    grade:'D',
    src:'Sharma и др., Nature Communications 2024 — комбинаторика код; клановые типы: Rendell & Whitehead',
    by:'Dominica Sperm Whale Project / Project CETI · CC BY 4.0'
  },

  coda1323: {
    plo:0.93,
    file:'audio/coda-1323.mp3', fmin:300, fmax:14000, nfft:512, hop:32,
    species:'Physeter macrocephalus · кашалот, Доминика',
    title:'кода «4 ровных»',
    gloss:'паузы 320 · 313 · 312 мс — метроном',
    grade:'D',
    src:'тот же датасет и та же работа',
    by:'Dominica Sperm Whale Project / Project CETI · CC BY 4.0'
  },

  humpback: {
    file:'audio/humpback.mp3', fmin:60, fmax:2600, nfft:1024, hop:128,
    species:'Megaptera novaeangliae · горбатый кит',
    title:'фраза песни',
    gloss:'Антарктика, район V, 2010 — приложение к статье',
    grade:'D',
    src:'Garland и др., PLOS ONE 2013; закон Ципфа в песне — Arnon и др., Science 2025',
    by:'Garland, Gedamke, Rekdahl, Noad, Garrigue, Gales · CC BY 2.5'
  }
};

/* Щелчки, измеренные из тех самых файлов, что звучат на странице. */
export const CODAS = [
  { name:'1 + 1 + 3',  ici:[289,280,176,139] },
  { name:'4 ровных',   ici:[320,313,312]     }
];

/* Templeton, Greene & Davis, Science 2005, 308:1934.
   Пятнадцать видов живых хищников, затем проверка плейбэком. */
export const PREDATORS = [
  { sp:'воробьиный сычик', lat:'Glaucidium gnoma', g:70,   d:'≈4', risk:'высокий' },
  { sp:'виргинский филин', lat:'Bubo virginianus', g:1400, d:'≈2', risk:'низкий'  }
];

/* ── 06 · двор ─────────────────────────────────────────────────
   Записи с iNaturalist сделаны в Израиле, телефоном. Класс у всех C:
   они честно показывают форму сигнала, а функция взята из описания
   записавшего и из типового репертуара вида — не из опыта.
   cat — категория для тренажёра; cue — по какому признаку формы
   её можно узнать, не зная вида.
   ──────────────────────────────────────────────────────────── */
const YC = { nfft:512, hop:64, grade:'C' };

export const YARD = {
  bulbulSong: { ...YC, file:'audio/yard-bulbul-song.mp3', fmin:800, fmax:8000,
    species:'Pycnonotus xanthopygos · белощёкий бюльбюль', title:'песня',
    gloss:'Гиватаим. Разные фразы, повторяются с вариациями', cat:'song',
    src:'форма песни: Marler & Slabbekoorn 2004', by:'Lia · iNaturalist 279410537 · CC BY-NC' },
  bulbulCall: { ...YC, file:'audio/yard-bulbul-call.mp3', fmin:1200, fmax:8000,
    species:'Pycnonotus xanthopygos · тот же вид', title:'крик',
    gloss:'Хайфа. Одна нота, много раз подряд, без вариаций',
    src:'—', by:'Omri Shabbiel Lebber-Shabbat · iNaturalist 66180663 · CC BY-NC' },
  parakeets: { ...YC, file:'audio/yard-parakeets.mp3', fmin:1000, fmax:8000,
    species:'Psittacula krameri · ожереловый попугай', title:'стая кормится в парке',
    gloss:'короткие острые «галочки», каждый отмечается', cat:'contact',
    cue:'коротко, часто, негромко, все по очереди',
    src:'—', by:'запись: XC516402 · CC BY-SA 4.0' },
  blackbirdTwo: { ...YC, file:'audio/yard-blackbird-two.mp3', fmin:1000, fmax:9500,
    species:'Turdus merula · чёрный дрозд', title:'две тревоги за четыре секунды',
    gloss:'одна птица: тонкий свист на летящего, потом «чук-чук» на сидящего',
    src:'акустическая конструкция тревог: Marler 1955, Nature',
    by:'запись: XC546158 · CC BY-SA 4.0',
    groups:[{ id:'freeze', label:'замри', gloss:'тонкий свист' },
            { id:'mob',    label:'все сюда', gloss:'«чук-чук»' }],
    marks:[{ t0:0.38, t1:1.02, f0:6800, f1:9300, l:'замри', g:'freeze' },
           { t0:2.08, t1:3.25, f0:1700, f1:3900, l:'все сюда', g:'mob' }] },
  blackbirdSeee: { ...YC, file:'audio/yard-blackbird-seee.mp3', fmin:3000, fmax:10000,
    species:'Turdus merula · чёрный дрозд', title:'только свист', cat:'freeze',
    gloss:'на летящего ястреба', cue:'высоко, чисто, тонко, плавное начало — не запеленговать',
    src:'Marler 1955', by:'запись: XC546158 · CC BY-SA 4.0' },
  blackbirdChink: { ...YC, file:'audio/yard-blackbird-chink.mp3', fmin:1000, fmax:9000,
    species:'Turdus merula · чёрный дрозд', title:'«чинк-чинк-чинк»', cat:'mob',
    gloss:'на сидящего хищника, громко и настойчиво', cue:'резко, широко, повторяется — легко найти',
    src:'Marler 1955', by:'запись: XC550669 · CC BY-SA 4.0' },
  blackbirdSong: { ...YC, file:'audio/yard-blackbird-song.mp3', fmin:600, fmax:6000,
    species:'Turdus merula · чёрный дрозд', title:'песня', cat:'song',
    gloss:'низкая, флейтовая, с паузами — та же птица, что свистит и «чинкает»',
    cue:'долго, мелодично, фразы разные', src:'—', by:'запись: XC123548 · CC BY-SA 3.0' },
  crowsCat: { ...YC, file:'audio/yard-crows-cat.mp3', fmin:300, fmax:7000,
    species:'Corvus cornix · серая ворона', title:'тридцать ворон на кошку', cat:'mob',
    gloss:'парк, три метра до птиц', cue:'низко, хрипло, все сразу',
    src:'—', by:'запись: XC463677 · CC BY-SA 4.0' },
  titsJay: { ...YC, file:'audio/yard-tits-jay.mp3', fmin:1000, fmax:9000,
    species:'Parus major · большая синица', title:'пара против сойки', cat:'mob',
    gloss:'сойка убивает их птенца; они не могут ничего — только кричат',
    cue:'частые резкие столбы, без пауз', src:'—', by:'запись: XC478081 · CC BY-SA 4.0' },
  mynaNest: { ...YC, file:'audio/yard-myna-nest.mp3', fmin:400, fmax:8000,
    species:'Acridotheres tristis · майна', title:'защита гнезда', cat:'threat',
    gloss:'хриплые вспышки с полосатой структурой', cue:'низко и грубо — «я большой, отойди»',
    src:'правило Мортона: Morton 1977, American Naturalist', by:'запись: XC129571 · CC BY-SA 3.0' },
  lapwing: { ...YC, file:'audio/yard-lapwing.mp3', fmin:500, fmax:9000,
    species:'Vanellus spinosus · шпорцевый чибис', title:'визг на чужака', cat:'mob',
    gloss:'долина Источников. Гармоническая лестница во весь спектр',
    cue:'громко, резко, с гармониками', src:'—', by:'sigalgeva · iNaturalist 160713310 · CC BY-NC' },
  titBegging: { ...YC, file:'audio/yard-tit-begging.mp3', fmin:2000, fmax:10000,
    species:'Parus major · птенцы в гнезде', title:'попрошайничество', cat:'beg',
    gloss:'высоко, часто, монотонно, всё настойчивее', cue:'высоко и монотонно — «я маленький, покорми»',
    src:'—', by:'запись: XC568273 · CC BY-SA 4.0' },
  titSong: { ...YC, file:'audio/yard-tit-song.mp3', fmin:1500, fmax:8000,
    species:'Parus major · большая синица', title:'песня на рассвете', cat:'song',
    gloss:'город. Два слога, повторяются — «ци-пи, ци-пи»', cue:'один мотив снова и снова',
    src:'—', by:'запись: XC402093 · CC BY-SA 4.0' },
  scops: { ...YC, file:'audio/yard-scops.mp3', fmin:300, fmax:4000, nfft:1024, hop:128,
    species:'Otus scops · сплюшка', title:'ночь', cat:'song',
    gloss:'один низкий свист каждые три секунды, до утра', cue:'ровно, редко, одинаково',
    src:'—', by:'запись: XC554663 · CC BY-SA 4.0' },
  prinia: { ...YC, file:'audio/yard-prinia.mp3', fmin:1500, fmax:9000,
    species:'Prinia gracilis · изящная приния', title:'«зерп-зерп-зерп»', cat:'song',
    gloss:'Рахат. Самый частый звук израильского пустыря', cue:'одинаковые пачки, ритмично',
    src:'—', by:'Itay Berger · iNaturalist 287536497 · CC BY-NC' },
  sunbird: { ...YC, file:'audio/yard-sunbird.mp3', fmin:1500, fmax:9500,
    species:'Cinnyris osea · палестинская нектарница', title:'трескучая скороговорка',
    gloss:'Бейт-Шеан. Быстрые пачки высоких нот', src:'—',
    by:'barvaziel · iNaturalist 366627975 · CC BY-NC' },
  sardinian: { ...YC, file:'audio/yard-sardinian.mp3', fmin:1200, fmax:9000,
    species:'Curruca melanocephala · средиземноморская славка', title:'сухая трескотня', cat:'mob',
    gloss:'Гиватаим. «Тр-р-р-рт» из куста — тревога', cue:'сухо, быстро, широко',
    src:'—', by:'Itay Berger · iNaturalist 261992240 · CC BY-NC' }
};

export const YARD_CATS = {
  song:    { label:'песня',            cue:'долго, мелодично, фразы повторяются' },
  contact: { label:'контакт: «я здесь»', cue:'коротко, негромко, часто' },
  freeze:  { label:'тревога: «замри»', cue:'тонко, высоко, чисто, плавно' },
  mob:     { label:'тревога: «все сюда»', cue:'резко, широко, повторяется' },
  beg:     { label:'попрошайничество', cue:'высоко, монотонно, настойчиво' },
  threat:  { label:'угроза',           cue:'низко, хрипло' }
};
