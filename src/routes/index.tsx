import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { getTransactions, insertTransaction, removeTransaction, restoreSession, signOut, updateTransaction, type AuthSession, type DatabaseTransaction } from "@/lib/supabase-rest";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, ChartNoAxesCombined, ChevronDown, CreditCard, Filter, Home, LogOut, Menu, Pencil, Plus, Search, Settings, Trash2, Wallet, X } from "lucide-react";

export const Route = createFileRoute("/")({ component: Dashboard });
type Kind = "entrada" | "saída";
type Tx = { id: string; description: string; category: string; date: string; amount: number; kind: Kind };
const categories = ["Alimentação", "Moradia", "Transporte", "Saúde", "Lazer", "Renda", "Renda extra", "Educação", "Outros"];
const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dateLabel = (s: string) => new Date(s + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const localDateInput = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function fromDatabase(row: DatabaseTransaction): Tx { return { id: row.id, description: row.descricao, category: row.categoria || "Outros", date: row.data, amount: Number(row.valor), kind: row.tipo === "entrada" ? "entrada" : "saída" }; }
function toDatabase(tx: Omit<Tx, "id">) { return { descricao: tx.description, valor: tx.amount, tipo: tx.kind === "entrada" ? "entrada" as const : "saida" as const, categoria: tx.category, data: tx.date }; }

function Dashboard() {
  const [items, setItems] = useState<Tx[]>([]);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudError, setCloudError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"todas" | Kind>("todas");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [mobile, setMobile] = useState(false);
  const [activePage, setActivePage] = useState<"overview" | "reports" | "transactions" | "planning" | "settings">("overview");
  useEffect(() => { let active = true; restoreSession().then(async current => { if (!active) return; setSession(current); if (current) { try { const rows = await getTransactions(); if (active) setItems(rows.map(fromDatabase)); } catch (error) { if (active) setCloudError(error instanceof Error ? error.message : "Erro ao carregar transações."); } } if (active) setAuthLoading(false); }).catch(error => { if (active) { setCloudError(error instanceof Error ? error.message : "Erro ao iniciar."); setAuthLoading(false); } }); return () => { active = false; }; }, []);
  const [kind, setKind] = useState<Kind>("saída");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Alimentação");
  const [date, setDate] = useState(localDateInput);
  const currentMonth = localDateInput().slice(0, 7);
  const monthItems = items.filter(x => x.date.slice(0, 7) === currentMonth);
  const income = monthItems.filter(x => x.kind === "entrada").reduce((s, x) => s + x.amount, 0);
  const expenses = monthItems.filter(x => x.kind === "saída").reduce((s, x) => s + x.amount, 0);
  const totalIncome = items.filter(x => x.kind === "entrada").reduce((s, x) => s + x.amount, 0);
  const totalExpenses = items.filter(x => x.kind === "saída").reduce((s, x) => s + x.amount, 0);
  const history = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + index, 1);
    const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
    const monthTransactions = items.filter(x => x.date.slice(0, 7) === key);
    return {
      month: monthDate.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      income: monthTransactions.filter(x => x.kind === "entrada").reduce((sum, x) => sum + x.amount, 0),
      expense: monthTransactions.filter(x => x.kind === "saída").reduce((sum, x) => sum + x.amount, 0),
    };
  }), [items]);
  const todayLabel = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const budget = 4200;
  const percent = Math.min(100, Math.round(expenses / budget * 100));
  const visible = useMemo(() => items.filter(x => filter === "todas" || x.kind === filter).filter(x => (x.description + x.category).toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))).sort((a,b) => b.date.localeCompare(a.date)), [items, filter, query]);
  async function loadCloudTransactions() { const rows = await getTransactions(); setItems(rows.map(fromDatabase)); }
  async function onAuthenticated() { const current = await restoreSession(); setSession(current); if (current) { await loadCloudTransactions(); } setAuthLoading(false); }
  async function handleLogout() { await signOut(); setSession(null); setItems([]); setCloudError(""); }
  async function saveTransaction(tx: Tx) { if (!session) throw new Error("Entre novamente para salvar."); if (editing) await updateTransaction(editing.id, toDatabase(tx)); else await insertTransaction(toDatabase(tx), session.user.id); await loadCloudTransactions(); }
  function openNew(k: Kind = "saída") { setEditing(null); setKind(k); setDescription(""); setAmount(""); setCategory(k === "entrada" ? "Renda" : "Alimentação"); setDate(localDateInput()); setModal(true); }
  function edit(x: Tx) { setEditing(x); setKind(x.kind); setDescription(x.description); setAmount(String(x.amount)); setCategory(x.category); setDate(x.date); setModal(true); }
  async function save(e: FormEvent) { e.preventDefault(); const n = Number(amount.replace(",", ".")); if (!description.trim() || !Number.isFinite(n) || n <= 0) return; const tx: Tx = { id: editing?.id ?? "", description: description.trim(), category, date, amount: n, kind }; try { setCloudError(""); await saveTransaction(tx); setModal(false); } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível salvar."); } }
  function exportCsv() { const csv = ["Descrição,Categoria,Data,Tipo,Valor", ...visible.map(x => [x.description,x.category,x.date,x.kind,x.amount].map(v => '"' + String(v).replaceAll('"','""') + '"').join(","))].join("\n"); const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], {type:"text/csv;charset=utf-8;"})); const a = document.createElement("a"); a.href=url; a.download="transacoes-conta-clara.csv"; a.click(); URL.revokeObjectURL(url); }
  async function deleteTx(id: string) { try { setCloudError(""); await removeTransaction(id); await loadCloudTransactions(); } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível excluir."); } }
  if (authLoading) return <main className="auth-page"><div className="auth-loading">Carregando sua Conta Clara...</div></main>;
  if (!session) return <AuthScreen onAuthenticated={() => { void onAuthenticated().catch(error => { setCloudError(error instanceof Error ? error.message : "Não foi possível carregar sua conta."); }); }} />;
  return <div className="finance-app">
    {mobile && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobile(false)} />}
    <aside className={`sidebar ${mobile ? "sidebar-open" : ""}`}>
      <div className="brand"><span className="brand-mark"><Wallet size={21}/></span><div><b>Conta Clara</b><small>Sua vida financeira</small></div></div>
      <p className="nav-caption">MENU PRINCIPAL</p><nav className="side-nav"><button className={`nav-link ${activePage === "overview" ? "active" : ""}`} onClick={() => {setActivePage("overview");setMobile(false);}}><Home size={18}/>Visão geral</button><button className={`nav-link ${activePage === "reports" ? "active" : ""}`} onClick={() => {setActivePage("reports");setMobile(false);}}><ChartNoAxesCombined size={18}/>Relatórios</button><button className={`nav-link ${activePage === "transactions" ? "active" : ""}`} onClick={() => {setActivePage("transactions");setMobile(false);}}><CreditCard size={18}/>Transações</button><button className={`nav-link ${activePage === "planning" ? "active" : ""}`} onClick={() => {setActivePage("planning");setMobile(false);}}><CalendarDays size={18}/>Planejamento</button></nav>
      <p className="nav-caption nav-caption-spaced">PREFERÊNCIAS</p><nav className="side-nav"><button className={`nav-link ${activePage === "settings" ? "active" : ""}`} onClick={() => {setActivePage("settings");setMobile(false);}}><Settings size={18}/>Configurações</button></nav>
      <div className="sidebar-tip"><b>✦ Dica do mês</b><p>Pequenas economias feitas todos os dias geram grandes resultados.</p></div><button className="sidebar-logout" onClick={handleLogout}><LogOut size={17}/> Sair da conta</button>
    </aside>
    <main className="main-content" id="inicio">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu-button" onClick={() => setMobile(true)} aria-label="Abrir menu"><Menu/></button><div><span className="eyebrow">{todayLabel}</span><h1>{({overview:"Visão geral",reports:"Relatórios",transactions:"Transações",planning:"Planejamento",settings:"Configurações"})[activePage]}</h1></div></div><div className="topbar-actions"><button className="icon-button" aria-label="Notificações"><Bell size={18}/></button><div className="profile"><span className="avatar">{(session.user.email || "CC").slice(0, 2).toUpperCase()}</span><div><b>{session.user.email || "Minha conta"}</b><small>Conta pessoal</small></div><button className="logout-button" onClick={handleLogout}><LogOut size={15}/> Sair da conta</button></div></div></header>
      <div className={`dashboard page-${activePage}`}>{cloudError && <p className="cloud-error" role="alert">{cloudError}</p>}
        <section className="welcome-row"><div><p className="muted">Aqui está o resumo das suas finanças</p><h2>Bom dia! 👋</h2></div><button className="primary-button" onClick={() => openNew()}><Plus size={18}/>Nova transação</button></section>
        <section className="metrics-grid"><div className="balance-card"><div className="metric-heading">Saldo líquido registrado <Wallet size={18}/></div><strong className="balance-value">{money(totalIncome - totalExpenses)}</strong><p className="balance-foot">Seu dinheiro sob controle</p></div><Metric title="Entradas do mês" value={money(income)} note="Dinheiro que entrou" tone="green" icon={<ArrowDownLeft/>}/><Metric title="Saídas do mês" value={money(expenses)} note="Dinheiro que saiu" tone="amber" icon={<ArrowUpRight/>}/><Metric title="Economia mensal" value={money(income-expenses)} note="Entradas menos saídas" tone="blue" icon={<Wallet/>}/></section>
        <section className="analytics-grid" id="relatorios"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Fluxo financeiro</h3><p>Entradas e saídas dos últimos seis meses</p></div><span className="period-pill">Últimos 6 meses <ChevronDown size={14}/></span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={history} margin={{top:12,right:8,left:-18,bottom:0}}><defs><linearGradient id="inc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#07966d" stopOpacity={.22}/><stop offset="100%" stopColor="#07966d" stopOpacity={0}/></linearGradient><linearGradient id="exp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e9a23b" stopOpacity={.18}/><stop offset="100%" stopColor="#e9a23b" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf1f4" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={v => `R$${v/1000}k`}/><Tooltip formatter={v => money(Number(v))}/><Area type="monotone" dataKey="income" name="Entradas" stroke="#07966d" strokeWidth={2.5} fill="url(#inc)"/><Area type="monotone" dataKey="expense" name="Saídas" stroke="#e9a23b" strokeWidth={2.5} fill="url(#exp)"/></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span>🟢 Entradas</span><span>🟠 Saídas</span></div></div>
        <div className="panel budget-panel" id="orcamento"><div className="panel-heading"><div><h3>Orçamento mensal</h3><p>Acompanhe seus gastos planejados</p></div><CalendarDays/></div><div className="budget-ring" style={{background:`conic-gradient(#07966d 0 ${percent}%, #e8f3ee ${percent}% 100%)`}}><div><strong>{percent}%</strong><span>utilizado</span></div></div><div className="budget-details"><span>Gasto até agora</span><b>{money(expenses)}</b></div><div className="progress-track"><div style={{width:`${percent}%`}}/></div><div className="budget-limits"><span>Limite: {money(budget)}</span><span>Restante: {money(Math.max(0,budget-expenses))}</span></div><p className="budget-note">{expenses <= budget ? "Seus gastos estão dentro do orçamento." : "Atenção: você ultrapassou o orçamento mensal."}</p></div></section>
        <section className="panel transactions-panel" id="transacoes"><div className="transactions-heading"><div><h3>Transações recentes</h3><p>Acompanhe suas movimentações financeiras</p></div><button className="secondary-button" onClick={exportCsv}>Exportar CSV</button></div><div className="transaction-tools"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar transação ou categoria..."/></div><label className="filter-control"><Filter size={15}/><select value={filter} onChange={e=>setFilter(e.target.value as "todas"|Kind)}><option value="todas">Todas</option><option value="entrada">Entradas</option><option value="saída">Saídas</option></select></label></div><div className="table-scroll"><table><thead><tr><th>Descrição</th><th>Categoria</th><th>Data</th><th className="amount-column">Valor</th><th>Ações</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td><b className="transaction-name">{x.kind==="entrada"?<ArrowDownLeft size={16}/>:<ArrowUpRight size={16}/>} {x.description}</b></td><td><span className="category-pill">{x.category}</span></td><td className="date-cell">{dateLabel(x.date)}</td><td className={`amount-cell ${x.kind==="entrada"?"income-text":""}`}>{x.kind==="entrada"?"+":"−"} {money(x.amount)}</td><td><div className="row-actions"><button aria-label={`Editar ${x.description}`} onClick={()=>edit(x)}><Pencil size={15}/></button><button aria-label={`Excluir ${x.description}`} onClick={()=>{if(confirm("Deseja excluir esta transação?"))void deleteTx(x.id);}}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table>{visible.length===0&&<div className="empty-state">Nenhuma transação encontrada.</div>}</div><div className="table-footer">Mostrando {visible.length} de {items.length} movimentações</div></section>
        <section className="panel settings-panel" id="configuracoes"><div className="transactions-heading"><div><h3>Configurações da conta</h3><p>Informações e acesso da sua Conta Clara</p></div><Settings size={20}/></div><div className="settings-content"><div className="settings-row"><span>Conta conectada</span><b>{session.user.email || "Minha conta"}</b></div><div className="settings-row"><span>Armazenamento</span><b>Sincronizado com a nuvem</b></div><div className="settings-row"><span>Privacidade</span><b>Seus dados são separados por conta</b></div><button className="settings-logout" onClick={handleLogout}><LogOut size={17}/> Sair da conta</button></div></section>
        <footer className="page-footer">Feito para deixar sua vida financeira mais leve. <b>Conta Clara ♥</b></footer>
      </div>
    </main>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false);}}><form className="transaction-modal" onSubmit={save}><div className="modal-heading"><div><h3>{editing?"Editar transação":"Nova transação"}</h3><p>Preencha os dados da movimentação</p></div><button type="button" className="icon-button" onClick={()=>setModal(false)} aria-label="Fechar"><X/></button></div><div className="kind-switch"><button type="button" className={kind==="entrada"?"selected-income":""} onClick={()=>setKind("entrada")}>Entrada</button><button type="button" className={kind==="saída"?"selected-expense":""} onClick={()=>setKind("saída")}>Saída</button></div><label>Descrição<input required autoFocus value={description} onChange={e=>setDescription(e.target.value)} placeholder="Ex.: Conta de água"/></label><div className="form-two-columns"><label>Valor (R$)<input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0,00"/></label><label>Data<input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></div><label>Categoria<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button type="submit" className="primary-button modal-submit">{editing?"Salvar alterações":"Salvar transação"}</button></form></div>}
  </div>;
}
function Metric({title,value,note,tone,icon}:{title:string;value:string;note:string;tone:"green"|"amber"|"blue";icon:React.ReactNode}) { return <div className="metric-card"><div className="metric-heading">{title}<span className={`metric-icon ${tone}`}>{icon}</span></div><strong className="metric-value">{value}</strong><p>{note}</p></div>; }
