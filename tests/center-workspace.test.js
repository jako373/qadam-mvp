import assert from 'node:assert/strict';
import { test } from 'node:test';
import { centerDay, centerDateLabel, centerDateTimeInput, centerSessionInstant, centerDaySummary, centerActivity, filterCenterStudents, readCenterRows } from '../src/lib/center-workspace.js';

test('center day uses Qyzylorda and rejects malformed dates', () => {
  assert.equal(centerDay('2026-12-08T20:30:00Z'), '2026-12-09');
  assert.equal(centerDay('not-a-date'), '');
  assert.equal(centerDay(null), '');
});
test('daily work distinguishes upcoming, missed marks and children needing assessment', () => {
  const result = centerDaySummary({ now: '2026-12-09T08:00:00Z', students: [{ id: 'a' }, { id: 'b' }], assessments: [{ child_id: 'a' }], sessions: [
    { id: 'future', child_id: 'a', status: 'planned', starts_at: '2026-12-09T09:00:00Z' },
    { id: 'past', child_id: 'b', status: 'planned', starts_at: '2026-12-08T08:00:00Z' },
    { id: 'done', child_id: 'a', status: 'present', starts_at: '2026-12-09T06:00:00Z' },
    { id: 'tomorrow', child_id: 'a', status: 'planned', starts_at: '2026-12-10T09:00:00Z' },
    { id: 'foreign', child_id: 'other', status: 'planned', starts_at: '2026-12-09T09:00:00Z' },
  ] });
  assert.equal(result.day, '2026-12-09');
  assert.deepEqual(result.upcoming.map(x => x.id), ['future']);
  assert.deepEqual(result.unmarked.map(x => x.id), ['past']);
  assert.deepEqual(result.needsAssessment.map(x => x.id), ['b']);
  assert.equal(result.today.length, 2);
});
test('lesson input uses center wall time rather than the device timezone', () => {
  assert.equal(centerDateTimeInput('2026-12-08T20:30:00Z'), '2026-12-09T01:30');
  assert.equal(centerSessionInstant('2026-12-09T14:00').toISOString(), '2026-12-09T09:00:00.000Z');
  assert.equal(Number.isNaN(centerSessionInstant('2026-02-30T14:00').getTime()), true);
});
test('directory search and filters preserve source and handle long Kazakh names', () => {
  const students = [{ id: 'a', name: 'Әли Нұрланұлы', age: 7 }, { id: 'b', name: 'Айғаным Қозбақарова', age: 4 }];
  const result = filterCenterStudents(students, { query: 'айғаным', assessment: 'pending', groupId: 'g', groupStudents: [{ group_id: 'g', child_id: 'b' }], assessments: [{ child_id: 'a' }], sort: 'name' });
  assert.deepEqual(result.map(x => x.id), ['b']);
  assert.deepEqual(filterCenterStudents(students, { sort: 'age' }).map(x => x.id), ['b', 'a']);
  assert.equal(students[0].id, 'a');
});
test('recent activity uses dated authorized assessments and homework responses only', () => {
  const result = centerActivity({ students: [{ id: 'a' }], assessments: [{ child_id: 'a', completed_at: '2026-12-08T10:00:00Z' }], homework: [{ child_id: 'a', assigned_at: '2026-12-08T11:00:00Z', responses: { x: { at: '2026-12-09T10:00:00Z', result: 'done' }, y: 'done' } }, { child_id: 'foreign', assigned_at: '2026-12-09T11:00:00Z' }] });
  assert.deepEqual(result.map(item => item.kind), ['response', 'homework', 'assessment']);
});
test('center rows paginate beyond a response limit without dropping center filters', async () => {
  const paths = [];
  const result = await readCenterRows('center_students?select=child_id&center_id=eq.mine&active=eq.true', async path => {
    paths.push(path); const q = new URLSearchParams(path.split('?')[1]); const offset = Number(q.get('offset'));
    assert.equal(q.get('center_id'), 'eq.mine'); assert.equal(q.get('active'), 'eq.true');
    return Array.from({ length: offset === 0 ? 500 : offset === 500 ? 3 : 0 }, (_, index) => ({ child_id: offset + index }));
  });
  assert.equal(result.length, 503); assert.equal(paths.length, 3);
});
test('short API pages do not truncate authorized center totals', async () => {
  const all = Array.from({ length: 5 }, (_, id) => ({ id }));
  const result = await readCenterRows('children?select=id', async path => { const offset = Number(new URLSearchParams(path.split('?')[1]).get('offset')); return all.slice(offset, offset + 2); });
  assert.deepEqual(result, all);
});
test('center header date stays localized without a browser Kazakh locale pack', () => {
  assert.equal(centerDateLabel('2026-12-08T20:30:00Z', 'kk'), '9 желтоқсан 2026 · Сәрсенбі');
  assert.equal(centerDateLabel('2026-12-08T20:30:00Z', 'ru'), '9 декабря 2026 · среда');
  assert.equal(centerDateLabel('invalid', 'kk'), '');
});
