import { readCenterRows } from "../lib/center-workspace.js";

// Gather a complete snapshot before replacing the currently displayed records.
export async function loadCenterData({ centerId, userId, admin, paymentMonth, request }) {
  const rows = (path) => readCenterRows(path, request);
  const query = `center_id=eq.${encodeURIComponent(centerId)}`;
  const [groups, staff, students, assignments, groupStudents, groupSpecialists, assessments, sessions, sessionExercises, goals, notes, homework, guardians, paymentMarks, charges, paymentEvents, enrollmentEvents] = await Promise.all([
    rows(`center_groups?select=id,name,center_id&${query}&order=created_at.asc`),
    rows(`center_staff?select=user_id,role,full_name,specialty&${query}&order=created_at.asc`),
    rows(`center_students?select=child_id,active&${query}&active=eq.true`),
    rows(`center_specialist_students?select=child_id,specialist_id,child_name,active&${query}${admin ? "" : `&specialist_id=eq.${userId}`}`),
    rows(`center_group_students?select=group_id,child_id&${query}`),
    rows(`center_group_specialists?select=group_id,user_id&${query}`),
    rows(`specialist_assessments?select=child_id,completed_at,skill_levels,specialist_name&${query}&order=completed_at.desc`),
    rows(`center_sessions?select=id,child_id,specialist_id,starts_at,duration_minutes,topic,status,session_summary,completed_at&${query}&order=starts_at.asc`),
    rows(`center_session_exercises?select=session_id,exercise_id,outcome,recorded_at&order=recorded_at.asc`),
    rows(`center_skill_goals?select=id,child_id,created_by,skill_key,summary,target_level,target_date,status,created_at&${query}&order=created_at.desc`),
    rows(`center_child_notes?select=id,child_id,audience,content,created_at&${query}&order=created_at.desc`),
    rows(`center_homework?select=id,child_id,specialist_id,exercise_ids,responses,assigned_at,due_on,instructions&${query}&order=assigned_at.desc`),
    rows(`center_guardians?select=center_id,child_id,full_name,phone_e164&${query}`),
    rows(`center_monthly_payment_marks?select=center_id,child_id,period_month,status,marked_at&${query}&period_month=eq.${paymentMonth}-01`),
    admin ? rows(`center_tuition_charges?select=id,child_id,period_start,period_end,description,amount_kzt,created_at&${query}&order=period_end.desc`) : [],
    admin ? rows(`center_tuition_events?select=id,child_id,charge_id,kind,amount_kzt,occurred_on,method,internal_note,created_at&${query}&order=created_at.desc`) : [],
    admin ? rows(`center_enrollment_events?select=id,child_id,action,effective_on,internal_note,created_at&${query}&order=created_at.desc`) : [],
  ]);
  const childIds = students.map(item => item.child_id);
  const batches = [];
  for (let i = 0; i < childIds.length; i += 100) {
    const ids = childIds.slice(i, i + 100).join(",");
    batches.push(rows(`children?select=id,name,age,birth_date,diagnosis,diagnosis_details&id=in.(${ids})`));
  }
  const children = (await Promise.all(batches)).flat();
  const tuition = await Promise.all(children.map(async child => {
    const overview = await request("rpc/center_tuition_overview", {
      method: "POST",
      body: JSON.stringify({ p_center_id: centerId, p_child_id: child.id }),
    });
    return [child.id, overview];
  }));
  return {
    students: children, tuition: Object.fromEntries(tuition),
    groups, staff, assignments, groupStudents, groupSpecialists, assessments,
    sessions, sessionExercises, goals, notes, homework, guardians, paymentMarks,
    charges, paymentEvents, enrollmentEvents,
  };
}
