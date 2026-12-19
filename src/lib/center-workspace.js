const dayFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Qyzylorda', year: 'numeric', month: '2-digit', day: '2-digit' });
export function centerDay(value) {
  if (value === null || value === undefined || value === '') return '';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dayFormatter.format(date) : '';
}
export function centerToday() {
  return centerDay(new Date());
}

const clocks = {
  ru: new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Qyzylorda", hour: "2-digit", minute: "2-digit" }),
  kk: new Intl.DateTimeFormat("kk-KZ", { timeZone: "Asia/Qyzylorda", hour: "2-digit", minute: "2-digit" }),
};

export function centerClock(value, language) {
  return clocks[language === "kk" ? "kk" : "ru"].format(new Date(value));
}

export function centerDateTimeInput(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Qyzylorda', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date).map(item => [item.type, item.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
export function centerDateLabel(value, language = 'ru') {
  const day = centerDay(value);
  if (!day) return '';
  const [year, month, date] = day.split('-').map(Number);
  const months = language === 'kk' ? ['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'] : ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  const weekdays = language === 'kk' ? ['Жексенбі','Дүйсенбі','Сейсенбі','Сәрсенбі','Бейсенбі','Жұма','Сенбі'] : ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
  return `${date} ${months[month - 1]} ${year} · ${weekdays[new Date(`${day}T12:00:00Z`).getUTCDay()]}`;
}
export function centerSessionInstant(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return new Date(NaN);
  const utc = Date.parse(`${value}Z`);
  const offset = Date.parse(`${centerDateTimeInput(utc)}Z`) - utc;
  const result = new Date(utc - offset);
  return centerDateTimeInput(result) === value ? result : new Date(NaN);
}
export function centerDaySummary({ sessions = [], students = [], assessments = [], now = new Date() }) {
  const day = centerDay(now);
  const ids = new Set(students.map(child => child.id));
  const assessed = new Set(assessments.map(item => item.child_id));
  const available = sessions.filter(item => ids.has(item.child_id) && centerDay(item.starts_at)).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  const today = available.filter(item => centerDay(item.starts_at) === day);
  return { day, today, upcoming: today.filter(item => item.status === 'planned' && new Date(item.starts_at) >= new Date(now)), unmarked: available.filter(item => item.status === 'planned' && new Date(item.starts_at) < new Date(now)), needsAssessment: students.filter(child => !assessed.has(child.id)) };
}
export function filterCenterStudents(students, { query = '', assessment = '', groupId = '', groupStudents = [], assessments = [], sort = 'name', language = 'ru' } = {}) {
  const term = query.normalize('NFKC').trim().toLocaleLowerCase();
  const assessed = new Set(assessments.map(item => item.child_id));
  const group = new Set(groupStudents.filter(item => item.group_id === groupId).map(item => item.child_id));
  const compare = new Intl.Collator(language === 'kk' ? 'kk' : 'ru', { sensitivity: 'base', numeric: true }).compare;
  return students.filter(child => (!term || String(child.name || '').normalize('NFKC').toLocaleLowerCase().includes(term)) && (!groupId || group.has(child.id)) && (!assessment || assessed.has(child.id) === (assessment === 'assessed'))).sort((a, b) => (sort === 'age' ? Number(a.age) - Number(b.age) : 0) || compare(a.name || '', b.name || '') || compare(a.id, b.id));
}
export function centerActivity({ students = [], assessments = [], homework = [] }) {
  const ids = new Set(students.map(child => child.id));
  return [...assessments.map(item => ({ child_id: item.child_id, at: item.completed_at, kind: 'assessment', by: item.specialist_name })), ...homework.flatMap(item => [{ child_id: item.child_id, at: item.assigned_at, kind: 'homework' }, ...Object.values(item.responses || {}).map(response => ({ child_id: item.child_id, at: response?.at, kind: 'response' }))])].filter(item => ids.has(item.child_id) && item.at && centerDay(item.at)).sort((a, b) => new Date(b.at) - new Date(a.at));
}
export async function readCenterRows(path, request) {
  const [table, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const keys = { center_students: 'child_id', center_staff: 'user_id', center_specialist_students: 'child_id,specialist_id', center_group_students: 'group_id,child_id', center_group_specialists: 'group_id,user_id', center_guardians: 'child_id', center_monthly_payment_marks: 'child_id,period_month', center_session_exercises: 'session_id,exercise_id' };
  const order = params.get('order');
  params.set('order', [...new Set([...(order || '').split(',').filter(Boolean), ...(keys[table] || 'id').split(',')])].join(','));
  params.set('limit', '500');
  const result = [];
  for (let offset = 0; ; ) {
    params.set('offset', String(offset));
    const rows = await request(`${table}?${params}`);
    if (!Array.isArray(rows)) throw new Error('Не удалось загрузить список / Тізімді жүктеу мүмкін болмады');
    result.push(...rows);
    if (rows.length === 0) return result;
    offset += rows.length;
  }
}
