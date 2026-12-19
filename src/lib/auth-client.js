export const SUPABASE_URL = "https://iismpbsapzmacxqraecx.supabase.co";
export const SUPABASE_KEY = "sb_publishable_hFMdiuuIp051vWhUE7IQKg_DczXIfmV";

export const SESSION_KEY = "qadam.auth.session.v1";
export const STATE_KEY = "qadam.mvp.state.v1";
export const ACCESS_KEY = "qadam.account.access.v1";

export function readJson(key, fallback = null) {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
}

export function readSession() { return readJson(SESSION_KEY); }
function writeSession(session) {
  if (readSession()?.user?.id !== session?.user?.id) {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem("qadam.state.owner.v1");
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}
export function clearSession() { localStorage.removeItem(SESSION_KEY); }

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || "Запрос не выполнен");
  return payload;
}

async function refreshSession(session) {
  if (!session?.refresh_token) return null;
  try {
    const refreshed = await apiRequest("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: session.refresh_token }) });
    writeSession(refreshed);
    return refreshed;
  } catch { clearSession(); return null; }
}

export async function getSession() {
  const session = readSession();
  if (!session?.access_token) return null;
  if (Number(session.expires_at || 0) * 1000 > Date.now() + 60_000) return session;
  return refreshSession(session);
}

export function accountRole(session) { return session?.user?.app_metadata?.role || "parent"; }
export function isSuperadmin(session) { return accountRole(session) === "superadmin"; }
export function isAdmin(session) { return ["admin", "superadmin"].includes(accountRole(session)); }

export async function signIn(email, password) {
  const session = /^[0-9]{12}$/.test(email)
    ? await apiRequest("/functions/v1/qadam-center-parent", { method: "POST", body: JSON.stringify({ action: "login", iin: email, password }) })
    : await apiRequest("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
  writeSession(session);
  return session;
}

export async function signUp(email, password) {
  const redirectTo = encodeURIComponent(`${location.origin}/login?confirmed=1`);
  const result = await apiRequest(`/auth/v1/signup?redirect_to=${redirectTo}`, { method: "POST", body: JSON.stringify({ email, password }) });
  if (result.access_token) writeSession(result);
  return result;
}

export async function requestPasswordReset(email) {
  const redirectTo = encodeURIComponent(`${location.origin}/reset-password`);
  return apiRequest(`/auth/v1/recover?redirect_to=${redirectTo}`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function recoveryAccessToken() {
  const params = new URLSearchParams(location.hash.replace(/^#/, ""));
  return params.get("type") === "recovery" ? params.get("access_token") : null;
}

export async function updatePassword(accessToken, password) {
  return apiRequest("/auth/v1/user", {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ password }),
  });
}

export async function dataRequest(path, session, options = {}) {
  return apiRequest(`/rest/v1/${path}`, { ...options, headers: { Authorization: `Bearer ${session.access_token}`, ...(options.headers || {}) } });
}

export async function rpc(name, session, args = {}) { return dataRequest(`rpc/${name}`, session, { method: "POST", body: JSON.stringify(args) }); }

export async function functionRequest(name, session, body = {}) {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Операция не выполнена");
  return payload;
}
