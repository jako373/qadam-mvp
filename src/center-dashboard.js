import { assessmentQuestions } from "./data/assessment-questions.js";
import { diagnosisOptions, homeLanguageOptions, wordOptions } from "./data/app-data.js";
import { exerciseCategories, exerciseCategoryOrder } from "./data/exercise-localization.js";
import { exercises, getExerciseById, replaceExercises } from "./data/exercises.js";
import { renderExerciseIllustration } from "./exercise-illustrations.js";
import { assessedSkillLevels } from "./lib/progress-engine.js";
import { homeworkStatus, recommendHomework } from "./lib/center-homework.js";
import { filterCuratedExercises, exerciseSpecialties, exerciseDifficulties, exerciseSpecialtyLabels, exerciseDifficultyLabels } from "./lib/exercise-curation.js";
import { childAge, normalizePhone } from "./lib/center-records.js";
import { renderCenterChildRecords } from "./center-records-panel.js";
import { centerDay, centerDateLabel, centerDateTimeInput, centerSessionInstant, centerDaySummary, centerActivity, filterCenterStudents, readCenterRows } from "./lib/center-workspace.js";

const escape = (value = "") => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
const OTHER_DIAGNOSIS = "Басқа / Другое";
const centerToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Qyzylorda", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const calendarCopy = {
  ru: { months: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"], monthDays: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"], days: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"] },
  kk: { months: ["Қаңтар", "Ақпан", "Наурыз", "Сәуір", "Мамыр", "Маусым", "Шілде", "Тамыз", "Қыркүйек", "Қазан", "Қараша", "Желтоқсан"], monthDays: ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"], days: ["Жс", "Дс", "Сс", "Ср", "Бс", "Жм", "Сб"] },
};
const copy = {
  ru: {
    roleAdmin: "Администратор центра", roleSpecialist: "Кабинет специалиста", greeting: "Рабочее пространство", intro: "Ваши группы, ученики и оценки навыков — в одном месте.", logout: "Выйти", switchMode: "Выбрать кабинет",
    overview: "Обзор", schedule: "Расписание", groups: "Группы", students: "Ученики", payments: "Оплаты", team: "Команда", settings: "Настройки", groupsCount: "групп", studentsCount: "учеников", assessmentsCount: "оценок", pendingCount: "ждут оценки",
    sessionTitle: "Календарь занятий", sessionIntro: "Запланируйте встречу и отмечайте посещение в один клик.", noSessions: "На этот день занятий нет.", addSession: "Запланировать занятие", addFirstStudent: "Сначала зарегистрируйте ученика, чтобы добавить занятие.", sessionTopic: "Тема занятия", sessionDate: "Дата и время", sessionDuration: "Длительность", minutes: "минут", present: "Был", absent: "Не был", cancelled: "Отменено", planned: "Запланировано", chooseChild: "Выберите ребёнка", previousWeek: "Предыдущая неделя", nextWeek: "Следующая неделя", attendance: "Посещаемость", attendanceSaved: "Посещение отмечено", sessionSaved: "Занятие запланировано", sessionDateInvalid: "Проверьте ребёнка, тему, дату и время занятия", sessionSaveFailed: "Не удалось обновить занятие",
    childPlan: "План ребёнка", planTitle: "Цели и заметки", planIntro: "Цели видны семье. Внутренние заметки — только сотрудникам центра.", goalTitle: "Цели по навыкам", noGoals: "Целей пока нет.", newGoal: "Новая цель", goalSkill: "Навык", goalText: "Что ребёнок освоит", goalLevel: "Целевой уровень", goalDate: "Срок (необязательно)", goalStatusActive: "В работе", goalStatusAchieved: "Достигнуто", goalStatusPaused: "Пауза", markAchieved: "Цель достигнута", pauseGoal: "Поставить на паузу", resumeGoal: "Продолжить", currentLevel: "Сейчас", targetLevel: "Цель", goalSaved: "Цель добавлена", goalUpdated: "Статус цели обновлён", notesTitle: "Заметки и рекомендации", noNotes: "Заметок пока нет.", newNote: "Добавить запись", noteText: "Короткая запись", noteAudience: "Кому показывать", teamOnly: "Только команде", familyVisible: "Рекомендация семье", noteSaved: "Запись добавлена", closePlan: "Закрыть план",
    nextStep: "На что обратить внимание", pendingTitle: "Дети без первой оценки", pendingIntro: "Откройте вопросы, чтобы родитель увидел первые результаты.", allDone: "Все зарегистрированные дети уже получили первую оценку.", recent: "Последние события", noRecent: "Оценок пока нет — начните с первого ученика.", openStudents: "К ученикам", assess: "Оценить навыки", latest: "Последняя оценка", noAssessment: "Оценка пока не заполнена",
    groupIntro: "Состав и занятия каждой группы", groupEmpty: "Групп пока нет. Администратор может создать первую.", groupStudents: "учеников", groupSpecialists: "специалистов", noSpecialist: "Специалист пока не назначен", noGroupStudents: "В этой группе пока нет учеников.", addSpecialist: "Добавить специалиста", addStudent: "Добавить ученика", chooseStaff: "Выберите сотрудника", chooseStudent: "Выберите ученика", assign: "Назначить", add: "Добавить",
    studentIntro: "Профили и индивидуальные оценки", noStudents: "Учеников пока нет. Зарегистрируйте первого ребёнка — группа не обязательна.", registerChild: "Зарегистрировать ребёнка", registerHint: "Семья получит отдельный вход по ИИН ребёнка. ИИН не показывается в списках центра.", iin: "ИИН ребёнка", name: "Имя ребёнка", surname: "Фамилия ребёнка (необязательно)", age: "Возраст", birthDate: "Дата рождения ребёнка", guardianName: "ФИО родителя или представителя", guardianPhone: "Телефон родителя", missingBirthDate: "Дата рождения не указана", diagnosis: "Диагноз или отметка", diagnosisDetails: "Уточните вариант «Другое»", diagnosisHint: "До 160 символов. Укажите формулировку специалиста, без лишних персональных данных.", homeLanguage: "Язык дома", words: "Словарный запас", childGroup: "Группа", createProfile: "Создать профиль и доступ", years: "лет", noDiagnosis: "Не указан",
    credentialsTitle: "Доступ для семьи создан", credentialsHint: "Передайте родителю ИИН и временный пароль лично. Попросите сменить пароль после первого входа. Эти данные не сохраняются в вашем кабинете.", resetHint: "Передайте родителю новый временный пароль лично. Для входа он использует ИИН ребёнка. Старый пароль больше не подходит.", reissuePassword: "Выдать новый пароль", reissueConfirm: "Выдать новый временный пароль? Старый пароль перестанет работать для новых входов.", login: "Логин", temporaryPassword: "Временный пароль", hideCredentials: "Скрыть данные",
    assessmentTitle: "Оценка навыков", assessmentHint: "Ответы специалиста сохраняются отдельно от ответов родителя.", close: "Закрыть вопросы", saveAssessment: "Сохранить оценку", answerAll: "Ответьте на все вопросы", noChild: "Ученик не выбран",
    staffTitle: "Сотрудники и роли", staffIntro: "Администратор назначает роли, не удаляя аккаунт сотрудника.", removeRole: "Удалить роль", removeConfirm: "Снять роль сотрудника в этом центре?", staffEmail: "Email сотрудника", fullName: "ФИО", specialty: "Специальность", role: "Роль", specialist: "Специалист", administrator: "Администратор", setRole: "Добавить или изменить роль", staffHint: "Сотрудник сначала регистрируется с этим email.", newGroup: "Новая группа", groupName: "Название группы", createGroup: "Создать группу",
    settingsIntro: "Ваш аккаунт и безопасность", changePassword: "Сменить пароль", newPassword: "Новый пароль", repeatPassword: "Повторите пароль", showPasswords: "Показать пароли", hidePasswords: "Скрыть пароли", savePassword: "Сохранить пароль", passwordSaved: "Пароль обновлён. Используйте его при следующем входе.", passwordMismatch: "Пароли не совпадают или короче 12 символов", noPermission: "Недостаточно прав", saveFailed: "Не удалось сохранить", otherSpecialist: "Другой специалист",
    individual: "Индивидуально, без группы", removeStudent: "Убрать из моих учеников", removeStudentConfirm: "Убрать ученика из вашего списка? Аккаунт семьи и история занятий сохранятся.", studentRemoved: "Ученик убран из вашего списка", archivedStudents: "Убраны из списка", restoreStudent: "Вернуть ученика", studentRestored: "Ученик возвращён", editSession: "Изменить расписание", cancelEdit: "Отменить изменение", saveSession: "Сохранить изменения", sessionUpdated: "Занятие обновлено", completeSession: "Провести занятие", sessionSummary: "Краткий итог для семьи", complete: "Завершить занятие", sessionCompleted: "Занятие проведено", sessionSummaryHint: "Что делали и что получилось? 3–500 символов.",
    exerciseLibrary: "Упражнения Qadam", exerciseSkill: "Направление", exercisePick: "Упражнение", exerciseMaterials: "Подготовить", exerciseWords: "Сказать ребёнку", exerciseSteps: "Как провести", exerciseResult: "Как получилось", exerciseSave: "Сохранить результат", exerciseSaved: "Результат упражнения сохранён", exerciseNone: "Сейчас нет доступных упражнений. Попробуйте позже.", exerciseAgeNote: "Эти упражнения создавались для детей младшего возраста. Адаптируйте задание с учётом возраста ребёнка.", outcomeIndependent: "Самостоятельно", outcomeAssisted: "С помощью", outcomeUnable: "Не получилось", outcomeRefused: "Не захотел", exerciseStop: "Когда остановиться", exerciseDone: "Проведено на занятии", exerciseFirst: "Сначала проведите хотя бы одно упражнение", exerciseOpen: "Открыть упражнение",
  },
  kk: {
    roleAdmin: "Орталық әкімшісі", roleSpecialist: "Маман кабинеті", greeting: "Жұмыс кеңістігі", intro: "Топтар, оқушылар және дағды бағалауы — бір жерде.", logout: "Шығу", switchMode: "Кабинетті таңдау",
    overview: "Шолу", schedule: "Кесте", groups: "Топтар", students: "Оқушылар", payments: "Төлемдер", team: "Команда", settings: "Баптаулар", groupsCount: "топ", studentsCount: "оқушы", assessmentsCount: "бағалау", pendingCount: "бағалауды күтеді",
    sessionTitle: "Сабақ күнтізбесі", sessionIntro: "Кездесуді жоспарлап, қатысуды бір басумен белгілеңіз.", noSessions: "Бұл күні сабақ жоқ.", addSession: "Сабақты жоспарлау", addFirstStudent: "Сабақ қосу үшін алдымен оқушыны тіркеңіз.", sessionTopic: "Сабақ тақырыбы", sessionDate: "Күні мен уақыты", sessionDuration: "Ұзақтығы", minutes: "минут", present: "Қатысты", absent: "Қатыспады", cancelled: "Болдырылмады", planned: "Жоспарланған", chooseChild: "Баланы таңдаңыз", previousWeek: "Алдыңғы апта", nextWeek: "Келесі апта", attendance: "Қатысу", attendanceSaved: "Қатысу белгіленді", sessionSaved: "Сабақ жоспарланды", sessionDateInvalid: "Баланы, тақырыпты, сабақтың күні мен уақытын тексеріңіз", sessionSaveFailed: "Сабақты жаңарту мүмкін болмады",
    childPlan: "Бала жоспары", planTitle: "Мақсаттар мен жазбалар", planIntro: "Мақсаттар отбасына көрінеді. Ішкі жазбалар тек орталық қызметкерлеріне арналған.", goalTitle: "Дағды мақсаттары", noGoals: "Әзірге мақсат жоқ.", newGoal: "Жаңа мақсат", goalSkill: "Дағды", goalText: "Бала нені үйренеді", goalLevel: "Мақсат деңгейі", goalDate: "Мерзімі (міндетті емес)", goalStatusActive: "Жұмыста", goalStatusAchieved: "Орындалды", goalStatusPaused: "Үзіліс", markAchieved: "Мақсат орындалды", pauseGoal: "Үзіліске қою", resumeGoal: "Жалғастыру", currentLevel: "Қазір", targetLevel: "Мақсат", goalSaved: "Мақсат қосылды", goalUpdated: "Мақсат мәртебесі жаңартылды", notesTitle: "Жазбалар мен ұсыныстар", noNotes: "Әзірге жазба жоқ.", newNote: "Жазба қосу", noteText: "Қысқа жазба", noteAudience: "Кімге көрсетіледі", teamOnly: "Тек командаға", familyVisible: "Отбасыға ұсыныс", noteSaved: "Жазба қосылды", closePlan: "Жоспарды жабу",
    nextStep: "Неге назар аудару керек", pendingTitle: "Алғашқы бағалауы жоқ балалар", pendingIntro: "Ата-ана нәтижені көруі үшін сұрақтарға жауап беріңіз.", allDone: "Тіркелген балалардың барлығы алғашқы бағалаудан өтті.", recent: "Соңғы белсенділік", noRecent: "Әзірге бағалау жоқ — алғашқы оқушыдан бастаңыз.", openStudents: "Оқушыларға өту", assess: "Дағдыны бағалау", latest: "Соңғы бағалау", noAssessment: "Әзірге бағаланбаған",
    groupIntro: "Әр топтың құрамы мен жұмысы", groupEmpty: "Әзірге топ жоқ. Әкімші бірінші топты құра алады.", groupStudents: "оқушы", groupSpecialists: "маман", noSpecialist: "Маман әлі тағайындалмаған", noGroupStudents: "Бұл топта әзірге оқушы жоқ.", addSpecialist: "Маман қосу", addStudent: "Оқушы қосу", chooseStaff: "Қызметкерді таңдаңыз", chooseStudent: "Оқушыны таңдаңыз", assign: "Тағайындау", add: "Қосу",
    studentIntro: "Жеке профильдер мен бағалау нәтижелері", noStudents: "Әзірге оқушы жоқ. Бірінші баланы тіркеңіз — топ міндетті емес.", registerChild: "Баланы тіркеу", registerHint: "Отбасы баланың ЖСН-і арқылы жеке кіреді. ЖСН орталық тізімдерінде көрсетілмейді.", iin: "Баланың ЖСН-і", name: "Баланың аты", surname: "Баланың тегі (міндетті емес)", age: "Жасы", birthDate: "Баланың туған күні", guardianName: "Ата-ана немесе өкілдің аты-жөні", guardianPhone: "Ата-ананың телефоны", missingBirthDate: "Туған күні көрсетілмеген", diagnosis: "Диагноз немесе белгі", diagnosisDetails: "«Басқа» нұсқасын нақтылаңыз", diagnosisHint: "160 таңбаға дейін. Артық жеке деректерді жазбаңыз.", homeLanguage: "Үйдегі тіл", words: "Сөздік қоры", childGroup: "Топ", createProfile: "Профиль мен кіру деректерін жасау", years: "жаста", noDiagnosis: "Көрсетілмеген",
    credentialsTitle: "Отбасыға кіру деректері жасалды", credentialsHint: "Ата-анаға баланың ЖСН-і мен уақытша құпиясөзді жеке беріңіз. Алғашқы кіргеннен кейін құпиясөзді өзгертуді сұраңыз. Бұл деректер кабинетіңізде сақталмайды.", resetHint: "Жаңа уақытша құпиясөзді ата-анаға жеке беріңіз. Кіру үшін баланың ЖСН-ін қолданады. Ескі құпиясөз жарамсыз болады.", reissuePassword: "Жаңа құпиясөз беру", reissueConfirm: "Жаңа уақытша құпиясөз бересіз бе? Ескі құпиясөзбен қайта кіру мүмкін болмайды.", login: "Логин", temporaryPassword: "Уақытша құпиясөз", hideCredentials: "Деректерді жасыру",
    assessmentTitle: "Дағдыларды бағалау", assessmentHint: "Маманның жауаптары ата-ананың жауаптарынан бөлек сақталады.", close: "Сұрақтарды жабу", saveAssessment: "Бағалауды сақтау", answerAll: "Барлық сұраққа жауап беріңіз", noChild: "Оқушы таңдалмаған",
    staffTitle: "Қызметкерлер және рөлдер", staffIntro: "Әкімші қызметкердің аккаунтын жоймай, рөлін басқарады.", removeRole: "Рөлді алып тастау", removeConfirm: "Осы орталықтағы қызметкердің рөлін алып тастайсыз ба?", staffEmail: "Қызметкердің email-ы", fullName: "Аты-жөні", specialty: "Мамандығы", role: "Рөлі", specialist: "Маман", administrator: "Әкімші", setRole: "Рөлді қосу немесе өзгерту", staffHint: "Қызметкер алдымен осы email-мен тіркелуі керек.", newGroup: "Жаңа топ", groupName: "Топ атауы", createGroup: "Топ құру",
    settingsIntro: "Аккаунтыңыз және қауіпсіздік", changePassword: "Құпиясөзді өзгерту", newPassword: "Жаңа құпиясөз", repeatPassword: "Құпиясөзді қайталаңыз", showPasswords: "Құпиясөздерді көрсету", hidePasswords: "Құпиясөздерді жасыру", savePassword: "Құпиясөзді сақтау", passwordSaved: "Құпиясөз жаңартылды. Келесі кіргенде жаңа құпиясөзді қолданыңыз.", passwordMismatch: "Құпиясөздер сәйкес келмейді немесе 12 таңбадан қысқа", noPermission: "Құқық жеткіліксіз", saveFailed: "Сақтау мүмкін болмады", otherSpecialist: "Басқа маман",
    individual: "Жеке, топсыз", removeStudent: "Оқушыны өз тізімімнен алып тастау", removeStudentConfirm: "Оқушыны тізіміңізден алып тастайсыз ба? Отбасы аккаунты мен сабақ тарихы сақталады.", studentRemoved: "Оқушы тізімнен алынды", archivedStudents: "Тізімнен алынғандар", restoreStudent: "Оқушыны қайтару", studentRestored: "Оқушы қайтарылды", editSession: "Кестені өзгерту", cancelEdit: "Өзгертуді тоқтату", saveSession: "Өзгерістерді сақтау", sessionUpdated: "Сабақ жаңартылды", completeSession: "Сабақты өткізу", sessionSummary: "Отбасыға қысқаша нәтиже", complete: "Сабақты аяқтау", sessionCompleted: "Сабақ өткізілді", sessionSummaryHint: "Не істедіңіздер және не орындалды? 3–500 таңба.",
    exerciseLibrary: "Qadam жаттығулары", exerciseSkill: "Бағыт", exercisePick: "Жаттығу", exerciseMaterials: "Дайындау", exerciseWords: "Балаға айтыңыз", exerciseSteps: "Қалай өткізу керек", exerciseResult: "Қалай орындалды", exerciseSave: "Нәтижені сақтау", exerciseSaved: "Жаттығу нәтижесі сақталды", exerciseNone: "Қазір қолжетімді жаттығулар жоқ. Кейінірек қайталап көріңіз.", exerciseAgeNote: "Бұл жаттығулар кіші жастағы балаларға арналған. Баланың жасына қарай тапсырманы бейімдеңіз.", outcomeIndependent: "Өз бетінше", outcomeAssisted: "Көмекпен", outcomeUnable: "Орындалмады", outcomeRefused: "Қаламады", exerciseStop: "Қашан тоқтату керек", exerciseDone: "Сабақта өткізілді", exerciseFirst: "Алдымен кемінде бір жаттығу өткізіңіз", exerciseOpen: "Жаттығуды ашу",
  },
};

export async function renderCenterDashboard({ app, session, membership, dataRequest, apiRequest, signOut }) {
  const centerId = membership.center_id;
  const admin = membership.role === "admin";
  const isDamuCenter = membership.center_name === "Даму логопедиялық орталығы";
  let hasPainted = false;
  const state = { language: localStorage.getItem("qadam.center.language") === "kk" ? "kk" : "ru", view: "overview", menuOpen: false, formDrafts: {}, studentQuery: "", studentAssessment: "", studentGroup: "", studentSort: "name", groups: [], staff: [], students: [], assignments: [], sessions: [], sessionExercises: [], goals: [], notes: [], homework: [], guardians: [], tuition: {}, paymentMarks: [], charges: [], paymentEvents: [], enrollmentEvents: [], paymentMonth: centerToday().slice(0, 7), paymentFilter: "all", selectedTuitionPeriod: "", selectedPauseDate: centerToday(), selectedRecordsChild: null, selectedAccessChild: null, recordsSection: "profile", recordsMonth: centerToday().slice(0, 7), recordsFrom: "", recordsTo: "", selectedChild: null, selectedPlanChild: null, selectedHomeworkChild: null, homeworkDrafts: {}, practiceSummary: {}, scheduleChild: null, recommendationChild: null, assessmentMode: "quick", selectedDay: new Date(`${centerToday()}T12:00:00`), editingSession: null, completingSession: null, summaryDraft: "", exerciseCategory: exerciseCategoryOrder[0], selectedExercise: null, libraryCategory: "", libraryLevel: "", libraryAge: "", librarySpecialty: "", libraryDifficulty: "", error: "", notice: "", newCredentials: null, passwordChanged: false };
  const t = () => copy[state.language];
  const centerParentEndpoint = typeof location !== "undefined" && location.hostname !== "qadam-mvp.vercel.app" ? "/functions/v1/qadam-center-parent-preview" : "/functions/v1/qadam-center-parent";
  const date = (value) => new Date(value).toLocaleDateString(state.language === "ru" ? "ru-RU" : "kk-KZ", { timeZone: "Asia/Qyzylorda" });
  const clock = (value) => new Intl.DateTimeFormat(state.language === "kk" ? "kk-KZ" : "ru-RU", { timeZone: "Asia/Qyzylorda", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  const request = (path, options) => dataRequest(path, session, options);
  const write = (table, row) => request(table, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(row) });

  async function load() {
    const rows = (path) => readCenterRows(path, request);
    const query = `center_id=eq.${encodeURIComponent(centerId)}`;
    const [groups, staff, students, assignments, groupStudents, groupSpecialists, assessments, sessions, sessionExercises, goals, notes, homework, guardians, paymentMarks, charges, paymentEvents, enrollmentEvents] = await Promise.all([
      rows(`center_groups?select=id,name,center_id&${query}&order=created_at.asc`),
      rows(`center_staff?select=user_id,role,full_name,specialty&${query}&order=created_at.asc`),
      rows(`center_students?select=child_id,active&${query}&active=eq.true`),
      rows(`center_specialist_students?select=child_id,specialist_id,child_name,active&${query}${admin ? "" : `&specialist_id=eq.${session.user.id}`}`),
      rows(`center_group_students?select=group_id,child_id&${query}`),
      rows(`center_group_specialists?select=group_id,user_id&${query}`),
      rows(`specialist_assessments?select=child_id,completed_at,skill_levels,specialist_name&${query}&order=completed_at.desc&limit=1000`),
      rows(`center_sessions?select=id,child_id,specialist_id,starts_at,duration_minutes,topic,status,session_summary,completed_at&${query}&order=starts_at.asc&limit=1000`),
      rows(`center_session_exercises?select=session_id,exercise_id,outcome,recorded_at&order=recorded_at.asc&limit=1000`),
      rows(`center_skill_goals?select=id,child_id,created_by,skill_key,summary,target_level,target_date,status,created_at&${query}&order=created_at.desc&limit=1000`),
      rows(`center_child_notes?select=id,child_id,audience,content,created_at&${query}&order=created_at.desc&limit=1000`),
      rows(`center_homework?select=id,child_id,specialist_id,exercise_ids,responses,assigned_at,due_on,instructions&${query}&order=assigned_at.desc&limit=500`),
      rows(`center_guardians?select=center_id,child_id,full_name,phone_e164&${query}`),
      rows(`center_monthly_payment_marks?select=center_id,child_id,period_month,status,marked_at&${query}&period_month=eq.${state.paymentMonth}-01&limit=1000`),
      admin ? rows(`center_tuition_charges?select=id,child_id,period_start,period_end,description,amount_kzt,created_at&${query}&order=period_end.desc&limit=1000`) : Promise.resolve([]),
      admin ? rows(`center_tuition_events?select=id,child_id,charge_id,kind,amount_kzt,occurred_on,method,internal_note,created_at&${query}&order=created_at.desc&limit=1000`) : Promise.resolve([]),
      admin ? rows(`center_enrollment_events?select=id,child_id,action,effective_on,internal_note,created_at&${query}&order=created_at.desc&limit=1000`) : Promise.resolve([]),
    ]);
    Object.assign(state, { groups, staff, assignments, groupStudents, groupSpecialists, assessments, sessions, sessionExercises, goals, notes, homework, guardians, paymentMarks, charges, paymentEvents, enrollmentEvents });
    const childIds = students.map((item) => item.child_id);
    state.students = (await Promise.all(Array.from({ length: Math.ceil(childIds.length / 100) }, (_, index) => rows(`children?select=id,name,age,birth_date,diagnosis,diagnosis_details&id=in.(${childIds.slice(index * 100, index * 100 + 100).join(",")})`)))).flat();
    state.tuition = Object.fromEntries(await Promise.all(state.students.map(async (child) => [child.id, await request("rpc/center_tuition_overview", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: child.id }) })])));
    paint();
  }

  function latestAssessment(childId) { return state.assessments.find((item) => item.child_id === childId); }
  function memberName(userId) { return state.staff.find((item) => item.user_id === userId)?.full_name || t().otherSpecialist; }
  function options(values) { return values.map((value) => `<option value="${escape(value)}">${escape(value)}</option>`).join(""); }
  function navIcon(view) {
    const paths = { overview: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>', schedule: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>', students: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3m1-16a4 4 0 0 1 0 8m3 8v-3a7 7 0 0 0-3-6"/>', groups: '<rect x="3" y="4" width="7" height="7" rx="2"/><rect x="14" y="4" width="7" height="7" rx="2"/><path d="M3 20v-4h7v4m4 0v-4h7v4"/>', payments: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-12 5h4"/>', team: '<circle cx="12" cy="8" r="4"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>', exercises: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>', settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>' };
    return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[view] || paths.overview}</svg>`;
  }
  function navButton(view, label) { return `<button type="button" data-view="${view}" class="center-nav-button${state.view === view ? " is-active" : ""}" aria-pressed="${state.view === view}">${navIcon(view)}<span>${label}</span></button>`; }
  function paymentStatus(childId, month = state.paymentMonth) {
    const mark = state.paymentMarks.find((item) => item.child_id === childId && item.period_month.slice(0, 7) === month);
    if (mark) return mark.status;
    const periodStart = `${month}-01`;
    const periodEnd = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
    return state.tuition[childId]?.find((item) => item.period_start <= periodEnd && item.period_end >= periodStart)?.status || "unset";
  }
  function childRow(child) {
    const last = latestAssessment(child.id);
    const latestHomework = state.homework.find((item) => item.child_id === child.id && (admin || item.specialist_id === session.user.id));
    const homeworkLabels = state.language === "kk" ? { pending: "Жауап жоқ", partial: "Жартылай", unable: "Орындалмады", complete: "Орындалды" } : { pending: "Нет ответа", partial: "Частично", unable: "Не получилось", complete: "Выполнено" };
    const status = paymentStatus(child.id);
    const paymentLabels = state.language === "kk" ? { unset: "Оқу ақысы: белгіленбеген", unpaid: "Оқу ақысы: төленбеген", partial: "Оқу ақысы: ішінара", paid: "Оқу ақысы: төленген" } : { unset: "Оплата: не задано", unpaid: "Оплата: не оплачено", partial: "Оплата: частично", paid: "Оплата: оплачено" };
    return `<li class="center-student-row"><div class="center-student-avatar" aria-hidden="true">${escape(child.name[0] || "•")}</div><div class="center-child-info"><strong>${escape(child.name)}</strong><small>${childAge(child.birth_date, centerToday(), child.age)} ${t().years}${child.birth_date ? "" : ` · ${t().missingBirthDate}`} · ${escape(child.diagnosis_details || child.diagnosis || t().noDiagnosis)}</small><small class="center-tuition-badge is-${status}">${paymentLabels[status]}</small><small>${last ? `${t().latest}: ${date(last.completed_at)}` : t().noAssessment}</small>${latestHomework ? `<small>${state.language === "kk" ? "Соңғы тапсырма" : "Последнее задание"}: ${homeworkLabels[homeworkStatus(latestHomework.exercise_ids, latestHomework.responses)]}</small>` : ""}</div><div class="center-child-actions"><button type="button" data-records="${child.id}">${state.language === "kk" ? "Бала карточкасын ашу" : "Открыть карточку"}</button><button type="button" data-parent-access="${child.id}">${state.language === "kk" ? "Ата-ананың кіруі" : "Доступ родителя"}</button></div></li>`;
  }
  function groupCard(group) {
    const specialists = state.groupSpecialists.filter((item) => item.group_id === group.id);
    const students = state.groupStudents.filter((item) => item.group_id === group.id).map((item) => state.students.find((child) => child.id === item.child_id)).filter(Boolean);
    return `<section class="center-card center-group-card"><div class="center-card-head"><div><h3>${escape(group.name)}</h3><p>${students.length} ${t().groupStudents} · ${specialists.length} ${t().groupSpecialists}</p></div><span class="center-card-orb" aria-hidden="true"></span></div><p class="center-muted">${specialists.map((item) => escape(memberName(item.user_id))).join(", ") || t().noSpecialist}</p>${students.length ? `<ul class="center-children">${students.map(childRow).join("")}</ul>` : `<p class="center-empty">${t().noGroupStudents}</p>`}${admin ? `<div class="center-assign"><form data-action="assign-specialist"><input type="hidden" name="group_id" value="${group.id}"><label>${t().addSpecialist}<select name="user_id" required><option value="">${t().chooseStaff}</option>${state.staff.filter((item) => item.role === "specialist" && !specialists.some((assigned) => assigned.user_id === item.user_id)).map((item) => `<option value="${item.user_id}">${escape(item.full_name)}</option>`).join("")}</select></label><button type="submit">${t().assign}</button></form><form data-action="assign-student"><input type="hidden" name="group_id" value="${group.id}"><label>${t().addStudent}<select name="child_id" required><option value="">${t().chooseStudent}</option>${state.students.filter((item) => !students.some((assigned) => assigned.id === item.id)).map((item) => `<option value="${item.id}">${escape(item.name)}</option>`).join("")}</select></label><button type="submit">${t().add}</button></form></div>` : ""}</section>`;
  }
  function overview() {
    const kk = state.language === "kk";
    const work = centerDaySummary({ sessions: state.sessions, students: state.students, assessments: state.assessments });
    const activities = centerActivity(state).slice(0, 6);
    const done = work.today.filter(item => item.status === "present").length;
    const labels = kk ? { today: "Бүгін", sessions: "Бүгінгі сабақтар", next: "Алдағы сабақтар", nextHint: "Бүгінгі уақыт ретімен", attention: "Назар аудару қажет", unmarked: "Қатысу белгіленбеген", unmarkedHint: "Өткен жоспарланған сабақтар", assess: "Алғашқы бағалау қажет", recent: "Соңғы бағалаулар", empty: "Бүгінге сабақ жоспарланбаған", add: "Сабақ жоспарлау", noAttention: "Қазір шұғыл әрекет қажет емес", complete: "Қатысқан сабақ", open: "Кестені ашу", action: "Ашу" }
      : { today: "Сегодня", sessions: "Занятия сегодня", next: "Ближайшие занятия", nextHint: "Сегодня, по времени", attention: "Требует внимания", unmarked: "Посещение не отмечено", unmarkedHint: "Прошедшие запланированные занятия", assess: "Нужна первая оценка", recent: "Последние оценки", empty: "На сегодня занятий пока нет", add: "Запланировать занятие", noAttention: "Сейчас нет действий, требующих внимания", complete: "Посещено занятий", open: "Открыть расписание", action: "Открыть" };
    const sessionRow = item => {
      const child = state.students.find(child => child.id === item.child_id);
      return `<li class="center-today-session"><time datetime="${escape(item.starts_at)}">${clock(item.starts_at)}<small>${item.duration_minutes} ${t().minutes}</small></time><div><strong>${escape(child?.name || "—")}</strong><span>${escape(item.topic)}</span><small>${escape(memberName(item.specialist_id))}</small></div><button type="button" data-open-session="${item.id}">${labels.action} →</button></li>`;
    };
    return `<div class="center-daily-metrics"><button type="button" data-view="schedule"><span>${navIcon("schedule")}${labels.sessions}</span><strong>${work.today.length}</strong><small>${date(new Date())}</small></button><button type="button" data-view="schedule"><span>${navIcon("exercises")}${labels.complete}</span><strong>${done}<small> / ${work.today.length}</small></strong><small>${kk ? "Бүгін · қатысу бойынша" : "Сегодня · по посещаемости"}</small></button><button type="button" data-filter-pending><span>${navIcon("students")}${labels.assess}</span><strong>${work.needsAssessment.length}</strong><small>${kk ? "Белсенді оқушылар арасында" : "Среди активных учеников"}</small></button></div>
    <div class="center-today-grid"><section class="center-card center-day-agenda"><div class="center-card-head"><div><h2>${labels.next}</h2><p class="center-muted">${labels.nextHint}</p></div><button type="button" class="center-plain-action" data-new-session>+ ${labels.add}</button></div>${work.upcoming.length ? `<ul class="center-today-sessions">${work.upcoming.map(sessionRow).join("")}</ul>` : `<div class="center-empty center-agenda-empty">${navIcon("schedule")}<h3>${work.today.length ? (kk ? "Бүгінге алдағы сабақ жоқ" : "На сегодня больше нет запланированных занятий") : labels.empty}</h3><p>${kk ? "Кездесуді қосыңыз немесе кестеден басқа күнді таңдаңыз." : "Добавьте встречу или выберите другой день в расписании."}</p><button type="button" data-view="schedule">${labels.open} →</button></div>`}</section>
    <section class="center-card center-attention-card"><h2>${labels.attention}</h2>${work.unmarked.length ? `<div class="center-attention-group"><span class="center-section-label">${labels.unmarked} · ${work.unmarked.length}</span><p class="center-muted">${labels.unmarkedHint}</p><ul>${work.unmarked.slice(-4).reverse().map(item => `<li><div><strong>${escape(state.students.find(child => child.id === item.child_id)?.name || "—")}</strong><small>${date(item.starts_at)} · ${clock(item.starts_at)}</small></div><button type="button" data-open-session="${item.id}">${kk ? "Белгілеу" : "Отметить"} →</button></li>`).join("")}</ul></div>` : ""}${work.needsAssessment.length ? `<div class="center-attention-group"><span class="center-section-label">${labels.assess}</span><ul>${work.needsAssessment.slice(0,3).map(child => `<li><strong>${escape(child.name)}</strong><button type="button" data-assess="${child.id}">${t().assess} →</button></li>`).join("")}</ul></div>` : ""}${!work.unmarked.length && !work.needsAssessment.length ? `<p class="center-empty">${labels.noAttention}</p>` : ""}</section></div>
    <section class="center-card center-recent-card"><div class="center-card-head"><div><h2>${labels.recent}</h2><p class="center-muted">${kk ? "Бағалаулар, тапсырмалар және ата-ана жауаптары" : "Оценки, задания и ответы родителей"}</p></div><button type="button" class="center-plain-action" data-view="students">${t().openStudents} →</button></div>${activities.length ? `<ul class="center-activity-list">${activities.map(item => `<li><span class="center-activity-mark" aria-hidden="true"></span><div><strong>${escape(state.students.find(child => child.id === item.child_id)?.name || "—")}</strong><small>${({ assessment: kk ? "Дағды бағаланды" : "Оценка навыков", homework: kk ? "Үй тапсырмасы берілді" : "Выдано домашнее задание", response: kk ? "Ата-ана жауабы" : "Ответ родителя" })[item.kind]}</small></div><time datetime="${escape(item.at)}">${date(item.at)}</time><button type="button" ${item.kind === "assessment" ? "data-plan" : "data-homework"}="${item.child_id}">${labels.action} →</button></li>`).join("")}</ul>` : `<p class="center-empty">${kk ? "Алғашқы сабақ пен тапсырмадан кейін оқиғалар осында көрінеді." : "Здесь появятся первые оценки, выданные задания и ответы семьи."}</p>`}</section>`;

  }
  function dayKey(value) {
    const day = new Date(value);
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  }
  function weekDays() {
    const monday = new Date(state.selectedDay);
    monday.setHours(12, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, offset) => { const day = new Date(monday); day.setDate(monday.getDate() + offset); return day; });
  }
  function sessionStatus(status, startsAt) { if (status === "planned" && startsAt && new Date(startsAt).getTime() < Date.now()) return state.language === "kk" ? "Белгіленбеген" : "Не отмечено"; return ({ planned: t().planned, present: t().present, absent: t().absent, cancelled: t().cancelled })[status] || t().planned; }
  function sessionExercisePanel(item) {
    const child = state.students.find((student) => student.id === item.child_id);
    const recorded = state.sessionExercises.filter((entry) => entry.session_id === item.id);
    const choices = exercises.filter((exercise) => exercise.isActive !== false && exercise.category === state.exerciseCategory);
    const selected = choices.find((exercise) => exercise.id === state.selectedExercise) || choices[0];
    const resultLabels = { independent: t().outcomeIndependent, assisted: t().outcomeAssisted, unable: t().outcomeUnable, refused: t().outcomeRefused };
return `<section class="center-lesson-workspace" aria-label="${t().exerciseLibrary}"><h3>${t().exerciseLibrary}</h3>${Number(child?.age) > 7 ? `<p class="center-age-note">${t().exerciseAgeNote}</p>` : ""}${recorded.length ? `<div class="center-exercise-done"><strong>${t().exerciseDone}</strong><ul>${recorded.map((entry) => `<li>${escape(getExerciseById(entry.exercise_id)?.[state.language]?.title || entry.exercise_id)} — ${resultLabels[entry.outcome] || ""}</li>`).join("")}</ul></div>` : ""}${!exercises.length ? `<p class="center-empty">${t().exerciseNone}</p>` : `<form data-action="record-exercise" class="center-lesson-form"><input type="hidden" name="session_id" value="${item.id}"><div class="center-lesson-pickers"><label>${t().exerciseSkill}<select name="exercise_category">${exerciseCategoryOrder.map((key) => `<option value="${key}" ${key === state.exerciseCategory ? "selected" : ""}>${escape(exerciseCategories[key][state.language].title)}</option>`).join("")}</select></label><label>${t().exercisePick}<select name="exercise_id">${choices.map((exercise) => `<option value="${exercise.id}" ${exercise.id === selected?.id ? "selected" : ""}>${escape(exercise[state.language]?.title || exercise.kk?.title)}</option>`).join("")}</select></label></div>${selected ? `<div class="center-lesson-detail">${renderExerciseIllustration(selected, state.language, escape, true)}<h4>${escape(selected[state.language]?.title || selected.kk?.title)}</h4><p><strong>${t().exerciseMaterials}:</strong> ${escape((selected[state.language]?.materials || selected.kk?.materials || []).join(", "))}</p><p><strong>${t().exerciseWords}:</strong> ${escape(selected[state.language]?.parentWords || selected.kk?.parentWords || "")}</p><strong>${t().exerciseSteps}</strong><ol>${(selected[state.language]?.steps || selected.kk?.steps || []).map((step) => `<li>${escape(step)}</li>`).join("")}</ol><details><summary>${t().exerciseStop}</summary><p>${escape(selected[state.language]?.stopRule || selected.kk?.stopRule || "")}</p></details></div><fieldset><legend>${t().exerciseResult}</legend>${Object.entries(resultLabels).map(([value, label]) => `<label><input type="radio" name="outcome" value="${value}" required> ${label}</label>`).join("")}</fieldset><button type="submit">${t().exerciseSave}</button>` : `<p class="center-empty">${t().exerciseNone}</p>`}</form>`}</section>`;
  }
  function scheduleView() {
    const calendar = calendarCopy[state.language];
    const selected = dayKey(state.selectedDay);
    const daily = state.sessions.filter((item) => centerDay(item.starts_at) === selected);
    const week = weekDays();
    const editing = state.sessions.find((item) => item.id === state.editingSession);
    const localTime = centerDateTimeInput;
    const cards = daily.length ? `<ul class="center-session-list">${daily.map((item) => {
      const child = state.students.find((candidate) => candidate.id === item.child_id);
      const canEdit = admin || item.specialist_id === session.user.id;
return `<li><div class="center-session-time">${localTime(item.starts_at).slice(11)}</div><div class="center-session-info"><strong>${escape(child?.name || "—")}</strong><span>${escape(item.topic)} · ${item.duration_minutes} ${t().minutes}</span><small>${sessionStatus(item.status, item.starts_at)}</small>${item.session_summary ? `<p>${escape(item.session_summary)}</p>` : ""}</div>${canEdit ? `<div class="center-attendance" aria-label="${t().attendance}"><button type="button" data-edit-session="${item.id}">${t().editSession}</button><button type="button" data-complete-session="${item.id}">${t().completeSession}</button>${["absent", "cancelled"].map((status) => `<button type="button" data-session-id="${item.id}" data-session-status="${status}" aria-pressed="${item.status === status}">${sessionStatus(status)}</button>`).join("")}</div>` : ""}${state.completingSession === item.id ? sessionExercisePanel(item) : ""}${state.completingSession === item.id ? `<form class="center-complete-form" data-action="complete-session"><input type="hidden" name="session_id" value="${item.id}"><label>${t().sessionSummary}<textarea name="session_summary" minlength="3" maxlength="500" required>${escape(state.summaryDraft)}</textarea><small>${t().sessionSummaryHint}</small></label><button type="submit">${t().complete}</button></form>` : ""}</li>`;
    }).join("")}</ul>` : `<p class="center-empty">${t().noSessions}</p>`;
    const form = state.students.length ? `<section class="center-card center-schedule-form"><h2>${editing ? t().editSession : t().addSession}</h2><form class="center-form" data-action="save-session">${editing ? `<input type="hidden" name="session_id" value="${editing.id}">` : ""}<label>${t().chooseChild}<select name="child_id" required ${editing ? "disabled" : ""}><option value="">${t().chooseChild}</option>${state.students.map((child) => `<option value="${child.id}" ${(editing?.child_id || state.scheduleChild) === child.id ? "selected" : ""}>${escape(child.name)}</option>`).join("")}</select></label><label>${t().sessionTopic}<input name="topic" minlength="2" maxlength="120" value="${escape(editing?.topic || "")}" required></label><label>${t().sessionDate}<input name="starts_at" type="datetime-local" value="${editing ? localTime(editing.starts_at) : `${selected}T12:00`}" lang="${state.language === "ru" ? "ru" : "kk"}" required></label><label>${t().sessionDuration}<select name="duration_minutes">${[30, 45, 60, 90].map((minutes) => `<option value="${minutes}" ${minutes === (editing?.duration_minutes || 45) ? "selected" : ""}>${minutes} ${t().minutes}</option>`).join("")}</select></label><button type="submit">${editing ? t().saveSession : t().addSession}</button>${editing ? `<button type="button" data-cancel-edit>${t().cancelEdit}</button>` : ""}</form></section>` : `<section class="center-card center-schedule-form"><h2>${t().addSession}</h2><p class="center-empty">${t().addFirstStudent}</p></section>`;
    return `<section class="center-card center-calendar"><div class="center-card-head"><div><div class="center-card-kicker">${t().schedule}</div><h2>${t().sessionTitle}</h2><p class="center-muted">${t().sessionIntro}</p></div><button type="button" class="center-new-session" ${state.students.length ? "data-new-session" : 'data-view="students"'}>${state.students.length ? t().addSession : t().registerChild}</button></div><div class="center-calendar-toolbar"><h3 class="center-month-title" aria-live="polite">${calendar.months[state.selectedDay.getMonth()]} ${state.selectedDay.getFullYear()}</h3><div class="center-week-actions"><button type="button" data-week="-7" aria-label="${t().previousWeek}">←</button><button type="button" data-week="7" aria-label="${t().nextWeek}">→</button></div></div><div class="center-week">${week.map((day) => { const key = dayKey(day); const count = state.sessions.filter((item) => centerDay(item.starts_at) === key).length; return `<button type="button" data-day="${key}" aria-pressed="${key === selected}" class="${key === selected ? "is-active" : ""}"><small>${calendar.days[day.getDay()]}</small><strong>${day.getDate()}</strong><span>${count || ""}</span></button>`; }).join("")}</div><h4 class="center-selected-day">${state.selectedDay.getDate()} ${calendar.monthDays[state.selectedDay.getMonth()]} · ${calendar.days[state.selectedDay.getDay()]}</h4>${cards}</section>${form}`;
  }
  function planMarkup() {
    const child = state.students.find((item) => item.id === state.selectedPlanChild);
    if (!child) return "";
    const goals = state.goals.filter((item) => item.child_id === child.id);
    const notes = state.notes.filter((item) => item.child_id === child.id);
    const levels = latestAssessment(child.id)?.skill_levels || {};
    const activity = state.practiceSummary[child.id];
    const activityMarkup = `<section class="center-record-section"><h3>${state.language === "kk" ? "Отбасының өз бетімен жаттығулары" : "Самостоятельные занятия семьи"}</h3>${activity?.error ? `<p role="status">${escape(activity.error)}</p><button type="button" data-plan="${child.id}">${state.language === "kk" ? "Қайталау" : "Повторить"}</button>` : activity ? `<p>${state.language === "kk" ? "Ата-ананың бағалауы" : "Оценка родителя"}: ${activity.parent_assessment_at ? escape(date(activity.parent_assessment_at)) : "—"}</p><p>${state.language === "kk" ? "Талпыныс" : "Попыток"}: <strong>${Math.max(0, Number(activity.attempt_count) || 0)}</strong></p><ul>${(activity.recent_attempts || []).slice(0, 10).map(item => `<li>${escape(item.attempted_on)} · ${escape(getExerciseById(item.exercise_id)?.[state.language]?.title || item.exercise_id)} · ${escape(({ independent: t().outcomeIndependent, assisted: t().outcomeAssisted, unable: t().outcomeUnable, refused: t().outcomeRefused })[item.outcome] || "—")}</li>`).join("")}</ul>` : `<button type="button" data-plan="${child.id}">${state.language === "kk" ? "Отбасы белсенділігін ашу" : "Загрузить активность семьи"}</button>`}</section>`;
    const skillOptions = exerciseCategoryOrder.map((key) => `<option value="${key}">${escape(exerciseCategories[key][state.language].title)}</option>`).join("");
    return `<section class="center-card center-plan" aria-labelledby="center-plan-title"><div class="center-card-head"><div><div class="center-card-kicker">${t().childPlan}</div><h2 id="center-plan-title">${escape(child.name)} · ${t().planTitle}</h2><p class="center-muted">${t().planIntro}</p></div><button type="button" class="center-close-plan" data-close-plan aria-label="${t().closePlan}">×</button></div><nav class="center-child-actions" aria-label="${escape(child.name)}"><button type="button" data-assess="${child.id}">${t().assess}</button><button type="button" data-homework="${child.id}">${state.language === "kk" ? "Үй тапсырмасына өту" : "Перейти к домашнему заданию"}</button></nav>${activityMarkup}<div class="center-plan-grid"><div><h3>${t().goalTitle}</h3>${goals.length ? `<ul class="center-goal-list">${goals.map((goal) => { const current = Number(levels[goal.skill_key]); const editable = admin || goal.created_by === session.user.id; return `<li><strong>${escape(exerciseCategories[goal.skill_key]?.[state.language]?.title || goal.skill_key)}</strong><span class="center-goal-status">${({ active: t().goalStatusActive, achieved: t().goalStatusAchieved, paused: t().goalStatusPaused })[goal.status]}</span><p>${escape(goal.summary)}</p><small>${Number.isInteger(current) && current >= 1 && current <= 3 ? `${t().currentLevel} ${current}/3 · ` : ""}${t().targetLevel} ${goal.target_level}/3${goal.target_date ? ` · ${date(`${goal.target_date}T12:00:00`)}` : ""}</small>${editable && goal.status !== "achieved" ? `<div class="center-goal-actions">${goal.status === "active" ? `<button type="button" data-goal-id="${goal.id}" data-goal-status="achieved">${t().markAchieved}</button><button type="button" data-goal-id="${goal.id}" data-goal-status="paused">${t().pauseGoal}</button>` : `<button type="button" data-goal-id="${goal.id}" data-goal-status="active">${t().resumeGoal}</button>`}</div>` : ""}</li>`; }).join("")}</ul>` : `<p class="center-empty">${t().noGoals}</p>`}<form class="center-form center-plan-form" data-action="add-goal"><label>${t().goalSkill}<select name="skill_key" required>${skillOptions}</select></label><label>${t().goalText}<input name="summary" minlength="5" maxlength="180" required></label><label>${t().goalLevel}<select name="target_level"><option value="1">1/3</option><option value="2">2/3</option><option value="3">3/3</option></select></label><label>${t().goalDate}<input name="target_date" type="date"></label><button type="submit">${t().newGoal}</button></form></div><div><h3>${t().notesTitle}</h3>${notes.length ? `<ul class="center-note-list">${notes.map((note) => `<li><span class="center-note-audience ${note.audience === "family" ? "is-family" : ""}">${note.audience === "family" ? t().familyVisible : t().teamOnly}</span><time datetime="${escape(note.created_at)}">${date(note.created_at)}</time><p>${escape(note.content)}</p></li>`).join("")}</ul>` : `<p class="center-empty">${t().noNotes}</p>`}<form class="center-form center-plan-form" data-action="add-note"><label>${t().noteText}<textarea name="content" minlength="3" maxlength="500" required></textarea></label><label>${t().noteAudience}<select name="audience"><option value="team">${t().teamOnly}</option><option value="family">${t().familyVisible}</option></select></label><button type="submit">${t().newNote}</button></form></div></div></section>`;
  }
  function enrollment() {
    const selectedGroups = state.groups;
    return `<section class="center-card center-enroll-card"><div class="center-card-kicker">${t().registerChild}</div><h2>${t().registerChild}</h2><p class="center-muted">${t().registerHint}</p><form class="center-form center-enroll" data-action="enroll"><label>${t().name}<input name="name" autocomplete="given-name" minlength="1" maxlength="40" required></label><label>${t().surname}<input name="surname" autocomplete="family-name" maxlength="39"></label><label>${t().iin}<input name="iin" inputmode="numeric" pattern="[0-9]{12}" minlength="12" maxlength="12" autocomplete="off" aria-describedby="center-iin-hint" required><small id="center-iin-hint">${state.language === "kk" ? "Қайталанбайтын 12 цифр енгізіңіз. Бақылау саны қате болса да қосылады; осы нөмір отбасының логині болады." : "Введите уникальные 12 цифр. Ошибка контрольной цифры не блокирует добавление; этот номер станет логином семьи."}</small></label><label>${t().birthDate}<input name="birth_date" type="date" max="${centerToday()}" required></label><label>${t().guardianName}<input name="guardian_name" autocomplete="name" minlength="2" maxlength="160" required></label><label>${t().guardianPhone}<input name="guardian_phone" type="tel" autocomplete="tel" placeholder="+7 700 000 00 00" required><small>${state.language === "kk" ? "8 700… немесе +7 700… — екеуі де жарайды." : "Можно с 8 700… или +7 700…"}</small></label><label>${t().diagnosis}<select name="diagnosis" required>${options(diagnosisOptions)}</select></label><label class="center-diagnosis-details" data-diagnosis-details hidden>${t().diagnosisDetails}<input name="diagnosis_details" maxlength="160" aria-describedby="center-diagnosis-hint"><small id="center-diagnosis-hint">${t().diagnosisHint}</small></label><label>${t().homeLanguage}<select name="home_language" required>${options(homeLanguageOptions)}</select></label><label>${t().words}<select name="meaningful_words" required>${options(wordOptions)}</select></label><label>${t().childGroup}<select name="group_id"><option value="">${t().individual}</option>${selectedGroups.map((group) => `<option value="${group.id}">${escape(group.name)}</option>`).join("")}</select></label><button type="submit">${t().createProfile}</button></form></section>`;
  }
  function assessmentMarkup() {
    const child = state.students.find((item) => item.id === state.selectedChild);
    if (!child) return "";
    const questions = state.assessmentMode === "quick" ? exerciseCategoryOrder.map((category) => assessmentQuestions.find((question) => question.category === category)).filter(Boolean) : assessmentQuestions;
    return `<section class="center-card center-assessment" aria-labelledby="assessment-title"><div class="center-card-head"><div><div class="center-card-kicker">${t().assessmentTitle}</div><h2 id="assessment-title">${escape(child.name)}</h2><p>${t().assessmentHint}</p></div><button type="button" data-close-assessment aria-label="${t().close}">×</button></div><div class="center-assessment-modes"><button type="button" data-assessment-mode="quick" aria-pressed="${state.assessmentMode === "quick"}">${state.language === "kk" ? "Жылдам бағалау · 8 сұрақ" : "Быстрая оценка · 8 вопросов"}</button><button type="button" data-assessment-mode="full" aria-pressed="${state.assessmentMode === "full"}">${state.language === "kk" ? "Толық бағалау · 16 сұрақ" : "Полная оценка · 16 вопросов"}</button></div><form data-action="save-assessment">${questions.map((question, index) => `<fieldset><legend>${index + 1}. ${escape(question[state.language])}</legend>${question.answers.map((answer) => `<label><input type="radio" name="${escape(question.id)}" value="${answer.value === null ? "unknown" : answer.value}" required><span>${escape(answer[state.language])}</span></label>`).join("")}</fieldset>`).join("")}<button class="auth-primary" type="submit">${t().saveAssessment}</button></form></section>`;
  }
  function parentAccess(child) {
    const kk = state.language === "kk";
    const credentials = state.newCredentials?.child_id === child.id ? state.newCredentials : null;
    const canReset = admin || state.assignments.some(item => item.child_id === child.id && item.specialist_id === session.user.id && item.active);
    const ownIndividual = !admin && canReset && !state.groupStudents.some(item => item.child_id === child.id);
    return `<section class="center-card center-parent-access"><h2>${kk ? "Ата-ананың кіруі" : "Доступ родителя"}</h2><p>${kk ? "Бұл кіру тек ата-анаға арналған. Балаға жеке аккаунт қажет емес." : "Это вход для родителя. Отдельного аккаунта ученика нет."}</p><ol class="center-access-steps"><li><strong>${t().login}</strong><span>${kk ? "Баланың ЖСН-і — 12 цифр. Email қажет емес." : "ИИН ребёнка — 12 цифр. Email не нужен."}</span></li><li><strong>${kk ? "Құпиясөз" : "Пароль"}</strong><span>${kk ? "Баланы тіркегенде берілген немесе ата-ана өзі өзгерткен құпиясөз." : "Выданный при регистрации ребёнка или изменённый самим родителем."}</span></li><li><strong>${kk ? "Қайдан кіреді?" : "Где войти?"}</strong><span><a href="/login" target="_blank" rel="noopener">${kk ? "Кіру бетін ашу" : "Открыть страницу входа"}</a> → ${kk ? "Ата-ана → ЖСН арқылы" : "Родитель → по ИИН"}</span></li></ol>${credentials ? `<div class="center-credentials" role="status"><h3>${t().credentialsTitle}</h3><p>${credentials.reset ? t().resetHint : t().credentialsHint}</p>${credentials.parent_login ? `<p><strong>${t().login}:</strong> <code>${escape(credentials.parent_login)}</code></p>` : ""}<p><strong>${t().temporaryPassword}:</strong> <code>${escape(credentials.temporary_password)}</code></p><button type="button" data-copy-credentials>${kk ? "Кіру деректерін көшіру" : "Скопировать данные входа"}</button><button type="button" data-dismiss-credentials>${t().hideCredentials}</button></div>` : `<p class="center-access-note">${kk ? "Қауіпсіздік үшін бұрынғы құпиясөзді қайта көрсету мүмкін емес. Ол ұмытылса, жаңасын беріңіз. ЖСН де ашық түрде сақталмайды — баланың құжатынан қараңыз." : "Для безопасности старый пароль нельзя показать повторно. Если он потерян, выдайте новый. ИИН также не хранится в открытом виде — возьмите его из документа ребёнка."}</p>`}${canReset ? `<button type="button" data-reissue-password="${child.id}">${t().reissuePassword}</button><small class="center-access-warning">${kk ? "Жаңа құпиясөз бергенде ескісі жарамсыз болады. Ата-ананың деректері мен нәтижелері сақталады." : "Новый пароль заменит прежний. Данные и результаты семьи сохранятся."}</small>` : `<p>${kk ? "Жаңа құпиясөз үшін орталық әкімшісіне хабарласыңыз." : "Для выдачи нового пароля обратитесь к администратору центра."}</p>`}${ownIndividual ? `<details class="center-access-management"><summary>${kk ? "Оқушыны басқару" : "Управление учеником"}</summary><button type="button" data-remove-student="${child.id}">${t().removeStudent}</button></details>` : ""}</section>`;
  }
  function clearChildPanels() {
    state.selectedRecordsChild = state.selectedChild = state.selectedPlanChild = state.selectedHomeworkChild = state.selectedAccessChild = null;
    state.recommendationChild = null;
  }
  async function openChildPanel(childId, section) {
    if (!state.students.some(child => child.id === childId)) return;
    const previousId = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild || state.selectedHomeworkChild || state.selectedAccessChild;
    clearChildPanels();
    state.view = "students";
    state.error = "";
    if (section === "access") state.selectedAccessChild = childId;
    else if (section === "assessment") state.selectedChild = childId;
    else if (section === "plan") state.selectedPlanChild = childId;
    else if (section === "homework") state.selectedHomeworkChild = childId;
    else {
      state.selectedRecordsChild = childId;
      state.recordsSection = section;
      if (previousId !== childId) { state.recordsFrom = ""; state.recordsTo = ""; state.selectedTuitionPeriod = ""; state.selectedPauseDate = centerToday(); }
    }
    if (section === "plan") {
      try { state.practiceSummary[childId] = await request("rpc/center_parent_practice_summary", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: childId }) }); }
      catch { state.practiceSummary[childId] = { error: state.language === "kk" ? "Отбасы белсенділігін жүктеу мүмкін болмады." : "Не удалось загрузить активность семьи." }; }
    }
  }
  function studentsView() {
    const archived = state.assignments.filter((item) => item.specialist_id === session.user.id && !item.active);
    const recordChild = state.students.find((item) => item.id === state.selectedRecordsChild);
    const records = recordChild ? renderCenterChildRecords({ child: recordChild, guardian: state.guardians.find((item) => item.child_id === recordChild.id), sessions: state.sessions, tuition: state.tuition[recordChild.id] || [], paymentStatus: paymentStatus(recordChild.id), paymentMonth: state.paymentMonth, charges: state.charges.filter((item) => item.child_id === recordChild.id), paymentEvents: state.paymentEvents.filter((item) => item.child_id === recordChild.id), enrollmentEvents: state.enrollmentEvents.filter((item) => item.child_id === recordChild.id), admin, language: state.language, month: state.recordsMonth, from: state.recordsFrom, to: state.recordsTo, selectedPeriodId: state.selectedTuitionPeriod, pauseDate: state.selectedPauseDate, memberName, today: centerToday(), userId: session.user.id, section: state.recordsSection }) : "";
    const activeId = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild || state.selectedHomeworkChild || state.selectedAccessChild;
    const child = state.students.find(item => item.id === activeId);
    if (child) {
      const section = state.selectedAccessChild ? "access" : state.selectedHomeworkChild ? "homework" : state.selectedPlanChild ? "plan" : state.selectedChild ? "assessment" : state.recordsSection;
      const labels = state.language === "kk"
        ? { profile: "Профиль", attendance: "Қатысу", plan: "Бала жоспары", assessment: "Бағалау", homework: "Үй тапсырмасы", access: "Ата-ананың кіруі", billing: "Оқу ақысы" }
        : { profile: "Профиль", attendance: "Посещаемость", plan: "План ребёнка", assessment: "Оценка", homework: "Домашнее задание", access: "Доступ родителя", billing: "Оплата обучения" };
      const content = section === "access" ? parentAccess(child) : section === "homework" ? homeworkMarkup() : section === "plan" ? planMarkup() : section === "assessment" ? assessmentMarkup() : records;
      return `<section class="center-child-workspace" aria-labelledby="center-child-title"><header class="center-child-heading"><button type="button" data-close-child>← ${state.language === "kk" ? "Оқушылар" : "К ученикам"}</button><div><small>${state.language === "kk" ? "Бала карточкасы" : "Карточка ребёнка"}</small><h2 id="center-child-title">${escape(child.name)}</h2></div></header><nav class="center-child-sections" aria-label="${escape(child.name)}">${Object.entries(labels).filter(([key]) => key !== "billing" || admin).map(([key,label]) => `<button type="button" data-child-section="${key}" data-child-id="${child.id}" aria-pressed="${section === key}">${label}</button>`).join("")}</nav><div class="center-child-content">${content}</div></section>`;
    }
    const visibleStudents = filterCenterStudents(state.students, { query: state.studentQuery, assessment: state.studentAssessment, groupId: state.studentGroup, groupStudents: state.groupStudents, assessments: state.assessments, sort: state.studentSort, language: state.language }).filter((child) => state.paymentFilter === "all" || paymentStatus(child.id) === state.paymentFilter);
    const filterCopy = state.language === "kk" ? { all: "Барлығы", unset: "Белгіленбеген", unpaid: "Төленбеген", partial: "Ішінара", paid: "Төленген" } : { all: "Все", unset: "Не задано", unpaid: "Не оплачено", partial: "Частично", paid: "Оплачено" };
    return `<section class="center-card center-students-card"><div class="center-card-kicker">${t().students}</div><h2>${t().students}</h2><p class="center-muted">${t().studentIntro}</p><div class="center-directory-toolbar"><label class="center-directory-search">${state.language === "kk" ? "Баланы іздеу" : "Найти ребёнка"}<input name="student_search" type="search" autocomplete="off" value="${escape(state.studentQuery)}" placeholder="${state.language === "kk" ? "Аты немесе тегі" : "Имя или фамилия"}"></label><label>${state.language === "kk" ? "Бағалау" : "Оценка"}<select name="student_assessment"><option value="">${state.language === "kk" ? "Барлығы" : "Все"}</option><option value="pending" ${state.studentAssessment === "pending" ? "selected" : ""}>${state.language === "kk" ? "Бағалау қажет" : "Нужна оценка"}</option><option value="assessed" ${state.studentAssessment === "assessed" ? "selected" : ""}>${state.language === "kk" ? "Бағаланған" : "Оценены"}</option></select></label><label>${t().groups}<select name="student_group"><option value="">${state.language === "kk" ? "Барлығы" : "Все"}</option>${state.groups.map(group=>`<option value="${group.id}" ${state.studentGroup===group.id?"selected":""}>${escape(group.name)}</option>`).join("")}</select></label><label>${state.language === "kk" ? "Реті" : "Сортировка"}<select name="student_sort"><option value="name">${state.language === "kk" ? "Аты бойынша" : "По имени"}</option><option value="age" ${state.studentSort === "age" ? "selected" : ""}>${state.language === "kk" ? "Жасы бойынша" : "По возрасту"}</option></select></label><label class="center-student-filter">${state.language === "kk" ? "Оқу ақысы бойынша сүзгі" : "Фильтр по оплате"}<select name="tuition_filter">${Object.entries(filterCopy).map(([key, label]) => `<option value="${key}" ${state.paymentFilter === key ? "selected" : ""}>${label}</option>`).join("")}</select></label></div><p class="center-directory-count" role="status">${state.language === "kk" ? "Табылды" : "Найдено"}: ${visibleStudents.length} / ${state.students.length}</p>${visibleStudents.length ? `<ul class="center-children">${visibleStudents.map(childRow).join("")}</ul>` : `<p class="center-empty">${state.studentQuery || state.studentAssessment || state.studentGroup || state.paymentFilter !== "all" ? (state.language === "kk" ? "Осы сүзгі бойынша бала табылмады. Іздеу шарттарын өзгертіңіз." : "По этим условиям детей нет. Измените поиск или фильтры.") : t().noStudents}</p>`}</section><details class="center-enroll-disclosure"><summary>${t().registerChild}</summary>${enrollment()}</details>${archived.length ? `<section class="center-card"><h2>${t().archivedStudents}</h2><ul class="center-children">${archived.map((item) => `<li><strong>${escape(item.child_name)}</strong><button type="button" data-restore-student="${item.child_id}">${t().restoreStudent}</button></li>`).join("")}</ul></section>` : ""}`;
  }
  function paymentsView() {
    if (!admin) return "";
    const labels = state.language === "kk"
      ? { intro: "Оқушылардың ай сайынғы оқу ақысы. Бұл белгі ақша аударымын жасамайды.", month: "Ай", paid: "Төленді", unpaid: "Төленбеді", unset: "Белгіленбеген", clear: "Белгіні алып тастау", profile: "Профиль", empty: "Оқушылар әзірге жоқ", student: "Оқушы" }
      : { intro: "Ежемесячный статус оплаты учеников. Отметка не проводит денежную операцию.", month: "Месяц", paid: "Оплачено", unpaid: "Не оплачено", unset: "Не отмечено", clear: "Снять отметку", profile: "Профиль", empty: "Учеников пока нет", student: "Ученик" };
    const counts = Object.fromEntries(["paid", "unpaid", "partial", "unset"].map((status) => [status, state.students.filter((child) => paymentStatus(child.id) === status).length]));
    // A partial ledger payment still has an outstanding balance; it is not unmarked.
    counts.unpaid += counts.partial;
    counts.partial = 0;
    return `<section class="center-card center-payments-card"><div class="center-card-kicker">${t().payments}</div><div class="center-payments-head"><div><h2>${t().payments}</h2><p class="center-muted">${labels.intro}</p></div><label>${labels.month}<input type="month" name="payment_month" value="${state.paymentMonth}"></label></div><div class="center-payment-counts"><span>${labels.paid}<strong>${counts.paid}</strong></span><span>${labels.unpaid}<strong>${counts.unpaid}</strong></span><span>${labels.unset}<strong>${counts.unset + counts.partial}</strong></span></div>${state.students.length ? `<ul class="center-payment-list">${state.students.map((child) => { const status = paymentStatus(child.id); const label = labels[status] || (state.language === "kk" ? "Ішінара" : "Частично"); return `<li><div class="center-payment-person"><span class="center-student-avatar" aria-hidden="true">${escape(child.name[0] || "•")}</span><div><strong>${escape(child.name)}</strong><small>${labels.student} · ${childAge(child.birth_date, centerToday(), child.age)} ${t().years}</small></div></div><span class="center-tuition-badge is-${status}">${label}</span><div class="center-payment-actions"><button type="button" data-payment-child="${child.id}" data-payment-status="paid" aria-pressed="${status === "paid"}">${labels.paid}</button><button type="button" data-payment-child="${child.id}" data-payment-status="unpaid" aria-pressed="${status === "unpaid"}">${labels.unpaid}</button><button type="button" data-payment-child="${child.id}" data-payment-status="unset">${labels.clear}</button></div><button type="button" class="center-payment-profile" data-records="${child.id}">${labels.profile}</button></li>`; }).join("")}</ul>` : `<p class="center-empty">${labels.empty}</p>`}</section>`;
  }
  function homeworkMarkup() {
    const child = state.students.find((item) => item.id === state.selectedHomeworkChild);
    if (!child) return "";
    const own = state.homework.filter((item) => item.child_id === child.id && (admin || item.specialist_id === session.user.id));
    const recommendation = state.recommendationChild === child.id ? recommendHomework(latestAssessment(child.id)?.skill_levels, exercises, own[0]) : null;
    const draft = state.homeworkDrafts[child.id] ||= { ids: recommendation?.exerciseIds || [], due: "", note: "" };
    const suggested = new Set(draft.ids);
    const recommendationMarkup = recommendation ? `<div class="center-recommendations"><h3>${state.language === "kk" ? "QADAM ұсынады" : "QADAM рекомендует"}</h3>${recommendation.insufficient ? `<p>${state.language === "kk" ? "Нақты ұсыныс үшін кемінде екі дағдыны бағалаңыз." : "Для рекомендации оцените хотя бы два навыка."}</p>` : recommendation.priorities.length ? `<ul>${recommendation.priorities.map(({ category, level }) => `<li><strong>${escape(exerciseCategories[category]?.[state.language]?.title || category)}</strong> · ${state.language === "kk" ? `Деңгей ${level}: осы дағдыға сәйкес жаттығудан бастаңыз.` : `Уровень ${level}: начните с подходящего упражнения для этого навыка.`}</li>`).join("")}</ul>` : `<p>${state.language === "kk" ? "Қазір әлсіз бағыт анықталмады. Маман нәтижені қарап, тапсырманы өзі таңдайды." : "Сейчас слабое направление не выявлено. Специалист проверит результаты и выберет задание сам."}</p>`}${recommendation.unassessed.length ? `<p>${state.language === "kk" ? "Қосымша бақылау керек" : "Нужно дополнительно оценить"}: ${recommendation.unassessed.map((category) => escape(exerciseCategories[category]?.[state.language]?.title || category)).join(", ")}</p>` : ""}<small>${state.language === "kk" ? "Бұл диагноз емес. Соңғы шешімді маман қабылдайды." : "Это не диагноз. Окончательное решение принимает специалист."}</small></div>` : "";
    const labels = state.language === "kk"
      ? { title: "Үй тапсырмасы", hint: "Ата-анаға 1–6 жаттығу жіберіңіз. Нәтижелер осы жерде көрінеді.", send: "Ата-анаға жіберу", empty: "Әлі тапсырма берілмеген.", repeat: "Қайта жіберу", share: "WhatsApp арқылы бөлісу", pending: "Жауап жоқ", partial: "Жартылай орындалды", unable: "Орындалмады", complete: "Жауап берілді", done: "Орындалды", difficult: "Қиын болды", noResult: "Жауап жоқ" }
      : { title: "Домашнее задание", hint: "Отправьте родителю 1–6 упражнений. Результаты появятся здесь.", send: "Отправить родителю", empty: "Заданий пока нет.", repeat: "Отправить снова", share: "Поделиться в WhatsApp", pending: "Нет ответа", partial: "Частично", unable: "Не получилось", complete: "Ответ получен", done: "Сделано", difficult: "Было трудно", noResult: "Нет ответа" };
    const share = (id) => `https://wa.me/?text=${encodeURIComponent(`${state.language === "kk" ? "Qadam үй тапсырмасы" : "Домашнее задание Qadam"}: ${globalThis.location?.origin || "https://qadam-mvp.vercel.app"}/family?homework=${id}`)}`;
    const recommendAction = latestAssessment(child.id) ? `<button type="button" class="center-plain-action" data-recommend="${child.id}">${state.language === "kk" ? "Бағалау бойынша ұсыну" : "Подобрать по оценке"}</button>` : "";
    return `<section class="center-card center-homework" aria-label="${labels.title}"><div class="center-card-head"><div><div class="center-card-kicker">QADAM</div><h2>${labels.title}: ${escape(child.name)}</h2><p>${labels.hint}</p></div><button type="button" data-close-homework aria-label="${t().close}">×</button></div>${recommendAction}${recommendationMarkup}<form data-action="assign-homework"><input type="hidden" name="child_id" value="${child.id}"><div class="center-homework-toolbar"><label>${state.language === "kk" ? "Жаттығуды іздеу" : "Найти упражнение"}<input type="search" name="homework_search" value="${escape(draft.query || "")}" autocomplete="off" placeholder="${state.language === "kk" ? "Атауы немесе дағды" : "Название или навык"}"></label><output class="center-homework-selection" role="status"></output></div><div class="center-homework-options">${exercises.filter((item) => item.isActive !== false).map((item) => `<label data-homework-search="${escape(`${item.kk?.title || ""} ${item.ru?.title || ""} ${exerciseCategories[item.category]?.kk?.title || ""} ${exerciseCategories[item.category]?.ru?.title || ""}`.toLowerCase())}"><input type="checkbox" name="exercise_id" value="${escape(item.id)}" ${suggested.has(item.id) ? "checked" : ""}><span><strong>${escape(item[state.language]?.title || item.kk?.title)}</strong><small>${escape(exerciseCategories[item.category]?.[state.language]?.title || item.category)} · ${item.level}</small><details><summary>${state.language === "kk" ? "Нұсқаулық" : "Инструкция"}</summary><ol>${(item[state.language]?.steps || item.kk?.steps || []).map((step) => `<li>${escape(step)}</li>`).join("")}</ol></details></span></label>`).join("")}</div><label>${state.language === "kk" ? "Орындау мерзімі" : "Срок выполнения"}<input type="date" name="homework_due" value="${escape(draft.due)}"></label><label>${state.language === "kk" ? "Ата-анаға түсініктеме" : "Комментарий родителю"}<textarea name="homework_note" maxlength="500">${escape(draft.note)}</textarea></label><button type="submit">${state.language === "kk" ? "Үй тапсырмасын беру" : "Выдать домашнее задание"}</button></form><h3>${state.language === "kk" ? "Жіберілген тапсырмалар" : "Отправленные задания"}</h3>${own.length ? `<ul class="center-homework-history">${own.map((item) => { const status = homeworkStatus(item.exercise_ids, item.responses); return `<li><div><strong>${date(item.assigned_at)} · ${labels[status]}</strong>${item.due_on ? `<p>${state.language === "kk" ? "Мерзімі" : "Срок"}: ${escape(item.due_on)}</p>` : ""}${item.instructions ? `<p>${escape(item.instructions)}</p>` : ""}<ul>${item.exercise_ids.map((id) => { const response = item.responses?.[id]?.result; return `<li>${escape(getExerciseById(id)?.[state.language]?.title || id)} — ${labels[response] || labels.noResult}</li>`; }).join("")}</ul></div><div class="center-homework-actions"><button type="button" data-repeat-homework="${item.id}">${labels.repeat}</button><a href="${share(item.id)}" target="_blank" rel="noopener noreferrer">${labels.share}</a></div></li>`; }).join("")}</ul>` : `<p class="center-empty">${labels.empty}</p>`}</section>`;
  }
  function teamView() {
    if (!admin) return "";
    return `<section class="center-card"><div class="center-card-kicker">${t().team}</div><h2>${t().staffTitle}</h2><p class="center-muted">${t().staffIntro}</p><ul class="center-staff">${state.staff.map((item) => `<li><span><strong>${escape(item.full_name)}</strong><small>${escape(item.specialty || "")} · ${item.role === "admin" ? t().administrator : t().specialist}</small></span>${item.user_id !== session.user.id ? `<button type="button" data-remove-staff="${item.user_id}">${t().removeRole}</button>` : ""}</li>`).join("")}</ul><form class="center-form" data-action="set-staff"><label>${t().staffEmail}<input name="email" type="email" required></label><label>${t().fullName}<input name="full_name" required minlength="2" maxlength="160"></label><label>${t().specialty}<input name="specialty" maxlength="120"></label><label>${t().role}<select name="role"><option value="specialist">${t().specialist}</option><option value="admin">${t().administrator}</option></select></label><button type="submit">${t().setRole}</button></form><p class="center-muted">${t().staffHint}</p></section><section class="center-card"><h2>${t().newGroup}</h2><form class="center-form" data-action="create-group"><label>${t().groupName}<input name="name" required maxlength="120"></label><button type="submit">${t().createGroup}</button></form></section>`;
  }
  function settingsView() {
    return `<section class="center-card center-settings-card"><div class="center-card-kicker">${t().settings}</div><h2>${t().changePassword}</h2><p class="center-muted">${t().settingsIntro}</p><form class="center-form" data-action="change-password"><label>${t().newPassword}<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label><label>${t().repeatPassword}<input name="confirmation" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label><button type="button" data-toggle-password aria-pressed="false">${t().showPasswords}</button><button type="submit">${t().savePassword}</button></form></section>`;
  }
  function libraryView() {
    const heading = state.language === "kk" ? "Жаттығулар кітапханасы" : "Библиотека упражнений";
    const queryLabel = state.language === "kk" ? "Жаттығуды іздеу" : "Поиск упражнения";
    const available = filterCuratedExercises(exercises, { category: state.libraryCategory, level: state.libraryLevel, age: state.libraryAge, specialty: state.librarySpecialty, difficulty: state.libraryDifficulty });
    const selected = available.find((item) => item.id === state.selectedExercise) || available[0];
    const all = state.language === "kk" ? "Барлығы" : "Все";
    const filterSelect = (name, label, current, values) => `<label>${label}<select name="${name}"><option value="">${all}</option>${values.map(([value, text]) => `<option value="${value}" ${current === String(value) ? "selected" : ""}>${escape(text)}</option>`).join("")}</select></label>`;
    const filters = `<div class="center-library-filters"><label>${queryLabel}<input name="library_search" type="search" autocomplete="off" placeholder="${queryLabel}"></label>${filterSelect("library_category", t().exerciseSkill, state.libraryCategory, exerciseCategoryOrder.map((key) => [key, exerciseCategories[key][state.language].title]))}${filterSelect("library_level", state.language === "kk" ? "Дағды деңгейі" : "Уровень навыка", state.libraryLevel, [1, 2, 3].map((level) => [level, level]))}${filterSelect("library_age", state.language === "kk" ? "Жасы" : "Возраст", state.libraryAge, Array.from({ length: 17 }, (_, index) => [index + 2, `${index + 2}`]))}${filterSelect("library_difficulty", state.language === "kk" ? "Күрделілік" : "Сложность", state.libraryDifficulty, exerciseDifficulties.map((key) => [key, exerciseDifficultyLabels[key][state.language]]))}${filterSelect("library_specialty", state.language === "kk" ? "Мамандық" : "Специальность", state.librarySpecialty, exerciseSpecialties.filter((key) => key !== "general").map((key) => [key, exerciseSpecialtyLabels[key][state.language]]))}</div>`;
    const empty = state.libraryAge || state.librarySpecialty || state.libraryDifficulty ? (state.language === "kk" ? "Осы сүзгі бойынша жаттығу табылмады. Басқа жас, бағыт немесе деңгейді таңдаңыз." : "По этим фильтрам упражнений нет. Измените возраст, направление или уровень.") : t().exerciseNone;
return `<section class="center-card center-library"><div class="center-card-kicker">QADAM</div><h2>${heading}</h2><p class="center-muted">${state.language === "kk" ? "Сүзгілер жаттығуды табуға көмектеседі. Баланың дағдысына сәйкестігін маман бағалайды." : "Фильтры помогают найти упражнение. Подходит ли оно ребёнку, решает специалист."}</p>${filters}<div class="center-library-grid"><ul class="center-library-list">${available.map((item) => `<li data-library-search="${escape(`${item.kk?.title || ""} ${item.ru?.title || ""}`.toLowerCase())}"><button type="button" data-library-exercise="${escape(item.id)}" aria-pressed="${selected?.id === item.id}"><strong>${escape(item[state.language]?.title || item.kk?.title || item.id)}</strong><small>${escape(exerciseCategories[item.category]?.[state.language]?.title || item.category)} · ${state.language === "kk" ? "Деңгей" : "Уровень"} ${item.level}</small></button></li>`).join("")}</ul><div class="center-library-preview" tabindex="-1">${selected ? `<div class="center-lesson-detail">${renderExerciseIllustration(selected, state.language, escape, true)}<h3>${escape(selected[state.language]?.title || selected.kk?.title || selected.id)}</h3><p>${escape(selected[state.language]?.goal || selected.kk?.goal || "")}</p><p><strong>${t().exerciseMaterials}:</strong> ${escape((selected[state.language]?.materials || selected.kk?.materials || []).join(", "))}</p><strong>${t().exerciseSteps}</strong><ol>${(selected[state.language]?.steps || selected.kk?.steps || []).map((step) => `<li>${escape(step)}</li>`).join("")}</ol></div>` : `<p class="center-empty">${available.length ? (state.language === "kk" ? "Қарау үшін жаттығуды таңдаңыз." : "Выберите упражнение для просмотра.") : empty}</p>`}</div></div></section>`;
  }
  function refreshHomeworkOptions() {
    const draft = state.homeworkDrafts[state.selectedHomeworkChild];
    if (!draft) return;
    const query = (draft.query || "").trim().toLocaleLowerCase();
    app.querySelectorAll?.("[data-homework-search]").forEach(label => {
      label.hidden = !label.dataset.homeworkSearch.includes(query);
      const input = label.querySelector("input");
      if (input) input.disabled = !input.checked && draft.ids.length >= 6;
    });
    const status = app.querySelector(".center-homework-selection");
    if (status) status.textContent = `${state.language === "kk" ? "Таңдалды" : "Выбрано"}: ${draft.ids.length} / 6`;
  }
  function formDraftKey(form) {
    const action = form?.dataset?.action;
    if (action === "enroll") return "enroll:new";
    if (action === "save-session") return `session:${state.editingSession || state.scheduleChild || "new"}`;
    if (!["save-child-record", "save-assessment", "add-goal", "add-note"].includes(action)) return null;
    const id = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild;
    return id ? `${id}:${action}` : null;
  }
  function rememberForm(form) {
    const key = formDraftKey(form);
    if (!key || !form.elements) return;
    const fields = Array.from(form.elements).filter(field => field.name && !["password", "file", "submit", "button"].includes(field.type));
    const draft = state.formDrafts[key] ||= {};
    for (const name of new Set(fields.map(field => field.name))) draft[name] = fields.filter(field => field.name === name && (!(field.type === "radio" || field.type === "checkbox") || field.checked)).map(field => field.value);
  }
  function restoreForms() {
    app.querySelectorAll?.("form[data-action]").forEach(form => {
      const draft = state.formDrafts[formDraftKey(form)];
      if (!draft) return;
      for (const field of form.elements) {
        if (!field.name || !(field.name in draft) || ["password", "file"].includes(field.type)) continue;
        if (field.type === "checkbox" || field.type === "radio") field.checked = draft[field.name].includes(field.value);
        else field.value = draft[field.name][0] || "";
      }
      if (form.dataset.action === "enroll") form.closest("details")?.setAttribute("open", "");
    });
  }
  function paint() {
    const entering = !hasPainted;
    hasPainted = true;
    document.documentElement.lang = state.language;
    const nav = admin ? [["overview", state.language === "kk" ? "Бүгін" : "Сегодня"], ["schedule", t().schedule], ["groups", t().groups], ["students", t().students], ["payments", t().payments], ["team", t().team], ["settings", t().settings]] : [["overview", state.language === "kk" ? "Бүгін" : "Сегодня"], ["students", t().students], ["schedule", t().schedule], ["exercises", t().exerciseLibrary], ["settings", state.language === "kk" ? "Профиль" : "Профиль"]];
    const panel = state.view === "schedule" ? scheduleView() : state.view === "groups" ? `<div class="center-section-head"><h2>${t().groups}</h2><p>${t().groupIntro}</p></div><div class="center-grid">${state.groups.map(groupCard).join("") || `<p class="center-empty">${t().groupEmpty}</p>`}</div>` : state.view === "students" ? studentsView() : state.view === "payments" && admin ? paymentsView() : state.view === "exercises" ? libraryView() : state.view === "team" ? teamView() : state.view === "settings" ? settingsView() : overview();
    const pending = state.students.filter((child) => !latestAssessment(child.id)).length;
app.innerHTML = `<main class="center-page center-view-${state.view}${state.menuOpen ? " is-menu-open" : ""}${isDamuCenter && entering ? " center-entering" : ""}" data-center-brand="${isDamuCenter ? "damu" : "qadam"}"><a class="center-skip" href="#center-content">${t().overview}</a>
    <aside class="center-sidebar"><div class="center-sidebar-top"><a href="/center" class="center-workspace-brand"><span class="center-qmark">Q<span aria-hidden="true" class="center-qstep"></span></span><strong>QADAM<small>${state.language === "kk" ? "Орталық кабинеті" : "Кабинет центра"}</small></strong></a><button type="button" class="center-menu-toggle" data-center-menu aria-controls="center-navigation" aria-expanded="${state.menuOpen}" aria-label="${state.language === "kk" ? "Мәзір" : "Меню"}">${state.menuOpen ? "×" : "☰"}</button></div><div class="center-sidebar-center${isDamuCenter ? " center-logo-panel" : ""}">${isDamuCenter ? '<img class="center-hero-logo" src="/public/centers/damu-logo.png" alt="Даму логопедиялық орталығы" width="160" height="160">' : ""}<div><strong>${escape(membership.center_name || "Qadam орталығы")}</strong><small>${admin ? t().roleAdmin : t().roleSpecialist}</small></div></div><nav class="center-nav" id="center-navigation" aria-label="${t().greeting}">${nav.map(([view,label])=>navButton(view,label)).join("")}</nav><div class="center-sidebar-foot"><span class="center-step-line" aria-hidden="true"></span><p>${state.language === "kk" ? "Әр қадам маңызды." : "Каждый шаг важен."}</p><small>QADAM TECH · 2026</small></div></aside>
    <div class="center-stage"><header class="center-header"><div class="center-header-context"><span>${admin ? t().roleAdmin : t().roleSpecialist}</span><time datetime="${centerToday()}">${centerDateLabel(new Date(), state.language)}</time></div><div class="center-header-actions"><div class="center-languages" aria-label="Тіл / Язык"><button type="button" data-language="kk" aria-pressed="${state.language === "kk"}" class="${state.language === "kk" ? "is-active" : ""}">Қазақша</button><button type="button" data-language="ru" aria-pressed="${state.language === "ru"}" class="${state.language === "ru" ? "is-active" : ""}">Русский</button></div><span class="center-account-name">${escape(membership.full_name || session.user?.email || "")}</span>${session.user?.app_metadata?.role === "superadmin" ? `<a href="/account-mode">${t().switchMode}</a>` : ""}<button type="button" data-logout>${t().logout}</button></div></header>
    <div class="center-main" id="center-content"><div class="center-page-heading"><div><span class="center-section-label">${escape(membership.center_name || "QADAM")}</span><h1>${nav.find(([key])=>key===state.view)?.[1] || t().overview}</h1><p>${state.view === "overview" ? (state.language === "kk" ? "Бүгінгі жұмысқа қажеттінің бәрі." : "Всё, что нужно для сегодняшней работы.") : state.view === "students" ? t().studentIntro : state.view === "schedule" ? t().sessionIntro : ""}</p></div><div class="center-page-actions"><button type="button" class="center-secondary-action" data-add-child>+ ${state.language === "kk" ? "Бала қосу" : "Добавить ребёнка"}</button><button type="button" class="center-primary-action" data-new-session>+ ${state.language === "kk" ? "Сабақ" : "Занятие"}</button></div></div>${state.error ? `<p class="auth-error" role="alert">${escape(state.error)}</p>` : ""}${state.notice ? `<p class="center-success" role="status">${escape(state.notice)}</p>` : ""}${state.passwordChanged ? `<p class="center-success" role="status">${t().passwordSaved}</p>` : ""}${panel}</div></div></main>`;
    restoreForms();
    refreshHomeworkOptions();
  }

  app.addEventListener("click", async (event) => {
    const target = event.target.closest("[data-center-menu],[data-open-session],[data-filter-pending],[data-add-child],[data-child-section],[data-parent-access],[data-close-child],[data-copy-credentials],[data-view],[data-language],[data-logout],[data-assess],[data-plan],[data-homework],[data-recommend],[data-records],[data-close-records],[data-record-month],[data-record-day],[data-record-add-session],[data-close-homework],[data-repeat-homework],[data-close-plan],[data-close-assessment],[data-assessment-mode],[data-remove-staff],[data-remove-student],[data-restore-student],[data-reissue-password],[data-dismiss-credentials],[data-toggle-password],[data-day],[data-week],[data-new-session],[data-session-id],[data-edit-session],[data-complete-session],[data-cancel-edit],[data-goal-id],[data-library-exercise],[data-payment-child]");
    if (!target) return;
    if (target.hasAttribute("data-center-menu")) { state.menuOpen = !state.menuOpen; paint(); app.querySelector("[data-center-menu]")?.focus(); return; }
    if (target.hasAttribute("data-filter-pending")) { clearChildPanels(); state.view = "students"; state.studentAssessment = "pending"; paint(); return; }
    if (target.hasAttribute("data-add-child")) { clearChildPanels(); state.view = "students"; state.menuOpen = false; paint(); const form = app.querySelector(".center-enroll-disclosure"); if (form) form.open = true; app.querySelector('[data-action="enroll"] [name="name"]')?.focus(); return; }
    if (target.hasAttribute("data-open-session")) { const item = state.sessions.find(item => item.id === target.dataset.openSession && state.students.some(child => child.id === item.child_id)); if (!item) return; state.view = "schedule"; state.selectedDay = new Date(`${centerDay(item.starts_at)}T12:00:00`); paint(); app.querySelector(".center-selected-day")?.scrollIntoView({ block: "start" }); return; }
    if (["data-close-child", "data-close-records", "data-close-homework", "data-close-plan", "data-close-assessment"].some(key => target.hasAttribute(key))) { clearChildPanels(); paint(); app.querySelector("[data-records]")?.focus(); return; }
    if (target.hasAttribute("data-copy-credentials")) {
      const credentials = state.newCredentials;
      if (!credentials || credentials.child_id !== state.selectedAccessChild) return;
      try {
        await navigator.clipboard.writeText(`QADAM\n${globalThis.location.origin}/login\n${t().login}: ${credentials.parent_login || (state.language === "kk" ? "баланың ЖСН-і" : "ИИН ребёнка")}\n${t().temporaryPassword}: ${credentials.temporary_password}`);
        state.notice = state.language === "kk" ? "Кіру деректері көшірілді. Ата-анаға жеке жіберіңіз." : "Данные скопированы. Передайте их родителю лично.";
      } catch { state.error = state.language === "kk" ? "Көшіру мүмкін болмады. Мәтінді қолмен көшіріңіз." : "Не удалось скопировать. Скопируйте текст вручную."; }
      paint(); return;
    }
    if (["data-child-section", "data-parent-access", "data-records", "data-homework", "data-recommend", "data-assess", "data-plan"].some(key => target.hasAttribute(key))) {
      const childId = target.dataset.childId || target.dataset.parentAccess || target.dataset.records || target.dataset.homework || target.dataset.recommend || target.dataset.assess || target.dataset.plan;
      const section = target.dataset.childSection || (target.hasAttribute("data-parent-access") ? "access" : target.hasAttribute("data-records") ? "profile" : target.hasAttribute("data-assess") ? "assessment" : target.hasAttribute("data-plan") ? "plan" : "homework");
      if (!["profile", "attendance", "plan", "assessment", "homework", "access", "billing"].includes(section) || (section === "billing" && !admin)) return;
      await openChildPanel(childId, section);
      if (target.hasAttribute("data-recommend")) {
        state.recommendationChild = childId;
        const draft = state.homeworkDrafts[childId];
        if (draft && !draft.ids.length) draft.ids = recommendHomework(latestAssessment(childId)?.skill_levels, exercises, state.homework.find(item => item.child_id === childId && (admin || item.specialist_id === session.user.id))).exerciseIds;
      }
      paint(); app.querySelector(`[data-child-section="${section}"]`)?.focus(); return;
    }
    if (target.hasAttribute("data-view")) { if (target.dataset.view === "payments" && !admin) return; state.view = target.dataset.view; state.menuOpen = false; clearChildPanels(); state.notice = ""; paint(); app.querySelector(`[data-view="${state.view}"]`)?.focus(); return; }
    if (target.hasAttribute("data-payment-child")) {
      const childId = target.dataset.paymentChild;
      const status = target.dataset.paymentStatus;
      if (!admin || !state.students.some((child) => child.id === childId) || !["paid", "unpaid", "unset"].includes(status)) return;
      target.disabled = true;
      try {
        const existing = state.paymentMarks.some((item) => item.child_id === childId && item.period_month.slice(0, 7) === state.paymentMonth);
        if (existing) await request(`center_monthly_payment_marks?center_id=eq.${encodeURIComponent(centerId)}&child_id=eq.${encodeURIComponent(childId)}&period_month=eq.${state.paymentMonth}-01`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status, marked_by: session.user.id, marked_at: new Date().toISOString() }) });
        else await write("center_monthly_payment_marks", { center_id: centerId, child_id: childId, period_month: `${state.paymentMonth}-01`, status, marked_by: session.user.id });
        state.notice = state.language === "kk" ? "Төлем мәртебесі сақталды" : "Статус оплаты сохранён";
        state.error = "";
        await load();
      } catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-record-month")) { const [year, month] = state.recordsMonth.split("-").map(Number); const next = new Date(Date.UTC(year, month - 1 + Number(target.dataset.recordMonth), 1)); state.recordsMonth = next.toISOString().slice(0, 7); state.recordsFrom = ""; state.recordsTo = ""; state.error = ""; paint(); app.querySelector("#center-records")?.scrollIntoView({ block: "start" }); return; }
    if (target.hasAttribute("data-record-add-session")) {
      const day = target.dataset.recordAddSession;
      if (!state.students.some((child) => child.id === state.selectedRecordsChild) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      state.scheduleChild = state.selectedRecordsChild; state.selectedDay = new Date(day + "T12:00:00"); state.editingSession = null; state.view = "schedule"; paint();
      app.querySelector(".center-schedule-form")?.scrollIntoView({ block: "start" }); return;
    }
    if (target.hasAttribute("data-record-day")) { const day = target.dataset.recordDay; if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return; const selected = state.recordsFrom === day && state.recordsTo === day; state.recordsFrom = selected ? "" : day; state.recordsTo = selected ? "" : day; paint(); app.querySelector(`[data-record-day="${day}"]`)?.focus(); return; }
    if (target.hasAttribute("data-library-exercise")) {
      state.selectedExercise = target.dataset.libraryExercise;
      paint();
      if (typeof matchMedia === "function" && matchMedia("(max-width:760px)").matches) {
        const preview = app.querySelector(".center-library-preview");
        preview?.focus({ preventScroll: true });
        preview?.scrollIntoView({ block: "start" });
      } else app.querySelector(`[data-library-exercise="${state.selectedExercise}"]`)?.focus();
      return;
    }
    if (target.hasAttribute("data-repeat-homework")) { const original = state.homework.find((item) => item.id === target.dataset.repeatHomework && item.child_id === state.selectedHomeworkChild && (admin || item.specialist_id === session.user.id)); if (!original) return; target.disabled = true; try { await request("rpc/assign_center_homework", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: original.child_id, p_exercise_ids: original.exercise_ids }) }); state.notice = state.language === "kk" ? "Тапсырма қайта жіберілді" : "Задание отправлено снова"; await load(); } catch (error) { state.error = error.message || t().saveFailed; paint(); } return; }
    if (target.hasAttribute("data-assessment-mode")) { state.assessmentMode = target.dataset.assessmentMode === "full" ? "full" : "quick"; paint(); return; }
    if (target.hasAttribute("data-language")) { state.language = target.dataset.language; localStorage.setItem("qadam.center.language", state.language); paint(); app.querySelector(`[data-language="${state.language}"]`)?.focus(); return; }
    if (target.hasAttribute("data-logout")) { await signOut(); location.replace("/login"); return; }
    if (target.hasAttribute("data-dismiss-credentials")) { state.newCredentials = null; paint(); return; }
    if (target.hasAttribute("data-reissue-password")) {
      const childId = target.dataset.reissuePassword;
      if (!state.students.some((child) => child.id === childId) || !confirm(t().reissueConfirm)) return;
      target.disabled = true;
      try {
        const result = await apiRequest(centerParentEndpoint, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: "reissue_password", center_id: centerId, child_id: childId }) });
        state.newCredentials = { ...result, child_id: childId, reset: true };
        state.error = "";
        await openChildPanel(childId, "access");
        paint();
        app.querySelector(".center-credentials")?.scrollIntoView({ behavior: "smooth" });
      } catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-week")) { state.selectedDay.setDate(state.selectedDay.getDate() + Number(target.dataset.week)); paint(); return; }
    if (target.hasAttribute("data-day")) { state.selectedDay = new Date(`${target.dataset.day}T12:00:00`); paint(); app.querySelector(`[data-day="${target.dataset.day}"]`)?.focus(); return; }
    if (target.hasAttribute("data-new-session")) { state.scheduleChild = state.selectedRecordsChild || state.selectedChild || state.selectedPlanChild || state.selectedHomeworkChild || null; state.editingSession = null; state.view = "schedule"; state.menuOpen = false; paint(); app.querySelector(".center-schedule-form")?.scrollIntoView({ behavior: "smooth", block: "start" }); app.querySelector('.center-schedule-form select[name="child_id"]')?.focus(); return; }
    if (target.hasAttribute("data-edit-session")) { const item = state.sessions.find((row) => row.id === target.dataset.editSession); if (!item || (!admin && item.specialist_id !== session.user.id)) return; state.editingSession = item.id; state.completingSession = null; paint(); app.querySelector(".center-schedule-form")?.scrollIntoView({ behavior: "smooth" }); return; }
    if (target.hasAttribute("data-complete-session")) { const item = state.sessions.find((row) => row.id === target.dataset.completeSession); if (!item || (!admin && item.specialist_id !== session.user.id)) return; state.completingSession = item.id; state.summaryDraft = item.session_summary || ""; state.selectedExercise = null; paint(); app.querySelector(".center-lesson-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (target.hasAttribute("data-cancel-edit")) { delete state.formDrafts[`session:${state.editingSession}`]; state.editingSession = null; paint(); return; }
    if (target.hasAttribute("data-remove-student") || target.hasAttribute("data-restore-student")) {
      const removing = target.hasAttribute("data-remove-student");
      const childId = target.dataset.removeStudent || target.dataset.restoreStudent;
      const own = state.assignments.find((item) => item.child_id === childId && item.specialist_id === session.user.id);
      if (!own || (removing && (state.groupStudents.some((item) => item.child_id === childId) || !confirm(t().removeStudentConfirm)))) return;
      try { await request(`center_specialist_students?center_id=eq.${centerId}&child_id=eq.${childId}&specialist_id=eq.${session.user.id}`, { method: "PATCH", body: JSON.stringify({ active: !removing }) }); state.notice = removing ? t().studentRemoved : t().studentRestored; await load(); }
      catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-session-id")) {
      const item = state.sessions.find((row) => row.id === target.dataset.sessionId);
      const status = target.dataset.sessionStatus;
      if (!item || !state.students.some((child) => child.id === item.child_id) || !["present", "absent", "cancelled"].includes(status) || (!admin && item.specialist_id !== session.user.id)) return;
      if (status === "cancelled" && !confirm(state.language === "kk" ? "Осы сабақты болдырмайсыз ба? Белгіні кейін өзгертуге болады." : "Отменить это занятие? Отметку можно будет изменить.")) return;
      target.closest(".center-attendance")?.querySelectorAll("button").forEach((button) => { button.disabled = true; });
      try { const updated = await request(`center_sessions?id=eq.${item.id}&center_id=eq.${centerId}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status }) }); if (!Array.isArray(updated) || updated.length !== 1 || updated[0].id !== item.id || updated[0].status !== status) throw new Error(t().sessionSaveFailed); state.error = ""; state.notice = t().attendanceSaved; await load(); }
      catch (error) { state.error = error.message || t().sessionSaveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-goal-id")) {
      const goal = state.goals.find((row) => row.id === target.dataset.goalId);
      const status = target.dataset.goalStatus;
      if (!goal || !["active", "achieved", "paused"].includes(status) || (!admin && goal.created_by !== session.user.id)) return;
      target.closest(".center-goal-actions")?.querySelectorAll("button").forEach((button) => { button.disabled = true; });
      try { await request(`center_skill_goals?id=eq.${goal.id}&center_id=eq.${centerId}`, { method: "PATCH", body: JSON.stringify({ status }) }); state.error = ""; state.notice = t().goalUpdated; await load(); }
      catch (error) { state.error = error.message || t().saveFailed; paint(); }
      return;
    }
    if (target.hasAttribute("data-toggle-password")) { const visible = target.getAttribute("aria-pressed") === "true"; target.closest("form").querySelectorAll('input[name="password"],input[name="confirmation"]').forEach((input) => { input.type = visible ? "password" : "text"; }); target.setAttribute("aria-pressed", String(!visible)); target.textContent = visible ? t().showPasswords : t().hidePasswords; return; }
    if (target.hasAttribute("data-remove-staff") && admin && confirm(t().removeConfirm)) { try { await request("rpc/center_remove_staff", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_user_id: target.dataset.removeStaff }) }); await load(); } catch (error) { state.error = error.message; paint(); } }
  });
  app.addEventListener("change", async (event) => {
    rememberForm(event.target.closest?.("form"));
    if (["student_assessment", "student_group", "student_sort"].includes(event.target.name)) { state[{ student_assessment: "studentAssessment", student_group: "studentGroup", student_sort: "studentSort" }[event.target.name]] = event.target.value; const name = event.target.name; paint(); app.querySelector(`[name="${name}"]`)?.focus(); return; }
    if (event.target.name === "library_category") { state.libraryCategory = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_level") { state.libraryLevel = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_age") { state.libraryAge = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_specialty") { state.librarySpecialty = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "library_difficulty") { state.libraryDifficulty = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "exercise_category") { state.exerciseCategory = event.target.value; state.selectedExercise = null; paint(); return; }
    if (event.target.name === "exercise_id" && event.target.type === "checkbox") {
      const draft = state.homeworkDrafts[state.selectedHomeworkChild];
      if (!draft) return;
      draft.ids = event.target.checked ? [...new Set([...draft.ids, event.target.value])] : draft.ids.filter((id) => id !== event.target.value);
      refreshHomeworkOptions();
      return;
    }
    if (event.target.name === "exercise_id") { state.selectedExercise = event.target.value; paint(); return; }
    if (event.target.name === "tuition_filter") { state.paymentFilter = event.target.value; paint(); return; }
    if (event.target.name === "payment_month" && admin && /^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) { state.paymentMonth = event.target.value; try { state.paymentMarks = await request(`center_monthly_payment_marks?select=center_id,child_id,period_month,status,marked_at&center_id=eq.${encodeURIComponent(centerId)}&period_month=eq.${state.paymentMonth}-01&limit=1000`); state.error = ""; paint(); } catch (error) { state.error = error.message || t().saveFailed; paint(); } return; }
    if (event.target.name === "records_period" || (event.target.name === "effective_on" && event.target.closest("[data-action=change-enrollment]"))) {
      const note = app.querySelector('[data-action="change-enrollment"] [name="note"]')?.value || "";
      const cancelFuture = app.querySelector('[data-action="change-enrollment"] [name="cancel_future"]')?.checked || false;
      if (event.target.name === "records_period") state.selectedTuitionPeriod = event.target.value;
      else state.selectedPauseDate = event.target.value;
      paint();
      const nextNote = app.querySelector('[data-action="change-enrollment"] [name="note"]');
      if (nextNote) nextNote.value = note;
      const nextCancel = app.querySelector('[data-action="change-enrollment"] [name="cancel_future"]');
      if (nextCancel) nextCancel.checked = cancelFuture;
      return;
    }
    if (event.target.name !== "diagnosis") return;
    const details = event.target.form.querySelector("[data-diagnosis-details]");
    const other = event.target.value === OTHER_DIAGNOSIS;
    details.hidden = !other;
    details.querySelector("input").required = other;
    if (!other) details.querySelector("input").value = "";
  });
  app.addEventListener("input", (event) => { rememberForm(event.target.closest?.("form")); if (event.target.name === "homework_search") { const draft = state.homeworkDrafts[state.selectedHomeworkChild]; if (draft) draft.query = event.target.value; refreshHomeworkOptions(); return; } if (event.target.name === "student_search") { const start = event.target.selectionStart; state.studentQuery = event.target.value; paint(); const input = app.querySelector('[name="student_search"]'); input?.focus(); input?.setSelectionRange?.(start, start); return; } const draft = state.homeworkDrafts[state.selectedHomeworkChild]; if (draft && event.target.name === "homework_due") draft.due = event.target.value; if (draft && event.target.name === "homework_note") draft.note = event.target.value; if (event.target.name === "session_summary") state.summaryDraft = event.target.value; if (event.target.name === "library_search") { const term = event.target.value.trim().toLowerCase(); app.querySelectorAll("[data-library-search]").forEach((item) => { item.hidden = !item.dataset.librarySearch.includes(term); }); } });
  app.addEventListener("keydown", event => { if (event.key === "Escape" && state.menuOpen) { state.menuOpen = false; paint(); app.querySelector("[data-center-menu]")?.focus(); } });

  app.addEventListener("submit", async (event) => {
    const form = event.target.closest("form[data-action]");
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const data = new FormData(form);
    const draftKey = formDraftKey(form);
    button.disabled = true;
    try {
      switch (form.dataset.action) {
        case "filter-record-attendance": {
          state.recordsFrom = String(data.get("from") || ""); state.recordsTo = String(data.get("to") || "");
          if (state.recordsFrom && state.recordsTo && state.recordsFrom > state.recordsTo) throw new Error(state.language === "kk" ? "Күндерді тексеріңіз" : "Проверьте диапазон дат");
          paint(); return;
        }
        case "save-child-record": {
          const childId = String(data.get("child_id") || "");
          if (!state.students.some((child) => child.id === childId) || childId !== state.selectedRecordsChild) throw new Error(t().noPermission);
          const guardianPhone = data.get("guardian_phone") ? normalizePhone(data.get("guardian_phone")) : null;
          if ((data.get("guardian_phone") && !guardianPhone) || Boolean(data.get("guardian_name")) !== Boolean(guardianPhone)) throw new Error(state.language === "kk" ? "Ата-ананың аты-жөні мен телефонын тексеріңіз" : "Укажите ФИО и корректный телефон родителя");
          await apiRequest(centerParentEndpoint, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: "update_profile", center_id: centerId, child_id: childId, birth_date: data.get("birth_date") || null, guardian_name: data.get("guardian_name") || null, guardian_phone: guardianPhone }) });
          state.notice = state.language === "kk" ? "Бала мәліметі сақталды" : "Данные ребёнка сохранены"; break;
        }
        case "add-center-charge": {
          if (!admin || state.selectedRecordsChild !== data.get("child_id")) throw new Error(t().noPermission);
          const amount = Number(data.get("amount_kzt"));
          if (!Number.isSafeInteger(amount) || amount <= 0 || data.get("period_start") > data.get("period_end")) throw new Error(t().saveFailed);
          await write("center_tuition_charges", { center_id: centerId, child_id: state.selectedRecordsChild, period_start: data.get("period_start"), period_end: data.get("period_end"), description: String(data.get("description") || "").trim(), amount_kzt: amount, created_by: session.user.id });
          state.notice = state.language === "kk" ? "Төлем есебі қосылды" : "Начисление добавлено"; break;
        }
        case "add-center-payment": {
          if (!admin || state.selectedRecordsChild !== data.get("child_id")) throw new Error(t().noPermission);
          const chargeId = String(data.get("charge_id") || "");
          const kind = String(data.get("kind") || "");
          const amount = Number(data.get("amount_kzt"));
          if (!state.charges.some((charge) => charge.id === chargeId && charge.child_id === state.selectedRecordsChild) || !["payment", "correction", "refund"].includes(kind) || !Number.isSafeInteger(amount) || !amount || (kind === "payment" && amount < 0)) throw new Error(t().saveFailed);
          await write("center_tuition_events", { center_id: centerId, child_id: state.selectedRecordsChild, charge_id: chargeId, kind, amount_kzt: kind === "refund" ? -Math.abs(amount) : amount, occurred_on: data.get("occurred_on"), method: String(data.get("method") || "").trim() || null, internal_note: String(data.get("internal_note") || "").trim() || null, created_by: session.user.id });
          state.notice = state.language === "kk" ? "Төлем жазбасы сақталды" : "Запись об оплате сохранена"; break;
        }
        case "change-enrollment": {
          if (!admin || state.selectedRecordsChild !== data.get("child_id")) throw new Error(t().noPermission);
          const action = String(data.get("action") || "");
          const cancelFuture = data.get("cancel_future") === "yes";
          if (!["pause", "resume"].includes(action) || (cancelFuture && action !== "pause")) throw new Error(t().saveFailed);
          if (cancelFuture && !confirm(state.language === "kk" ? "Тек осы баланың алдағы жоспарланған сабақтарын болдырмайсыз ба? Бұл бөлек расталады." : "Отменить будущие запланированные занятия только этого ребёнка? Подтвердите отдельно.")) { button.disabled = false; return; }
          await request("rpc/center_set_enrollment_state", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: state.selectedRecordsChild, p_action: action, p_effective_on: data.get("effective_on"), p_cancel_future: cancelFuture, p_note: String(data.get("note") || "").trim() }) });
          state.notice = state.language === "kk" ? "Оқу мәртебесі сақталды" : "Статус обучения сохранён"; break;
        }
        case "assign-homework": { const childId = String(data.get("child_id") || ""); const ids = data.getAll("exercise_id").map(String); if (!state.students.some((child) => child.id === childId) || childId !== state.selectedHomeworkChild || ids.length < 1 || ids.length > 6 || new Set(ids).size !== ids.length || ids.some((id) => !getExerciseById(id)?.isActive)) throw new Error(state.language === "kk" ? "1–6 жаттығу таңдаңыз" : "Выберите 1–6 упражнений"); await request("rpc/assign_center_homework_details", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_child_id: childId, p_exercise_ids: ids, p_due_on: data.get("homework_due") || null, p_instructions: String(data.get("homework_note") || "").trim() }) }); delete state.homeworkDrafts[childId]; state.notice = state.language === "kk" ? "Тапсырма ата-ана кабинетіне жіберілді" : "Задание отправлено в кабинет родителя"; break; }
        case "record-exercise": {
          const item = state.sessions.find((row) => row.id === data.get("session_id") && row.id === state.completingSession);
          const exercise = getExerciseById(String(data.get("exercise_id") || ""));
          const outcome = String(data.get("outcome") || "");
          if (!item || !state.students.some((child) => child.id === item.child_id) || (!admin && item.specialist_id !== session.user.id) || ["absent", "cancelled"].includes(item.status) || !exercise?.isActive || !["independent", "assisted", "unable", "refused"].includes(outcome)) throw new Error(t().saveFailed);
          const prior = state.sessionExercises.some((entry) => entry.session_id === item.id && entry.exercise_id === exercise.id);
          if (prior) await request(`center_session_exercises?session_id=eq.${item.id}&exercise_id=eq.${exercise.id}`, { method: "PATCH", body: JSON.stringify({ outcome, recorded_at: new Date().toISOString() }) });
          else await write("center_session_exercises", { session_id: item.id, exercise_id: exercise.id, outcome, recorded_by: session.user.id });
          state.notice = t().exerciseSaved;
          break;
        }
        case "change-password": { const password = String(data.get("password") || ""); if (password.length < 12 || password !== data.get("confirmation")) throw new Error(t().passwordMismatch); await apiRequest("/auth/v1/user", { method: "PUT", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ password }) }); state.passwordChanged = true; break; }
        case "enroll": { const child = Object.fromEntries(["birth_date", "diagnosis", "diagnosis_details", "home_language", "meaningful_words"].map((key) => [key, data.get(key)])); child.name = [data.get("surname"), data.get("name")].map((part) => String(part || "").trim()).filter(Boolean).join(" "); const guardianPhone = normalizePhone(data.get("guardian_phone")); if (!guardianPhone) throw new Error(state.language === "kk" ? "Телефон нөмірін тексеріңіз" : "Проверьте номер телефона"); state.newCredentials = await apiRequest(centerParentEndpoint, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action: "enroll", center_id: centerId, group_id: data.get("group_id"), iin: data.get("iin"), guardian_name: data.get("guardian_name"), guardian_phone: guardianPhone, child }) }); state.view = "students"; clearChildPanels(); state.selectedAccessChild = state.newCredentials.child_id; break; }
        case "save-session": {
          const existing = state.sessions.find((item) => item.id === state.editingSession && item.id === data.get("session_id"));
          const childId = existing?.child_id || String(data.get("child_id") || "");
          const startsAt = centerSessionInstant(String(data.get("starts_at") || ""));
          const duration = Number(data.get("duration_minutes"));
          const topic = String(data.get("topic") || "").trim();
          if (!state.students.some((child) => child.id === childId) || !Number.isFinite(startsAt.getTime()) || ![30, 45, 60, 90].includes(duration) || topic.length < 2 || topic.length > 120 || (data.get("session_id") && !existing) || (existing && !admin && existing.specialist_id !== session.user.id)) throw new Error(t().sessionDateInvalid);
          const changes = { starts_at: startsAt.toISOString(), duration_minutes: duration, topic };
          if (existing) await request(`center_sessions?id=eq.${existing.id}&center_id=eq.${centerId}`, { method: "PATCH", body: JSON.stringify(changes) });
          else await write("center_sessions", { center_id: centerId, child_id: childId, specialist_id: session.user.id, ...changes });
          state.selectedDay = new Date(`${centerDay(startsAt)}T12:00:00`); state.editingSession = null; state.scheduleChild = null; state.notice = existing ? t().sessionUpdated : t().sessionSaved; break;
        }
        case "complete-session": {
          const item = state.sessions.find((row) => row.id === data.get("session_id") && row.id === state.completingSession);
          const summary = String(data.get("session_summary") || "").trim();
          if (!item || (!admin && item.specialist_id !== session.user.id) || summary.length < 3 || summary.length > 500) throw new Error(t().saveFailed);
          await request(`center_sessions?id=eq.${item.id}&center_id=eq.${centerId}`, { method: "PATCH", body: JSON.stringify({ status: "present", session_summary: summary, completed_at: new Date().toISOString() }) });
          state.completingSession = null; state.summaryDraft = ""; state.notice = t().sessionCompleted; break;
        }
        case "add-goal": { const skillKey = String(data.get("skill_key") || ""); const summary = String(data.get("summary") || "").trim(); const targetLevel = Number(data.get("target_level")); const targetDate = String(data.get("target_date") || ""); if (!state.students.some((child) => child.id === state.selectedPlanChild) || !exerciseCategoryOrder.includes(skillKey) || summary.length < 5 || summary.length > 180 || ![1, 2, 3].includes(targetLevel) || (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate))) throw new Error(t().saveFailed); await write("center_skill_goals", { center_id: centerId, child_id: state.selectedPlanChild, created_by: session.user.id, skill_key: skillKey, summary, target_level: targetLevel, target_date: targetDate || null }); state.notice = t().goalSaved; break; }
        case "add-note": { const content = String(data.get("content") || "").trim(); const audience = String(data.get("audience") || ""); if (!state.students.some((child) => child.id === state.selectedPlanChild) || content.length < 3 || content.length > 500 || !["team", "family"].includes(audience)) throw new Error(t().saveFailed); await write("center_child_notes", { center_id: centerId, child_id: state.selectedPlanChild, author_id: session.user.id, audience, content }); state.notice = t().noteSaved; break; }
        case "create-group": if (!admin) throw new Error(t().noPermission); await write("center_groups", { center_id: centerId, name: String(data.get("name") || "").trim() }); break;
        case "set-staff": if (!admin) throw new Error(t().noPermission); await request("rpc/center_set_staff", { method: "POST", body: JSON.stringify({ p_center_id: centerId, p_email: data.get("email"), p_role: data.get("role"), p_full_name: data.get("full_name"), p_specialty: data.get("specialty") }) }); break;
        case "assign-specialist": if (!admin) throw new Error(t().noPermission); await write("center_group_specialists", { center_id: centerId, group_id: data.get("group_id"), user_id: data.get("user_id") }); break;
        case "assign-student": if (!admin) throw new Error(t().noPermission); await write("center_group_students", { center_id: centerId, group_id: data.get("group_id"), child_id: data.get("child_id") }); break;
        case "save-assessment": { if (!state.selectedChild) throw new Error(t().noChild); const required = state.assessmentMode === "quick" ? new Set(exerciseCategoryOrder.map((category) => assessmentQuestions.find((question) => question.category === category)?.id)) : new Set(assessmentQuestions.map((question) => question.id)); const answers = Object.fromEntries(assessmentQuestions.map((question) => { const value = data.get(question.id); if (required.has(question.id) && value === null) throw new Error(t().answerAll); if (value !== null && value !== "unknown" && !["0", "1", "2"].includes(value)) throw new Error(t().saveFailed); return [question.id, value === null || value === "unknown" ? null : Number(value)]; })); await write("specialist_assessments", { center_id: centerId, child_id: state.selectedChild, specialist_id: session.user.id, specialist_name: membership.full_name, assessment_type: state.assessments.some((item) => item.child_id === state.selectedChild) ? "reassessment" : "initial", answers, skill_levels: assessedSkillLevels(answers, assessmentQuestions) }); state.selectedPlanChild = state.selectedChild; state.selectedChild = null; break; }
        default: return;
      }
      state.error = "";
      if (draftKey) delete state.formDrafts[draftKey];
      await load();
    } catch (error) { state.error = error.message || t().saveFailed; paint(); }
    finally { button.disabled = false; }
  });
  try {
    const rows = await request("rpc/active_exercises", { method: "POST", body: "{}" });
    replaceExercises(rows.map((row) => row.content).filter(Boolean));
  } catch (error) {
    console.warn("Qadam specialist catalogue:", error.message);
    replaceExercises([]);
  }
  try { await load(); }
  catch (error) {
    console.warn("Qadam center load:", error.message);
    const kk = state.language === "kk";
    app.innerHTML = `<main class="center-page"><section class="center-card" role="alert"><h1>${kk ? "Кабинет жүктелмеді" : "Кабинет не загрузился"}</h1><p>${kk ? "Байланысты тексеріп, қайта көріңіз. Деректеріңіз сақталған." : "Проверьте соединение и повторите попытку. Ваши данные сохранены."}</p><a href="/center">${kk ? "Қайталау" : "Повторить"}</a></section></main>`;
  }
}
