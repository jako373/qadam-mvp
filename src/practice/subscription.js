import { SUBSCRIPTION_PLANS, formatKzt, hasFullAccess } from "../lib/access-control.js";

export function renderFreeLimitReached(context) {
  const { state, icon } = context;
  const copy = state.language === "ru"
    ? { eyebrow: "Бесплатный день завершён", title: "Первые три шага уже пройдены", text: "Прогресс сохранён. Подписка откроет новые ежедневные планы и всю библиотеку упражнений.", cta: "Посмотреть подписку", later: "Открыть прогресс" }
    : { eyebrow: "Тегін күн аяқталды", title: "Алғашқы үш қадам орындалды", text: "Нәтиже сақталды. Жазылым жаңа күнделікті жоспарлар мен барлық жаттығулар кітапханасын ашады.", cta: "Жазылымды көру", later: "Прогресті ашу" };
  return `
    <section class="free-limit-card">
      <div class="free-limit-icon">${icon("party-popper")}</div>
      <div><span class="adaptive-eyebrow">${copy.eyebrow}</span><h2>${copy.title}</h2><p>${copy.text}</p></div>
      <div class="free-limit-actions"><button class="primary" data-route="/subscription" type="button">${icon("sparkles")}<span>${copy.cta}</span></button><button class="secondary" data-route="/progress" type="button">${copy.later}</button></div>
    </section>
  `;
}

export function renderSubscription(context) {
  const { state, access = { access_tier: "complimentary" }, pageShell, icon } = context;
  const requestedCode = new URLSearchParams(location.search).get("plan");
  const savedCode = (() => {
    try {
      return JSON.parse(localStorage.getItem("qadam.subscription.selection.v1") || "null")?.code || null;
    } catch {
      return null;
    }
  })();
  const selectedCode = requestedCode || savedCode;
  const selected = SUBSCRIPTION_PLANS.find((plan) => plan.code === selectedCode);
  const full = hasFullAccess(access);
  const copy = state.language === "ru"
    ? {
        eyebrow: "Подписка Qadam",
        title: "Новые шаги каждый день",
        intro: "Один пакет для всей семьи: персональные планы, полная библиотека и сохранение прогресса ребёнка.",
        active: "Полный доступ активен",
        activeText: access?.access_until ? `Доступ действует до ${access.access_until}.` : "У доступа нет ограничения по сроку.",
        popular: "Выгодный выбор",
        save: "Экономия",
        monthEquivalent: "в месяц",
        choose: "Выбрать",
        chosen: "Выбрано",
        selected: "Вы выбрали",
        paymentPending: "Тариф сохранён. Оплату подключим после выбора платёжного партнёра; сейчас списаний не будет.",
        continueFree: "Продолжить бесплатно",
        features: ["Новый адаптивный план каждый день", "Вся библиотека упражнений", "История результатов и динамика навыков", "Казахский и русский языки"],
        periods: { month: "1 месяц", quarter: "3 месяца", half_year: "6 месяцев", year: "1 год" },
      }
    : {
        eyebrow: "Qadam жазылымы",
        title: "Күн сайын жаңа қадам",
        intro: "Бүкіл отбасыға арналған бір пакет: жеке жоспарлар, толық кітапхана және баланың прогресін сақтау.",
        active: "Толық қолжетімділік белсенді",
        activeText: access?.access_until ? `Қолжетімділік ${access.access_until} дейін жарамды.` : "Қолжетімділік мерзімсіз берілген.",
        popular: "Тиімді таңдау",
        save: "Үнем",
        monthEquivalent: "айына",
        choose: "Таңдау",
        chosen: "Таңдалды",
        selected: "Сіз таңдадыңыз",
        paymentPending: "Тариф сақталды. Төлем серіктесі таңдалғаннан кейін төлемді қосамыз; қазір қаражат алынбайды.",
        continueFree: "Тегін жалғастыру",
        features: ["Күн сайын жаңа бейімделген жоспар", "Барлық жаттығулар кітапханасы", "Нәтижелер тарихы мен дағдылар динамикасы", "Қазақ және орыс тілдері"],
        periods: { month: "1 ай", quarter: "3 ай", half_year: "6 ай", year: "1 жыл" },
      };
  return pageShell(`
    <section class="subscription-page">
      <header class="subscription-hero">
        <div><span class="adaptive-eyebrow">${copy.eyebrow}</span><h1>${copy.title}</h1><p>${copy.intro}</p></div>
        <div class="subscription-spark" aria-hidden="true">${icon("sparkles")}</div>
      </header>
      ${full ? `<section class="active-access-banner">${icon("badge-check")}<div><strong>${copy.active}</strong><span>${copy.activeText}</span></div></section>` : ""}
      <ul class="subscription-features">${copy.features.map((feature) => `<li>${icon("check")}<span>${feature}</span></li>`).join("")}</ul>
      <section class="pricing-grid">
        ${SUBSCRIPTION_PLANS.map((plan) => {
          const saving = (SUBSCRIPTION_PLANS[0].priceKzt * plan.months) - plan.priceKzt;
          const equivalent = Math.round(plan.priceKzt / plan.months);
          const isSelected = selected?.code === plan.code;
          return `<article class="pricing-card ${plan.featured ? "featured" : ""} ${isSelected ? "selected" : ""}" aria-selected="${isSelected}">
            ${plan.featured ? `<span class="pricing-popular">${copy.popular}</span>` : ""}
            ${isSelected ? `<span class="pricing-selection-mark" role="status">${icon("circle-check")}<span>${copy.selected}</span></span>` : ""}
            <span class="pricing-period">${copy.periods[plan.code]}</span>
            <strong class="pricing-price">${formatKzt(plan.priceKzt)}</strong>
            <small>${formatKzt(equivalent)} ${copy.monthEquivalent}</small>
            ${saving > 0 ? `<span class="pricing-saving">${copy.save}: ${formatKzt(saving)}</span>` : `<span class="pricing-saving neutral">4990 ₸ ${copy.monthEquivalent}</span>`}
            <button class="${isSelected ? "pricing-selected-button" : plan.featured ? "primary" : "secondary"}" data-subscription-plan="${plan.code}" type="button" aria-pressed="${isSelected}">${icon(isSelected ? "check" : "arrow-right")}<span>${isSelected ? copy.chosen : copy.choose}</span></button>
          </article>`;
        }).join("")}
      </section>
      ${selected ? `<section class="kaspi-checkout" data-payment-checkout data-plan-code="${selected.code}">
        <header class="kaspi-checkout-head">${icon("shield-check")}<div><span>${copy.selected}</span><strong>${copy.periods[selected.code]} — ${formatKzt(selected.priceKzt)}</strong></div></header>
        <div class="payment-steps">
          <div class="payment-step"><b>1</b><div><strong>${state.language === "ru" ? "Создайте заявку" : "Өтінім жасаңыз"}</strong><span>${state.language === "ru" ? "Мы зафиксируем тариф и точную сумму." : "Тариф пен нақты соманы бекітеміз."}</span></div></div>
          <div class="payment-step"><b>2</b><div><strong>${state.language === "ru" ? "Оплатите через Kaspi Pay" : "Kaspi Pay арқылы төлеңіз"}</strong><span>${state.language === "ru" ? `Введите ровно ${formatKzt(selected.priceKzt)}. Получатель: ИП AIQYN AI AGENCY.` : `Дәл ${formatKzt(selected.priceKzt)} енгізіңіз. Алушы: ИП AIQYN AI AGENCY.`}</span></div></div>
          <div class="payment-step"><b>3</b><div><strong>${state.language === "ru" ? "Загрузите чек" : "Чекті жүктеңіз"}</strong><span>${state.language === "ru" ? "Qadam найдёт QR и проверит официальный чек Kaspi." : "Qadam QR-ды тауып, Kaspi ресми чегін тексереді."}</span></div></div>
        </div>
        <div data-payment-start><button class="primary kaspi-start" data-start-kaspi-payment type="button">${icon("receipt-text")}<span>${state.language === "ru" ? "Перейти к оплате" : "Төлемге өту"}</span></button></div>
        <div class="kaspi-upload" data-payment-upload hidden>
          <div class="payment-order-ref">${state.language === "ru" ? "Заявка" : "Өтінім"}: <strong data-payment-order-code></strong></div>
          <a class="primary kaspi-pay-link" href="https://pay.kaspi.kz/pay/t51uofa4" target="_blank" rel="noopener noreferrer">${icon("external-link")}<span>${state.language === "ru" ? "Открыть Kaspi Pay" : "Kaspi Pay ашу"}</span></a>
          <label class="receipt-dropzone">${icon("upload-cloud")}<strong>${state.language === "ru" ? "Выбрать чек" : "Чекті таңдау"}</strong><span>PDF, JPEG, PNG, WebP · ${state.language === "ru" ? "до 10 МБ" : "10 МБ дейін"}</span><input data-kaspi-receipt type="file" accept="application/pdf,image/jpeg,image/png,image/webp" /></label>
          <p class="receipt-privacy">${icon("lock")}<span>${state.language === "ru" ? "Если QR распознан, файл не загружается на сервер — сохраняется только его цифровой отпечаток." : "QR танылса, файл серверге жүктелмейді — тек цифрлық ізі сақталады."}</span></p>
        </div>
        <div class="payment-message" data-payment-message hidden></div>
      </section>` : ""}
      <button class="subscription-escape" data-route="/today" type="button">${copy.continueFree}</button>
    </section>
  `);
}
