const SUPABASE_URL = (import.meta.env["VITE_SUPABASE_URL"] || "https://ukoramtmgkkdfkzqevib.supabase.co") as string;
const SUPABASE_KEY = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_ANON_KEY"] || "sb_publishable_WuDZOuSVG87A8RYGQ0u8fw_GZv5A0GA") as string;
const SESSION_KEY = "conta-clara-auth-session";

export type AuthSession = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: { id: string; email?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> };
};

export type DatabaseTransaction = {
  id: string;
  descricao: string;
  valor: number;
  tipo: "entrada" | "saida";
  categoria: string | null;
  data: string;
  user_id: string;
};

function config() {
  return { url: SUPABASE_URL.replace(/\/$/, ""), key: SUPABASE_KEY };
}

function saveSession(session: AuthSession | null) {
  if (typeof window === "undefined") return;
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

function readSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) as AuthSession : null;
  } catch {
    return null;
  }
}

async function authRequest(path: string, body: unknown) {
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || "Não foi possível autenticar. Confira seus dados e tente novamente.");
  return payload;
}

export async function signUp(email: string, password: string) {
  const { url } = config();
  const query = new URLSearchParams({ redirect_to: window.location.origin });
  const { key } = config();
  const response = await fetch(`${url}/auth/v1/signup?${query.toString()}`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || "Não foi possível criar a conta.");
  if (payload.access_token && payload.refresh_token) {
    const session = { ...payload, expires_at: Math.floor(Date.now() / 1000) + (payload.expires_in || 3600) } as AuthSession;
    saveSession(session);
    return session;
  }
  return null;
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const payload = await authRequest("token?grant_type=password", { email, password });
  const session = { ...payload, expires_at: Math.floor(Date.now() / 1000) + (payload.expires_in || 3600) } as AuthSession;
  saveSession(session);
  return session;
}

async function refreshSession(session: AuthSession): Promise<AuthSession> {
  const payload = await authRequest("token?grant_type=refresh_token", { refresh_token: session.refresh_token });
  const next = { ...payload, expires_at: Math.floor(Date.now() / 1000) + (payload.expires_in || 3600) } as AuthSession;
  saveSession(next);
  return next;
}

export async function restoreSession(): Promise<AuthSession | null> {
  if (typeof window === "undefined") return null;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  if (accessToken && refreshToken) {
    const { url, key } = config();
    const response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${accessToken}` } });
    const user = await response.json().catch(() => null);
    if (response.ok && user?.id) {
      const session: AuthSession = {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_at: Number(hash.get("expires_at")) || Math.floor(Date.now() / 1000) + Number(hash.get("expires_in") || 3600),
        user,
      };
      saveSession(session);
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
      return session;
    }
  }
  const stored = readSession();
  if (!stored) return null;
  if (stored.expires_at && stored.expires_at < Math.floor(Date.now() / 1000) + 60) {
    try { return await refreshSession(stored); } catch { saveSession(null); return null; }
  }
  // Recarrega os metadados atuais do usuário, inclusive permissões administrativas.
  try {
    const { url, key } = config();
    const response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${stored.access_token}` } });
    const user = await response.json().catch(() => null);
    if (response.ok && user?.id === stored.user.id) {
      const updated = { ...stored, user };
      saveSession(updated);
      return updated;
    }
  } catch { /* mantém a sessão local se a consulta falhar */ }
  return stored;
}

async function authorizedFetch(path: string, init: RequestInit = {}) {
  let session = readSession();
  if (!session) throw new Error("Sua sessão expirou. Entre novamente.");
  if (session.expires_at && session.expires_at < Math.floor(Date.now() / 1000) + 60) {
    session = await refreshSession(session);
  }
  const { url, key } = config();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (response.status === 401) {
    saveSession(null);
    throw new Error("Sua sessão expirou. Entre novamente.");
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || payload.details || "Não foi possível salvar os dados. Tente novamente.");
  }
  if (response.status === 204) return null;
  const responseText = await response.text();
  if (!responseText.trim()) return null;
  try { return JSON.parse(responseText); } catch { throw new Error("O servidor retornou uma resposta inválida. Tente novamente."); }
}

export async function getTransactions(): Promise<DatabaseTransaction[]> {
  return await authorizedFetch("transacoes?select=id,descricao,valor,tipo,categoria,data,user_id&order=data.desc,created_at.desc") as DatabaseTransaction[];
}

export async function insertTransaction(input: Omit<DatabaseTransaction, "id" | "user_id">, userId: string) {
  return await authorizedFetch("transacoes", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ ...input, user_id: userId }),
  });
}

export async function updateTransaction(id: string, input: Omit<DatabaseTransaction, "id" | "user_id">) {
  return await authorizedFetch(`transacoes?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(input),
  });
}

export async function removeTransaction(id: string) {
  await authorizedFetch(`transacoes?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

export type DatabaseRecurringTransaction = {
  id: string; user_id: string; descricao: string; valor: number | string;
  tipo: "entrada" | "saida"; categoria: string | null; observacao: string | null;
  frequencia: "semanal" | "mensal" | "anual"; data_inicio: string;
  data_fim: string | null; proxima_execucao: string; ativo: boolean;
};
export async function getRecurringTransactions(): Promise<DatabaseRecurringTransaction[]> {
  return await authorizedFetch("transacoes_recorrentes?select=id,user_id,descricao,valor,tipo,categoria,observacao,frequencia,data_inicio,data_fim,proxima_execucao,ativo&order=created_at.desc") as DatabaseRecurringTransaction[];
}
export async function insertRecurringTransaction(input: Omit<DatabaseRecurringTransaction, "id" | "user_id" | "ativo">, userId: string): Promise<DatabaseRecurringTransaction> {
  const rows = await authorizedFetch("transacoes_recorrentes", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ ...input, user_id: userId, ativo: true }) }) as DatabaseRecurringTransaction[];
  if (!rows?.[0]) throw new Error("A recorrência não foi retornada pelo Supabase.");
  return rows[0];
}
export async function updateRecurringTransaction(id: string, input: Partial<Pick<DatabaseRecurringTransaction, "ativo">>) {
  await authorizedFetch("transacoes_recorrentes?id=eq." + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify({ ...input, updated_at: new Date().toISOString() }) });
}
export async function removeRecurringTransaction(id: string) {
  await authorizedFetch("transacoes_recorrentes?id=eq." + encodeURIComponent(id), { method: "DELETE" });
}
export async function processRecurringTransactions(): Promise<number> {
  return await authorizedFetch("rpc/processar_transacoes_recorrentes", { method: "POST", body: "{}" }) as number;
}
export type DatabaseCategoryBudget = {
  id: string;
  user_id: string;
  categoria: string;
  mes: string;
  limite: number | string;
};

export async function getCategoryBudgets(month?: string): Promise<DatabaseCategoryBudget[]> {
  const monthFilter = month ? `&mes=eq.${encodeURIComponent(month + "-01")}` : "";
  return await authorizedFetch(`orcamentos_categoria?select=id,user_id,categoria,mes,limite${monthFilter}&order=mes.desc,categoria.asc`) as DatabaseCategoryBudget[];
}

export async function upsertCategoryBudget(input: { categoria: string; mes: string; limite: number }, userId: string): Promise<DatabaseCategoryBudget> {
  const rows = await authorizedFetch("orcamentos_categoria?on_conflict=user_id,categoria,mes", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify({ ...input, user_id: userId }),
  }) as DatabaseCategoryBudget[];
  if (!rows?.[0]) throw new Error("O orçamento por categoria não foi retornado pelo Supabase.");
  return rows[0];
}

export async function removeCategoryBudget(id: string) {
  await authorizedFetch(`orcamentos_categoria?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

export type DatabaseGoal = {
  id: string;
  user_id: string;
  nome: string;
  valor_objetivo: number | string;
  valor_guardado: number | string;
  prazo: string | null;
};

export async function getGoals(): Promise<DatabaseGoal[]> {
  return await authorizedFetch("metas_financeiras?select=id,user_id,nome,valor_objetivo,valor_guardado,prazo&order=created_at.asc") as DatabaseGoal[];
}

export async function insertGoals(input: Array<{ nome: string; valor_objetivo: number; valor_guardado: number; prazo: string | null }>, userId: string) {
  if (input.length === 0) return [];
  return await authorizedFetch("metas_financeiras", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(input.map(goal => ({ ...goal, user_id: userId }))),
  }) as DatabaseGoal[];
}

export async function insertGoal(input: { nome: string; valor_objetivo: number; valor_guardado: number; prazo: string | null }, userId: string): Promise<DatabaseGoal> {
  const rows = await authorizedFetch("metas_financeiras", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ ...input, user_id: userId }),
  }) as DatabaseGoal[];
  if (!rows?.[0]) throw new Error("A meta não foi retornada pelo Supabase.");
  return rows[0];
}

export async function updateGoal(id: string, valorGuardado: number) {
  await authorizedFetch(`metas_financeiras?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ valor_guardado: valorGuardado }),
  });
}

export async function removeGoal(id: string) {
  await authorizedFetch(`metas_financeiras?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function updateAccount(data: { data?: Record<string, unknown>; password?: string }) {
  let session = readSession();
  if (!session) throw new Error("Sua sessão expirou. Entre novamente.");
  if (session.expires_at && session.expires_at < Math.floor(Date.now() / 1000) + 60) session = await refreshSession(session);
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/user`, {
    method: "PUT",
    headers: { apikey: key, Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || payload.error || "Não foi possível atualizar sua conta.");
  if (payload?.id) {
    const next = { ...session, user: payload } as AuthSession;
    saveSession(next);
    return next;
  }
  return session;
}

export async function signOut() {
  const session = readSession();
  if (session) {
    try {
      const { url, key } = config();
      await fetch(`${url}/auth/v1/logout`, {
        method: "POST",
        headers: { apikey: key, Authorization: `Bearer ${session.access_token}` },
      });
    } catch {
      // The local session is cleared even if the network is unavailable.
    } finally {
      saveSession(null);
    }
  } else saveSession(null);
}


export type UserFinancialData = { user_id: string; dados: Record<string, unknown>; updated_at: string };

export async function getUserFinancialData(userId: string): Promise<UserFinancialData | null> {
  const rows = await authorizedFetch(`dados_financeiros_usuario?select=user_id,dados,updated_at&user_id=eq.${encodeURIComponent(userId)}&limit=1`) as UserFinancialData[];
  return rows?.[0] || null;
}

export async function saveUserFinancialData(userId: string, dados: Record<string, unknown>): Promise<void> {
  await authorizedFetch("dados_financeiros_usuario?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: userId, dados, updated_at: new Date().toISOString() }),
  });
}


export type DatabaseSubscription = {
  status: "pending" | "active" | "past_due" | "canceled" | "expired" | "refunded";
  current_period_end: string | null;
  next_invoice_at: string | null;
  amount: number | string | null;
  currency: string;
  buyer_email: string;
};

export async function getSubscription(email: string): Promise<DatabaseSubscription | null> {
  const rows = await authorizedFetch(
    `assinaturas?select=status,current_period_end,next_invoice_at,amount,currency,buyer_email&buyer_email=eq.${encodeURIComponent(email)}&order=updated_at.desc&limit=1`
  ) as DatabaseSubscription[];
  return rows?.[0] ?? null;
}
