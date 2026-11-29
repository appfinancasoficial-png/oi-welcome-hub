import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, ShieldCheck, Activity, CreditCard, ReceiptText, Webhook } from "lucide-react";
import { restoreSession, type AuthSession } from "@/lib/supabase-rest";

export const Route = createFileRoute("/admin")({ component: AdminPage });

const SUPABASE_URL = (import.meta.env["VITE_SUPABASE_URL"] || "https://ukoramtmgkkdfkzqevib.supabase.co") as string;
const SUPABASE_KEY = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_ANON_KEY"] || "sb_publishable_WuDZOuSVG87A8RYGQ0u8fw_GZv5A0GA") as string;

type Stats = {
  generated_at: string;
  transactions: number;
  subscriptions: number;
  subscription_status: { active: number; past_due: number; canceled: number; refunded: number; pending: number };
  events: number;
  recent_events: { event_type: string; received_at: string; processed_at: string | null }[];
  recent_subscriptions: { status: string; created_at: string; updated_at: string }[];
};

function AdminPage() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);

  async function loadStats(current: AuthSession) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-dashboard-stats`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${current.access_token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível carregar o painel.");
      setStats(data as Stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao consultar o painel.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    restoreSession().then(async current => {
      if (!active) return;
      setSession(current);
      if (current && current.user.id === "a958a658-2b7b-48d5-b6a3-ce76d8cf79dd" && current.user.email?.toLowerCase() === "appfinancasoficial@gmail.com" && (current.user.app_metadata?.role === "admin" || current.user.app_metadata?.is_admin === true)) {
        await loadStats(current);
      }
      if (active) setLoading(false);
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const isAdmin = session?.user.id === "a958a658-2b7b-48d5-b6a3-ce76d8cf79dd" && session?.user.email?.toLowerCase() === "appfinancasoficial@gmail.com" && (session?.user.app_metadata?.role === "admin" || session?.user.app_metadata?.is_admin === true);
  const cardStyle = { background: "var(--panel, #fff)", border: "1px solid var(--border, #e5e7eb)", borderRadius: 18, padding: 20, minWidth: 0 } as const;
  const labelStyle = { color: "var(--muted, #64748b)", fontSize: 13, margin: 0 } as const;
  const valueStyle = { display: "block", fontSize: 30, fontWeight: 800, marginTop: 8, color: "var(--foreground, #10251f)" } as const;

  if (loading) return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>Carregando painel administrativo...</main>;
  if (!session) return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}><section style={cardStyle}><h2>Entre na sua conta</h2><p>Faça login no Conta Clara para acessar o painel.</p><a href="/?login=1">Voltar ao Conta Clara</a></section></main>;
  if (!isAdmin) return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}><section style={cardStyle}><ShieldCheck size={30}/><h2>Acesso restrito</h2><p>Esta área está disponível somente para administradores.</p><a href="/">Voltar ao Conta Clara</a></section></main>;

  return <main style={{ minHeight: "100vh", padding: "28px 20px 48px", background: "var(--background, #f5f8f6)", color: "var(--foreground, #10251f)" }}>
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 26 }}>
        <div><a href="/" style={{ display: "inline-flex", alignItems: "center", gap: 7, color: "inherit", textDecoration: "none", fontSize: 13 }}><ArrowLeft size={16}/> Voltar ao aplicativo</a><div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 16 }}><ShieldCheck size={28}/><div><h1 style={{ margin: 0, fontSize: 26 }}>Painel administrativo</h1><p style={{ ...labelStyle, marginTop: 4 }}>Monitoramento geral do Conta Clara</p></div></div></div>
        <button onClick={() => session && void loadStats(session)} disabled={busy} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: 0, borderRadius: 12, padding: "11px 16px", background: "#087f5b", color: "white", fontWeight: 700, cursor: "pointer" }}><RefreshCw size={16}/> {busy ? "Atualizando..." : "Atualizar dados"}</button>
      </header>
      {error && <div role="alert" style={{ ...cardStyle, borderColor: "#e5a4a4", color: "#a12d2d", marginBottom: 18 }}>{error}</div>}
      {!stats && !busy && !error && <section style={cardStyle}>Ainda não há indicadores disponíveis.</section>}
      {stats && <>
        <p style={{ ...labelStyle, marginBottom: 14 }}>Indicadores gerais · Atualizado em {new Date(stats.generated_at).toLocaleString("pt-BR")}</p>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14, marginBottom: 20 }}>
          <article style={cardStyle}><ReceiptText size={20}/><p style={labelStyle}>Transações registradas</p><strong style={valueStyle}>{stats.transactions.toLocaleString("pt-BR")}</strong></article>
          <article style={cardStyle}><CreditCard size={20}/><p style={labelStyle}>Assinaturas cadastradas</p><strong style={valueStyle}>{stats.subscriptions.toLocaleString("pt-BR")}</strong></article>
          <article style={cardStyle}><Activity size={20}/><p style={labelStyle}>Assinaturas ativas</p><strong style={valueStyle}>{stats.subscription_status.active.toLocaleString("pt-BR")}</strong></article>
          <article style={cardStyle}><Webhook size={20}/><p style={labelStyle}>Eventos recebidos</p><strong style={valueStyle}>{stats.events.toLocaleString("pt-BR")}</strong></article>
        </section>
        <section style={{ ...cardStyle, marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Situação das assinaturas</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 12 }}>
            {Object.entries(stats.subscription_status).map(([status, count]) => <div key={status} style={{ padding: 14, borderRadius: 12, background: "var(--muted-bg, #f1f5f3)" }}><p style={labelStyle}>{({active:"Ativas",past_due:"Em atraso",canceled:"Canceladas",refunded:"Reembolsadas",pending:"Pendentes"} as Record<string,string>)[status] || status}</p><strong style={{ fontSize: 22 }}>{count}</strong></div>)}
          </div>
        </section>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
          <article style={cardStyle}><h2 style={{ fontSize: 18, marginTop: 0 }}>Eventos recentes da HeroSpark</h2>{stats.recent_events.length ? stats.recent_events.map((event, index) => <div key={index} style={{ padding: "12px 0", borderTop: "1px solid var(--border, #e5e7eb)" }}><b>{event.event_type}</b><p style={labelStyle}>Recebido: {new Date(event.received_at).toLocaleString("pt-BR")}</p><p style={labelStyle}>Processado: {event.processed_at ? new Date(event.processed_at).toLocaleString("pt-BR") : "Pendente"}</p></div>) : <p style={labelStyle}>Nenhum evento registrado.</p>}</article>
          <article style={cardStyle}><h2 style={{ fontSize: 18, marginTop: 0 }}>Assinaturas recentes</h2>{stats.recent_subscriptions.length ? stats.recent_subscriptions.map((item, index) => <div key={index} style={{ padding: "12px 0", borderTop: "1px solid var(--border, #e5e7eb)" }}><b>{({active:"Ativa",past_due:"Em atraso",canceled:"Cancelada",refunded:"Reembolsada",pending:"Pendente",expired:"Expirada"} as Record<string,string>)[item.status] || item.status}</b><p style={labelStyle}>Cadastro: {new Date(item.created_at).toLocaleString("pt-BR")}</p></div>) : <p style={labelStyle}>Nenhuma assinatura registrada.</p>}</article>
        </section>
        <p style={{ ...labelStyle, marginTop: 20 }}>O painel exibe somente indicadores agregados e status de integração. Não mostra nomes, e-mails nem lançamentos financeiros individuais dos clientes.</p>
      </>}
    </div>
  </main>;
}
