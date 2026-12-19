import { adaptiveUi } from "../data/adaptive-ui.js";
import { exerciseCategories } from "../data/exercise-localization.js";

const detailUi = {
  kk: {
    goal: "Мақсаты",
    success: "Қай кезде орындалды деп есептейміз?",
    easier: "Қиын болса",
    harder: "Оңай болса",
    parentTip: "Ата-анаға ескерту",
    preparation: "Дайындық",
    parentWords: "Ата-ананың сөзі",
    repeatPlan: "Үйде қайталау",
    benefit: "Пайдасы",
    stopRule: "Қауіпсіз тоқтау белгісі",
    duration: "Ұзақтығы",
    open: "Ашу",
    close: "Жаттығуларға қайту",
    diagnosisNote: "Диагноз профильде сақталады, бірақ жаттығулар баланың нақты жауабына қарай таңдалады.",
    noData: "Көрсетілмеген",
    levelsReady: "Алғашқы деңгейлер анықталды",
    allDirections: "Барлық бағыт",
    planReason: "Үш қадам баланың әлсіз, қарым-қатынас және сенімді дағдыларын тең қамтиды.",
    completed: "Аяқталды",
    currentLevel: "Қазіргі деңгей",
    reviewNext: "Келесі нұсқаулық",
    startOffline: "Телефонды қойып, жаттығуларды бастау",
    offlineEyebrow: "Телефонсыз жаттығу",
    offlineTitle: "Енді балаға толық назар аударыңыз",
    offlineText: "Үш нұсқаулықпен таныстыңыз. Телефонды қоя тұрып, жаттығуларды баламен бірге орындаңыз. Үшеуі аяқталған соң осы экранға оралыңыз.",
    exercisesFinished: "Үш жаттығуды орындап болдым",
    batchResultTitle: "Үш жаттығу қалай өтті?",
    batchResultText: "Әр жаттығуға бір нәтиже таңдаңыз. Барлығы бір рет сақталады.",
    chooseOutcome: "Нәтижені таңдаңыз",
    saveAllResults: "Барлық нәтижені сақтау",
    allResultsRequired: "Үш жаттығудың әрқайсысына нәтиже таңдаңыз.",
  },
  ru: {
    goal: "Цель",
    success: "Когда считать упражнение выполненным?",
    easier: "Если сложно",
    harder: "Если легко",
    parentTip: "Подсказка родителю",
    preparation: "Подготовка",
    parentWords: "Слова родителя",
    repeatPlan: "Повторение дома",
    benefit: "Польза",
    stopRule: "Когда безопасно остановиться",
    duration: "Длительность",
    open: "Открыть",
    close: "Вернуться к упражнениям",
    diagnosisNote: "Диагноз сохраняется в профиле, но упражнения выбираются по фактическим ответам ребёнка.",
    noData: "Не указано",
    levelsReady: "Начальные уровни определены",
    allDirections: "Все направления",
    planReason: "Три шага охватывают слабый, коммуникативный и уверенный навык ребёнка.",
    completed: "Завершено",
    currentLevel: "Текущий уровень",
    reviewNext: "Следующая инструкция",
    startOffline: "Отложить телефон и начать",
    offlineEyebrow: "Занятие без телефона",
    offlineTitle: "Теперь уделите всё внимание ребёнку",
    offlineText: "Вы просмотрели три инструкции. Отложите телефон и выполните упражнения вместе с ребёнком. После всех трёх вернитесь на этот экран.",
    exercisesFinished: "Все три упражнения выполнены",
    batchResultTitle: "Как прошли три упражнения?",
    batchResultText: "Выберите один результат для каждого упражнения. Всё сохранится один раз.",
    chooseOutcome: "Выберите результат",
    saveAllResults: "Сохранить все результаты",
    allResultsRequired: "Выберите результат для каждого из трёх упражнений.",
  },
};

export function labels(language) {
  return { ...adaptiveUi[language], ...detailUi[language] };
}

export function categoryCopy(category, language) {
  return exerciseCategories[category]?.[language] || exerciseCategories[category]?.kk;
}

export function categoryIconName(category) {
  return {
    joint_attention: "eye",
    understanding: "ear",
    imitation: "copy",
    communication: "message-circle",
    play_thinking: "puzzle",
    fine_motor: "hand",
    regulation: "heart-pulse",
    daily_social: "house",
  }[category] || "circle";
}

export function exerciseCopy(exercise, language) {
  return exercise?.[language] || exercise?.kk;
}

export function progressHeader(current, total, language) {
  const ui = labels(language);
  return `
    <div class="adaptive-progress" aria-label="${current} ${ui.of} ${total}">
      <span>${current} ${ui.of} ${total}</span>
      <progress max="${total}" value="${current}">${current} ${ui.of} ${total}</progress>
    </div>
  `;
}
