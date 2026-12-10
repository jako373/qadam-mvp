import { landingImages } from './landing-images.js';

const escape = (value = '') => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const copy = {
  ru: {
    centers:'Центрам', families:'Родителям', how:'Как работает', eyebrow:'QADAM · центр и семья',
    title:'Рядом с ребёнком.<br>В центре и дома.', lead:'Занятия, домашние задания и прогресс — в Qadam.',
    tools:['Расписание','Посещаемость','Прогресс'], practice:['Общаемся','Играем','Развиваем навыки'], demoSteps:['Посещение','Семье','Результат'], demoGuide:['Отметьте посещение','Передайте семье','Посмотрите результат'], previewTitle:'Попробуйте Qadam.', previewText:'Три действия. Всё остаётся в примере.', resultAction:'Посмотреть результат',
    enter:'Открыть кабинет', parents:'Я родитель', small:'Қазақша және орысша · Для центра и семьи',
    centerTitle:'Рабочий день — под рукой.', centerText:'От первого занятия до истории развития.',
    features:[['Занятия на сегодня','Расписание, посещения и первые оценки.'],['История ребёнка','Цели, задания и результаты в одной карточке.'],['Команда центра','Свои ученики и задачи у каждого специалиста.']],
    familyTitle:'Продолжайте дома.', familyText:'Задания специалиста или самостоятельный план — выбирайте свой путь.', familyAction:'Начать как родитель', familyHint:'Ребёнку отдельный аккаунт не нужен.',
    photoAlt:'Родитель и ребёнок вместе выполняют игровое упражнение дома',
    stepTitle:'Один путь. Вместе с семьёй.',
    steps:[['Занятие в центре','Специалист выбирает упражнения и отмечает результат.'],['Задание дома','Родитель продолжает по понятной инструкции.'],['История развития','Семья и специалист видят изменения.']],
    faqTitle:'Важное — до начала работы.',faq:[['Это замена специалисту?','Нет. Qadam помогает организовать занятия и домашнюю поддержку. Платформа не ставит диагноз и не заменяет очную консультацию.'],['Ребёнку нужен отдельный аккаунт?','Нет. В Qadam работают администрация, специалисты и родители. Семья центра входит по ИИН ребёнка.'],['Кто увидит данные ребёнка?','Родитель — данные своего ребёнка. Сотрудники — информацию в пределах назначенной роли и закрепления в центре.'],['Можно заниматься без задания специалиста?','Да. Родителю доступны самостоятельная оценка и домашние занятия. Результаты не смешиваются с оценкой специалиста.']],
    finalTitle:'Продолжим вместе?', finalText:'Ваш следующий шаг — в кабинете Qadam.', directions:['Совместное внимание','Понимание речи','Подражание','Коммуникация','Игра и мышление','Мелкая моторика','Саморегуляция','Повседневные навыки'],
    demo:'Демонстрация', demoHint:'Пример. Ничего не записывается в базу.', demoCenter:'Кабинет центра', demoFamily:'Кабинет родителя', demoDay:'Пример рабочего дня', demoChild:'Ребёнок · пример', demoTopic:'Совместное внимание', planned:'Запланировано', present:'Посещение отмечено', mark:'Отметить посещение', undo:'Снять отметку в примере', note:'Комментарий для семьи', notePlaceholder:'Что получилось сегодня?', familyTask:'Продолжение дома', familyTaskText:'Покажите интересный предмет и подождите реакции ребёнка.', done:'Задание открыто', progress:'Результат примера', change:'Изменение сразу видно в карточке', motion:'Без анимации',
  },
  kk: {
    centers:'Орталықтарға',families:'Ата-аналарға',how:'Қалай жұмыс істейді',eyebrow:'QADAM · орталық пен отбасы',
    title:'Балаға қолдау.<br>Орталықта да, үйде де.',lead:'Сабақ, үй тапсырмасы және даму тарихы — Qadam-да.',
    tools:['Сабақ кестесі','Қатысу','Даму'],practice:['Сөйлесеміз','Ойнаймыз','Дағдыны дамытамыз'],demoSteps:['Қатысу','Отбасыға','Нәтиже'],demoGuide:['Қатысуды белгілеңіз','Отбасыға жеткізіңіз','Нәтижені көріңіз'],previewTitle:'Qadam-ды байқап көріңіз.',previewText:'Үш әрекет. Барлығы тек мысалда.',resultAction:'Нәтижені көру',
    enter:'Кабинетке кіру',parents:'Мен ата-анамын',small:'Қазақша және орысша · Орталық пен отбасыға',
    centerTitle:'Жұмыс күні — бір экранда.',centerText:'Алғашқы сабақтан даму тарихына дейін.',
    features:[['Бүгінгі сабақтар','Сабақ кестесі, қатысу және алғашқы бағалау.'],['Баланың тарихы','Мақсаттар, тапсырмалар және нәтижелер бір карточкада.'],['Орталық командасы','Әр маманның өз оқушылары мен міндеттері бар.']],
    familyTitle:'Үйде жалғастырыңыз.',familyText:'Маман тапсырмасы немесе өз бетіңізбен жаттығу — өзіңіз таңдаңыз.',familyAction:'Ата-ана ретінде бастау',familyHint:'Балаға бөлек аккаунт қажет емес.',
    photoAlt:'Ата-ана мен бала үйде ойын жаттығуын бірге орындап отыр',
    stepTitle:'Бір жол. Отбасымен бірге.',
    steps:[['Орталықтағы сабақ','Маман жаттығуды таңдап, нәтижені белгілейді.'],['Үйдегі тапсырма','Ата-ана түсінікті нұсқаулықпен жалғастырады.'],['Даму тарихы','Отбасы мен маман өзгерістерді көреді.']],
    faqTitle:'Бастамас бұрын білу маңызды.',faq:[['Бұл маманды алмастыра ма?','Жоқ. Qadam сабақ пен үйдегі қолдауды ұйымдастыруға көмектеседі. Платформа диагноз қоймайды және маман кеңесін алмастырмайды.'],['Балаға бөлек аккаунт керек пе?','Жоқ. Qadam-да әкімшілік, мамандар және ата-аналар жұмыс істейді. Орталықтағы отбасы баланың ЖСН-і арқылы кіреді.'],['Бала туралы деректі кім көреді?','Ата-ана тек өз баласының дерегін көреді. Қызметкерлерге орталықтағы рөлі мен бекітілуі аясындағы ақпарат қолжетімді.'],['Маман тапсырма бермесе де жаттығуға бола ма?','Иә. Ата-ана өз бетінше бағалау мен үй жаттығуларын орындай алады. Бұл нәтижелер маманның бағалауымен араласпайды.']],
    finalTitle:'Бірге жалғастырайық?',finalText:'Келесі қадамыңыз — Qadam кабинетінде.',directions:['Бірлескен зейін','Сөйлеуді түсіну','Еліктеу','Қарым-қатынас','Ойын және ойлау','Ұсақ моторика','Өзін-өзі реттеу','Күнделікті дағдылар'],
    demo:'Демонстрация',demoHint:'Бұл — мысал. Дерек базаға жазылмайды.',demoCenter:'Орталық кабинеті',demoFamily:'Ата-ана кабинеті',demoDay:'Жұмыс күнінің мысалы',demoChild:'Бала · мысал',demoTopic:'Бірлескен зейін',planned:'Жоспарланған',present:'Қатысу белгіленді',mark:'Қатысуды белгілеу',undo:'Мысалдағы белгіні алу',note:'Отбасыға түсініктеме',notePlaceholder:'Бүгін не шықты?',familyTask:'Үйде жалғастыру',familyTaskText:'Қызық затты көрсетіп, баланың реакциясын күтіңіз.',done:'Тапсырма ашылды',progress:'Мысал нәтижесі',change:'Өзгеріс карточкада бірден көрінеді',motion:'Анимациясыз',
  },
};
function miniIcon(index) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+['M4 5h16v15H4zM8 3v4M16 3v4M4 10h16M8 14h3M8 17h6','M4 12l5 5L20 6','M4 19V5M4 19h16M8 14l4-4 4 2 4-6'][index]+'"/></svg>';
}
function practiceArt(index) {
  const scenes=[
    '<path d="M27 22h72a15 15 0 0 1 15 15v24a15 15 0 0 1-15 15H58L36 91V76h-9a15 15 0 0 1-15-15V37a15 15 0 0 1 15-15Z" fill="#17625c"/><circle cx="40" cy="49" r="5" fill="#e8f3ec"/><circle cx="62" cy="49" r="5" fill="#e8f3ec"/><circle cx="84" cy="49" r="5" fill="#d8aa3a"/><path d="M100 54h29a15 15 0 0 1 15 15v9a15 15 0 0 1-15 15v11l-17-11h-12a15 15 0 0 1-15-15v-9a15 15 0 0 1 15-15Z" fill="#f3d883" stroke="#fff" stroke-width="3"/><path d="M103 74h23" stroke="#7c631e" stroke-width="3" stroke-linecap="round"/>',
    '<rect x="22" y="48" width="48" height="48" rx="10" transform="rotate(-9 46 72)" fill="#d8aa3a"/><path d="M39 63h15v15H39z" fill="#fff0bd"/><rect x="82" y="48" width="49" height="49" rx="11" transform="rotate(7 106 72)" fill="#17625c"/><circle cx="107" cy="72" r="11" fill="#90d1b6"/><path d="M75 10 104 48H46Z" fill="#e8a28c"/><path d="m119 25 4-8m9 18 9-2" stroke="#d8aa3a" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M23 91h35V65h35V39h35V20" fill="none" stroke="#9fcdb7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="91" r="9" fill="#17625c"/><circle cx="67" cy="65" r="9" fill="#49a18d"/><circle cx="103" cy="39" r="9" fill="#d8aa3a"/><path d="M127 15c-16-2-24 7-24 20 14 2 25-6 24-20Z" fill="#17625c"/><path d="m123 13 3-8m10 16 9-2" stroke="#d8aa3a" stroke-width="3" stroke-linecap="round"/>'
  ];
  return '<svg viewBox="0 0 160 116" aria-hidden="true" focusable="false"><ellipse cx="80" cy="105" rx="64" ry="6" fill="#17625c" opacity=".07"/>'+scenes[index]+'</svg>';
}
export function renderPublicDemo({language='kk',view='center',present=false,note='',step='attendance'}={}) {
  const t=copy[language]||copy.kk;
  const stage=['attendance','note','result'].includes(step)?step:'attendance';
  const progress='<div class="public-demo-result" aria-live="polite"><span>'+t.progress+'</span><strong>'+(present?'1':'0')+' / 1</strong><div class="public-demo-progress" role="progressbar" aria-label="'+t.progress+'" aria-valuemin="0" aria-valuemax="1" aria-valuenow="'+(present?1:0)+'"><span class="'+(present?'is-complete':'')+'"></span></div></div>';
  const task=stage==='attendance'?'<div class="public-demo-lesson"><span class="public-demo-time">10:00<small>30 минут</small></span><div><strong>'+t.demoTopic+'</strong><p>'+t.demoDay+'</p></div></div><button type="button" class="public-demo-action" data-demo-attendance>'+(present?'✓ ':'')+(present?t.undo:t.mark)+'<span aria-hidden="true">→</span></button>':stage==='note'?'<label class="public-demo-note">'+t.note+'<textarea data-demo-note maxlength="200" placeholder="'+t.notePlaceholder+'">'+escape(note)+'</textarea></label><button type="button" class="public-demo-action" data-demo-step="result">'+t.resultAction+'<span aria-hidden="true">→</span></button>':'<div class="public-demo-outcome"><span aria-hidden="true">'+(present?'✓':'↗')+'</span><strong>'+(present?t.present:t.planned)+'</strong><small>'+t.change+'</small></div>';
  return '<div class="public-demo-tabs" role="tablist" aria-label="'+t.demo+'">'+[['center',t.demoCenter],['family',t.demoFamily]].map(([key,label])=>'<button type="button" role="tab" id="demo-tab-'+key+'" data-demo-tab="'+key+'" aria-selected="'+(view===key)+'" aria-controls="demo-panel" tabindex="'+(view===key?'0':'-1')+'">'+label+'</button>').join('')+'</div>'+
    (view==='center'?'<div class="public-demo-stages" role="group" aria-label="'+t.how+'">'+['attendance','note','result'].map((key,i)=>'<button type="button" data-demo-step="'+key+'" aria-pressed="'+(stage===key)+'"><span aria-hidden="true">'+(i+1)+'</span>'+t.demoSteps[i]+'</button>').join('')+'</div>':'')+
    '<div id="demo-panel" role="tabpanel" aria-labelledby="demo-tab-'+view+'" class="public-demo-panel"><div class="public-demo-person"><span class="public-demo-avatar" aria-hidden="true">'+(language==='ru'?'Р':'Б')+'</span><div><strong>'+t.demoChild+'</strong><small>'+t.demoTopic+'</small></div><span class="public-demo-status '+(present?'is-present':'')+'">'+(present?t.present:t.planned)+'</span></div>'+
    (view==='center'?'<div class="public-demo-stage">'+task+'</div>':'<div class="public-demo-family"><span class="public-demo-task-icon" aria-hidden="true">↗</span><h3>'+t.familyTask+'</h3><p>'+t.familyTaskText+'</p>'+(note?'<blockquote>'+escape(note)+'</blockquote>':'')+'<a href="/login">'+t.enter+' <span aria-hidden="true">→</span></a></div>')+progress+'</div>';
}

const glyphs={
  'А':['01110','10001','10001','11111','10001','10001','10001'], 'Д':['00110','01010','01010','01010','01010','11111','10001'],
  'М':['10001','11011','10101','10101','10001','10001','10001'], 'Г':['11111','10000','10000','10000','10000','10000','10000'],
  'В':['11110','10001','10001','11110','10001','10001','11110'], 'Е':['11111','10000','10000','11110','10000','10000','11111'],
  'Р':['11110','10001','10001','11110','10000','10000','10000'], 'Б':['11111','10000','10000','11110','10001','10001','11110'],
  'І':['11111','00100','00100','00100','00100','00100','11111'], 'И':['10001','10011','10101','10101','11001','10001','10001'],
  'Ы':['10001','10001','10001','11001','10101','10101','11001'], 'З':['01110','10001','00001','00110','00001','10001','01110'],
  'С':['01111','10000','10000','10000','10000','10000','01111'], 'Я':['01111','10001','10001','01111','00101','01001','10001'],
  'Т':['11111','00100','00100','00100','00100','00100','00100'],
};
export function renderDotWord(language='kk') {
  const phrase=language==='ru'?'РАЗВИВАЕМСЯ ВМЕСТЕ':'БІРГЕ ДАМИМЫЗ';
  const dots=[...phrase].flatMap((letter,i)=>(glyphs[letter]||[]).flatMap((row,y)=>[...row].flatMap((cell,x)=>cell==='1'?[`<circle cx="${i*24+x*4+3}" cy="${y*4+3}" r="1.25"/>`]:[]))).join('');
  return `<svg class="public-dot-word" data-dot-word viewBox="0 0 ${phrase.length*24} 34" role="img" aria-label="${phrase}"><title>${phrase}</title>${dots}</svg>`;
}

export function renderPublicPage({language='kk',continueHref='/login',headerActions=''}={}) {
  const t=copy[language]||copy.kk;
  const href=String(continueHref).startsWith('/')&&!String(continueHref).startsWith('//')?continueHref:'/login';
  const directions=t.directions.map(text=>`<span>${text}<i aria-hidden="true">↗</i></span>`).join('');
  const repeated=t.directions.map(text=>`<span aria-hidden="true">${text}<i aria-hidden="true">↗</i></span>`).join('');
  return `<div class="qadam-public landing-page" data-public-page><header class="public-header"><a class="public-brand" href="/" aria-label="QADAM"><span>Q<i aria-hidden="true"></i></span><strong>QADAM</strong></a><nav class="public-nav" aria-label="QADAM"><a href="#centers">${t.centers}</a><a href="#families">${t.families}</a><a href="#how-it-works">${t.how}</a></nav><div class="public-header-actions">${headerActions||`<a class="public-login" href="/login">${t.enter} ↗</a>`}</div></header>
  <section class="public-hero" aria-labelledby="public-title" data-public-hero><div class="public-hero-copy"><span class="public-eyebrow"><i aria-hidden="true"></i>${t.eyebrow}</span><h1 id="public-title" data-hero-sequence>${t.title}</h1><p class="public-lead" data-hero-sequence>${t.lead}</p><div class="public-hero-actions" data-hero-sequence><a class="public-primary" href="${escape(href)}">${t.enter}<span aria-hidden="true">↗</span></a><a class="public-text-link" href="#families">${t.parents}<span aria-hidden="true">→</span></a></div><small class="public-language-note">${t.small}</small><ul class="public-hero-tools" aria-label="${t.centers}" data-hero-sequence>${t.tools.map((label,i)=>`<li>${miniIcon(i)}<span>${label}</span></li>`).join('')}</ul></div><figure class="public-hero-photo" data-hero-sequence><img src="${landingImages.hero}" alt="${t.photoAlt}" width="1200" height="900" fetchpriority="high" decoding="async"><figcaption><span aria-hidden="true">✦</span>${language==='ru'?'Каждый шаг — вместе.':'Әр қадам — бірге.'}</figcaption></figure></section>
  <section class="public-marquee" aria-label="${language==='ru'?'Направления Qadam':'Qadam бағыттары'}"><div class="public-marquee-track" data-marquee-track><div class="public-marquee-group">${directions}${repeated}</div><div class="public-marquee-group" aria-hidden="true">${directions}${repeated}</div></div></section>
  <section id="preview" class="public-section public-preview"><div class="public-preview-copy" data-reveal><span class="public-eyebrow">${t.demo}</span><h2>${t.previewTitle}</h2><p>${t.previewText}</p><ol class="public-demo-guide">${t.demoGuide.map((label,i)=>`<li><span>${miniIcon(i)}</span><strong>${label}</strong></li>`).join('')}</ol></div><div class="public-demo-wrap" data-hero-sequence><div class="public-demo-label"><span><i aria-hidden="true"></i>${t.demo}</span><small>${t.demoHint}</small></div><div class="public-demo" data-public-demo>${renderPublicDemo({language})}</div><span class="public-demo-footnote">${language==='ru'?'Попробуйте отметить посещение — это безопасный пример.':'Қатысуды белгілеп көріңіз — бұл қауіпсіз мысал.'}</span></div></section>

  <section id="centers" class="public-section public-centers"><div class="public-section-heading" data-reveal><span class="public-eyebrow">${t.centers}</span><h2>${t.centerTitle}</h2><p>${t.centerText}</p></div><div class="public-feature-grid">${t.features.map(([title,text],i)=>`<article class="public-feature" data-reveal data-card-light><div class="public-feature-photo"><img src="${[landingImages.how,landingImages.progress,landingImages.trust][i]}" alt="${title}" width="1200" height="900" loading="lazy" decoding="async"></div><span class="public-feature-symbol" aria-hidden="true">${['<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v15H4zM8 3v4M16 3v4M4 10h16M8 14h3M8 17h6"/></svg>','<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18l6-6 4 3 6-10M15 5h5v5"/></svg>','<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>'][i]}</span><h3>${title}</h3><p>${text}</p><a href="/login" class="public-text-link">${t.enter}<span aria-hidden="true">→</span></a></article>`).join('')}</div></section>
  <section id="families" class="public-section public-families"><div class="public-family-photo" data-reveal><img src="${landingImages.activity}" alt="${t.photoAlt}" width="1200" height="900" loading="lazy" decoding="async"><span class="public-photo-caption">${language==='ru'?'Вместе — шаг за шагом.':'Бірге — қадам сайын.'}</span></div><div class="public-family-copy" data-reveal><span class="public-eyebrow">${t.families}</span><h2>${t.familyTitle}</h2><p>${t.familyText}</p><ul class="public-practice-cards">${t.practice.map((label,i)=>`<li>${practiceArt(i)}<strong>${label}</strong></li>`).join('')}</ul><a href="/register" class="public-primary">${t.familyAction}<span aria-hidden="true">↗</span></a><small>${t.familyHint}</small><a href="/login" class="public-text-link">${language==='ru'?'Уже есть доступ от центра? Войти':'Орталықтан кіру деректері бар ма? Кіру'} →</a></div></section>
  <section id="how-it-works" class="public-section public-how"><div class="public-section-heading" data-reveal><span class="public-eyebrow">${t.how}</span><h2>${t.stepTitle}</h2></div><ol class="public-steps">${t.steps.map(([title,text],i)=>`<li data-reveal><span class="public-step-number" aria-hidden="true">${i+1}</span><div class="public-step-preview" aria-hidden="true">${miniIcon(i)}<span><i></i><i></i><i></i></span><b>✓</b></div><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol></section>
  <section class="public-dot-section" aria-label="${language==='ru'?'Развиваемся вместе':'Бірге дамимыз'}">${renderDotWord(language)}</section>
  <section class="public-section public-faq"><div data-reveal><span class="public-eyebrow">QADAM</span><h2>${t.faqTitle}</h2></div><div class="public-faq-items">${t.faq.map(([question,answer])=>`<details><summary>${question}<span aria-hidden="true">+</span></summary><p>${answer}</p></details>`).join('')}</div></section>
  <section class="public-final public-section" data-reveal><div><span class="public-eyebrow">${language==='ru'?'Продолжим?':'Жалғастырамыз ба?'}</span><h2>${t.finalTitle}</h2><p>${t.finalText}</p></div><img class="public-final-photo" src="${landingImages.cta}" alt="${t.photoAlt}" width="1200" height="900" loading="lazy" decoding="async"><a class="public-primary" href="${escape(href)}">${t.enter}<span aria-hidden="true">↗</span></a></section><div class="public-bottom-meta"><strong>QADAM</strong><span>${t.small}</span><button type="button" data-motion-toggle aria-pressed="false">${t.motion}</button></div><a class="public-context-cta public-primary" data-context-cta href="${escape(href)}" hidden>${t.enter}<span aria-hidden="true">↗</span></a></div>`;
}

export function mountPublicDemo(root,language='kk',draft={}) {
  if(!root)return()=>{};
  const state=Object.assign(draft,{language,view:draft.view||'center',present:Boolean(draft.present),note:draft.note||'',step:['attendance','note','result'].includes(draft.step)?draft.step:'attendance'});
  const paint=()=>{root.innerHTML=renderPublicDemo(state);};
  const takeControl=()=>{state.interacted=true;};
  const controlEvents=['pointerdown','keydown','input','focusin'];
  const click=event=>{
    const next=event.target.closest('[data-demo-step]');
    if(next&&['attendance','note','result'].includes(next.dataset.demoStep)){state.step=next.dataset.demoStep;paint();root.querySelector('.public-demo-stages [data-demo-step="'+state.step+'"]').focus();}
    const tab=event.target.closest('[data-demo-tab]');
    if(tab){state.view=tab.dataset.demoTab==='family'?'family':'center';paint();root.querySelector(`[data-demo-tab="${state.view}"]`)?.focus();}
    if(event.target.closest('[data-demo-attendance]')){state.present=!state.present;paint();root.querySelector('[data-demo-attendance]')?.focus();}
  };
  const input=event=>{if(event.target.matches('[data-demo-note]'))state.note=event.target.value;};
  const keydown=event=>{if(!event.target.matches('[role="tab"]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();state.view=event.key==='Home'?'center':event.key==='End'?'family':event.target.dataset.demoTab==='center'?'family':'center';paint();root.querySelector(`[data-demo-tab="${state.view}"]`)?.focus();};
  const auto=event=>{if(!state.interacted&&typeof event.detail?.present==='boolean'){state.present=event.detail.present;paint();}};
  for(const type of controlEvents)root.addEventListener(type,takeControl,{once:true,capture:true});
  paint();root.addEventListener('click',click);root.addEventListener('input',input);root.addEventListener('keydown',keydown);root.addEventListener('qadam:demo-step',auto);
  return()=>{for(const type of controlEvents)root.removeEventListener(type,takeControl,{capture:true});root.removeEventListener('click',click);root.removeEventListener('input',input);root.removeEventListener('keydown',keydown);root.removeEventListener('qadam:demo-step',auto);};
}
