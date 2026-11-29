import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { getTransactions, insertTransaction, removeTransaction, restoreSession, signOut, updateAccount, updateTransaction, getGoals, insertGoals, insertGoal, updateGoal, removeGoal, getRecurringTransactions, insertRecurringTransaction, updateRecurringTransaction, removeRecurringTransaction, processRecurringTransactions, getCategoryBudgets, upsertCategoryBudget, removeCategoryBudget, getUserFinancialData, saveUserFinancialData, getSubscription, type AuthSession, type DatabaseTransaction, type DatabaseGoal, type DatabaseRecurringTransaction, type DatabaseCategoryBudget } from "@/lib/supabase-rest";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownLeft, ArrowUpRight, ArrowRight, Bell, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, CreditCard, Filter, Home, LogOut, Menu, Moon, Pencil, Plus, Printer, Search, Settings, ShieldCheck, Sparkles, Sun, Target, Trash2, TrendingUp, Wallet, X } from "lucide-react";

export const Route = createFileRoute("/")({ component: Dashboard });
type Kind = "entrada" | "saída";
type Tx = { id: string; description: string; category: string; date: string; amount: number; kind: Kind };
type Goal = { id: string; name: string; target: number; saved: number; deadline: string };
type RecurringTransaction = { id: string; description: string; amount: number; kind: Kind; category: string; note: string; frequency: "semanal" | "mensal" | "anual"; startDate: string; endDate: string; nextDate: string; active: boolean };
type CategoryBudget = { id: string; category: string; month: string; limit: number };
type Asset = { id: string; name: string; category: string; value: number };
type Investment = { id: string; name: string; institution: string; category: string; investedAmount: number; currentValue: number; maturityDate?: string; annualYield?: number };
type InvestmentSnapshot = { month: string; invested: number; current: number; gain: number; returnPercent: number };
type InvestmentIncome = { id: string; investmentId: string; date: string; amount: number; kind: "dividendo" | "juros" | "rendimento"; note: string };
type NetWorthSnapshot = { month: string; assets: number; debts: number; netWorth: number };
type Debt = { id: string; name: string; creditor: string; originalAmount: number; remainingAmount: number; installmentAmount: number; installmentsTotal: number; installmentsPaid: number; dueDate: string; extraMonthly?: number };
const categories = ["Alimentação", "Moradia", "Transporte", "Saúde", "Lazer", "Renda", "Renda extra", "Educação", "Outros"];
const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dateLabel = (s: string) => new Date(s + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const localDateInput = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function fromDatabase(row: DatabaseTransaction): Tx { return { id: row.id, description: row.descricao, category: row.categoria || "Outros", date: row.data, amount: Number(row.valor), kind: row.tipo === "entrada" ? "entrada" : "saída" }; }
function toDatabase(tx: Omit<Tx, "id">) { return { descricao: tx.description, valor: tx.amount, tipo: tx.kind === "entrada" ? "entrada" as const : "saida" as const, categoria: tx.category, data: tx.date }; }
function fromRecurring(row: DatabaseRecurringTransaction): RecurringTransaction { return { id: row.id, description: row.descricao, amount: Number(row.valor), kind: row.tipo === "entrada" ? "entrada" : "saída", category: row.categoria || "Outros", note: row.observacao || "", frequency: row.frequencia, startDate: row.data_inicio, endDate: row.data_fim || "", nextDate: row.proxima_execucao, active: row.ativo }; }
function fromGoal(row: DatabaseGoal): Goal { return { id: row.id, name: row.nome, target: Number(row.valor_objetivo), saved: Number(row.valor_guardado), deadline: row.prazo || "" }; }
function goalSignature(goal: Goal) { return JSON.stringify([goal.name.trim().toLocaleLowerCase("pt-BR"), Number(goal.target), Number(goal.saved), goal.deadline || ""]); }


function MarketingLanding({ onEnter }: { onEnter: () => void }) {
 const features=[{icon:Wallet,title:"Tudo em um só lugar",text:"Acompanhe receitas, despesas e saldo com clareza."},{icon:Target,title:"Metas e orçamentos",text:"Defina limites por categoria e acompanhe seus objetivos."},{icon:TrendingUp,title:"Seu futuro financeiro",text:"Visualize investimentos, patrimônio e projeções."},{icon:ShieldCheck,title:"Privacidade e segurança",text:"Seus dados financeiros ficam separados por usuário."}];
 const modules=["Visão geral e movimentações","Orçamentos por categoria","Metas, dívidas e planejamento","Investimentos e renda passiva","Patrimônio e aposentadoria","Relatórios e gráficos"];
 return <main className="marketing-page">
  <header className="marketing-nav"><a className="marketing-brand" href="#inicio"><span className="marketing-brand-icon"><Wallet size={22}/></span><span>conta<span>clara</span><small>FINANÇAS COM CLAREZA</small></span></a><nav><a href="#beneficios">Benefícios</a><a href="#recursos">Recursos</a><a href="#passos">Como funciona</a></nav><button className="marketing-login" onClick={onEnter}>Entrar no app <ArrowRight size={16}/></button></header>
  <section className="marketing-purpose" aria-label="Mensagem de boas-vindas"><div className="purpose-glow purpose-glow-one"/><div className="purpose-glow purpose-glow-two"/><div className="purpose-icon"><Sparkles size={22}/></div><div className="purpose-copy"><span>UM NOVO COMEÇO, NO SEU RITMO</span><h2>Você merece ter <em>paz com o seu dinheiro.</em></h2><p>O motivo do Conta Clara é ajudar você a transformar pequenas escolhas em grandes conquistas: mais organização hoje, mais tranquilidade amanhã.</p></div><div className="purpose-signature"><span>✦</span><b>Um passo de cada vez.</b></div></section>
  <section className="marketing-hero" id="inicio"><div className="marketing-copy"><div className="marketing-pill"><Sparkles size={14}/> SUA VIDA FINANCEIRA, MAIS LEVE</div><h1>Seu dinheiro merece<br/><span>um plano claro.</span></h1><p>Organize suas finanças, acompanhe suas metas e enxergue novas possibilidades para o seu futuro. Tudo em um só lugar.</p><div className="marketing-actions"><button className="marketing-cta" onClick={onEnter}>Assinar Premium por R$ 29,90/mês <ArrowRight size={18}/></button><button className="marketing-secondary" onClick={onEnter}>Já tenho uma conta</button></div><div className="marketing-trust"><span><Check size={15}/> Fácil de usar</span><span><Check size={15}/> Visão completa</span><span><Check size={15}/> Acesso online</span></div></div>
   <div className="marketing-visual"><div className="marketing-orbit"/><div className="mock-card"><div className="mock-head"><b><i/> Conta Clara</b><span>CC</span></div><small>VISÃO GERAL</small><h3>Seu dinheiro em foco</h3><div className="mock-balance"><small>Saldo disponível</small><strong>R$ 8.450,00</strong><span>↗ 12,8% neste mês</span></div><div className="mock-stats"><div><small>Receitas</small><b>R$ 5.800</b></div><div><small>Despesas</small><b>R$ 2.350</b></div></div><b className="mock-title">Seu progresso</b><div className="mock-bars">{[35,50,43,65,58,82,74].map((n,i)=><i key={i} style={{height:n+"%"}}/>)}</div><div className="mock-months">JUN　 JUL　 AGO　 SET　 OUT　 NOV　 DEZ</div></div><div className="marketing-float float-top"><TrendingUp size={18}/><span><small>Seu planejamento</small><b>Em evolução</b></span></div><div className="marketing-float float-bottom"><Target size={18}/><span><small>Meta financeira</small><b>Você está no caminho!</b></span><strong>78%</strong></div></div>
   <a className="marketing-scroll" href="#beneficios">DESCUBRA COMO FUNCIONA ↓</a>
  </section>
  <section aria-label="Demonstração ilustrativa" style={{padding:"42px 24px",textAlign:"center",background:"linear-gradient(135deg,rgba(16,185,129,.10),rgba(16,185,129,.03))",borderTop:"1px solid rgba(16,185,129,.12)",borderBottom:"1px solid rgba(16,185,129,.12)"}}>
   <div style={{maxWidth:760,margin:"0 auto"}}>
    <span style={{fontSize:12,fontWeight:800,letterSpacing:2,color:"#059669"}}>UM EXEMPLO DO QUE É POSSÍVEL</span>
    <div style={{fontSize:"clamp(48px,9vw,76px)",lineHeight:1.1,fontWeight:900,letterSpacing:"-3px",color:"#059669",margin:"10px 0"}}>+1.000</div>
    <h2 style={{fontSize:"clamp(20px,4vw,28px)",fontWeight:800,margin:"0 0 8px"}}>Finanças mais organizadas</h2>
    <p style={{fontSize:14,opacity:.72,margin:0}}>Exemplo ilustrativo — conheça o Conta Clara e descubra como organizar melhor seu dinheiro.</p>
   </div>
  </section>
  <section className="marketing-section" id="beneficios"><div className="marketing-heading"><span>MAIS CLAREZA, MENOS COMPLICAÇÃO</span><h2>Assuma o controle.<br/><em>Sem complicar sua rotina.</em></h2><p>Uma visão organizada para entender seu dinheiro hoje e planejar o que vem depois.</p></div><div className="marketing-features">{features.map((f,i)=><article className="marketing-feature" key={f.title} style={{animationDelay:(i*100)+"ms"}}><div><f.icon size={22}/></div><h3>{f.title}</h3><p>{f.text}</p><small>0{i+1}</small></article>)}</div></section>
  <section className="marketing-resources" id="recursos"><div><span>SEU CENTRO DE COMANDO FINANCEIRO</span><h2>Do dia a dia aos<br/><em>grandes planos.</em></h2><p>Conecte suas escolhas de hoje aos objetivos que importam para você.</p><button className="marketing-cta" onClick={onEnter}>Quero conhecer o app <ArrowRight size={17}/></button></div><div className="marketing-module-list">{modules.map((m,i)=><div key={m}><small>0{i+1}</small><b>{m}</b><Check size={17}/></div>)}</div></section>
  <section className="marketing-section" id="passos"><div className="marketing-heading"><span>COMECE NO SEU RITMO</span><h2>Organizar pode ser <em>simples.</em></h2></div><div className="marketing-steps"><article><b>01</b><h3>Crie sua conta</h3><p>Entre no Conta Clara e tenha seu espaço financeiro.</p></article><article><b>02</b><h3>Registre sua rotina</h3><p>Adicione movimentações, metas e planejamentos.</p></article><article><b>03</b><h3>Acompanhe sua evolução</h3><p>Use relatórios para tomar decisões melhores.</p></article></div></section>
  <section className="marketing-final"><Sparkles size={25}/><span>O PRÓXIMO PASSO COMEÇA AGORA</span><h2>Mais clareza para o seu dinheiro.<br/><em>Mais tranquilidade para você.</em></h2><p>Experimente o Conta Clara e comece a organizar seus planos.</p><button className="marketing-cta" onClick={onEnter}>Assinar Premium por R$ 29,90/mês <ArrowRight size={18}/></button><small>Acesso completo mediante assinatura Premium ativa.</small></section>
  <footer className="marketing-footer"><b>◈ conta<span>clara</span></b><p>Seu dinheiro mais organizado. Seu futuro mais claro.</p><small>© {new Date().getFullYear()} Conta Clara. Todos os direitos reservados.</small></footer>
 </main>;
}

function Dashboard() {
  const [items, setItems] = useState<Tx[]>([]);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [premiumAccess, setPremiumAccess] = useState(false);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudError, setCloudError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"todas" | Kind>("todas");
  const [categoryFilter, setCategoryFilter] = useState("todas");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [mobile, setMobile] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [themeReady, setThemeReady] = useState(false);
  const [activePage, setActivePage] = useState<"overview" | "reports" | "transactions" | "planning" | "recurring" | "settings">("overview");
  const [selectedReportMonth, setSelectedReportMonth] = useState(localDateInput().slice(0, 7));
  const [budget, setBudget] = useState(4200);
  const [budgetLoaded, setBudgetLoaded] = useState(false);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [selectedBudgetMonth, setSelectedBudgetMonth] = useState(localDateInput().slice(0, 7));
  const [categoryBudgetsLoaded, setCategoryBudgetsLoaded] = useState(false);
  const [categoryBudgetCategory, setCategoryBudgetCategory] = useState("Alimentação");
  const [categoryBudgetLimit, setCategoryBudgetLimit] = useState("");
  const [categoryBudgetBusy, setCategoryBudgetBusy] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [investmentsLoaded, setInvestmentsLoaded] = useState(false);
  const [investmentSnapshots, setInvestmentSnapshots] = useState<InvestmentSnapshot[]>([]);
  const [investmentSnapshotsLoaded, setInvestmentSnapshotsLoaded] = useState(false);
  const [investmentIncomes, setInvestmentIncomes] = useState<InvestmentIncome[]>([]);
  const [investmentIncomesLoaded, setInvestmentIncomesLoaded] = useState(false);
  const [incomeInvestmentId, setIncomeInvestmentId] = useState("");
  const [incomeDate, setIncomeDate] = useState(localDateInput);
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeKind, setIncomeKind] = useState<InvestmentIncome["kind"]>("dividendo");
  const [incomeNote, setIncomeNote] = useState("");
  const [incomeProjectionMonthly, setIncomeProjectionMonthly] = useState("300");
  const [incomeProjectionRate, setIncomeProjectionRate] = useState("8");
  const [incomeProjectionMonths, setIncomeProjectionMonths] = useState("60");
  const [passiveIncomeGoal, setPassiveIncomeGoal] = useState("3000");
  const [passiveIncomeGoalLoaded, setPassiveIncomeGoalLoaded] = useState(false);
  const [financialIndependenceExpense, setFinancialIndependenceExpense] = useState("3000");
  const [financialIndependenceRate, setFinancialIndependenceRate] = useState("4");
  const [financialIndependenceLoaded, setFinancialIndependenceLoaded] = useState(false);
  const [retirementCurrentAge, setRetirementCurrentAge] = useState("30");
  const [retirementTargetAge, setRetirementTargetAge] = useState("60");
  const [retirementMonthlyIncome, setRetirementMonthlyIncome] = useState("3000");
  const [retirementInssBenefit, setRetirementInssBenefit] = useState("0");
  const [retirementInflationRate, setRetirementInflationRate] = useState("4");
  const [retirementProgressSnapshots, setRetirementProgressSnapshots] = useState<{ year: number; age: number; portfolio: number; recordedAt: string }[]>([]);
  const [retirementProgressLoaded, setRetirementProgressLoaded] = useState(false);
  const [financialCloudLoaded, setFinancialCloudLoaded] = useState(false);
  const [investmentName, setInvestmentName] = useState("");
  const [investmentInstitution, setInvestmentInstitution] = useState("");
  const [investmentCategory, setInvestmentCategory] = useState("Renda fixa");
  const [investmentAmount, setInvestmentAmount] = useState("");
  const [investmentCurrentValue, setInvestmentCurrentValue] = useState("");
  const [investmentMaturityDate, setInvestmentMaturityDate] = useState("");
  const [investmentAnnualYield, setInvestmentAnnualYield] = useState("");
  const [simulationInitial, setSimulationInitial] = useState("1000");
  const [simulationMonthly, setSimulationMonthly] = useState("200");
  const [simulationAnnualRate, setSimulationAnnualRate] = useState("10");
  const [simulationMonths, setSimulationMonths] = useState("12");
  const [compareCdbRate, setCompareCdbRate] = useState("10");
  const [compareTreasuryRate, setCompareTreasuryRate] = useState("9.5");
  const [compareSavingsRate, setCompareSavingsRate] = useState("6");
  const [compareLciRate, setCompareLciRate] = useState("9");
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [netWorthSnapshots, setNetWorthSnapshots] = useState<NetWorthSnapshot[]>([]);
  const [netWorthSnapshotsLoaded, setNetWorthSnapshotsLoaded] = useState(false);
  const [assetName, setAssetName] = useState("");
  const [assetCategory, setAssetCategory] = useState("Dinheiro e contas");
  const [assetValue, setAssetValue] = useState("");
  const [debtsLoaded, setDebtsLoaded] = useState(false);
  const [debtName, setDebtName] = useState("");
  const [debtCreditor, setDebtCreditor] = useState("");
  const [debtOriginal, setDebtOriginal] = useState("");
  const [debtRemaining, setDebtRemaining] = useState("");
  const [debtInstallment, setDebtInstallment] = useState("");
  const [debtInstallmentsTotal, setDebtInstallmentsTotal] = useState("");
  const [debtInstallmentsPaid, setDebtInstallmentsPaid] = useState("0");
  const [debtDueDate, setDebtDueDate] = useState("");
  const [goalsLoaded, setGoalsLoaded] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalSaved, setGoalSaved] = useState("0");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [recurringItems, setRecurringItems] = useState<RecurringTransaction[]>([]);
  const [recurringDescription, setRecurringDescription] = useState("");
  const [recurringAmount, setRecurringAmount] = useState("");
  const [recurringKind, setRecurringKind] = useState<Kind>("saída");
  const [recurringCategory, setRecurringCategory] = useState("Moradia");
  const [recurringNote, setRecurringNote] = useState("");
  const [recurringFrequency, setRecurringFrequency] = useState<"semanal" | "mensal" | "anual">("mensal");
  const [recurringStart, setRecurringStart] = useState(localDateInput);
  const [recurringEnd, setRecurringEnd] = useState("");
  const [recurringBusy, setRecurringBusy] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(localDateInput().slice(0, 7));
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(localDateInput());

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");
  const [backupError, setBackupError] = useState("");
  useEffect(() => { let active = true; restoreSession().then(async current => { if (!active) return; setSession(current); if (current) { try { await processRecurringTransactions(); const [rows, recurringRows] = await Promise.all([getTransactions(), getRecurringTransactions()]); if (active) { setItems(rows.map(fromDatabase)); setRecurringItems(recurringRows.map(fromRecurring)); } } catch (error) { if (active) setCloudError(error instanceof Error ? error.message : "Erro ao carregar transações."); } } if (active) setAuthLoading(false); }).catch(error => { if (active) { setCloudError(error instanceof Error ? error.message : "Erro ao iniciar."); setAuthLoading(false); } }); return () => { active = false; }; }, []);
  useEffect(() => { if (!session) return; setAccountName(String(session.user.user_metadata?.["full_name"] || "")); }, [session?.user.id]);
  useEffect(() => {
    if (!session?.user.email) { setSubscriptionLoading(false); return; }
    if (session.user.id === "a958a658-2b7b-48d5-b6a3-ce76d8cf79dd" && session.user.email?.toLowerCase() === "appfinancasoficial@gmail.com" && (session.user.app_metadata?.role === "admin" || session.user.app_metadata?.is_admin === true)) { setPremiumAccess(true); setSubscriptionError(""); setSubscriptionLoading(false); return; }
    let active = true;
    setSubscriptionLoading(true);
    getSubscription(session.user.email).then(subscription => {
      if (!active) return;
      const periodEnd = subscription?.current_period_end ? new Date(subscription.current_period_end).getTime() : 0;
      const hasAccess = subscription?.status === "active" || (subscription?.status === "canceled" && periodEnd > Date.now());
      setPremiumAccess(Boolean(hasAccess));
      setSubscriptionError("");
    }).catch(error => {
      if (active) {
        setPremiumAccess(false);
        setSubscriptionError(error instanceof Error ? error.message : "Não foi possível consultar sua assinatura.");
      }
    }).finally(() => { if (active) setSubscriptionLoading(false); });
    return () => { active = false; };
  }, [session?.user.id, session?.user.email]);
  useEffect(() => {
    if (!session) { setThemeReady(false); return; }
    const savedTheme = window.localStorage.getItem(`conta-clara-theme:${session.user.id}`);
    setTheme(savedTheme === "dark" ? "dark" : "light");
    setThemeReady(true);
  }, [session?.user.id]);
  useEffect(() => {
    if (session && themeReady) window.localStorage.setItem(`conta-clara-theme:${session.user.id}`, theme);
  }, [session?.user.id, theme, themeReady]);
  useEffect(() => {
    if (!session) { setFinancialCloudLoaded(false); return; }
    let active = true;
    setFinancialCloudLoaded(false);
    const keys = {
      budget: `conta-clara-budget:${session.user.id}`,
      debts: `conta-clara-debts:${session.user.id}`,
      assets: `conta-clara-assets:${session.user.id}`,
      investments: `conta-clara-investments:${session.user.id}`,
      passiveIncomeGoal: `conta-clara-passive-income-goal:${session.user.id}`,
      financialIndependence: `conta-clara-financial-independence:${session.user.id}`,
      retirementProgress: `conta-clara-retirement-progress:${session.user.id}`,
      investmentIncomes: `conta-clara-investment-incomes:${session.user.id}`,
      investmentHistory: `conta-clara-investment-history:${session.user.id}`,
      netWorth: `conta-clara-net-worth:${session.user.id}`,
    };
    const readLocal = () => Object.fromEntries(Object.entries(keys).flatMap(([name, key]) => {
      const value = window.localStorage.getItem(key);
      return value === null ? [] : [[name, value]];
    }));
    const parse = (value: unknown, fallback: unknown) => {
      if (typeof value !== "string") return fallback;
      try { return JSON.parse(value); } catch { return fallback; }
    };
    const hydrate = (data: Record<string, unknown>) => {
      Object.entries(keys).forEach(([name, key]) => {
        const value = data[name];
        if (typeof value === "string") window.localStorage.setItem(key, value);
      });
      if (typeof data["budget"] === "string") { const value = Number(data["budget"]); if (Number.isFinite(value) && value > 0) setBudget(value); }
      if (typeof data["debts"] === "string") setDebts(parse(data["debts"], []) as Debt[]);
      if (typeof data["assets"] === "string") setAssets(parse(data["assets"], []) as Asset[]);
      if (typeof data["investments"] === "string") setInvestments(parse(data["investments"], []) as Investment[]);
      if (typeof data["passiveIncomeGoal"] === "string") setPassiveIncomeGoal(data["passiveIncomeGoal"]);
      if (typeof data["financialIndependence"] === "string") {
        const value = parse(data["financialIndependence"], {}) as Record<string, unknown>;
        setFinancialIndependenceExpense(typeof value["monthlyExpense"] === "string" ? value["monthlyExpense"] : "3000");
        setFinancialIndependenceRate(typeof value["withdrawalRate"] === "string" ? value["withdrawalRate"] : "4");
        setRetirementCurrentAge(typeof value["currentAge"] === "string" ? value["currentAge"] : "30");
        setRetirementTargetAge(typeof value["targetAge"] === "string" ? value["targetAge"] : "60");
        setRetirementMonthlyIncome(typeof value["retirementIncome"] === "string" ? value["retirementIncome"] : "3000");
        setRetirementInssBenefit(typeof value["inssBenefit"] === "string" ? value["inssBenefit"] : "0");
        setRetirementInflationRate(typeof value["inflationRate"] === "string" ? value["inflationRate"] : "4");
      }
      if (typeof data["retirementProgress"] === "string") setRetirementProgressSnapshots(parse(data["retirementProgress"], []) as { year: number; age: number; portfolio: number; recordedAt: string }[]);
      if (typeof data["investmentIncomes"] === "string") setInvestmentIncomes(parse(data["investmentIncomes"], []) as InvestmentIncome[]);
      if (typeof data["investmentHistory"] === "string") setInvestmentSnapshots(parse(data["investmentHistory"], []) as InvestmentSnapshot[]);
      if (typeof data["netWorth"] === "string") setNetWorthSnapshots(parse(data["netWorth"], []) as NetWorthSnapshot[]);
      setBudgetLoaded(true); setDebtsLoaded(true); setAssetsLoaded(true); setInvestmentsLoaded(true);
      setPassiveIncomeGoalLoaded(true); setFinancialIndependenceLoaded(true); setRetirementProgressLoaded(true);
      setInvestmentIncomesLoaded(true); setInvestmentSnapshotsLoaded(true); setNetWorthSnapshotsLoaded(true);
    };
    void (async () => {
      try {
        const remote = await getUserFinancialData(session.user.id);
        if (!active) return;
        if (remote?.dados && Object.keys(remote.dados).length > 0) {
          hydrate(remote.dados);
        } else {
          const local = readLocal();
          if (Object.keys(local).length > 0) await saveUserFinancialData(session.user.id, local);
        }
        if (active) { setFinancialCloudLoaded(true); setCloudError(""); }
      } catch (error) {
        if (active) setCloudError(error instanceof Error ? error.message : "Não foi possível sincronizar seus dados financeiros na nuvem.");
      }
    })();
    return () => { active = false; };
  }, [session?.user.id]);

  useEffect(() => { if (!session) return; const saved = window.localStorage.getItem(`conta-clara-budget:${session.user.id}`); const parsed = saved === null ? 4200 : Number(saved); setBudget(Number.isFinite(parsed) && parsed > 0 ? parsed : 4200); setBudgetLoaded(true); }, [session?.user.id]);
  useEffect(() => { if (session && budgetLoaded) window.localStorage.setItem(`conta-clara-budget:${session.user.id}`, String(budget)); }, [budget, budgetLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    let active = true;
    setCategoryBudgetsLoaded(false);
    getCategoryBudgets().then(rows => {
      if (active) {
        setCategoryBudgets(rows.map(row => ({ id: row.id, category: row.categoria, month: row.mes, limit: Number(row.limite) })));
        setCloudError("");
      }
    }).catch(error => {
      if (active) setCloudError(error instanceof Error ? error.message : "Não foi possível carregar os orçamentos por categoria.");
    }).finally(() => { if (active) setCategoryBudgetsLoaded(true); });
    return () => { active = false; };
  }, [session?.user.id]);
  useEffect(() => {
    if (!session) return;
    let active = true;
    setGoalsLoaded(false);
    const storageKey = `conta-clara-goals:${session.user.id}`;
    let localGoals: Goal[] = [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) as Goal[] : [];
      localGoals = Array.isArray(parsed) ? parsed.filter(g => g && typeof g.id === "string" && typeof g.name === "string" && Number.isFinite(g.target) && Number.isFinite(g.saved)) : [];
    } catch { localGoals = []; }
    setGoals(localGoals);
    const syncGoals = async () => {
      try {
        let remoteRows = await getGoals();
        let remoteGoals = remoteRows.map(fromGoal);
        const remoteIds = new Set(remoteGoals.map(goal => goal.id));
        const signatures = new Map<string, number>();
        remoteGoals.forEach(goal => signatures.set(goalSignature(goal), (signatures.get(goalSignature(goal)) || 0) + 1));
        const pending = localGoals.filter(goal => {
          if (remoteIds.has(goal.id)) return false;
          const signature = goalSignature(goal);
          const matches = signatures.get(signature) || 0;
          if (matches > 0) { signatures.set(signature, matches - 1); return false; }
          return true;
        });
        if (pending.length > 0) {
          await insertGoals(pending.map(goal => ({ nome: goal.name, valor_objetivo: goal.target, valor_guardado: goal.saved, prazo: goal.deadline || null })), session.user.id);
          remoteRows = await getGoals();
          remoteGoals = remoteRows.map(fromGoal);
        }
        if (active) { setGoals(remoteGoals); setCloudError(""); }
      } catch (error) {
        if (active) {
          setGoals(localGoals);
          setCloudError(error instanceof Error ? error.message : "Não foi possível sincronizar suas metas.");
        }
      } finally {
        if (active) setGoalsLoaded(true);
      }
    };
    void syncGoals();
    return () => { active = false; };
  }, [session?.user.id]);
  useEffect(() => { if (session && goalsLoaded) window.localStorage.setItem(`conta-clara-goals:${session.user.id}`, JSON.stringify(goals)); }, [goals, goalsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setDebtsLoaded(false);
    try {
      const raw = window.localStorage.getItem(`conta-clara-debts:${session.user.id}`);
      const parsed = raw ? JSON.parse(raw) as Debt[] : [];
      setDebts(Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === "string" && typeof item.name === "string" && Number.isFinite(item.remainingAmount)) : []);
    } catch { setDebts([]); }
    setDebtsLoaded(true);
  }, [session?.user.id]);
  useEffect(() => {
    if (session && debtsLoaded) window.localStorage.setItem(`conta-clara-debts:${session.user.id}`, JSON.stringify(debts));
  }, [debts, debtsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setAssetsLoaded(false);
    try {
      const raw = window.localStorage.getItem(`conta-clara-assets:${session.user.id}`);
      const parsed = raw ? JSON.parse(raw) as Asset[] : [];
      setAssets(Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === "string" && typeof item.name === "string" && Number.isFinite(item.value) && item.value >= 0) : []);
    } catch { setAssets([]); }
    setAssetsLoaded(true);
  }, [session?.user.id]);
  useEffect(() => { if (session && assetsLoaded) window.localStorage.setItem(`conta-clara-assets:${session.user.id}`, JSON.stringify(assets)); }, [assets, assetsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setInvestmentsLoaded(false);
    try {
      const raw = window.localStorage.getItem(`conta-clara-investments:${session.user.id}`);
      const parsed = raw ? JSON.parse(raw) as Investment[] : [];
      setInvestments(Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === "string" && typeof item.name === "string" && Number.isFinite(item.investedAmount) && item.investedAmount >= 0 && Number.isFinite(item.currentValue) && item.currentValue >= 0) : []);
    } catch { setInvestments([]); }
    setInvestmentsLoaded(true);
  }, [session?.user.id]);
  useEffect(() => { if (session && investmentsLoaded) window.localStorage.setItem(`conta-clara-investments:${session.user.id}`, JSON.stringify(investments)); }, [investments, investmentsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setPassiveIncomeGoalLoaded(false);
    const saved = window.localStorage.getItem(`conta-clara-passive-income-goal:${session.user.id}`);
    const parsed = saved === null ? 3000 : Number(saved);
    setPassiveIncomeGoal(Number.isFinite(parsed) && parsed > 0 ? String(parsed) : "3000");
    setPassiveIncomeGoalLoaded(true);
  }, [session?.user.id]);
  useEffect(() => {
    if (session && passiveIncomeGoalLoaded) window.localStorage.setItem(`conta-clara-passive-income-goal:${session.user.id}`, passiveIncomeGoal);
  }, [passiveIncomeGoal, passiveIncomeGoalLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setFinancialIndependenceLoaded(false);
    try {
      const saved = window.localStorage.getItem(`conta-clara-financial-independence:${session.user.id}`);
      const parsed = saved ? JSON.parse(saved) as { monthlyExpense?: string; withdrawalRate?: string; currentAge?: string; targetAge?: string; retirementIncome?: string; inssBenefit?: string; inflationRate?: string } : {};
      setFinancialIndependenceExpense(typeof parsed.monthlyExpense === "string" && Number(parsed.monthlyExpense) > 0 ? parsed.monthlyExpense : "3000");
      setFinancialIndependenceRate(typeof parsed.withdrawalRate === "string" && Number(parsed.withdrawalRate) > 0 ? parsed.withdrawalRate : "4");
      setRetirementCurrentAge(typeof parsed.currentAge === "string" ? parsed.currentAge : "30");
      setRetirementTargetAge(typeof parsed.targetAge === "string" ? parsed.targetAge : "60");
      setRetirementMonthlyIncome(typeof parsed.retirementIncome === "string" && Number(parsed.retirementIncome) > 0 ? parsed.retirementIncome : "3000");
      setRetirementInssBenefit(typeof parsed.inssBenefit === "string" && Number(parsed.inssBenefit) >= 0 ? parsed.inssBenefit : "0");
      setRetirementInflationRate(typeof parsed.inflationRate === "string" && Number(parsed.inflationRate) >= 0 ? parsed.inflationRate : "4");
    } catch {
      setFinancialIndependenceExpense("3000");
      setFinancialIndependenceRate("4");
      setRetirementCurrentAge("30");
      setRetirementTargetAge("60");
      setRetirementMonthlyIncome("3000");
      setRetirementInssBenefit("0");
      setRetirementInflationRate("4");
    }
    setFinancialIndependenceLoaded(true);
  }, [session?.user.id]);
  useEffect(() => {
    if (session && financialIndependenceLoaded) window.localStorage.setItem(`conta-clara-financial-independence:${session.user.id}`, JSON.stringify({ monthlyExpense: financialIndependenceExpense, withdrawalRate: financialIndependenceRate, currentAge: retirementCurrentAge, targetAge: retirementTargetAge, retirementIncome: retirementMonthlyIncome, inssBenefit: retirementInssBenefit, inflationRate: retirementInflationRate }));
  }, [financialIndependenceExpense, financialIndependenceRate, retirementCurrentAge, retirementTargetAge, retirementMonthlyIncome, retirementInssBenefit, retirementInflationRate, financialIndependenceLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setRetirementProgressLoaded(false);
    try {
      const saved = window.localStorage.getItem(`conta-clara-retirement-progress:${session.user.id}`);
      const parsed = saved ? JSON.parse(saved) : [];
      setRetirementProgressSnapshots(Array.isArray(parsed) ? parsed.filter(item => Number.isInteger(item.year) && Number.isFinite(item.age) && Number.isFinite(item.portfolio)) : []);
    } catch { setRetirementProgressSnapshots([]); }
    setRetirementProgressLoaded(true);
  }, [session?.user.id]);
  useEffect(() => {
    if (!session || !retirementProgressLoaded || !financialIndependenceLoaded || !investmentsLoaded) return;
    const year = new Date().getFullYear();
    const age = Math.max(18, Math.min(100, Math.floor(Number(retirementCurrentAge) || 18)));
    const portfolio = investments.reduce((sum, item) => sum + item.currentValue, 0);
    setRetirementProgressSnapshots(previous => {
      const next = [...previous.filter(item => item.year !== year), { year, age, portfolio, recordedAt: new Date().toISOString() }].sort((a,b) => a.year-b.year).slice(-30);
      window.localStorage.setItem(`conta-clara-retirement-progress:${session.user.id}`, JSON.stringify(next));
      return next;
    });
  }, [session?.user.id, retirementProgressLoaded, financialIndependenceLoaded, investmentsLoaded, investments, retirementCurrentAge]);
  useEffect(() => {
    if (!session) return;
    setInvestmentIncomesLoaded(false);
    try {
      const raw = window.localStorage.getItem(`conta-clara-investment-incomes:${session.user.id}`);
      const parsed = raw ? JSON.parse(raw) as InvestmentIncome[] : [];
      setInvestmentIncomes(Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === "string" && typeof item.investmentId === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(item.date) && Number.isFinite(item.amount) && item.amount > 0 && ["dividendo","juros","rendimento"].includes(item.kind)) : []);
    } catch { setInvestmentIncomes([]); }
    setInvestmentIncomesLoaded(true);
  }, [session?.user.id]);
  useEffect(() => { if (session && investmentIncomesLoaded) window.localStorage.setItem(`conta-clara-investment-incomes:${session.user.id}`, JSON.stringify(investmentIncomes)); }, [investmentIncomes, investmentIncomesLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setInvestmentSnapshotsLoaded(false);
    try {
      const raw = window.localStorage.getItem(`conta-clara-investment-history:${session.user.id}`);
      const parsed = raw ? JSON.parse(raw) as InvestmentSnapshot[] : [];
      setInvestmentSnapshots(Array.isArray(parsed) ? parsed.filter(item => item && /^\\d{4}-\\d{2}$/.test(item.month) && Number.isFinite(item.invested) && Number.isFinite(item.current) && Number.isFinite(item.gain) && Number.isFinite(item.returnPercent)) : []);
    } catch { setInvestmentSnapshots([]); }
    setInvestmentSnapshotsLoaded(true);
  }, [session?.user.id]);
  useEffect(() => {
    if (session && investmentSnapshotsLoaded) window.localStorage.setItem(`conta-clara-investment-history:${session.user.id}`, JSON.stringify(investmentSnapshots));
  }, [investmentSnapshots, investmentSnapshotsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session || !investmentsLoaded || !investmentSnapshotsLoaded) return;
    const invested = investments.reduce((sum, item) => sum + item.investedAmount, 0);
    const current = investments.reduce((sum, item) => sum + item.currentValue, 0);
    const gain = current - invested;
    const month = localDateInput().slice(0, 7);
    const snapshot: InvestmentSnapshot = { month, invested, current, gain, returnPercent: invested > 0 ? gain / invested * 100 : 0 };
    setInvestmentSnapshots(previous => [...previous.filter(item => item.month !== month), snapshot].sort((a, b) => a.month.localeCompare(b.month)).slice(-24));
  }, [investments, investmentsLoaded, investmentSnapshotsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session) return;
    setNetWorthSnapshotsLoaded(false);
    try {
      const raw = window.localStorage.getItem(`conta-clara-net-worth:${session.user.id}`);
      const parsed = raw ? JSON.parse(raw) as NetWorthSnapshot[] : [];
      setNetWorthSnapshots(Array.isArray(parsed) ? parsed.filter(item => item && /^\d{4}-\d{2}$/.test(item.month) && Number.isFinite(item.assets) && Number.isFinite(item.debts) && Number.isFinite(item.netWorth)) : []);
    } catch { setNetWorthSnapshots([]); }
    setNetWorthSnapshotsLoaded(true);
  }, [session?.user.id]);
  useEffect(() => { if (session && netWorthSnapshotsLoaded) window.localStorage.setItem(`conta-clara-net-worth:${session.user.id}`, JSON.stringify(netWorthSnapshots)); }, [netWorthSnapshots, netWorthSnapshotsLoaded, session?.user.id]);
  useEffect(() => {
    if (!session || !financialCloudLoaded || !budgetLoaded || !debtsLoaded || !assetsLoaded || !investmentsLoaded || !passiveIncomeGoalLoaded || !financialIndependenceLoaded || !retirementProgressLoaded || !investmentIncomesLoaded || !investmentSnapshotsLoaded || !netWorthSnapshotsLoaded) return;
    const timer = window.setTimeout(() => {
      const dados = {
        budget: String(budget),
        debts: JSON.stringify(debts),
        assets: JSON.stringify(assets),
        investments: JSON.stringify(investments),
        passiveIncomeGoal,
        financialIndependence: JSON.stringify({ monthlyExpense: financialIndependenceExpense, withdrawalRate: financialIndependenceRate, currentAge: retirementCurrentAge, targetAge: retirementTargetAge, retirementIncome: retirementMonthlyIncome, inssBenefit: retirementInssBenefit, inflationRate: retirementInflationRate }),
        retirementProgress: JSON.stringify(retirementProgressSnapshots),
        investmentIncomes: JSON.stringify(investmentIncomes),
        investmentHistory: JSON.stringify(investmentSnapshots),
        netWorth: JSON.stringify(netWorthSnapshots),
      };
      void saveUserFinancialData(session.user.id, dados).catch(error => setCloudError(error instanceof Error ? error.message : "Falha ao sincronizar dados financeiros."));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [session?.user.id, financialCloudLoaded, budget, budgetLoaded, debts, debtsLoaded, assets, assetsLoaded, investments, investmentsLoaded, passiveIncomeGoal, passiveIncomeGoalLoaded, financialIndependenceExpense, financialIndependenceRate, retirementCurrentAge, retirementTargetAge, retirementMonthlyIncome, retirementInssBenefit, retirementInflationRate, financialIndependenceLoaded, retirementProgressSnapshots, retirementProgressLoaded, investmentIncomes, investmentIncomesLoaded, investmentSnapshots, investmentSnapshotsLoaded, netWorthSnapshots, netWorthSnapshotsLoaded]);

  useEffect(() => {
    if (!session || !assetsLoaded || !debtsLoaded || !netWorthSnapshotsLoaded) return;
    const month = localDateInput().slice(0, 7);
    const assetTotal = assets.reduce((sum, asset) => sum + asset.value, 0);
    const debtTotal = debts.reduce((sum, debt) => sum + debt.remainingAmount, 0);
    const snapshot = { month, assets: assetTotal, debts: debtTotal, netWorth: assetTotal - debtTotal };
    setNetWorthSnapshots(current => [...current.filter(item => item.month !== month), snapshot].sort((a, b) => a.month.localeCompare(b.month)).slice(-24));
  }, [assets, debts, assetsLoaded, debtsLoaded, netWorthSnapshotsLoaded, session?.user.id]);
  const [kind, setKind] = useState<Kind>("saída");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Alimentação");
  const [date, setDate] = useState(localDateInput);
  const currentMonth = localDateInput().slice(0, 7);
  const investmentCategoryData = useMemo(() => {
    const totals = new Map<string, { category: string; invested: number; current: number }>();
    investments.forEach(item => {
      const entry = totals.get(item.category) || { category: item.category, invested: 0, current: 0 };
      entry.invested += item.investedAmount;
      entry.current += item.currentValue;
      totals.set(item.category, entry);
    });
    return Array.from(totals.values()).sort((a, b) => b.current - a.current);
  }, [investments]);
  const investmentIncomeSummary = useMemo(() => {
    const currentMonth = localDateInput().slice(0, 7);
    const total = investmentIncomes.reduce((sum, item) => sum + item.amount, 0);
    const monthTotal = investmentIncomes.filter(item => item.date.slice(0, 7) === currentMonth).reduce((sum, item) => sum + item.amount, 0);
    const byInvestment = investments.map(investment => ({ name: investment.name, amount: investmentIncomes.filter(item => item.investmentId === investment.id).reduce((sum, item) => sum + item.amount, 0) })).filter(item => item.amount > 0).sort((a,b) => b.amount-a.amount);
    const months = Array.from({length:6},(_,index)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+index);const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;return {month:key,label:d.toLocaleDateString("pt-BR",{month:"short",year:"2-digit"}).replace(".",""),amount:investmentIncomes.filter(item=>item.date.slice(0,7)===key).reduce((sum,item)=>sum+item.amount,0)};});
    return { total, monthTotal, byInvestment, months };
  }, [investmentIncomes, investments]);
  const investmentIncomeProjection = useMemo(() => {
    const initial = investments.reduce((sum, item) => sum + item.currentValue, 0);
    const monthly = Math.max(0, Number(incomeProjectionMonthly) || 0);
    const annualRate = Math.max(0, Number(incomeProjectionRate) || 0);
    const months = Math.min(360, Math.max(1, Math.floor(Number(incomeProjectionMonths) || 1)));
    const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    let balance = initial;
    const points = [{ period: "Hoje", balance, monthlyIncome: balance * annualRate / 1200 }];
    for (let month = 1; month <= months; month += 1) {
      balance = balance * (1 + monthlyRate) + monthly;
      if (month % Math.max(1, Math.ceil(months / 12)) === 0 || month === months) points.push({ period: `${month} m`, balance, monthlyIncome: balance * annualRate / 1200 });
    }
    const contributed = initial + monthly * months;
    return { initial, monthly, annualRate, months, balance, contributed, earnings: balance - contributed, estimatedMonthlyIncome: balance * annualRate / 1200, points };
  }, [investments, incomeProjectionMonthly, incomeProjectionRate, incomeProjectionMonths]);
  const passiveIncomeGoalProgress = useMemo(() => {
    const target = Math.max(0, Number(passiveIncomeGoal) || 0);
    const annualRate = Math.max(0, Number(incomeProjectionRate) || 0);
    const currentPortfolio = investments.reduce((sum, item) => sum + item.currentValue, 0);
    const projectedMonthly = investmentIncomeProjection.estimatedMonthlyIncome;
    const currentMonthly = currentPortfolio * annualRate / 1200;
    const requiredPortfolio = annualRate > 0 ? target * 1200 / annualRate : 0;
    const progress = target > 0 ? Math.min(100, currentMonthly / target * 100) : 0;
    return { target, currentPortfolio, currentMonthly, projectedMonthly, requiredPortfolio, progress, remainingCapital: Math.max(0, requiredPortfolio - currentPortfolio), remainingIncome: Math.max(0, target - currentMonthly) };
  }, [passiveIncomeGoal, incomeProjectionRate, investments, investmentIncomeProjection.estimatedMonthlyIncome]);
  const financialIndependencePlan = useMemo(() => {
    const monthlyExpense = Math.max(0, Number(financialIndependenceExpense) || 0);
    const withdrawalRate = Math.max(0, Number(financialIndependenceRate) || 0);
    const currentPortfolio = investments.reduce((sum, item) => sum + item.currentValue, 0);
    const annualExpense = monthlyExpense * 12;
    const requiredCapital = withdrawalRate > 0 ? annualExpense / (withdrawalRate / 100) : 0;
    const projectedPortfolio = investmentIncomeProjection.balance;
    const progress = requiredCapital > 0 ? Math.min(100, currentPortfolio / requiredCapital * 100) : 0;
    const projectedProgress = requiredCapital > 0 ? Math.min(100, projectedPortfolio / requiredCapital * 100) : 0;
    return { monthlyExpense, withdrawalRate, annualExpense, currentPortfolio, requiredCapital, projectedPortfolio, progress, projectedProgress, capitalGap: Math.max(0, requiredCapital - currentPortfolio), projectedGap: Math.max(0, requiredCapital - projectedPortfolio) };
  }, [financialIndependenceExpense, financialIndependenceRate, investments, investmentIncomeProjection.balance]);
  const retirementPlan = useMemo(() => {
    const currentAge = Math.max(18, Math.min(100, Math.floor(Number(retirementCurrentAge) || 18)));
    const targetAge = Math.max(18, Math.min(100, Math.floor(Number(retirementTargetAge) || 18)));
    const monthlyIncome = Math.max(0, Number(retirementMonthlyIncome) || 0);
    const inssBenefit = Math.max(0, Number(retirementInssBenefit) || 0);
    const monthlyIncomeGap = Math.max(0, monthlyIncome - inssBenefit);
    const annualWithdrawalRate = Math.max(0, Number(financialIndependenceRate) || 0);
    const annualInflationRate = Math.max(0, Number(retirementInflationRate) || 0);
    const monthsUntilRetirement = Math.max(0, (targetAge - currentAge) * 12);
    const inflationFactor = Math.pow(1 + annualInflationRate / 100, monthsUntilRetirement / 12);
    const futureMonthlyIncomeGap = monthlyIncomeGap * inflationFactor;
    const requiredCapitalToday = annualWithdrawalRate > 0 ? monthlyIncomeGap * 12 / (annualWithdrawalRate / 100) : 0;
    const requiredCapital = requiredCapitalToday * inflationFactor;
    const currentCapital = investments.reduce((sum, item) => sum + item.currentValue, 0);
    const monthlyContribution = Math.max(0, Number(incomeProjectionMonthly) || 0);
    const annualReturn = Math.max(0, Number(incomeProjectionRate) || 0);
    const monthlyRate = Math.pow(1 + annualReturn / 100, 1 / 12) - 1;
    let projectedCapital = currentCapital;
    const retirementEvolution: { age: number; nominal: number; todayValue: number; inflationAdjustedGoal: number }[] = [{ age: currentAge, nominal: currentCapital, todayValue: currentCapital, inflationAdjustedGoal: requiredCapitalToday }];
    for (let month = 1; month <= Math.min(monthsUntilRetirement, 1200); month += 1) {
      projectedCapital = projectedCapital * (1 + monthlyRate) + monthlyContribution;
      if (month % 12 === 0 || month === monthsUntilRetirement) {
        const factor = Math.pow(1 + annualInflationRate / 100, month / 12);
        retirementEvolution.push({ age: currentAge + month / 12, nominal: projectedCapital, todayValue: projectedCapital / factor, inflationAdjustedGoal: requiredCapitalToday * factor });
      }
    }
    const projectedMonthlyIncome = projectedCapital * (annualWithdrawalRate / 100) / 12;
    const projectedCapitalToday = projectedCapital / inflationFactor;
    const projectedMonthlyIncomeToday = projectedMonthlyIncome / inflationFactor;
    const retirementScenarios = [
      { key: "pessimista", label: "Pessimista", annualReturn: Math.max(0, annualReturn - 2), annualInflation: annualInflationRate + 2 },
      { key: "realista", label: "Realista", annualReturn, annualInflation: annualInflationRate },
      { key: "otimista", label: "Otimista", annualReturn: annualReturn + 2, annualInflation: Math.max(0, annualInflationRate - 1) },
    ].map(scenario => {
      const scenarioMonthlyRate = Math.pow(1 + scenario.annualReturn / 100, 1 / 12) - 1;
      let balance = currentCapital;
      for (let month = 0; month < Math.min(monthsUntilRetirement, 1200); month += 1) balance = balance * (1 + scenarioMonthlyRate) + monthlyContribution;
      const scenarioInflationFactor = Math.pow(1 + scenario.annualInflation / 100, monthsUntilRetirement / 12);
      const scenarioRequiredCapital = requiredCapitalToday * scenarioInflationFactor;
      const scenarioMonthlyIncome = balance * (annualWithdrawalRate / 100) / 12;
      return { ...scenario, balance, todayValue: balance / scenarioInflationFactor, requiredCapital: scenarioRequiredCapital, monthlyIncome: scenarioMonthlyIncome, monthlyIncomeToday: scenarioMonthlyIncome / scenarioInflationFactor, reached: balance >= scenarioRequiredCapital, gap: Math.max(0, scenarioRequiredCapital - balance) };
    });
    const futureCurrentCapital = currentCapital * Math.pow(1 + monthlyRate, monthsUntilRetirement);
    const remainingTarget = Math.max(0, requiredCapital - futureCurrentCapital);
    const requiredMonthlyContribution = monthsUntilRetirement > 0
      ? monthlyRate > 0
        ? remainingTarget * monthlyRate / (Math.pow(1 + monthlyRate, monthsUntilRetirement) - 1)
        : remainingTarget / monthsUntilRetirement
      : remainingTarget > 0 ? null : 0;
    const currentMonthlyContribution = Math.max(0, Number(incomeProjectionMonthly) || 0);
    const targetCapitalAtMonth = (month: number) => requiredCapitalToday * Math.pow(1 + annualInflationRate / 100, month / 12);
    let earliestRetirementMonths = targetCapitalAtMonth(0) <= currentCapital ? 0 : null;
    let earliestRetirementCapital = currentCapital;
    if (earliestRetirementMonths === null) {
      for (let month = 1; month <= 1200; month += 1) {
        earliestRetirementCapital = earliestRetirementCapital * (1 + monthlyRate) + currentMonthlyContribution;
        if (earliestRetirementCapital >= targetCapitalAtMonth(month)) {
          earliestRetirementMonths = month;
          break;
        }
      }
    }
    const earliestRetirementAge = earliestRetirementMonths === null ? null : currentAge + Math.ceil(earliestRetirementMonths / 12);
    return { currentAge, targetAge, monthlyIncome, inssBenefit, monthlyIncomeGap, annualInflationRate, inflationFactor, futureMonthlyIncomeGap, monthsUntilRetirement, requiredCapitalToday, requiredCapital, currentCapital, projectedCapital, projectedCapitalToday, projectedMonthlyIncome, projectedMonthlyIncomeToday, retirementEvolution, retirementScenarios, requiredMonthlyContribution, currentMonthlyContribution, contributionDifference: requiredMonthlyContribution === null ? null : Math.max(0, requiredMonthlyContribution - currentMonthlyContribution), gap: Math.max(0, requiredCapital - projectedCapital), earliestRetirementMonths, earliestRetirementCapital, earliestRetirementAge, reached: projectedCapital >= requiredCapital, valid: targetAge > currentAge && monthlyIncome > 0 && annualWithdrawalRate > 0 };
  }, [retirementCurrentAge, retirementTargetAge, retirementMonthlyIncome, retirementInssBenefit, retirementInflationRate, financialIndependenceRate, investments, incomeProjectionMonthly, incomeProjectionRate]);
  const financialIndependenceTimeline = useMemo(() => {
    const target = financialIndependencePlan.requiredCapital;
    const initial = financialIndependencePlan.currentPortfolio;
    const monthly = Math.max(0, Number(incomeProjectionMonthly) || 0);
    const annualRate = Math.max(0, Number(incomeProjectionRate) || 0);
    const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    if (target <= 0) return { valid: false, reachedNow: false, reachable: false, months: 0, balance: initial };
    if (initial >= target) return { valid: true, reachedNow: true, reachable: true, months: 0, balance: initial };
    let balance = initial;
    let months = 0;
    while (balance < target && months < 1200) {
      balance = balance * (1 + monthlyRate) + monthly;
      months += 1;
      if (!Number.isFinite(balance)) break;
    }
    return { valid: true, reachedNow: false, reachable: balance >= target, months, balance };
  }, [financialIndependencePlan.requiredCapital, financialIndependencePlan.currentPortfolio, incomeProjectionMonthly, incomeProjectionRate]);
  const investmentHistoryData = useMemo(() => investmentSnapshots.slice(-6).map(item => ({
    ...item,
    monthLabel: new Date(Number(item.month.slice(0, 4)), Number(item.month.slice(5, 7)) - 1, 1).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", ""),
  })), [investmentSnapshots]);
  const investmentSimulation = useMemo(() => {
    const initial = Math.max(0, Number(simulationInitial) || 0);
    const monthly = Math.max(0, Number(simulationMonthly) || 0);
    const annualRate = Math.max(0, Number(simulationAnnualRate) || 0);
    const months = Math.min(360, Math.max(1, Math.floor(Number(simulationMonths) || 1)));
    const monthlyRate = Math.pow(1 + annualRate / 100, 1 / 12) - 1;
    let balance = initial;
    const points = [{ month: "Hoje", balance, contributed: initial, earnings: 0 }];
    for (let month = 1; month <= months; month += 1) {
      balance = balance * (1 + monthlyRate) + monthly;
      const contributed = initial + monthly * month;
      points.push({ month: String(month), balance, contributed, earnings: balance - contributed });
    }
    const invested = initial + monthly * months;
    return { points, months, invested, balance, earnings: balance - invested, monthlyRate };
  }, [simulationInitial, simulationMonthly, simulationAnnualRate, simulationMonths]);
  const investmentComparison = useMemo(() => {
    const initial = Math.max(0, Number(simulationInitial) || 0);
    const monthly = Math.max(0, Number(simulationMonthly) || 0);
    const months = Math.min(360, Math.max(1, Math.floor(Number(simulationMonths) || 1)));
    const scenarios = [
      { name: "CDB", rate: Math.max(0, Number(compareCdbRate) || 0) },
      { name: "Tesouro Selic", rate: Math.max(0, Number(compareTreasuryRate) || 0) },
      { name: "Poupança", rate: Math.max(0, Number(compareSavingsRate) || 0) },
      { name: "LCI / LCA", rate: Math.max(0, Number(compareLciRate) || 0) },
    ];
    const invested = initial + monthly * months;
    return scenarios.map(scenario => {
      const monthlyRate = Math.pow(1 + scenario.rate / 100, 1 / 12) - 1;
      let balance = initial;
      for (let month = 1; month <= months; month += 1) balance = balance * (1 + monthlyRate) + monthly;
      return { ...scenario, balance, earnings: balance - invested, invested };
    }).sort((a, b) => b.balance - a.balance);
  }, [simulationInitial, simulationMonthly, simulationMonths, compareCdbRate, compareTreasuryRate, compareSavingsRate, compareLciRate]);
  const monthItems = items.filter(x => x.date.slice(0, 7) === currentMonth);
  const selectedReportItems = items.filter(item => item.date.slice(0, 7) === selectedReportMonth).sort((a, b) => a.date.localeCompare(b.date));
  const selectedReportIncome = selectedReportItems.filter(item => item.kind === "entrada").reduce((sum, item) => sum + item.amount, 0);
  const selectedReportExpenses = selectedReportItems.filter(item => item.kind === "saída").reduce((sum, item) => sum + item.amount, 0);
  const selectedReportCategories = Array.from(selectedReportItems.filter(item => item.kind === "saída").reduce((map, item) => map.set(item.category || "Outros", (map.get(item.category || "Outros") || 0) + item.amount), new Map<string, number>()), ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const selectedReportLabel = new Date(Number(selectedReportMonth.slice(0, 4)), Number(selectedReportMonth.slice(5, 7)) - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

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
  const unusualCategorySpending = useMemo(() => {
    const today = localDateInput();
    const dayNumber = Number(today.slice(8, 10));
    const previousMonthDate = new Date(Number(currentMonth.slice(0, 4)), Number(currentMonth.slice(5, 7)) - 2, 1);
    const previousMonth = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, "0")}`;
    const previousMonthLastDay = new Date(previousMonthDate.getFullYear(), previousMonthDate.getMonth() + 1, 0).getDate();
    const comparisonDay = Math.min(dayNumber, previousMonthLastDay);
    const cutoff = `${previousMonth}-${String(comparisonDay).padStart(2, "0")}`;
    const sumByCategory = (month: string, endDate?: string) => {
      const totals = new Map<string, number>();
      items.filter(item => item.kind === "saída" && item.date.slice(0, 7) === month && (!endDate || item.date <= endDate))
        .forEach(item => totals.set(item.category, (totals.get(item.category) || 0) + item.amount));
      return totals;
    };
    const currentTotals = sumByCategory(currentMonth, today);
    const previousTotals = sumByCategory(previousMonth, cutoff);
    return Array.from(new Set([...currentTotals.keys(), ...previousTotals.keys()]))
      .map(category => {
        const current = currentTotals.get(category) || 0;
        const previous = previousTotals.get(category) || 0;
        const increase = current - previous;
        const percentIncrease = previous > 0 ? Math.round(increase / previous * 100) : 0;
        return { category, current, previous, increase, percentIncrease, isNew: previous === 0 && current > 0 };
      })
      .filter(item => item.increase >= 50 && (item.isNew || item.percentIncrease >= 20))
      .sort((a, b) => b.increase - a.increase);
  }, [items, currentMonth]);
  const budgetHistory = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + index, 1);
    const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
    const planned = categoryBudgets.filter(item => item.month.slice(0, 7) === key).reduce((sum, item) => sum + item.limit, 0);
    const spent = items.filter(item => item.kind === "saída" && item.date.slice(0, 7) === key).reduce((sum, item) => sum + item.amount, 0);
    return { month: monthDate.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), planned, spent };
  }), [categoryBudgets, items]);
  const netWorthHistory = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + index, 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const snapshot = netWorthSnapshots.find(item => item.month === month);
    return { month, label: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), snapshot };
  });
  const netWorthScale = Math.max(1, ...netWorthHistory.map(item => Math.abs(item.snapshot?.netWorth || 0)));
  const currentNetWorth = assets.reduce((sum, asset) => sum + asset.value, 0) - debts.reduce((sum, debt) => sum + debt.remainingAmount, 0);
  const previousNetWorth = [...netWorthSnapshots].filter(item => item.month < localDateInput().slice(0, 7)).sort((a, b) => b.month.localeCompare(a.month))[0];
  const netWorthChange = previousNetWorth ? currentNetWorth - previousNetWorth.netWorth : null;
  const todayLabel = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const forecastDate = new Date();
  const daysInCurrentMonth = new Date(forecastDate.getFullYear(), forecastDate.getMonth() + 1, 0).getDate();
  const elapsedDays = Math.max(1, Number(localDateInput().slice(8, 10)));
  const averageDailyExpense = expenses / elapsedDays;
  const projectedMonthlyExpense = averageDailyExpense * daysInCurrentMonth;
  const projectedBudgetDifference = budget - projectedMonthlyExpense;
  const categoryExpenses = useMemo(() => { const totals = new Map<string, number>(); monthItems.filter(x => x.kind === "saída").forEach(x => totals.set(x.category, (totals.get(x.category) || 0) + x.amount)); return Array.from(totals, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value); }, [items, currentMonth]);
  const financialTips = useMemo(() => {
    const tips: { title: string; message: string; tone: "warning" | "success" | "info" }[] = [];
    if (expenses > budget) {
      tips.push({ title: "Reveja os gastos deste mês", message: `Você ultrapassou seu orçamento geral em ${money(expenses - budget)}. Priorize despesas essenciais e adie compras não urgentes.`, tone: "warning" });
    } else if (projectedMonthlyExpense > budget && expenses > 0) {
      tips.push({ title: "Ajuste o ritmo das despesas", message: `Mantendo a média atual, os gastos podem passar do limite em ${money(projectedMonthlyExpense - budget)}. Reduza despesas variáveis nos próximos dias.`, tone: "warning" });
    } else if (budget > 0 && expenses / budget >= 0.8) {
      tips.push({ title: "Você está perto do limite", message: `Já utilizou ${Math.round(expenses / budget * 100)}% do orçamento. Confira os gastos antes de assumir novas despesas.`, tone: "warning" });
    }
    const categoryAlert = categoryBudgets
      .filter(item => item.month.slice(0, 7) === currentMonth)
      .map(item => {
        const spent = monthItems.filter(tx => tx.kind === "saída" && tx.category === item.category).reduce((sum, tx) => sum + tx.amount, 0);
        return { ...item, spent, percent: item.limit > 0 ? spent / item.limit * 100 : 0 };
      })
      .filter(item => item.percent >= 80)
      .sort((a, b) => b.percent - a.percent)[0];
    if (categoryAlert) {
      tips.push({ title: `Atenção à categoria ${categoryAlert.category}`, message: `Você já utilizou ${Math.round(categoryAlert.percent)}% do limite dessa categoria. Restam ${money(Math.max(0, categoryAlert.limit - categoryAlert.spent))}.`, tone: "warning" });
    }
    const biggestCategory = categoryExpenses[0];
    if (biggestCategory && biggestCategory.value > 0 && !tips.some(tip => tip.title.includes(biggestCategory.name))) {
      tips.push({ title: `Acompanhe ${biggestCategory.name}`, message: `É sua categoria com maior gasto neste mês: ${money(biggestCategory.value)}. Confira se há despesas que podem ser reduzidas.`, tone: "info" });
    }
    if (tips.length === 0) {
      tips.push({ title: "Continue nesse ritmo", message: "Seus gastos registrados estão dentro do orçamento. Mantenha o acompanhamento e reserve uma parte das entradas para suas metas.", tone: "success" });
      if (income > expenses && income > 0) tips.push({ title: "Fortaleça sua reserva", message: `A diferença entre entradas e saídas neste mês é de ${money(income - expenses)}. Considere direcionar uma parte para uma meta financeira.`, tone: "success" });
    }
    return tips.slice(0, 3);
  }, [expenses, budget, projectedMonthlyExpense, categoryBudgets, currentMonth, monthItems, categoryExpenses, income]);

  const percent = budget > 0 ? Math.min(100, Math.round(expenses / budget * 100)) : 0;
  const remainingBudget = Math.max(0, budget - expenses);
  const overBudget = expenses > budget;
  const budgetStatus = overBudget ? "danger" : percent >= 80 ? "warning" : "safe";
  const budgetColor = budgetStatus === "danger" ? "#d95b52" : budgetStatus === "warning" ? "#e3a23b" : "#07966d";
  const retirementAnnualGoalStatus = useMemo(() => {
    if (!retirementProgressLoaded || !investmentsLoaded || !retirementPlan.valid || retirementPlan.monthlyIncomeGap <= 0 || retirementPlan.requiredCapitalToday <= 0) return null;
    const currentAge = retirementPlan.currentAge;
    const currentYear = new Date().getFullYear();
    const snapshot = retirementProgressSnapshots.find(item => item.year === currentYear);
    const recordedPortfolio = snapshot?.portfolio ?? retirementPlan.currentCapital;
    const goalPoint = retirementPlan.retirementEvolution.reduce((closest, point) => !closest || Math.abs(point.age - currentAge) < Math.abs(closest.age - currentAge) ? point : closest, retirementPlan.retirementEvolution[0]);
    const goal = goalPoint?.inflationAdjustedGoal ?? retirementPlan.requiredCapitalToday;
    return { below: recordedPortfolio < goal, portfolio: recordedPortfolio, goal, difference: Math.abs(goal - recordedPortfolio), age: currentAge };
  }, [retirementProgressLoaded, investmentsLoaded, retirementPlan, retirementProgressSnapshots]);
  const notifications = useMemo(() => {
    const alerts: { id: string; title: string; message: string; tone: "danger" | "warning" | "info" }[] = [];
    if (overBudget) alerts.push({ id: "budget-over", title: "Orçamento ultrapassado", message: `Você gastou ${money(expenses - budget)} acima do limite mensal.`, tone: "danger" });
    if (retirementAnnualGoalStatus?.below) alerts.push({ id: "retirement-below-annual-goal", title: "Patrimônio abaixo da meta anual", message: `Na idade de ${retirementAnnualGoalStatus.age} anos, faltam ${money(retirementAnnualGoalStatus.difference)} para alcançar a meta planejada de ${money(retirementAnnualGoalStatus.goal)}. Patrimônio atual: ${money(retirementAnnualGoalStatus.portfolio)}.`, tone: "warning" });
    else if (percent >= 80) alerts.push({ id: "budget-warning", title: "Atenção ao orçamento", message: `Você já utilizou ${percent}% do limite mensal. Restam ${money(remainingBudget)}.`, tone: "warning" });
    if (categoryBudgetsLoaded) {
      categoryBudgets
        .filter(item => item.month.slice(0, 7) === currentMonth)
        .forEach(item => {
          const spent = items
            .filter(tx => tx.kind === "saída" && tx.category === item.category && tx.date.slice(0, 7) === currentMonth)
            .reduce((sum, tx) => sum + tx.amount, 0);
          const used = spent / item.limit * 100;
          if (used > 100) {
            alerts.push({ id: `category-budget-over-${item.id}`, title: `Limite ultrapassado: ${item.category}`, message: `Você gastou ${money(spent - item.limit)} acima do limite de ${money(item.limit)} nesta categoria.`, tone: "danger" });
          } else if (used >= 80) {
            alerts.push({ id: `category-budget-warning-${item.id}`, title: `Atenção: ${item.category}`, message: `Você já utilizou ${Math.floor(used)}% do limite. Restam ${money(item.limit - spent)}.`, tone: "warning" });
          }
        });
    }
    const today = localDateInput();
    const nextWeek = new Date(today + "T12:00:00");
    nextWeek.setDate(nextWeek.getDate() + 7);
    const weekLimit = `${nextWeek.getFullYear()}-${String(nextWeek.getMonth() + 1).padStart(2, "0")}-${String(nextWeek.getDate()).padStart(2, "0")}`;
    recurringItems.filter(item => item.active && item.kind === "saída" && item.nextDate <= weekLimit).forEach(item => {
      const when = item.nextDate < today ? "está vencida" : item.nextDate === today ? "vence hoje" : `está prevista para ${dateLabel(item.nextDate)}`;
      alerts.push({ id: `recurring-${item.id}-${item.nextDate}`, title: `Lembrete de pagamento: ${item.description}`, message: `${money(item.amount)} — ${when}.`, tone: item.nextDate <= today ? "warning" : "info" });
    });
    items.filter(item => item.kind === "saída" && item.date > today && item.date <= weekLimit).forEach(item => {
      alerts.push({ id: `scheduled-expense-${item.id}`, title: `Pagamento próximo: ${item.description}`, message: `${money(item.amount)} — programado para ${dateLabel(item.date)}.`, tone: "info" });
    });
    goals.filter(goal => goal.deadline && goal.deadline >= today && goal.deadline <= weekLimit && goal.saved < goal.target).forEach(goal => {
      const missing = Math.max(0, goal.target - goal.saved);
      alerts.push({ id: `goal-deadline-${goal.id}`, title: `Prazo da meta se aproximando: ${goal.name}`, message: `O prazo é ${dateLabel(goal.deadline)}. Faltam ${money(missing)} para alcançar essa meta.`, tone: "warning" });
    });
    return alerts;
  }, [overBudget, expenses, budget, percent, remainingBudget, recurringItems, categoryBudgets, categoryBudgetsLoaded, items, currentMonth, goals, retirementAnnualGoalStatus]);
  const visible = useMemo(() => items.filter(x => filter === "todas" || x.kind === filter).filter(x => categoryFilter === "todas" || x.category === categoryFilter).filter(x => !dateFrom || x.date >= dateFrom).filter(x => !dateTo || x.date <= dateTo).filter(x => (x.description + x.category).toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))).sort((a,b) => b.date.localeCompare(a.date)), [items, filter, categoryFilter, dateFrom, dateTo, query]);
  const expenseCategories = categories.filter(item => item !== "Renda" && item !== "Renda extra");
  const selectedBudgetItems = items.filter(item => item.date.slice(0, 7) === selectedBudgetMonth);
  const categoryBudgetRows = expenseCategories.map(name => {
    const saved = categoryBudgets.find(item => item.category === name && item.month.slice(0, 7) === selectedBudgetMonth);
    const spent = selectedBudgetItems.filter(item => item.kind === "saída" && item.category === name).reduce((sum, item) => sum + item.amount, 0);
    return { category: name, id: saved?.id || "", limit: saved?.limit || 0, spent, remaining: Math.max(0, (saved?.limit || 0) - spent) };
  });
  const selectedBudgetTotal = categoryBudgetRows.reduce((sum, row) => sum + row.limit, 0);
  const selectedBudgetSpent = selectedBudgetItems.filter(item => item.kind === "saída").reduce((sum, item) => sum + item.amount, 0);
  const selectedCategoryBudget = categoryBudgets.find(item => item.category === categoryBudgetCategory && item.month.slice(0, 7) === selectedBudgetMonth);
  const calendarEvents = useMemo(() => [
    ...items.map(item => ({ date: item.date, title: item.description, amount: item.amount, kind: item.kind, source: "Lançamento" })),
    ...recurringItems.filter(item => item.active).map(item => ({ date: item.nextDate, title: item.description, amount: item.amount, kind: item.kind, source: "Próxima recorrência" })),
    ...goals.filter(goal => goal.deadline).map(goal => ({ date: goal.deadline, title: goal.name, amount: goal.target, kind: "meta" as const, source: "Prazo de meta" })),
    ...investments.filter(item => item.maturityDate).map(item => ({ date: item.maturityDate!, title: item.name, amount: item.currentValue, kind: "investimento" as const, source: "Vencimento de investimento" })),
    ...investmentIncomes.map(item => ({ date: item.date, title: investments.find(investment => investment.id === item.investmentId)?.name || "Investimento", amount: item.amount, kind: "rendimento" as const, source: item.kind === "dividendo" ? "Dividendo recebido" : item.kind === "juros" ? "Juros recebidos" : "Rendimento recebido" })),
  ].filter(event => event.date.slice(0, 7) === calendarMonth).sort((a, b) => a.date.localeCompare(b.date)), [items, recurringItems, goals, investments, investmentIncomes, calendarMonth]);
  const calendarCells = useMemo(() => {
    const [year = new Date().getFullYear(), month = 1] = calendarMonth.split("-").map(Number);
    const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const count = new Date(year, month, 0).getDate();
    return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
      const day = index - offset + 1;
      return day < 1 || day > count ? "" : `${calendarMonth}-${String(day).padStart(2, "0")}`;
    });
  }, [calendarMonth]);
  const selectedDayEvents = calendarEvents.filter(event => event.date === selectedCalendarDay);
  const changeCalendarMonth = (delta: number) => {
    const [year = new Date().getFullYear(), month = 1] = calendarMonth.split("-").map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    const next = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    setCalendarMonth(next);
    setSelectedCalendarDay(next + "-01");
  };

  async function saveCategoryBudget(e: FormEvent) {
    e.preventDefault();
    const value = Number(categoryBudgetLimit.replace(",", "."));
    if (!session || !Number.isFinite(value) || value <= 0) return;
    setCategoryBudgetBusy(true);
    try {
      await upsertCategoryBudget({ categoria: categoryBudgetCategory, mes: selectedBudgetMonth + "-01", limite: value }, session.user.id);
      const rows = await getCategoryBudgets();
      setCategoryBudgets(rows.map(row => ({ id: row.id, category: row.categoria, month: row.mes, limit: Number(row.limite) })));
      setCloudError("");
    } catch (error) {
      setCloudError(error instanceof Error ? error.message : "Não foi possível salvar o orçamento por categoria.");
    } finally { setCategoryBudgetBusy(false); }
  }
  async function deleteCategoryBudget(id: string) {
    if (!id || !confirm("Deseja remover o limite desta categoria? As transações serão mantidas.")) return;
    try {
      await removeCategoryBudget(id);
      setCategoryBudgets(current => current.filter(item => item.id !== id));
      setCloudError("");
    } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível remover o orçamento por categoria."); }
  }
  function addDebt(e: FormEvent) {
    e.preventDefault();
    const originalAmount = Number(debtOriginal.replace(",", "."));
    const remainingAmount = Number(debtRemaining.replace(",", "."));
    const installmentAmount = Number(debtInstallment.replace(",", "."));
    const installmentsTotal = Number(debtInstallmentsTotal);
    const installmentsPaid = Number(debtInstallmentsPaid);
    if (!debtName.trim() || !Number.isFinite(originalAmount) || originalAmount <= 0 || !Number.isFinite(remainingAmount) || remainingAmount < 0 || remainingAmount > originalAmount || !Number.isFinite(installmentAmount) || installmentAmount < 0 || !Number.isInteger(installmentsTotal) || installmentsTotal < 0 || !Number.isInteger(installmentsPaid) || installmentsPaid < 0 || (installmentsTotal > 0 && installmentsPaid > installmentsTotal)) return;
    setDebts(current => [...current, { id: crypto.randomUUID(), name: debtName.trim(), creditor: debtCreditor.trim(), originalAmount, remainingAmount, installmentAmount, installmentsTotal, installmentsPaid, dueDate: debtDueDate }]);
    setDebtName(""); setDebtCreditor(""); setDebtOriginal(""); setDebtRemaining(""); setDebtInstallment(""); setDebtInstallmentsTotal(""); setDebtInstallmentsPaid("0"); setDebtDueDate("");
  }
  function addAsset(e: FormEvent) {
    e.preventDefault();
    const value = Number(assetValue.replace(",", "."));
    if (!assetName.trim() || !Number.isFinite(value) || value < 0) return;
    setAssets(current => [...current, { id: crypto.randomUUID(), name: assetName.trim(), category: assetCategory, value }]);
    setAssetName(""); setAssetValue("");
  }
  function updateAsset(id: string, value: number) { setAssets(current => current.map(asset => asset.id === id ? { ...asset, value: Math.max(0, value) } : asset)); }
  function addInvestment(e: FormEvent) {
    e.preventDefault();
    const investedAmount = Number(investmentAmount.replace(",", "."));
    const currentValue = Number(investmentCurrentValue.replace(",", "."));
    if (!investmentName.trim() || !Number.isFinite(investedAmount) || investedAmount <= 0 || !Number.isFinite(currentValue) || currentValue < 0) return;
    const annualYield = investmentAnnualYield.trim() === "" ? undefined : Number(investmentAnnualYield.replace(",", "."));
    if (annualYield !== undefined && (!Number.isFinite(annualYield) || annualYield < 0 || annualYield > 1000)) return;
    setInvestments(current => [...current, { id: crypto.randomUUID(), name: investmentName.trim(), institution: investmentInstitution.trim(), category: investmentCategory, investedAmount, currentValue, ...(investmentMaturityDate ? { maturityDate: investmentMaturityDate } : {}), ...(annualYield !== undefined ? { annualYield } : {}) }]);
    setInvestmentName(""); setInvestmentInstitution(""); setInvestmentAmount(""); setInvestmentCurrentValue(""); setInvestmentMaturityDate(""); setInvestmentAnnualYield("");
  }
  function updateInvestment(id: string, currentValue: number) { setInvestments(current => current.map(item => item.id === id ? { ...item, currentValue: Math.max(0, currentValue) } : item)); }
  function addInvestmentIncome(e: FormEvent) {
    e.preventDefault();
    const amount = Number(incomeAmount.replace(",", "."));
    if (!incomeInvestmentId || !investments.some(item => item.id === incomeInvestmentId) || !incomeDate || !Number.isFinite(amount) || amount <= 0) return;
    setInvestmentIncomes(current => [...current, { id: crypto.randomUUID(), investmentId: incomeInvestmentId, date: incomeDate, amount, kind: incomeKind, note: incomeNote.trim() }].sort((a,b) => b.date.localeCompare(a.date)));
    setIncomeAmount(""); setIncomeNote(""); setIncomeDate(localDateInput());
  }
  function deleteInvestmentIncome(id: string) { if (!confirm("Deseja excluir este rendimento registrado?")) return; setInvestmentIncomes(current => current.filter(item => item.id !== id)); }
  function deleteInvestment(id: string) { if (!confirm("Deseja excluir este investimento do acompanhamento?")) return; setInvestments(current => current.filter(item => item.id !== id)); }
  function deleteAsset(id: string) { if (!confirm("Deseja excluir este bem do seu patrimônio?")) return; setAssets(current => current.filter(asset => asset.id !== id)); }
  function updateDebt(id: string, changes: Partial<Debt>) {
    setDebts(current => current.map(debt => debt.id === id ? { ...debt, ...changes } : debt));
  }
  function deleteDebt(id: string) {
    if (!confirm("Deseja excluir este registro de dívida? Isso não altera a dívida com o credor.")) return;
    setDebts(current => current.filter(debt => debt.id !== id));
  }
  async function addGoal(e: FormEvent) {
    e.preventDefault();
    const target = Number(goalTarget.replace(",", "."));
    const saved = Number(goalSaved.replace(",", "."));
    if (!session || !goalName.trim() || !Number.isFinite(target) || target <= 0 || !Number.isFinite(saved) || saved < 0) return;
    try {
      const row = await insertGoal({ nome: goalName.trim(), valor_objetivo: target, valor_guardado: Math.min(saved, target), prazo: goalDeadline || null }, session.user.id);
      setGoals(current => [...current, fromGoal(row)]);
      setCloudError("");
      setGoalName(""); setGoalTarget(""); setGoalSaved("0"); setGoalDeadline("");
    } catch (error) {
      setCloudError(error instanceof Error ? error.message : "Não foi possível salvar a meta.");
    }
  }
  function updateGoalSaved(id: string, value: number) { setGoals(current => current.map(goal => goal.id === id ? { ...goal, saved: Math.min(goal.target, Math.max(0, Number.isFinite(value) ? value : 0)) } : goal)); }
  async function saveGoalSaved(id: string, value: number) {
    try { await updateGoal(id, value); setCloudError(""); }
    catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível atualizar o valor da meta."); }
  }
  async function deleteGoal(id: string) {
    if (!confirm("Deseja excluir esta meta?")) return;
    try {
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) await removeGoal(id);
      setGoals(current => current.filter(goal => goal.id !== id));
      setCloudError("");
    } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível excluir a meta."); }
  }
  async function loadCloudTransactions() { const rows = await getTransactions(); setItems(rows.map(fromDatabase)); }
  async function loadRecurringTransactions() { const rows = await getRecurringTransactions(); setRecurringItems(rows.map(fromRecurring)); }
  async function addRecurringTransaction(e: FormEvent) {
    e.preventDefault();
    const value = Number(recurringAmount.replace(",", "."));
    if (!session || !recurringDescription.trim() || !Number.isFinite(value) || value <= 0 || !recurringStart || (recurringEnd && recurringEnd < recurringStart)) return;
    setRecurringBusy(true);
    try {
      await insertRecurringTransaction({ descricao: recurringDescription.trim(), valor: value, tipo: recurringKind === "entrada" ? "entrada" : "saida", categoria: recurringCategory, observacao: recurringNote.trim() || null, frequencia: recurringFrequency, data_inicio: recurringStart, data_fim: recurringEnd || null, proxima_execucao: recurringStart }, session.user.id);
      await processRecurringTransactions();
      await Promise.all([loadRecurringTransactions(), loadCloudTransactions()]);
      setRecurringDescription(""); setRecurringAmount(""); setRecurringNote(""); setRecurringStart(localDateInput()); setRecurringEnd(""); setCloudError("");
    } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível salvar a recorrência."); }
    finally { setRecurringBusy(false); }
  }
  async function toggleRecurring(item: RecurringTransaction) {
    try { await updateRecurringTransaction(item.id, { ativo: !item.active }); await loadRecurringTransactions(); setCloudError(""); }
    catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível atualizar a recorrência."); }
  }
  async function deleteRecurring(id: string) {
    if (!confirm("Deseja excluir esta recorrência? As transações que já foram geradas serão mantidas.")) return;
    try { await removeRecurringTransaction(id); setRecurringItems(current => current.filter(item => item.id !== id)); setCloudError(""); }
    catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível excluir a recorrência."); }
  }
  async function onAuthenticated() { const current = await restoreSession(); setSession(current); if (current) { await processRecurringTransactions(); await Promise.all([loadCloudTransactions(), loadRecurringTransactions()]); } setAuthLoading(false); }
  async function handleLogout() { await signOut(); setSession(null); setItems([]); setCloudError(""); }
  async function saveAccountName(e: FormEvent) { e.preventDefault(); setSettingsError(""); setSettingsMessage(""); setSettingsBusy(true); try { const next = await updateAccount({ data: { ...(session?.user.user_metadata || {}), full_name: accountName.trim() } }); setSession(next); setSettingsMessage("Nome atualizado com sucesso."); } catch (error) { setSettingsError(error instanceof Error ? error.message : "Não foi possível atualizar o nome."); } finally { setSettingsBusy(false); } }
  async function saveNewPassword(e: FormEvent) { e.preventDefault(); setSettingsError(""); setSettingsMessage(""); if (newPassword.length < 6) { setSettingsError("A nova senha precisa ter pelo menos 6 caracteres."); return; } if (newPassword !== confirmPassword) { setSettingsError("As senhas não coincidem."); return; } setSettingsBusy(true); try { await updateAccount({ password: newPassword }); setNewPassword(""); setConfirmPassword(""); setSettingsMessage("Senha alterada com sucesso."); } catch (error) { setSettingsError(error instanceof Error ? error.message : "Não foi possível alterar a senha."); } finally { setSettingsBusy(false); } }
  async function saveTransaction(tx: Tx) { if (!session) throw new Error("Entre novamente para salvar."); if (editing) await updateTransaction(editing.id, toDatabase(tx)); else await insertTransaction(toDatabase(tx), session.user.id); await loadCloudTransactions(); }
  function openNew(k: Kind = "saída") { setEditing(null); setKind(k); setDescription(""); setAmount(""); setCategory(k === "entrada" ? "Renda" : "Alimentação"); setDate(localDateInput()); setModal(true); }
  function edit(x: Tx) { setEditing(x); setKind(x.kind); setDescription(x.description); setAmount(String(x.amount)); setCategory(x.category); setDate(x.date); setModal(true); }
  async function save(e: FormEvent) { e.preventDefault(); const n = Number(amount.replace(",", ".")); if (!description.trim() || !Number.isFinite(n) || n <= 0) return; const tx: Tx = { id: editing?.id ?? "", description: description.trim(), category, date, amount: n, kind }; try { setCloudError(""); await saveTransaction(tx); setModal(false); } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível salvar."); } }
  function exportCsv() { const csv = ["Descrição,Categoria,Data,Tipo,Valor", ...visible.map(x => [x.description,x.category,x.date,x.kind,x.amount].map(v => '"' + String(v).replaceAll('"','""') + '"').join(","))].join("\n"); const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], {type:"text/csv;charset=utf-8;"})); const a = document.createElement("a"); a.href=url; a.download="transacoes-conta-clara.csv"; a.click(); URL.revokeObjectURL(url); }
  function printReport() { setNotificationsOpen(false); window.setTimeout(() => window.print(), 100); }
  function exportBackup() {
    const backup = { app: "Conta Clara", version: 1, exportedAt: new Date().toISOString(), data: { transactions: items, goals, recurringTransactions: recurringItems, budget } };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `conta-clara-backup-${localDateInput()}.json`; a.click();
    URL.revokeObjectURL(url);
    setBackupMessage("Backup criado. Guarde o arquivo em um local seguro.");
    setBackupError("");
  }
  async function importBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file) return;
    setBackupBusy(true); setBackupError(""); setBackupMessage("");
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("O arquivo é maior que 5 MB.");
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object") throw new Error("Arquivo de backup inválido.");
      const backup = parsed as { app?: unknown; version?: unknown; data?: { transactions?: unknown; goals?: unknown; recurringTransactions?: unknown; budget?: unknown } };
      if (backup.app !== "Conta Clara" || backup.version !== 1 || !backup.data || !Array.isArray(backup.data.transactions) || !Array.isArray(backup.data.goals) || !Array.isArray(backup.data.recurringTransactions)) throw new Error("Este arquivo não é um backup compatível do Conta Clara.");
      const txs = backup.data.transactions as Tx[];
      const importedGoals = backup.data.goals as Goal[];
      const importedRecurring = backup.data.recurringTransactions as RecurringTransaction[];
      if (txs.length + importedGoals.length + importedRecurring.length > 5000) throw new Error("O backup contém muitos registros para importar de uma só vez.");
      const validDate = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T12:00:00"));
      if (!txs.every(x => x && typeof x.description === "string" && x.description.trim() && typeof x.category === "string" && validDate(x.date) && Number.isFinite(x.amount) && x.amount > 0 && (x.kind === "entrada" || x.kind === "saída"))) throw new Error("Há transações inválidas no arquivo.");
      if (!importedGoals.every(x => x && typeof x.name === "string" && x.name.trim() && Number.isFinite(x.target) && x.target > 0 && Number.isFinite(x.saved) && x.saved >= 0 && x.saved <= x.target && (!x.deadline || validDate(x.deadline)))) throw new Error("Há metas inválidas no arquivo.");
      if (!importedRecurring.every(x => x && typeof x.description === "string" && x.description.trim() && typeof x.category === "string" && Number.isFinite(x.amount) && x.amount > 0 && (x.kind === "entrada" || x.kind === "saída") && ["semanal", "mensal", "anual"].includes(x.frequency) && validDate(x.startDate) && validDate(x.nextDate) && (!x.endDate || validDate(x.endDate)) && typeof x.active === "boolean")) throw new Error("Há recorrências inválidas no arquivo.");
      if (typeof backup.data.budget !== "number" || !Number.isFinite(backup.data.budget) || backup.data.budget <= 0) throw new Error("O orçamento no arquivo é inválido.");
      const txSignature = (x: Tx) => JSON.stringify([x.description.trim().toLocaleLowerCase("pt-BR"), x.category, x.date, x.kind, Number(x.amount)]);
      const txSeen = new Set(items.map(txSignature));
      const newTxs = txs.filter(x => { const sig = txSignature(x); if (txSeen.has(sig)) return false; txSeen.add(sig); return true; });
      const goalSignature = (x: Goal) => JSON.stringify([x.name.trim().toLocaleLowerCase("pt-BR"), Number(x.target), Number(x.saved), x.deadline || ""]);
      const goalSeen = new Set(goals.map(goalSignature));
      const newGoals = importedGoals.filter(x => { const sig = goalSignature(x); if (goalSeen.has(sig)) return false; goalSeen.add(sig); return true; });
      const recurringSignature = (x: RecurringTransaction) => JSON.stringify([x.description.trim().toLocaleLowerCase("pt-BR"), Number(x.amount), x.kind, x.category, x.frequency, x.startDate, x.endDate || "", x.nextDate, x.active]);
      const recurringSeen = new Set(recurringItems.map(recurringSignature));
      const newRecurring = importedRecurring.filter(x => { const sig = recurringSignature(x); if (recurringSeen.has(sig)) return false; recurringSeen.add(sig); return true; });
      if (!session) throw new Error("Entre na sua conta para restaurar o backup.");
      const confirmed = window.confirm(`Restaurar ${newTxs.length} transação(ões), ${newGoals.length} meta(s) e ${newRecurring.length} recorrência(s)? Os dados atuais serão mantidos.`);
      if (!confirmed) return;
      let addedTx = 0, addedGoals = 0, addedRecurring = 0;
      for (const x of newTxs) { await insertTransaction(toDatabase(x), session.user.id); addedTx++; }
      if (newGoals.length) { await insertGoals(newGoals.map(x => ({ nome: x.name.trim(), valor_objetivo: x.target, valor_guardado: x.saved, prazo: x.deadline || null })), session.user.id); addedGoals = newGoals.length; }
      for (const x of newRecurring) {
        const inserted = await insertRecurringTransaction({ descricao: x.description.trim(), valor: x.amount, tipo: x.kind === "entrada" ? "entrada" : "saida", categoria: x.category, observacao: x.note || null, frequencia: x.frequency, data_inicio: x.startDate, data_fim: x.endDate || null, proxima_execucao: x.nextDate }, session.user.id);
        if (!x.active) await updateRecurringTransaction(inserted.id, { ativo: false });
        addedRecurring++;
      }
      const restoredBudget = backup.data.budget;
      setBudget(restoredBudget);
      window.localStorage.setItem(`conta-clara-budget:${session.user.id}`, String(restoredBudget));
      await Promise.all([loadCloudTransactions(), loadRecurringTransactions(), getGoals().then(rows => setGoals(rows.map(fromGoal)))]);
      setBackupMessage(`Restauração concluída: ${addedTx} transação(ões), ${addedGoals} meta(s) e ${addedRecurring} recorrência(s) adicionada(s). O que já existia foi preservado.`);
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : "Não foi possível restaurar o backup. Verifique o arquivo e tente novamente.");
    } finally { setBackupBusy(false); }
  }
  async function deleteTx(id: string) { try { setCloudError(""); await removeTransaction(id); await loadCloudTransactions(); } catch (error) { setCloudError(error instanceof Error ? error.message : "Não foi possível excluir."); } }
  async function verifyPremiumAccess() {
    if (!session?.user.email) return;
    setSubscriptionLoading(true);
    setSubscriptionError("");
    try {
      const subscription = await getSubscription(session.user.email);
      const periodEnd = subscription?.current_period_end ? new Date(subscription.current_period_end).getTime() : 0;
      const hasAccess = subscription?.status === "active" || (subscription?.status === "canceled" && periodEnd > Date.now());
      setPremiumAccess(Boolean(hasAccess));
      if (!hasAccess) setSubscriptionError("Ainda não encontramos um pagamento aprovado para esta conta. Se você acabou de pagar, aguarde alguns instantes e tente novamente.");
    } catch (error) {
      setPremiumAccess(false);
      setSubscriptionError(error instanceof Error ? error.message : "Não foi possível consultar sua assinatura.");
    } finally { setSubscriptionLoading(false); }
  }
  if (authLoading) return <main className="auth-page"><div className="app-loading-shell" role="status" aria-label="Carregando Conta Clara"><div className="loading-brand"><span className="brand-mark"><Wallet size={21}/></span><b>Conta Clara</b></div><p>Preparando seu espaço financeiro...</p><div className="loading-skeleton loading-skeleton-wide"/><div className="loading-skeleton-grid"><i/><i/><i/></div><div className="loading-skeleton loading-skeleton-large"/></div></main>;
  if (!session && !showAuth) return <MarketingLanding onEnter={() => setShowAuth(true)} />;
  if (!session) return <div className="marketing-auth-shell"><button className="marketing-back" onClick={() => setShowAuth(false)}>← Voltar para a página inicial</button><AuthScreen onAuthenticated={() => { void onAuthenticated().catch(error => { setCloudError(error instanceof Error ? error.message : "Não foi possível carregar sua conta."); }); }} /></div>;
  if (subscriptionLoading) return <main className="auth-page"><div className="app-loading-shell" role="status"><div className="loading-brand"><span className="brand-mark"><Wallet size={21}/></span><b>Conta Clara</b></div><p>Verificando sua assinatura Premium...</p><div className="loading-skeleton loading-skeleton-wide"/></div></main>;
  if (!premiumAccess) return <main className="auth-page"><div className="app-loading-shell" style={{maxWidth:560,padding:32}}><div className="loading-brand"><span className="brand-mark"><Wallet size={21}/></span><b>Conta Clara Premium</b></div><p style={{marginTop:20}}>Tenha acesso completo ao seu controle financeiro por <strong>R$ 29,90 por mês</strong>.</p><p>Conclua sua assinatura pela HeroSpark. Assim que o pagamento for aprovado, seu acesso será liberado automaticamente.</p><a className="marketing-cta" href="https://pay.herospark.com/conta-clara-controle-financeiro-555136" target="_blank" rel="noreferrer" style={{display:"inline-flex",justifyContent:"center",textDecoration:"none",marginTop:12}}>Assinar Conta Clara Premium <ArrowRight size={18}/></a><button className="marketing-secondary" onClick={() => void verifyPremiumAccess()} style={{marginTop:12}}>Já paguei — verificar acesso</button>{subscriptionError && <p role="status" style={{marginTop:12}}>{subscriptionError}</p>}<button className="marketing-back" onClick={handleLogout} style={{marginTop:16}}>Sair da conta</button></div></main>;
  return <div className="finance-app" data-theme={theme}>
    {mobile && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobile(false)} />}
    <aside className={`sidebar ${mobile ? "sidebar-open" : ""}`}>
      <div className="brand"><span className="brand-mark"><Wallet size={21}/></span><div><b>Conta Clara</b><small>Sua vida financeira</small></div></div>
      <p className="nav-caption">MENU PRINCIPAL</p><nav className="side-nav"><button className={`nav-link ${activePage === "overview" ? "active" : ""}`} onClick={() => {setActivePage("overview");setMobile(false);}}><Home size={18}/>Visão geral</button><button className={`nav-link ${activePage === "reports" ? "active" : ""}`} onClick={() => {setActivePage("reports");setMobile(false);}}><ChartNoAxesCombined size={18}/>Relatórios</button><button className={`nav-link ${activePage === "transactions" ? "active" : ""}`} onClick={() => {setActivePage("transactions");setMobile(false);}}><CreditCard size={18}/>Transações</button><button className={`nav-link ${activePage === "planning" ? "active" : ""}`} onClick={() => {setActivePage("planning");setMobile(false);}}><CalendarDays size={18}/>Planejamento</button><button className={`nav-link ${activePage === "recurring" ? "active" : ""}`} onClick={() => {setActivePage("recurring");setMobile(false);void loadRecurringTransactions();}}><CreditCard size={18}/>Recorrências</button></nav>
      <p className="nav-caption nav-caption-spaced">PREFERÊNCIAS</p><nav className="side-nav"><button className={`nav-link ${activePage === "settings" ? "active" : ""}`} onClick={() => {setActivePage("settings");setMobile(false);}}><Settings size={18}/>Configurações</button>{(session.user.id === "a958a658-2b7b-48d5-b6a3-ce76d8cf79dd" && session.user.email?.toLowerCase() === "appfinancasoficial@gmail.com" && (session.user.app_metadata?.role === "admin" || session.user.app_metadata?.is_admin === true)) && <button className="nav-link" onClick={() => {window.location.href="/admin";setMobile(false);}}><ShieldCheck size={18}/>Painel administrador</button>}</nav>
      <div className="sidebar-tip"><b>✦ Dica do mês</b><p>Pequenas economias feitas todos os dias geram grandes resultados.</p></div><button className="sidebar-logout" onClick={handleLogout}><LogOut size={17}/> Sair da conta</button>
    </aside>
    <main className="main-content" id="inicio">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu-button" onClick={() => setMobile(true)} aria-label="Abrir menu"><Menu/></button><div><span className="eyebrow">{todayLabel}</span><h1>{({overview:"Visão geral",reports:"Relatórios",transactions:"Transações",planning:"Planejamento",recurring:"Transações recorrentes",settings:"Configurações"})[activePage]}</h1></div></div><div className="topbar-actions"><button type="button" className="icon-button theme-toggle" aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"} title={theme === "dark" ? "Modo claro" : "Modo escuro"} onClick={() => setTheme(current => current === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}</button><button className={`icon-button notification-trigger ${notifications.length ? "has-notifications" : ""}`} aria-label={`Notificações: ${notifications.length} alertas`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)}><Bell size={18}/>{notifications.length > 0 && <span className="notification-count">{notifications.length > 9 ? "9+" : notifications.length}</span>}</button><div className="profile"><span className="avatar">{(accountName || session.user.email || "CC").slice(0, 2).toUpperCase()}</span><div><b>{accountName || session.user.email || "Minha conta"}</b><small>{session.user.app_metadata?.role === "admin" || session.user.app_metadata?.is_admin === true ? "Administrador" : "Conta pessoal"}</small></div><button className="logout-button" onClick={handleLogout}><LogOut size={15}/> Sair da conta</button></div></div></header>
      {notificationsOpen && <section className="notification-popover" aria-label="Central de notificações"><div className="notification-heading"><div><b>Notificações</b><small>{notifications.length ? `${notifications.length} alerta(s) para acompanhar` : "Tudo em dia por enquanto"}</small></div><button type="button" className="notification-close" onClick={() => setNotificationsOpen(false)} aria-label="Fechar notificações"><X size={16}/></button></div>{notifications.length === 0 ? <p className="notification-empty">Não há alertas financeiros neste momento.</p> : <div className="notification-list">{notifications.map(alert => <article className={`notification-item notification-${alert.tone}`} key={alert.id}><span className="notification-dot"/><div><b>{alert.title}</b><p>{alert.message}</p></div></article>)}</div>}<p className="notification-footnote">Os alertas são atualizados quando você abre o aplicativo e carrega seus dados.</p></section>}
      <div key={activePage} className={`dashboard page-${activePage}`}>{cloudError && <p className="cloud-error" role="alert">{cloudError}</p>}
        <section className="welcome-row"><div><p className="muted">Aqui está o resumo das suas finanças</p><h2>Bom dia! 👋</h2></div><button className="primary-button" onClick={() => openNew()}><Plus size={18}/>Nova transação</button></section>
        <section className="metrics-grid"><div className="balance-card"><div className="metric-heading">Saldo líquido registrado <Wallet size={18}/></div><strong className="balance-value">{money(totalIncome - totalExpenses)}</strong><p className="balance-foot">Seu dinheiro sob controle</p></div><Metric title="Entradas do mês" value={money(income)} note="Dinheiro que entrou" tone="green" icon={<ArrowDownLeft/>}/><Metric title="Saídas do mês" value={money(expenses)} note="Dinheiro que saiu" tone="amber" icon={<ArrowUpRight/>}/><Metric title="Economia mensal" value={money(income-expenses)} note="Entradas menos saídas" tone="blue" icon={<Wallet/>}/></section>
        <section className="panel expense-forecast-panel"><div className="transactions-heading"><div><h3>Previsão financeira do mês</h3><p>Estimativa baseada na média diária de despesas até hoje</p></div><ChartNoAxesCombined size={20}/></div><div className="forecast-main"><div><span>Gasto projetado até o fim do mês</span><strong>{money(projectedMonthlyExpense)}</strong></div><span className={`forecast-status ${projectedBudgetDifference >= 0 ? "forecast-safe" : "forecast-danger"}`}>{projectedBudgetDifference >= 0 ? `Dentro do orçamento por ${money(projectedBudgetDifference)}` : `Previsão de ultrapassar em ${money(Math.abs(projectedBudgetDifference))}`}</span></div><div className="forecast-details"><div><span>Gasto registrado</span><b>{money(expenses)}</b></div><div><span>Média diária</span><b>{money(averageDailyExpense)}</b></div><div><span>Dias considerados</span><b>{elapsedDays} de {daysInCurrentMonth}</b></div></div><p className="forecast-note">Esta é uma estimativa, não uma cobrança ou previsão garantida. Ela considera que o ritmo diário de gastos continuará semelhante até o fim do mês.</p></section>
        <section className="panel financial-assistant-panel"><div className="transactions-heading"><div><h3>Assistente financeiro</h3><p>Dicas automáticas com base nas suas movimentações e orçamentos</p></div><Wallet size={20}/></div><div className="financial-tip-list">{financialTips.map((tip, index) => <article className={`financial-tip financial-tip-${tip.tone}`} key={`${tip.title}-${index}`}><span className="financial-tip-mark">{tip.tone === "warning" ? "!" : tip.tone === "success" ? "✓" : "i"}</span><div><b>{tip.title}</b><p>{tip.message}</p></div></article>)}</div><p className="financial-assistant-note">As recomendações são automáticas e baseadas nos dados registrados no aplicativo. Elas são orientações gerais, não aconselhamento financeiro profissional.</p></section>

        <section className="panel monthly-report-builder">
          <div className="transactions-heading"><div><h3>Relatório financeiro mensal</h3><p>Gere um PDF com o resumo, categorias e movimentações do mês escolhido</p></div><Printer size={20}/></div>
          <div className="monthly-report-controls"><label>Selecione o mês<input type="month" value={selectedReportMonth} onChange={event => setSelectedReportMonth(event.target.value)} /></label><button type="button" className="primary-button" onClick={printReport}><Printer size={16}/> Gerar PDF mensal</button></div>
          <div className="monthly-report-summary"><div><small>Entradas</small><strong>{money(selectedReportIncome)}</strong></div><div><small>Saídas</small><strong>{money(selectedReportExpenses)}</strong></div><div><small>Saldo do mês</small><strong>{money(selectedReportIncome - selectedReportExpenses)}</strong></div><div><small>Movimentações</small><strong>{selectedReportItems.length}</strong></div></div>
          <div className="monthly-print-report">
            <header><h1>Conta Clara</h1><h2>Relatório financeiro mensal</h2><p>{selectedReportLabel} · Gerado em {new Date().toLocaleDateString("pt-BR")}</p></header>
            <h3>Resumo do mês</h3>
            <table><tbody><tr><th>Entradas</th><td>{money(selectedReportIncome)}</td><th>Saídas</th><td>{money(selectedReportExpenses)}</td></tr><tr><th>Saldo do mês</th><td>{money(selectedReportIncome - selectedReportExpenses)}</td><th>Movimentações</th><td>{selectedReportItems.length}</td></tr></tbody></table>
            <h3>Despesas por categoria</h3>
            {selectedReportCategories.length ? <table><thead><tr><th>Categoria</th><th>Valor</th><th>Participação nas saídas</th></tr></thead><tbody>{selectedReportCategories.map(category => <tr key={category.name}><td>{category.name}</td><td>{money(category.value)}</td><td>{selectedReportExpenses > 0 ? Math.round(category.value / selectedReportExpenses * 100) : 0}%</td></tr>)}</tbody></table> : <p>Não há despesas registradas neste mês.</p>}
            <h3>Movimentações</h3>
            {selectedReportItems.length ? <table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th></tr></thead><tbody>{selectedReportItems.map(item => <tr key={item.id}><td>{new Date(item.date + "T12:00:00").toLocaleDateString("pt-BR")}</td><td>{item.description}</td><td>{item.category || "Outros"}</td><td>{item.kind === "entrada" ? "Entrada" : "Saída"}</td><td>{money(item.amount)}</td></tr>)}</tbody></table> : <p>Nenhuma movimentação registrada neste mês.</p>}
            <footer><p>Relatório gerado com base nas movimentações registradas no Conta Clara.</p><p>Os valores refletem os lançamentos disponíveis no aplicativo e não substituem extratos bancários.</p></footer>
          </div>
        </section>
        <section className="analytics-grid" id="relatorios"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Fluxo financeiro</h3><p>Compare entradas e saídas mês a mês</p></div><div className="report-actions"><span className="period-pill">Últimos 6 meses <ChevronDown size={14}/></span><button type="button" className="secondary-button print-report-button" onClick={printReport}><Printer size={15}/> Salvar relatório em PDF</button></div></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={history} margin={{top:12,right:8,left:-18,bottom:0}}><defs><linearGradient id="inc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#07966d" stopOpacity={.22}/><stop offset="100%" stopColor="#07966d" stopOpacity={0}/></linearGradient><linearGradient id="exp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e9a23b" stopOpacity={.18}/><stop offset="100%" stopColor="#e9a23b" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf1f4" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={v => `R$${v/1000}k`}/><Tooltip formatter={v => money(Number(v))}/><Area type="monotone" dataKey="income" name="Entradas" stroke="#07966d" strokeWidth={2.5} fill="url(#inc)" isAnimationActive animationDuration={1100} animationEasing="ease-out"/><Area type="monotone" dataKey="expense" name="Saídas" stroke="#e9a23b" strokeWidth={2.5} fill="url(#exp)" isAnimationActive animationDuration={1250} animationEasing="ease-out"/></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span>🟢 Entradas</span><span>🟠 Saídas</span></div></div>
        <div className="panel budget-panel" id="orcamento"><div className="panel-heading"><div><h3>Orçamento mensal</h3><p>Acompanhe seus gastos planejados</p></div><CalendarDays/></div><label className="budget-edit-label">Defina seu limite mensal <span>R$ <input aria-label="Limite de gastos mensal" type="number" min="1" step="0.01" value={budget} onChange={e => setBudget(Math.max(1, Number(e.target.value) || 1))}/></span></label><div className="budget-ring" style={{background:`conic-gradient(${budgetColor} 0 ${percent}%, #e8f3ee ${percent}% 100%)`}}><div><strong>{percent}%</strong><span>utilizado</span></div></div><div className="budget-details"><span>Gasto até agora</span><b>{money(expenses)}</b></div><div className="progress-track"><div style={{width:`${percent}%`}}/></div><div className="budget-limits"><span>Limite: {money(budget)}</span><span>Restante: {money(remainingBudget)}</span></div><p className={`budget-note budget-note-${budgetStatus}`} role="status">{overBudget ? `Limite ultrapassado! Você gastou ${money(expenses - budget)} além do orçamento.` : budgetStatus === "warning" ? `Atenção: você já utilizou ${percent}% do limite mensal. Restam ${money(remainingBudget)}.` : "Tudo sob controle! Seus gastos estão abaixo de 80% do limite."}</p></div></section>
        <section className="panel category-report-panel"><div className="transactions-heading"><div><h3>Despesas por categoria</h3><p>Distribuição dos gastos deste mês</p></div><span className="period-pill">Mês atual</span></div><div className="category-chart-wrap">{categoryExpenses.length === 0 ? <p className="empty-state">Ainda não há despesas registradas neste mês.</p> : <ResponsiveContainer width="100%" height={Math.max(230, categoryExpenses.length * 54)}><BarChart data={categoryExpenses} layout="vertical" margin={{top:8,right:24,left:8,bottom:8}}><CartesianGrid stroke="#edf1f4" horizontal={false}/><XAxis type="number" axisLine={false} tickLine={false} tickFormatter={v => `R${v}`}/><YAxis type="category" dataKey="name" width={94} axisLine={false} tickLine={false}/><Tooltip formatter={v => money(Number(v))}/><Bar dataKey="value" name="Despesas" fill="#07966d" radius={[0,6,6,0]} barSize={22}/></BarChart></ResponsiveContainer>}</div><div className="category-report-list">{categoryExpenses.map(item => <div className="category-report-row" key={item.name}><div className="category-report-label"><b>{item.name}</b><strong>{money(item.value)}</strong></div><div className="progress-track"><div style={{width: `${expenses > 0 ? Math.round(item.value / expenses * 100) : 0}%`}} /></div><small>{expenses > 0 ? Math.round(item.value / expenses * 100) : 0}% das saídas</small></div>)}</div></section>
        <section className="panel unusual-spending-panel"><div className="transactions-heading"><div><h3>Categorias com aumento de gastos</h3><p>Compara este mês com o mesmo período do mês anterior</p></div><ArrowUpRight size={20}/></div>{unusualCategorySpending.length === 0 ? <p className="empty-state unusual-spending-empty">Nenhum aumento relevante identificado neste período.</p> : <div className="unusual-spending-list">{unusualCategorySpending.map(item => <article className="unusual-spending-row" key={item.category}><div className="unusual-spending-info"><div><b>{item.category}</b><small>{item.isNew ? "Nova despesa nesta categoria neste período" : `Antes: ${money(item.previous)} · Agora: ${money(item.current)}`}</small></div><strong>{item.isNew ? "Novo" : `+${item.percentIncrease}%`}</strong></div><p>Aumento de <b>{money(item.increase)}</b> em relação ao mesmo período do mês anterior.</p></article>)}</div>}<p className="unusual-spending-footnote">Só são destacados aumentos de pelo menos R$ 50 e 20%. A comparação usa a mesma quantidade de dias de cada mês para evitar distorções.</p></section>
        <section className="panel budget-history-report-panel"><div className="transactions-heading"><div><h3>Histórico de orçamentos</h3><p>Compare os limites planejados com as despesas realizadas nos últimos seis meses</p></div><CalendarDays size={20}/></div><div className="budget-history-chart">{budgetHistory.some(item => item.planned > 0 || item.spent > 0) ? <ResponsiveContainer width="100%" height="100%"><BarChart data={budgetHistory} margin={{top:12,right:12,left:0,bottom:0}}><CartesianGrid stroke="#edf1f4" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={v => `R${v/1000}k`}/><Tooltip formatter={v => money(Number(v))}/><Bar dataKey="planned" name="Limites planejados" fill="#07966d" radius={[5,5,0,0]}/><Bar dataKey="spent" name="Despesas realizadas" fill="#e9a23b" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer> : <p className="empty-state">Ainda não há limites ou despesas para comparar.</p>}</div><div className="budget-history-legend"><span><i className="planned-dot"/>Limites planejados</span><span><i className="spent-dot"/>Despesas realizadas</span></div></section>
        <section className="panel transactions-panel" id="transacoes"><div className="transactions-heading"><div><h3>Transações recentes</h3><p>Acompanhe suas movimentações financeiras</p></div><button className="secondary-button" onClick={exportCsv}>Exportar CSV</button></div><div className="transaction-tools transaction-tools-advanced"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar transação ou categoria..."/></div><label className="filter-control"><Filter size={15}/><select aria-label="Filtrar por tipo" value={filter} onChange={e=>setFilter(e.target.value as "todas"|Kind)}><option value="todas">Todos os tipos</option><option value="entrada">Entradas</option><option value="saída">Saídas</option></select></label><label className="filter-control"><select aria-label="Filtrar por categoria" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="todas">Todas as categorias</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label><label className="date-filter">De <input aria-label="Data inicial" type="date" value={dateFrom} max={dateTo || undefined} onChange={e=>setDateFrom(e.target.value)}/></label><label className="date-filter">Até <input aria-label="Data final" type="date" value={dateTo} min={dateFrom || undefined} onChange={e=>setDateTo(e.target.value)}/></label><button type="button" className="clear-filters" onClick={()=>{setQuery("");setFilter("todas");setCategoryFilter("todas");setDateFrom("");setDateTo("");}}>Limpar</button></div><div className="table-scroll"><table><thead><tr><th>Descrição</th><th>Categoria</th><th>Data</th><th className="amount-column">Valor</th><th>Ações</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td><b className="transaction-name">{x.kind==="entrada"?<ArrowDownLeft size={16}/>:<ArrowUpRight size={16}/>} {x.description}</b></td><td><span className="category-pill">{x.category}</span></td><td className="date-cell">{dateLabel(x.date)}</td><td className={`amount-cell ${x.kind==="entrada"?"income-text":""}`}>{x.kind==="entrada"?"+":"−"} {money(x.amount)}</td><td><div className="row-actions"><button aria-label={`Editar ${x.description}`} onClick={()=>edit(x)}><Pencil size={15}/></button><button aria-label={`Excluir ${x.description}`} onClick={()=>{if(confirm("Deseja excluir esta transação?"))void deleteTx(x.id);}}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table>{visible.length===0&&<div className="empty-state">Nenhuma transação encontrada.</div>}</div><div className="table-footer">Mostrando {visible.length} de {items.length} movimentações</div></section>
        <section className="panel category-budgets-panel" id="orcamentos-categoria">
          <div className="transactions-heading"><div><h3>Orçamentos por categoria</h3><p>Consulte o histórico e acompanhe limites e despesas de cada mês</p></div><CalendarDays size={20}/></div>
          <div className="category-budgets-content">
            <div className="budget-history-toolbar">
              <label htmlFor="budget-history-month">Mês consultado</label>
              <input id="budget-history-month" type="month" value={selectedBudgetMonth} max={currentMonth} onChange={e => { const next = e.target.value || currentMonth; setSelectedBudgetMonth(next); const existing = categoryBudgets.find(item => item.category === categoryBudgetCategory && item.month.slice(0, 7) === next); setCategoryBudgetLimit(existing ? String(existing.limit) : ""); }}/>
            </div>
            <div className="budget-history-summary">
              <div><small>Total de limites</small><b>{money(selectedBudgetTotal)}</b></div>
              <div><small>Total gasto no mês</small><b>{money(selectedBudgetSpent)}</b></div>
              <div><small>Saldo dos limites</small><b>{money(selectedBudgetTotal - selectedBudgetSpent)}</b></div>
            </div>
            <form className="category-budget-form" onSubmit={saveCategoryBudget}>
              <h4>Definir limite mensal</h4>
              <div className="category-budget-form-grid">
                <label>Categoria<select value={categoryBudgetCategory} onChange={e => { const next = e.target.value; setCategoryBudgetCategory(next); const existing = categoryBudgets.find(item => item.category === next && item.month.slice(0, 7) === selectedBudgetMonth); setCategoryBudgetLimit(existing ? String(existing.limit) : ""); }}>{expenseCategories.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
                <label>Limite do mês (R$)<input required type="number" min="0.01" step="0.01" value={categoryBudgetLimit} onChange={e => setCategoryBudgetLimit(e.target.value)} placeholder="Ex.: 800,00"/></label>
              </div>
              <button className="primary-button" type="submit" disabled={categoryBudgetBusy || !categoryBudgetLimit || Number(categoryBudgetLimit.replace(",", ".")) <= 0}>{categoryBudgetBusy ? "Salvando..." : selectedCategoryBudget ? "Atualizar limite" : "Salvar limite"}</button>
            </form>
            <div className="category-budget-list">
              {categoryBudgetsLoaded ? categoryBudgetRows.map(row => {
                const percent = row.limit > 0 ? Math.round(row.spent / row.limit * 100) : 0;
                const status = row.limit === 0 ? "none" : row.spent > row.limit ? "danger" : percent >= 80 ? "warning" : "safe";
                return <article className="category-budget-card" key={row.category}>
                  <div className="category-budget-heading"><div><b>{row.category}</b><small>{row.limit > 0 ? `Limite: ${money(row.limit)}` : "Nenhum limite definido"}</small></div>{row.id && <button type="button" className="goal-delete" onClick={() => void deleteCategoryBudget(row.id)} aria-label={`Remover limite de ${row.category}`}><Trash2 size={16}/></button>}</div>
                  <div className="category-budget-amounts"><span>Gasto: <b>{money(row.spent)}</b></span><span>{row.limit > 0 ? <>Restante: <b>{money(row.remaining)}</b></> : "Defina um limite para acompanhar"}</span></div>
                  {row.limit > 0 && <><div className="progress-track category-budget-progress"><div className={`category-budget-fill ${status}`} style={{width: `${Math.min(100, percent)}%`}}/></div><small className={`category-budget-status ${status}`}>{row.spent > row.limit ? `Limite ultrapassado em ${money(row.spent - row.limit)}` : `${percent}% do limite utilizado`}</small></>}
                  <button type="button" className="category-budget-edit" onClick={() => { setCategoryBudgetCategory(row.category); setCategoryBudgetLimit(row.limit > 0 ? String(row.limit) : ""); }}>{row.limit > 0 ? "Editar limite" : "Definir limite"}</button>
                </article>;
              }) : <p className="empty-state">Carregando orçamentos...</p>}
            </div>
            <p className="goals-storage-note">O histórico usa os limites salvos no Supabase e as despesas registradas no mês escolhido. Meses sem limite cadastrado continuam exibindo os gastos registrados.</p>
          </div>
        </section>
        <section className="panel assets-panel" id="patrimonio">
          <div className="transactions-heading"><div><h3>Meu patrimônio</h3><p>Registre seus bens e acompanhe seu patrimônio líquido</p></div><Wallet size={20}/></div>
          <div className="assets-content">
            <div className="net-worth-summary">
              <div><small>Total de bens</small><b>{money(assets.reduce((sum, asset) => sum + asset.value, 0))}</b></div>
              <div><small>Total de dívidas</small><b>{money(debts.reduce((sum, debt) => sum + debt.remainingAmount, 0))}</b></div>
              <div className="net-worth-total"><small>Patrimônio líquido</small><b>{money(assets.reduce((sum, asset) => sum + asset.value, 0) - debts.reduce((sum, debt) => sum + debt.remainingAmount, 0))}</b></div>
            </div>
            <div className="net-worth-history">
              <div className="net-worth-history-heading"><div><h4>Evolução do patrimônio</h4><p>Últimos seis meses com registros salvos</p></div>{netWorthChange !== null && <span className={netWorthChange >= 0 ? "net-worth-up" : "net-worth-down"}>{netWorthChange >= 0 ? "+" : ""}{money(netWorthChange)} desde o último mês registrado</span>}</div>
              {!netWorthSnapshotsLoaded ? <p className="empty-state">Carregando histórico...</p> : netWorthHistory.some(item => item.snapshot) ? <div className="net-worth-chart" role="img" aria-label="Gráfico de evolução mensal do patrimônio líquido">
                {netWorthHistory.map(item => { const value = item.snapshot?.netWorth || 0; const height = item.snapshot ? Math.max(4, Math.abs(value) / netWorthScale * 100) : 0; return <div className="net-worth-chart-column" key={item.month}>
                  <div className="net-worth-chart-value">{item.snapshot ? money(value) : "—"}</div>
                  <div className="net-worth-chart-track">{item.snapshot ? <div className={`net-worth-chart-bar ${value < 0 ? "negative" : ""}`} style={{height: `${height}%`}}/> : <span className="net-worth-chart-empty"/>}</div>
                  <small>{item.label}</small>
                </div>; })}
              </div> : <p className="empty-state">O gráfico será preenchido automaticamente conforme você acompanhar seu patrimônio nos próximos meses.</p>}
              <p className="net-worth-history-note">O registro do mês atual é atualizado quando seus bens ou dívidas mudam. Meses anteriores ficam preservados. O histórico começa a partir desta funcionalidade e não recupera valores antigos.</p>
            </div>
            <form className="asset-form" onSubmit={addAsset}><h4>Adicionar bem ou valor que possui</h4>
              <div className="asset-form-grid">
                <label>Descrição<input required maxLength={80} value={assetName} onChange={e=>setAssetName(e.target.value)} placeholder="Ex.: Dinheiro guardado, carro, imóvel"/></label>
                <label>Categoria<select value={assetCategory} onChange={e=>setAssetCategory(e.target.value)}><option>Dinheiro e contas</option><option>Investimentos</option><option>Veículos</option><option>Imóveis</option><option>Outros bens</option></select></label>
                <label>Valor estimado atual (R$)<input required type="number" min="0" step="0.01" value={assetValue} onChange={e=>setAssetValue(e.target.value)} placeholder="10000,00"/></label>
              </div><button className="primary-button" type="submit" disabled={!assetName.trim() || assetValue === "" || !Number.isFinite(Number(assetValue.replace(",", "."))) || Number(assetValue.replace(",", ".")) < 0}>Adicionar ao patrimônio</button>
            </form>
            <div className="asset-list">{!assetsLoaded ? <p className="empty-state">Carregando patrimônio...</p> : assets.length === 0 ? <p className="empty-state">Nenhum bem cadastrado. Adicione dinheiro, investimentos ou bens para calcular seu patrimônio.</p> : assets.map(asset => <article className="asset-card" key={asset.id}>
              <div className="asset-card-name"><b>{asset.name}</b><small>{asset.category}</small></div>
              <label>Valor atual (R$)<input type="number" min="0" step="0.01" value={asset.value} onChange={e=>updateAsset(asset.id,Number(e.target.value)||0)}/></label>
              <button type="button" className="goal-delete" onClick={()=>deleteAsset(asset.id)} aria-label={`Excluir ${asset.name}`}><Trash2 size={16}/></button>
            </article>)}</div>
            <p className="asset-storage-note">Os bens ficam salvos neste navegador e vinculados à conta conectada, assim como o controle de dívidas. Não são saldos bancários sincronizados automaticamente.</p>
          </div>
        </section>
        <section className="panel investments-panel" id="investimentos">
          <div className="transactions-heading"><div><h3>Meus investimentos</h3><p>Acompanhe aplicações, rendimentos e rentabilidade</p></div><ChartNoAxesCombined size={20}/></div>
          <div className="investments-content">
            <div className="investment-summary">
              <div><small>Total investido</small><b>{money(investments.reduce((sum, item) => sum + item.investedAmount, 0))}</b></div>
              <div><small>Valor atual</small><b>{money(investments.reduce((sum, item) => sum + item.currentValue, 0))}</b></div>
              <div className={investments.reduce((sum, item) => sum + item.currentValue - item.investedAmount, 0) >= 0 ? "investment-positive" : "investment-negative"}><small>Rendimento total</small><b>{money(investments.reduce((sum, item) => sum + item.currentValue - item.investedAmount, 0))}</b></div>
              <div><small>Rentabilidade total</small><b>{investments.reduce((sum, item) => sum + item.investedAmount, 0) > 0 ? ((investments.reduce((sum, item) => sum + item.currentValue - item.investedAmount, 0) / investments.reduce((sum, item) => sum + item.investedAmount, 0)) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%" : "—"}</b></div>
            </div>
            <div className="investment-analytics">
              <section className="investment-chart-card">
                <div className="investment-chart-heading"><h4>Evolução da carteira</h4><p>Valor investido x valor atual, por mês</p></div>
                {!investmentSnapshotsLoaded || investmentHistoryData.length === 0 ? <p className="empty-state">O histórico será formado a partir deste mês.</p> : <div className="investment-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={investmentHistoryData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="monthLabel" tick={{ fontSize: 10 }}/><YAxis tick={{ fontSize: 9 }} tickFormatter={(value) => `R$ ${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`}/><Tooltip formatter={(value) => money(Number(value))}/><Area type="monotone" dataKey="invested" name="Investido" stroke="#8a9b90" fill="#dfe9e3" fillOpacity={0.65}/><Area type="monotone" dataKey="current" name="Valor atual" stroke="#07966d" fill="#bde8d4" fillOpacity={0.45}/></AreaChart></ResponsiveContainer></div>}
                <div className="investment-chart-legend"><span><i className="invested-dot"/>Investido</span><span><i className="current-dot"/>Valor atual</span></div>
              </section>
              <section className="investment-chart-card">
                <div className="investment-chart-heading"><h4>Distribuição por tipo</h4><p>Valor atual de cada categoria</p></div>
                {investmentCategoryData.length === 0 ? <p className="empty-state">Cadastre investimentos para visualizar a distribuição.</p> : <div className="investment-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={investmentCategoryData} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={(value) => `R$ ${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`}/><YAxis type="category" dataKey="category" width={116} tick={{ fontSize: 9 }}/><Tooltip formatter={(value) => money(Number(value))}/><Bar dataKey="current" name="Valor atual" fill="#07966d" radius={[0, 5, 5, 0]}/></BarChart></ResponsiveContainer></div>}
              </section>
              <section className="investment-chart-card investment-comparison-card">
                <div className="investment-chart-heading"><h4>Comparação por categoria</h4><p>Capital aplicado e valor atual</p></div>
                {investmentCategoryData.length === 0 ? <p className="empty-state">Sem dados para comparar.</p> : <div className="investment-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={investmentCategoryData} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="category" tick={{ fontSize: 9 }} interval={0}/><YAxis tick={{ fontSize: 9 }} tickFormatter={(value) => `R$ ${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`}/><Tooltip formatter={(value) => money(Number(value))}/><Bar dataKey="invested" name="Investido" fill="#9aaba0" radius={[4, 4, 0, 0]}/><Bar dataKey="current" name="Valor atual" fill="#07966d" radius={[4, 4, 0, 0]}/></BarChart></ResponsiveContainer></div>}
              </section>
              <section className="investment-chart-card">
                <div className="investment-chart-heading"><h4>Rentabilidade mensal registrada</h4><p>Percentual acumulado da carteira em cada fechamento</p></div>
                {!investmentSnapshotsLoaded || investmentHistoryData.length === 0 ? <p className="empty-state">A rentabilidade histórica começará a aparecer após o primeiro registro mensal.</p> : <div className="investment-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={investmentHistoryData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="monthLabel" tick={{ fontSize: 10 }}/><YAxis tick={{ fontSize: 9 }} tickFormatter={(value) => `${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}/><Tooltip formatter={(value) => `${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`}/><Bar dataKey="returnPercent" name="Rentabilidade" fill="#07966d" radius={[5, 5, 0, 0]}/></BarChart></ResponsiveContainer></div>}
              </section>
            </div>
            <section className="investment-simulator">
              <div className="investment-chart-heading"><h4>Simulador de investimentos</h4><p>Projete o crescimento do seu dinheiro com juros compostos e aportes mensais</p></div>
              <div className="investment-simulator-fields">
                <label>Valor inicial (R$)<input type="number" min="0" step="0.01" value={simulationInitial} onChange={e=>setSimulationInitial(e.target.value)}/></label>
                <label>Aporte mensal (R$)<input type="number" min="0" step="0.01" value={simulationMonthly} onChange={e=>setSimulationMonthly(e.target.value)}/></label>
                <label>Rentabilidade anual (%)<input type="number" min="0" max="1000" step="0.1" value={simulationAnnualRate} onChange={e=>setSimulationAnnualRate(e.target.value)}/></label>
                <label>Prazo (meses)<input type="number" min="1" max="360" step="1" value={simulationMonths} onChange={e=>setSimulationMonths(e.target.value)}/></label>
              </div>
              <div className="investment-simulation-summary">
                <div><small>Total aplicado</small><b>{money(investmentSimulation.invested)}</b></div>
                <div><small>Rendimento estimado</small><b className="investment-positive">{money(investmentSimulation.earnings)}</b></div>
                <div><small>Patrimônio projetado</small><b>{money(investmentSimulation.balance)}</b></div>
              </div>
              <div className="investment-chart investment-simulation-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={investmentSimulation.points} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{ fontSize: 9 }} interval="preserveStartEnd" tickFormatter={(value) => value === "Hoje" ? value : `Mês ${value}`}/><YAxis tick={{ fontSize: 9 }} tickFormatter={(value) => `R$ ${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`}/><Tooltip labelFormatter={(value) => value === "Hoje" ? "Hoje" : `Após ${value} meses`} formatter={(value, name) => [money(Number(value)), name === "balance" ? "Saldo projetado" : name === "contributed" ? "Total aplicado" : "Rendimento"]}/><Area type="monotone" dataKey="balance" name="Saldo projetado" stroke="#07966d" fill="#bde8d4" fillOpacity={0.55}/><Area type="monotone" dataKey="contributed" name="Total aplicado" stroke="#8a9b90" fill="#dfe9e3" fillOpacity={0.4}/></AreaChart></ResponsiveContainer></div>
              <p className="investment-simulator-note">Simulação ilustrativa: considera taxa anual efetiva convertida em taxa mensal, aportes no fim de cada mês e reinvestimento dos rendimentos. Não inclui impostos, taxas, inflação ou oscilações de mercado. Rentabilidade futura não é garantida.</p>
            </section>
            <section className="investment-comparator">
              <div className="investment-chart-heading"><h4>Comparador de investimentos</h4><p>Compare cenários de CDB, Tesouro Selic, poupança e LCI/LCA usando o mesmo valor, aporte e prazo do simulador acima</p></div>
              <div className="investment-comparator-rates">
                <label>CDB — taxa anual (%)<input type="number" min="0" max="1000" step="0.1" value={compareCdbRate} onChange={e=>setCompareCdbRate(e.target.value)}/></label>
                <label>Tesouro Selic — taxa anual (%)<input type="number" min="0" max="1000" step="0.1" value={compareTreasuryRate} onChange={e=>setCompareTreasuryRate(e.target.value)}/></label>
                <label>Poupança — taxa anual (%)<input type="number" min="0" max="1000" step="0.1" value={compareSavingsRate} onChange={e=>setCompareSavingsRate(e.target.value)}/></label>
                <label>LCI / LCA — taxa anual (%)<input type="number" min="0" max="1000" step="0.1" value={compareLciRate} onChange={e=>setCompareLciRate(e.target.value)}/></label>
              </div>
              <div className="investment-comparator-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={investmentComparison} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{ fontSize: 10 }}/><YAxis tick={{ fontSize: 9 }} tickFormatter={value=>`R$ ${Number(value).toLocaleString("pt-BR",{maximumFractionDigits:0})}`}/><Tooltip formatter={value=>money(Number(value))}/><Bar dataKey="balance" name="Saldo projetado" fill="#07966d" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
              <div className="investment-comparator-results">
                {investmentComparison.map((scenario,index)=><div className="investment-comparator-result" key={scenario.name}><div><b>{scenario.name}</b><small>{scenario.rate.toLocaleString("pt-BR",{maximumFractionDigits:2})}% ao ano (hipotético)</small></div><strong>{money(scenario.balance)}</strong><small>Rendimento estimado: {money(scenario.earnings)}</small>{index===0&&<span>Maior saldo nesta simulação</span>}</div>)}
              </div>
              <p className="investment-simulator-note">As taxas iniciais são apenas exemplos hipotéticos e podem ser editadas. Não representam taxas atuais nem ofertas de instituições. A comparação é bruta e simplificada: não calcula Imposto de Renda, IOF, taxas, regras de liquidez, garantia, marcação a mercado ou diferenças de tributação entre produtos. A taxa efetiva constante é convertida em taxa mensal e os aportes são considerados no fim de cada mês. Resultado não é recomendação nem garantia de rendimento.</p>
            </section>
            <form className="investment-form" onSubmit={addInvestment}>
              <h4>Cadastrar aplicação</h4>
              <div className="investment-form-grid">
                <label>Nome da aplicação<input required maxLength={80} value={investmentName} onChange={e=>setInvestmentName(e.target.value)} placeholder="Ex.: CDB, Tesouro Selic, ações"/></label>
                <label>Instituição (opcional)<input maxLength={80} value={investmentInstitution} onChange={e=>setInvestmentInstitution(e.target.value)} placeholder="Banco ou corretora"/></label>
                <label>Tipo<select value={investmentCategory} onChange={e=>setInvestmentCategory(e.target.value)}><option>Renda fixa</option><option>Ações</option><option>Fundos imobiliários</option><option>Fundos de investimento</option><option>Criptomoedas</option><option>Previdência</option><option>Outros</option></select></label>
                <label>Valor investido (R$)<input required type="number" min="0.01" step="0.01" value={investmentAmount} onChange={e=>setInvestmentAmount(e.target.value)} placeholder="1000,00"/></label>
                <label>Valor atual (R$)<input required type="number" min="0" step="0.01" value={investmentCurrentValue} onChange={e=>setInvestmentCurrentValue(e.target.value)} placeholder="1050,00"/></label>
                <label>Data de vencimento (opcional)<input type="date" min={localDateInput()} value={investmentMaturityDate} onChange={e=>setInvestmentMaturityDate(e.target.value)}/></label>
                <label>Rentabilidade anual esperada (%) (opcional)<input type="number" min="0" max="1000" step="0.1" value={investmentAnnualYield} onChange={e=>setInvestmentAnnualYield(e.target.value)} placeholder="Ex.: 10"/></label>
              </div>
              <button className="primary-button" type="submit" disabled={!investmentName.trim() || !investmentAmount || !investmentCurrentValue || Number(investmentAmount) <= 0 || Number(investmentCurrentValue) < 0}>Adicionar investimento</button>
            </form>
            <div className="investment-list">
              {!investmentsLoaded ? <p className="empty-state">Carregando investimentos...</p> : investments.length === 0 ? <p className="empty-state">Nenhuma aplicação cadastrada. Adicione seu primeiro investimento acima.</p> : investments.map(item => {
                const gain = item.currentValue - item.investedAmount;
                const percent = item.investedAmount > 0 ? gain / item.investedAmount * 100 : 0;
                return <article className="investment-card" key={item.id}>
                  <div className="investment-card-heading"><div><b>{item.name}</b><small>{item.category}{item.institution ? ` · ${item.institution}` : ""}</small></div><strong className={gain >= 0 ? "investment-positive" : "investment-negative"}>{gain >= 0 ? "+" : ""}{money(gain)}</strong></div>
                  <div className="investment-card-values"><span>Investido <b>{money(item.investedAmount)}</b></span><span>Rentabilidade <b className={gain >= 0 ? "investment-positive" : "investment-negative"}>{percent >= 0 ? "+" : ""}{percent.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%</b></span></div>
                  {item.maturityDate && (() => { const days = Math.ceil((new Date(item.maturityDate + "T12:00:00").getTime() - new Date(localDateInput() + "T12:00:00").getTime()) / 86400000); const monthlyRate = Math.pow(1 + Math.max(0, item.annualYield || 0) / 100, 1 / 12) - 1; const months = Math.max(0, days / 30.4375); const projected = item.currentValue * Math.pow(1 + monthlyRate, months); return <div className="investment-maturity"><b>{days < 0 ? "Vencido" : days === 0 ? "Vence hoje" : `Vence em ${days} dia${days === 1 ? "" : "s"}`}</b><span>Data: {new Date(item.maturityDate + "T12:00:00").toLocaleDateString("pt-BR")}</span>{item.annualYield !== undefined && <span>Valor bruto estimado no vencimento: <strong>{money(projected)}</strong></span>}</div>; })()}
                  <div className="investment-card-update"><label>Valor atual (R$)<input type="number" min="0" step="0.01" value={item.currentValue} onChange={e=>updateInvestment(item.id,Number(e.target.value)||0)}/></label><button type="button" className="goal-delete" onClick={()=>deleteInvestment(item.id)} aria-label={`Excluir ${item.name}`}><Trash2 size={16}/></button></div>
                </article>;
              })}
            </div>
            <section className="investment-income-projection">
              <div className="investment-chart-heading"><h4>Calculadora de renda mensal futura</h4><p>Veja quanto sua carteira poderá acumular e qual renda mensal hipotética poderia gerar no prazo escolhido.</p></div>
              <div className="investment-income-projection-summary">
                <div><small>Carteira atual</small><b>{money(investmentIncomeProjection.initial)}</b></div>
                <div><small>Patrimônio projetado</small><b>{money(investmentIncomeProjection.balance)}</b></div>
                <div><small>Renda mensal estimada</small><b>{money(investmentIncomeProjection.estimatedMonthlyIncome)}</b></div>
              </div>
              <div className="investment-income-projection-fields">
                <label>Aporte mensal (R$)<input type="number" min="0" step="0.01" value={incomeProjectionMonthly} onChange={e=>setIncomeProjectionMonthly(e.target.value)}/></label>
                <label>Taxa anual hipotética (%)<input type="number" min="0" max="1000" step="0.1" value={incomeProjectionRate} onChange={e=>setIncomeProjectionRate(e.target.value)}/></label>
                <label>Prazo (meses)<input type="number" min="1" max="360" step="1" value={incomeProjectionMonths} onChange={e=>setIncomeProjectionMonths(e.target.value)}/></label>
              </div>
              <div className="investment-income-projection-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={investmentIncomeProjection.points} margin={{top:8,right:8,left:4,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="period" tick={{fontSize:10}}/><YAxis tick={{fontSize:9}} tickFormatter={value=>`R$ ${Number(value).toLocaleString("pt-BR",{maximumFractionDigits:0})}`}/><Tooltip formatter={value=>money(Number(value))}/><Area type="monotone" dataKey="balance" name="Patrimônio projetado" stroke="#07966d" fill="#bde8d4" fillOpacity={0.55}/></AreaChart></ResponsiveContainer></div>
              <div className="passive-income-goal">
                <div className="investment-chart-heading"><h4>Minha meta de renda passiva</h4><p>Defina quanto deseja receber por mês e acompanhe a distância até esse objetivo.</p></div>
                <label>Renda mensal desejada (R$)<input type="number" min="1" step="0.01" value={passiveIncomeGoal} onChange={e=>setPassiveIncomeGoal(e.target.value)} placeholder="Ex.: 3000"/></label>
                <div className="passive-income-goal-stats">
                  <div><small>Renda estimada hoje</small><b>{money(passiveIncomeGoalProgress.currentMonthly)}</b></div>
                  <div><small>Meta mensal</small><b>{money(passiveIncomeGoalProgress.target)}</b></div>
                  <div><small>Renda estimada no prazo</small><b>{money(passiveIncomeGoalProgress.projectedMonthly)}</b></div>
                </div>
                <div className="passive-income-progress-track" role="progressbar" aria-label="Progresso da meta de renda passiva" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(passiveIncomeGoalProgress.progress)}><div style={{width:`${passiveIncomeGoalProgress.progress}%`}}/></div>
                <p className="passive-income-progress-label">{passiveIncomeGoalProgress.progress.toFixed(1).replace(".",",")}% da meta estimada com a carteira atual</p>
                {Number(incomeProjectionRate)>0 ? <p className="passive-income-goal-detail">Para atingir essa renda com a taxa anual informada, o patrimônio estimado necessário é <strong>{money(passiveIncomeGoalProgress.requiredPortfolio)}</strong>. Ainda faltariam aproximadamente <strong>{money(passiveIncomeGoalProgress.remainingCapital)}</strong> em patrimônio, ou <strong>{money(passiveIncomeGoalProgress.remainingIncome)}</strong> por mês de renda estimada.</p> : <p className="passive-income-goal-detail">Informe uma taxa anual maior que zero para calcular o patrimônio necessário para sua meta.</p>}
              </div>
              <div className="financial-independence-panel">
                <div className="investment-chart-heading"><h4>Painel de independência financeira</h4><p>Estime o patrimônio necessário para cobrir suas despesas com retiradas da carteira de investimentos.</p></div>
                <div className="financial-independence-fields">
                  <label>Despesas mensais desejadas (R$)<input type="number" min="1" step="0.01" value={financialIndependenceExpense} onChange={e=>setFinancialIndependenceExpense(e.target.value)} placeholder="Ex.: 3000"/></label>
                  <label>Taxa anual de retirada (%)<input type="number" min="0.1" max="20" step="0.1" value={financialIndependenceRate} onChange={e=>setFinancialIndependenceRate(e.target.value)} placeholder="Ex.: 4"/></label>
                </div>
                <div className="financial-independence-stats">
                  <div><small>Patrimônio atual</small><b>{money(financialIndependencePlan.currentPortfolio)}</b></div>
                  <div><small>Patrimônio necessário</small><b>{money(financialIndependencePlan.requiredCapital)}</b></div>
                  <div><small>Falta acumular</small><b>{money(financialIndependencePlan.capitalGap)}</b></div>
                </div>
                {financialIndependencePlan.requiredCapital > 0 ? <>
                  <div className="passive-income-progress-track" role="progressbar" aria-label="Progresso rumo à independência financeira" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(financialIndependencePlan.progress)}><div style={{width:`${financialIndependencePlan.progress}%`}}/></div>
                  <p className="passive-income-progress-label">{financialIndependencePlan.progress.toFixed(1).replace(".",",")}% do patrimônio estimado necessário já acumulado</p>
                  <p className="passive-income-goal-detail">Com os aportes e a taxa da calculadora acima, seu patrimônio projetado em {investmentIncomeProjection.months} meses seria <strong>{money(financialIndependencePlan.projectedPortfolio)}</strong> ({financialIndependencePlan.projectedProgress.toFixed(1).replace(".",",")}% da meta).</p>
                </> : <p className="passive-income-goal-detail">Informe despesas mensais e uma taxa de retirada maior que zero para calcular o patrimônio necessário.</p>}
                <div className="financial-independence-timeline">
                  <h5>Quando você poderá alcançar sua independência?</h5>
                  {!financialIndependenceTimeline.valid ? <p>Informe suas despesas e a taxa anual de retirada para estimar o prazo.</p> : financialIndependenceTimeline.reachedNow ? <p><strong>Sua carteira já atingiu o patrimônio estimado necessário!</strong> Considere revisar os valores, riscos e sustentabilidade das retiradas antes de tomar decisões.</p> : financialIndependenceTimeline.reachable ? <><div className="financial-independence-timeline-result"><strong>{Math.floor(financialIndependenceTimeline.months / 12)} anos e {financialIndependenceTimeline.months % 12} meses</strong><span>{financialIndependenceTimeline.months} meses estimados</span></div><p>Com aportes mensais de {money(Math.max(0, Number(incomeProjectionMonthly) || 0))} e rendimento anual hipotético de {Math.max(0, Number(incomeProjectionRate) || 0).toLocaleString("pt-BR")}% , você alcançaria aproximadamente {money(financialIndependenceTimeline.balance)}.</p></> : <p>Com os parâmetros atuais, a meta não é alcançada em até 100 anos. Aumentar os aportes ou rever as premissas pode alterar o prazo.</p>}
                  <p className="financial-independence-timeline-note">A estimativa usa a carteira atual, os aportes mensais e a taxa de rendimento da calculadora acima, com juros compostos e aportes no fim do mês. É uma simulação nominal, não uma previsão garantida.</p>
                </div>
                <div className="retirement-planner">
                  <div className="investment-chart-heading"><h5>Planejamento de aposentadoria</h5><p>Simule a idade em que deseja parar de trabalhar e a renda mensal que gostaria de ter.</p></div>
                  <div className="retirement-planner-fields">
                    <label>Sua idade atual<input type="number" min="18" max="100" step="1" value={retirementCurrentAge} onChange={e=>setRetirementCurrentAge(e.target.value)}/></label>
                    <label>Idade desejada para aposentadoria<input type="number" min="18" max="100" step="1" value={retirementTargetAge} onChange={e=>setRetirementTargetAge(e.target.value)}/></label>
                    <label>Renda mensal desejada na aposentadoria (R$)<input type="number" min="1" step="0.01" value={retirementMonthlyIncome} onChange={e=>setRetirementMonthlyIncome(e.target.value)}/></label>
                    <label>Benefício mensal estimado do INSS (R$)<input type="number" min="0" step="0.01" value={retirementInssBenefit} onChange={e=>setRetirementInssBenefit(e.target.value)} placeholder="Ex.: 1800"/></label>
                    <label>Inflação anual estimada (%)<input type="number" min="0" max="30" step="0.1" value={retirementInflationRate} onChange={e=>setRetirementInflationRate(e.target.value)} placeholder="Ex.: 4"/></label>
                  </div>
                  {retirementPlan.valid ? <>
                    <div className="retirement-report-actions"><button type="button" className="secondary-button" onClick={()=>window.print()}><Printer size={16}/> Exportar relatório de aposentadoria em PDF</button><small>Na janela de impressão, escolha “Salvar como PDF”.</small></div>
                    <section className="retirement-print-report" aria-hidden="true">
                      <header><h1>Conta Clara</h1><h2>Relatório de planejamento de aposentadoria</h2><p>Gerado em {new Date().toLocaleDateString("pt-BR")}</p></header>
                      <h3>Premissas do planejamento</h3>
                      <table><tbody>
                        <tr><th>Idade atual</th><td>{retirementPlan.currentAge} anos</td><th>Idade desejada</th><td>{retirementPlan.targetAge} anos</td></tr>
                        <tr><th>Renda mensal desejada (hoje)</th><td>{money(retirementPlan.monthlyIncome)}</td><th>Benefício mensal informado do INSS</th><td>{money(retirementPlan.inssBenefit)}</td></tr>
                        <tr><th>Aporte mensal</th><td>{money(retirementPlan.currentMonthlyContribution)}</td><th>Patrimônio atual investido</th><td>{money(retirementPlan.currentCapital)}</td></tr>
                        <tr><th>Rentabilidade anual base</th><td>{Number(incomeProjectionRate||0).toLocaleString("pt-BR")}%</td><th>Inflação anual estimada</th><td>{retirementPlan.annualInflationRate.toLocaleString("pt-BR")}%</td></tr>
                        <tr><th>Taxa anual de retirada</th><td>{Number(financialIndependenceRate||0).toLocaleString("pt-BR")}%</td><th>Prazo</th><td>{Math.floor(retirementPlan.monthsUntilRetirement/12)} anos e {retirementPlan.monthsUntilRetirement%12} meses</td></tr>
                      </tbody></table>
                      <h3>Resumo da projeção realista</h3>
                      <table><tbody>
                        <tr><th>Patrimônio necessário na aposentadoria</th><td>{money(retirementPlan.requiredCapital)}</td><th>Patrimônio projetado</th><td>{money(retirementPlan.projectedCapital)}</td></tr>
                        <tr><th>Patrimônio projetado em dinheiro de hoje</th><td>{money(retirementPlan.projectedCapitalToday)}</td><th>Renda mensal projetada</th><td>{money(retirementPlan.projectedMonthlyIncome)}</td></tr>
                        <tr><th>Renda projetada em dinheiro de hoje</th><td>{money(retirementPlan.projectedMonthlyIncomeToday)}</td><th>Complemento desejado corrigido</th><td>{money(retirementPlan.futureMonthlyIncomeGap)}</td></tr>
                        <tr><th>Aporte mensal necessário estimado</th><td>{retirementPlan.requiredMonthlyContribution===null?"Não calculado":money(retirementPlan.requiredMonthlyContribution)}</td><th>Primeira idade estimada para atingir a meta</th><td>{retirementPlan.earliestRetirementAge===null?"Não alcançada em 100 anos":retirementPlan.earliestRetirementAge+" anos"}</td></tr>
                      </tbody></table>
                      <h3>Comparação dos cenários</h3>
                      <table><thead><tr><th>Cenário</th><th>Rentabilidade</th><th>Inflação</th><th>Patrimônio nominal</th><th>Em dinheiro de hoje</th><th>Renda mensal</th><th>Meta</th></tr></thead><tbody>{retirementPlan.retirementScenarios.map(s=><tr key={s.key}><td>{s.label}</td><td>{s.annualReturn.toLocaleString("pt-BR")}%</td><td>{s.annualInflation.toLocaleString("pt-BR")}%</td><td>{money(s.balance)}</td><td>{money(s.todayValue)}</td><td>{money(s.monthlyIncome)}</td><td>{s.reached?"Alcançada":"Faltam "+money(s.gap)}</td></tr>)}</tbody></table>
                      <h3>Evolução anual projetada</h3>
                      <table><thead><tr><th>Idade</th><th>Patrimônio nominal</th><th>Em dinheiro de hoje</th><th>Meta corrigida pela inflação</th></tr></thead><tbody>{retirementPlan.retirementEvolution.map((point,index)=><tr key={point.age+"-"+index}><td>{point.age.toLocaleString("pt-BR",{maximumFractionDigits:1})}</td><td>{money(point.nominal)}</td><td>{money(point.todayValue)}</td><td>{money(point.inflationAdjustedGoal)}</td></tr>)}</tbody></table>
                      <footer><p>Este relatório apresenta simulações matemáticas baseadas nos dados e nas taxas informadas. Os cenários são hipotéticos e não representam previsões ou garantias de rentabilidade.</p><p>As projeções não consideram impostos, taxas, volatilidade, mudanças nas contribuições ou alterações futuras de inflação e rentabilidade. O benefício do INSS é informado manualmente e não é consultado automaticamente.</p><p>Valores arredondados para apresentação. Aportes considerados ao fim de cada mês, com reinvestimento dos rendimentos.</p></footer>
                    </section>
                    <div className="retirement-planner-stats">
                      <div><small>Tempo até a aposentadoria</small><b>{Math.floor(retirementPlan.monthsUntilRetirement / 12)} anos</b></div>
                      <div><small>Patrimônio necessário</small><b>{money(retirementPlan.requiredCapital)}</b></div>
                      <div><small>Patrimônio projetado na idade escolhida</small><b>{money(retirementPlan.projectedCapital)}</b></div>
                      <div><small>Patrimônio projetado em dinheiro de hoje</small><b>{money(retirementPlan.projectedCapitalToday)}</b></div>
                      <div><small>Renda desejada corrigida pela inflação</small><b>{money(retirementPlan.futureMonthlyIncomeGap)} + INSS</b></div>
                    </div>
                    <div className="retirement-scenarios">
                      <div className="investment-chart-heading"><h6>Compare cenários de aposentadoria</h6><p>Veja como diferentes combinações hipotéticas de rentabilidade e inflação podem afetar seu patrimônio e sua renda futura.</p></div>
                      <div className="retirement-scenario-grid">{retirementPlan.retirementScenarios.map(scenario=><div className={`retirement-scenario-card ${scenario.key}`} key={scenario.key}><span>{scenario.label}</span><small>Rentabilidade {scenario.annualReturn.toLocaleString("pt-BR")}% a.a. · Inflação {scenario.annualInflation.toLocaleString("pt-BR")}% a.a.</small><strong>{money(scenario.balance)}</strong><small>Patrimônio nominal</small><b>{money(scenario.todayValue)}</b><small>Em dinheiro de hoje</small><p>Renda mensal estimada: <strong>{money(scenario.monthlyIncome)}</strong></p><small>Equivalente hoje: {money(scenario.monthlyIncomeToday)}</small><p className={scenario.reached ? "scenario-reached" : "scenario-gap"}>{scenario.reached ? "Meta alcançada na simulação" : `Faltariam ${money(scenario.gap)} para a meta`}</p></div>)}</div>
                      <p className="financial-independence-timeline-note">Cenários ilustrativos, não previsões: pessimista usa rentabilidade 2 pontos percentuais menor e inflação 2 pontos maior; otimista usa rentabilidade 2 pontos maior e inflação 1 ponto menor, respeitando o piso de zero. O cenário realista usa as taxas informadas no planejamento.</p>
                    </div>
                    <div className="retirement-evolution-chart">
                      <div className="investment-chart-heading"><h6>Evolução do patrimônio até a aposentadoria</h6><p>Compare os valores nominais com o poder de compra em dinheiro de hoje e veja como a inflação eleva a meta ao longo do tempo.</p></div>
                      <div className="investment-chart"><ResponsiveContainer width="100%" height={260}><AreaChart data={retirementPlan.retirementEvolution} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="age" tickFormatter={value=>`${value} anos`} /><YAxis tickFormatter={value=>money(value)} width={92} /><Tooltip formatter={(value)=>money(Number(value))} labelFormatter={value=>`Idade: ${value} anos`} /><Area type="monotone" dataKey="nominal" name="Patrimônio nominal" stroke="#16845b" fill="#16845b" fillOpacity={0.16} /><Area type="monotone" dataKey="todayValue" name="Patrimônio em dinheiro de hoje" stroke="#3976c6" fill="#3976c6" fillOpacity={0.10} /><Area type="monotone" dataKey="inflationAdjustedGoal" name="Meta corrigida pela inflação" stroke="#d18a28" fill="#d18a28" fillOpacity={0.06} /></AreaChart></ResponsiveContainer></div>
                      <div className="retirement-chart-legend"><span><i className="nominal"/>Patrimônio nominal</span><span><i className="today"/>Em dinheiro de hoje</span><span><i className="goal"/>Meta com inflação</span></div>
                    </div>
                    <section className="retirement-annual-tracker">
                      <div className="investment-chart-heading"><h6>Acompanhamento anual da aposentadoria</h6><p>Metas projetadas para cada ano e registros do patrimônio informado ao abrir o aplicativo. O registro do ano atual é atualizado automaticamente.</p></div>
                      <div className="retirement-annual-summary"><div><small>Patrimônio registrado no ano atual</small><strong>{money(retirementProgressSnapshots.find(item=>item.year===new Date().getFullYear())?.portfolio ?? retirementPlan.currentCapital)}</strong></div><div><small>Registros anuais guardados</small><strong>{retirementProgressSnapshots.length}</strong></div><div><small>Variação desde o último registro</small><strong>{retirementProgressSnapshots.length>1?money((retirementProgressSnapshots[retirementProgressSnapshots.length-1]?.portfolio??0)-(retirementProgressSnapshots[retirementProgressSnapshots.length-2]?.portfolio??0)):"Aguardando próximo ano"}</strong></div></div>
                      {retirementAnnualGoalStatus && <div className={`retirement-goal-alert ${retirementAnnualGoalStatus.below ? "below" : "on-track"}`} role="status"><strong>{retirementAnnualGoalStatus.below ? "Atenção: patrimônio abaixo da meta planejada" : "Patrimônio dentro da meta planejada"}</strong><p>{retirementAnnualGoalStatus.below ? `Seu patrimônio está ${money(retirementAnnualGoalStatus.difference)} abaixo da meta de ${money(retirementAnnualGoalStatus.goal)} para a idade atual (${retirementAnnualGoalStatus.age} anos).` : `Seu patrimônio atual de ${money(retirementAnnualGoalStatus.portfolio)} alcança a meta de ${money(retirementAnnualGoalStatus.goal)} para a idade atual.`}</p></div>}
                      <h6 className="retirement-annual-subtitle">Metas anuais projetadas</h6>
                      <div className="retirement-annual-table-wrap"><table className="retirement-annual-table"><thead><tr><th>Idade</th><th>Patrimônio projetado</th><th>Em dinheiro de hoje</th><th>Meta corrigida</th></tr></thead><tbody>{retirementPlan.retirementEvolution.map((point,index)=><tr key={index}><td>{point.age.toLocaleString("pt-BR",{maximumFractionDigits:1})} anos</td><td>{money(point.nominal)}</td><td>{money(point.todayValue)}</td><td>{money(point.inflationAdjustedGoal)}</td></tr>)}</tbody></table></div>
                      <h6 className="retirement-annual-subtitle">Histórico de acompanhamento</h6>
                      {retirementProgressSnapshots.length ? <div className="retirement-annual-table-wrap"><table className="retirement-annual-table"><thead><tr><th>Ano</th><th>Idade informada</th><th>Patrimônio registrado</th><th>Variação anual</th></tr></thead><tbody>{retirementProgressSnapshots.map((item,index)=><tr key={item.year}><td>{item.year}</td><td>{item.age} anos</td><td>{money(item.portfolio)}</td><td>{index===0?"—":money(item.portfolio-(retirementProgressSnapshots[index-1]?.portfolio ?? 0))}</td></tr>)}</tbody></table></div> : <p className="financial-independence-timeline-note">O primeiro registro será criado quando os dados de investimentos estiverem carregados.</p>}
                      <p className="financial-independence-timeline-note">Histórico salvo neste dispositivo e nesta conta, sem sincronização com o Supabase. O registro anual guarda o valor mais recente observado no ano; não é uma cotação automática nem um extrato diário.</p>
                    </section>
                    <div className="passive-income-progress-track" role="progressbar" aria-label="Progresso da meta de aposentadoria" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100, retirementPlan.projectedCapital / retirementPlan.requiredCapital * 100))}><div style={{width:`${Math.min(100, retirementPlan.projectedCapital / retirementPlan.requiredCapital * 100)}%`}}/></div>
                    <p className="passive-income-progress-label">{retirementPlan.reached ? "Projeção alcança o patrimônio estimado necessário." : `Projeção cobre ${(retirementPlan.projectedCapital / retirementPlan.requiredCapital * 100).toFixed(1).replace(".",",")}% do patrimônio necessário.`}</p>
                    <p className="passive-income-goal-detail">Em valores de hoje, a renda desejada exige complemento de <strong>{money(retirementPlan.monthlyIncomeGap)}</strong> por mês. Na idade escolhida, esse complemento seria aproximadamente <strong>{money(retirementPlan.futureMonthlyIncomeGap)}</strong> nominais, com inflação estimada de {retirementPlan.annualInflationRate.toLocaleString("pt-BR")}% ao ano. Renda projetada da carteira: <strong>{money(retirementPlan.projectedMonthlyIncome)}</strong> nominais, equivalente a <strong>{money(retirementPlan.projectedMonthlyIncomeToday)}</strong> em dinheiro de hoje. {retirementPlan.reached ? "Pelas premissas informadas, a meta seria alcançada." : `A diferença estimada seria de ${money(retirementPlan.gap)}.`}</p>
                    <div className="retirement-earliest-result">
                      <div className="investment-chart-heading"><h6>Quando você poderá se aposentar?</h6><p>Estimativa baseada no patrimônio atual, nos aportes mensais, na rentabilidade informada e na renda complementar do INSS.</p></div>
                      {retirementPlan.earliestRetirementMonths === null
                        ? <p className="retirement-earliest-age">A meta não é alcançada em até 100 anos com os parâmetros atuais.</p>
                        : <>
                          <div><small>Primeira idade estimada para aposentadoria</small><strong>{retirementPlan.earliestRetirementAge} anos</strong></div>
                          <p>{retirementPlan.earliestRetirementMonths === 0 ? "Sua carteira atual já alcança o patrimônio necessário para complementar a renda desejada." : `Você alcançaria o patrimônio necessário em aproximadamente ${Math.floor(retirementPlan.earliestRetirementMonths / 12)} anos e ${retirementPlan.earliestRetirementMonths % 12} meses, aos ${retirementPlan.earliestRetirementAge} anos.`}</p>
                          <p>Patrimônio estimado nesse momento: <strong>{money(retirementPlan.earliestRetirementCapital)}</strong>.</p>
                        </>}
                    </div>
                    <div className="retirement-contribution-result">
                      <div><small>Aporte mensal necessário para atingir a meta</small><strong>{retirementPlan.requiredMonthlyContribution === null ? "Prazo insuficiente" : money(retirementPlan.requiredMonthlyContribution)}</strong></div>
                      <div><small>Seu aporte mensal atual na simulação</small><strong>{money(retirementPlan.currentMonthlyContribution)}</strong></div>
                      <p>{retirementPlan.requiredMonthlyContribution === null || retirementPlan.contributionDifference === null ? "Não há tempo disponível para novos aportes. Será necessário rever a idade de aposentadoria, a renda desejada ou o patrimônio inicial." : retirementPlan.contributionDifference > 0 ? `Para alcançar a meta, o aporte mensal precisaria aumentar em aproximadamente ${money(retirementPlan.contributionDifference)}.` : "O aporte mensal informado já é suficiente para alcançar o patrimônio estimado, considerando as premissas da simulação."}</p>
                      <button type="button" className="retirement-use-contribution" onClick={()=>setIncomeProjectionMonthly(String(Math.ceil((retirementPlan.requiredMonthlyContribution ?? 0) * 100) / 100))} disabled={retirementPlan.requiredMonthlyContribution === null}>Usar aporte necessário na calculadora</button>
                    </div>
                  </> : <p className="passive-income-goal-detail">Informe uma idade de aposentadoria maior que a idade atual, uma renda mensal positiva e uma taxa anual de retirada maior que zero.</p>}
                  <p className="financial-independence-timeline-note">A projeção usa o patrimônio atual, os aportes mensais e o rendimento anual da calculadora acima. O benefício do INSS é informado manualmente e não é consultado ou validado junto ao governo. A projeção considera a inflação anual informada para corrigir a renda desejada e também apresenta valores equivalentes em dinheiro de hoje. Retorno e inflação são hipóteses constantes, não previsões. O cálculo não considera impostos, taxas, mudanças nas regras do INSS ou volatilidade e não garante resultados.</p>
                </div>
                <p className="investment-simulator-note">Cálculo simplificado: despesas mensais × 12 ÷ taxa anual de retirada. A taxa de 4% é apenas uma referência ilustrativa, não uma regra segura ou garantia. O modelo não considera impostos, custos, inflação, longevidade, volatilidade, variação dos gastos ou mudanças na carteira. Ajuste as despesas para o padrão de vida que deseja financiar.</p>
              </div>
              <div className="investment-income-projection-result"><span>Total estimado em aportes e carteira atual: <b>{money(investmentIncomeProjection.contributed)}</b></span><span>Rendimento projetado: <b>{money(investmentIncomeProjection.earnings)}</b></span><span>Renda mensal calculada pela taxa anual informada: <b>{money(investmentIncomeProjection.estimatedMonthlyIncome)}</b></span></div>
              <p className="investment-simulator-note">A carteira atual é calculada automaticamente com os valores atuais dos investimentos cadastrados. A projeção supõe reinvestimento, aportes no fim de cada mês e taxa constante. A renda mensal é uma estimativa simples (patrimônio projetado × taxa anual ÷ 12), não uma promessa de dividendos ou pagamentos. Não considera impostos, taxas, inflação, oscilações, vacância ou mudanças na distribuição. A taxa é hipotética e editável.</p>
            </section>
            <section className="investment-income-panel">
              <div className="investment-chart-heading"><h4>Dividendos e rendimentos recebidos</h4><p>Registre os valores que cada aplicação efetivamente pagou e acompanhe sua renda ao longo do tempo.</p></div>
              <div className="investment-income-summary">
                <div><small>Recebido neste mês</small><b>{money(investmentIncomeSummary.monthTotal)}</b></div>
                <div><small>Total recebido</small><b>{money(investmentIncomeSummary.total)}</b></div>
                <div><small>Registros</small><b>{investmentIncomes.length}</b></div>
              </div>
              <form className="investment-income-form" onSubmit={addInvestmentIncome}>
                <label>Investimento<select required value={incomeInvestmentId} onChange={e=>setIncomeInvestmentId(e.target.value)}><option value="">Selecione uma aplicação</option>{investments.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Tipo<select value={incomeKind} onChange={e=>setIncomeKind(e.target.value as InvestmentIncome["kind"])}><option value="dividendo">Dividendo</option><option value="juros">Juros</option><option value="rendimento">Outro rendimento</option></select></label>
                <label>Data do recebimento<input type="date" required value={incomeDate} onChange={e=>setIncomeDate(e.target.value)}/></label>
                <label>Valor recebido (R$)<input type="number" required min="0.01" step="0.01" value={incomeAmount} onChange={e=>setIncomeAmount(e.target.value)} placeholder="Ex.: 35,00"/></label>
                <label className="investment-income-note-field">Observação (opcional)<input maxLength={120} value={incomeNote} onChange={e=>setIncomeNote(e.target.value)} placeholder="Ex.: pagamento mensal"/></label>
                <button className="primary-button" type="submit" disabled={!investments.length || !incomeInvestmentId || !incomeAmount || Number(incomeAmount)<=0}>Registrar recebimento</button>
              </form>
              <div className="investment-income-chart">
                <div className="investment-chart-heading"><h4>Rendimentos por mês</h4><p>Últimos seis meses</p></div>
                <div className="investment-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={investmentIncomeSummary.months} margin={{top:8,right:8,left:4,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="label" tick={{fontSize:10}}/><YAxis tick={{fontSize:9}} tickFormatter={value=>`R$ ${Number(value).toLocaleString("pt-BR",{maximumFractionDigits:0})}`}/><Tooltip formatter={value=>money(Number(value))}/><Bar dataKey="amount" name="Recebido" fill="#07966d" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
              </div>
              <div className="investment-income-list">
                <h4>Histórico de recebimentos</h4>
                {!investmentIncomesLoaded ? <p className="empty-state">Carregando recebimentos...</p> : investmentIncomes.length===0 ? <p className="empty-state">Nenhum dividendo ou rendimento registrado ainda.</p> : investmentIncomes.map(item=><article className="investment-income-row" key={item.id}><div><b>{investments.find(investment=>investment.id===item.investmentId)?.name || "Investimento removido"}</b><small>{new Date(item.date+"T12:00:00").toLocaleDateString("pt-BR")} · {item.kind==="dividendo"?"Dividendo":item.kind==="juros"?"Juros":"Rendimento"}{item.note ? ` · ${item.note}` : ""}</small></div><strong>{money(item.amount)}</strong><button type="button" className="goal-delete" onClick={()=>deleteInvestmentIncome(item.id)} aria-label="Excluir recebimento"><Trash2 size={16}/></button></article>)}
              </div>
              <p className="investment-simulator-note">Registre apenas valores efetivamente recebidos. Este controle é separado da valorização do investimento e não atualiza automaticamente sua carteira nem importa pagamentos da corretora. Os registros ficam neste navegador, vinculados à conta.</p>
            </section>
            <p className="investment-storage-note">Os dados ficam salvos neste navegador e vinculados à conta conectada. Vencimentos aparecem no calendário financeiro. Projeções usam a taxa anual informada e são estimativas brutas; os valores não são atualizados automaticamente pela instituição financeira. Para evitar duplicidade no patrimônio, não cadastre a mesma aplicação também como bem na seção “Meu patrimônio”.</p>
          </div>
        </section>
        <section className="panel debts-panel" id="dividas">
          <div className="transactions-heading"><div><h3>Dívidas e empréstimos</h3><p>Acompanhe saldo devedor, parcelas e próximos vencimentos</p></div><CreditCard size={20}/></div>
          <div className="debts-content">
            <form className="debt-form" onSubmit={addDebt}>
              <h4>Adicionar dívida ou empréstimo</h4>
              <div className="debt-form-grid">
                <label>Descrição<input required maxLength={80} value={debtName} onChange={e=>setDebtName(e.target.value)} placeholder="Ex.: Empréstimo pessoal"/></label>
                <label>Credor (opcional)<input maxLength={80} value={debtCreditor} onChange={e=>setDebtCreditor(e.target.value)} placeholder="Banco ou pessoa"/></label>
                <label>Valor original (R$)<input required type="number" min="0.01" step="0.01" value={debtOriginal} onChange={e=>setDebtOriginal(e.target.value)} placeholder="5000,00"/></label>
                <label>Saldo devedor atual (R$)<input required type="number" min="0" step="0.01" value={debtRemaining} onChange={e=>setDebtRemaining(e.target.value)} placeholder="3500,00"/></label>
                <label>Valor da parcela (R$)<input type="number" min="0" step="0.01" value={debtInstallment} onChange={e=>setDebtInstallment(e.target.value)} placeholder="350,00"/></label>
                <label>Total de parcelas<input type="number" min="0" step="1" value={debtInstallmentsTotal} onChange={e=>setDebtInstallmentsTotal(e.target.value)} placeholder="10"/></label>
                <label>Parcelas pagas<input type="number" min="0" step="1" value={debtInstallmentsPaid} onChange={e=>setDebtInstallmentsPaid(e.target.value)} placeholder="0"/></label>
                <label>Próximo vencimento<input type="date" value={debtDueDate} onChange={e=>setDebtDueDate(e.target.value)}/></label>
              </div>
              <button className="primary-button" type="submit" disabled={!debtName.trim() || !debtOriginal || !debtRemaining}>Adicionar dívida</button>
            </form>
            <div className="debt-summary">
              <div><small>Total de saldo devedor</small><b>{money(debts.reduce((sum,debt)=>sum+debt.remainingAmount,0))}</b></div>
              <div><small>Dívidas acompanhadas</small><b>{debts.length}</b></div>
              <div><small>Parcelas restantes registradas</small><b>{debts.reduce((sum,debt)=>sum+Math.max(0,debt.installmentsTotal-debt.installmentsPaid),0)}</b></div>
            </div>
            <div className="debt-list">
              {debts.length === 0 ? <p className="empty-state">Nenhuma dívida cadastrada. Adicione uma acima para começar o acompanhamento.</p> : debts.map(debt => {
                const extraMonthly = Math.max(0, debt.extraMonthly || 0);
                const baseMonths = debt.installmentAmount > 0 ? Math.ceil(debt.remainingAmount / debt.installmentAmount) : null;
                const acceleratedMonths = debt.installmentAmount + extraMonthly > 0 ? Math.ceil(debt.remainingAmount / (debt.installmentAmount + extraMonthly)) : null;
                const finishLabel = (months: number | null) => {
                  if (months === null || debt.remainingAmount <= 0) return debt.remainingAmount <= 0 ? "Quitada" : "Informe o valor da parcela";
                  const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() + months);
                  return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
                };
                const savedMonths = baseMonths !== null && acceleratedMonths !== null ? Math.max(0, baseMonths - acceleratedMonths) : 0;
                return <article className="debt-card" key={debt.id}>
                <div className="debt-card-heading"><div><b>{debt.name}</b><small>{debt.creditor || "Credor não informado"}{debt.dueDate ? ` · Próximo vencimento: ${new Date(debt.dueDate+"T12:00:00").toLocaleDateString("pt-BR")}` : ""}</small></div><button type="button" className="goal-delete" onClick={()=>deleteDebt(debt.id)} aria-label={`Excluir dívida ${debt.name}`}><Trash2 size={16}/></button></div>
                <div className="debt-values"><div><small>Saldo devedor</small><strong>{money(debt.remainingAmount)}</strong></div><div><small>Valor original</small><b>{money(debt.originalAmount)}</b></div><div><small>Parcelas</small><b>{debt.installmentsTotal > 0 ? `${debt.installmentsPaid} de ${debt.installmentsTotal} pagas` : "Não informado"}</b></div></div>
                <div className="debt-progress"><div style={{width:`${debt.originalAmount > 0 ? Math.min(100,Math.max(0,(1-debt.remainingAmount/debt.originalAmount)*100)) : 0}%`}}/></div>
                <div className="debt-update-grid"><label>Saldo devedor atualizado (R$)<input type="number" min="0" max={debt.originalAmount} step="0.01" value={debt.remainingAmount} onChange={e=>updateDebt(debt.id,{remainingAmount:Math.min(debt.originalAmount,Math.max(0,Number(e.target.value)))})}/></label><label>Parcelas pagas<input type="number" min="0" max={debt.installmentsTotal || undefined} step="1" value={debt.installmentsPaid} onChange={e=>updateDebt(debt.id,{installmentsPaid:Math.max(0,Math.min(debt.installmentsTotal || Number.MAX_SAFE_INTEGER,Math.floor(Number(e.target.value)||0)))})}/></label><label>Próximo vencimento<input type="date" value={debt.dueDate} onChange={e=>updateDebt(debt.id,{dueDate:e.target.value})}/></label></div>
                <div className="debt-simulator">
                  <div className="debt-simulator-heading"><b>Simulador de quitação</b><small>Veja como um pagamento extra pode antecipar o fim da dívida</small></div>
                  <label>Pagamento extra por mês (R$)<input type="number" min="0" step="0.01" value={extraMonthly} onChange={e=>updateDebt(debt.id,{extraMonthly:Math.max(0,Number(e.target.value)||0)})}/></label>
                  <div className="debt-simulation-results">
                    <div><small>Sem valor extra</small><b>{baseMonths === null ? "—" : baseMonths + (baseMonths === 1 ? " mês" : " meses")}</b><span>{finishLabel(baseMonths)}</span></div>
                    <div><small>Com valor extra</small><b>{acceleratedMonths === null ? "—" : acceleratedMonths + (acceleratedMonths === 1 ? " mês" : " meses")}</b><span>{finishLabel(acceleratedMonths)}</span></div>
                    <div><small>Tempo economizado</small><b>{baseMonths === null || acceleratedMonths === null ? "—" : savedMonths + (savedMonths === 1 ? " mês" : " meses")}</b><span>{extraMonthly > 0 && savedMonths > 0 ? "Quitação antecipada" : "Ajuste o valor extra"}</span></div>
                  </div>
                  <p>Estimativa simplificada: considera parcelas fixas abatendo diretamente o saldo, sem juros, multas ou novas cobranças. Confirme as condições e o saldo de quitação com o credor.</p>
                </div>
                {debt.remainingAmount === 0 && <p className="debt-paid-note">Dívida quitada. Parabéns!</p>}
              </article>; })}
            </div>
            <p className="debt-storage-note">Os registros ficam salvos neste navegador e vinculados à conta conectada. Eles não alteram automaticamente suas transações nem o saldo bancário.</p>
          </div>
        </section>
        <section className="panel goals-panel" id="metas">
          <div className="transactions-heading"><div><h3>Metas financeiras</h3><p>Defina objetivos e acompanhe seu progresso</p></div><Wallet size={20}/></div>
          <div className="goals-content">
            <form className="goal-form" onSubmit={addGoal}>
              <h4>Criar nova meta</h4>
              <label>Nome do objetivo<input required maxLength={70} value={goalName} onChange={e=>setGoalName(e.target.value)} placeholder="Ex.: Reserva de emergência"/></label>
              <div className="goal-form-grid">
                <label>Valor desejado (R$)<input required type="number" min="0.01" step="0.01" value={goalTarget} onChange={e=>setGoalTarget(e.target.value)} placeholder="5000,00"/></label>
                <label>Já guardado (R$)<input type="number" min="0" step="0.01" value={goalSaved} onChange={e=>setGoalSaved(e.target.value)} placeholder="0,00"/></label>
                <label>Prazo (opcional)<input type="date" value={goalDeadline} onChange={e=>setGoalDeadline(e.target.value)}/></label>
              </div>
              <button className="primary-button" type="submit" disabled={!goalName.trim() || !goalTarget}>Adicionar meta</button>
            </form>
            <div className="goal-list">
              {goals.length === 0 ? <p className="empty-state">Você ainda não criou metas. Adicione seu primeiro objetivo acima.</p> : goals.map(goal => { const progress = Math.round(goal.saved / goal.target * 100); return <article className="goal-card" key={goal.id}>
                <div className="goal-card-heading"><div><b>{goal.name}</b><small>{goal.deadline ? `Prazo: ${new Date(goal.deadline + "T12:00:00").toLocaleDateString("pt-BR")}` : "Sem prazo definido"}</small></div><button type="button" className="goal-delete" onClick={()=>deleteGoal(goal.id)} aria-label={`Excluir meta ${goal.name}`}><Trash2 size={16}/></button></div>
                <div className="goal-amounts"><strong>{money(goal.saved)}</strong><span>de {money(goal.target)}</span><b>{progress}%</b></div>
                <div className="progress-track goal-progress"><div style={{width:`${progress}%`}}/></div>
                <label className="goal-saved-label">Valor acumulado (R$)<input aria-label={`Valor acumulado em ${goal.name}`} type="number" min="0" max={goal.target} step="0.01" value={goal.saved} onChange={e=>updateGoalSaved(goal.id, Number(e.target.value))}/></label><button type="button" className="secondary-button" onClick={()=>void saveGoalSaved(goal.id, goal.saved)}>Salvar valor</button>
                {progress >= 100 && <p className="goal-complete">Meta alcançada! Parabéns pelo resultado.</p>}
              </article>; })}
            </div>
            <p className="goals-storage-note">Suas metas são sincronizadas com sua conta na nuvem e ficam disponíveis nos dispositivos em que você entrar.</p>
          </div>
        </section>

        <section className="panel recurring-panel" id="recorrencias">
          <div className="transactions-heading"><div><h3>Transações recorrentes</h3><p>Cadastre receitas e despesas que se repetem automaticamente</p></div><CalendarDays size={20}/></div>
          <div className="recurring-content">
            <section className="financial-calendar" aria-label="Calendário financeiro">
              <div className="calendar-toolbar"><div><h4>Calendário financeiro</h4><p>Vencimentos, lançamentos e prazos das suas metas</p></div><div className="calendar-month-controls"><button type="button" aria-label="Mês anterior" onClick={() => changeCalendarMonth(-1)}>‹</button><strong>{new Date(Number(calendarMonth.slice(0,4)),Number(calendarMonth.slice(5,7))-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</strong><button type="button" aria-label="Próximo mês" onClick={() => changeCalendarMonth(1)}>›</button></div></div>
              <div className="calendar-grid calendar-weekdays">{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(day=><span key={day}>{day}</span>)}</div>
              <div className="calendar-grid calendar-days">{calendarCells.map((day,index)=>day ? <button type="button" key={day} className={`calendar-day ${selectedCalendarDay===day?"selected":""} ${day===localDateInput()?"today":""}`} onClick={()=>setSelectedCalendarDay(day)}><span>{Number(day.slice(8,10))}</span>{calendarEvents.some(event=>event.date===day) && <i/>}</button> : <span className="calendar-day empty" key={`empty-${index}`}/>)}</div>
              <div className="calendar-day-details"><b>{new Date(selectedCalendarDay+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"})}</b>{selectedDayEvents.length ? selectedDayEvents.map((event,index)=><div className="calendar-event" key={`${event.source}-${event.title}-${index}`}><span className={event.kind==="entrada"?"calendar-event-income":event.kind==="meta"?"calendar-event-goal":"calendar-event-expense"}/><div><strong>{event.title}</strong><small>{event.source} · {event.kind==="entrada"?"Receita":event.kind==="meta"?"Meta":event.kind==="investimento"?"Vencimento":event.kind==="rendimento"?"Rendimento":"Despesa"}</small></div><b>{money(event.amount)}</b></div>) : <p>Nenhum compromisso registrado para este dia.</p>}</div>
              <div className="calendar-legend"><span><i className="calendar-event-expense"/>Despesas</span><span><i className="calendar-event-income"/>Receitas</span><span><i className="calendar-event-goal"/>Metas</span></div>
              <p className="calendar-note">O calendário reúne transações registradas, próxima ocorrência das recorrências ativas e prazos das metas. Cadastre vencimentos como recorrências para acompanhá-los aqui.</p>
            </section>
            <form className="recurring-form" onSubmit={addRecurringTransaction}>
              <h4>Nova recorrência</h4>
              <div className="recurring-grid">
                <label>Descrição<input required maxLength={100} value={recurringDescription} onChange={e=>setRecurringDescription(e.target.value)} placeholder="Ex.: Aluguel, salário, internet"/></label>
                <label>Valor (R$)<input required type="number" min="0.01" step="0.01" value={recurringAmount} onChange={e=>setRecurringAmount(e.target.value)} placeholder="1500,00"/></label>
                <label>Tipo<select value={recurringKind} onChange={e=>{const next=e.target.value as Kind;setRecurringKind(next);setRecurringCategory(next==="entrada"?"Renda":"Moradia");}}><option value="saída">Despesa</option><option value="entrada">Receita</option></select></label>
                <label>Categoria<select value={recurringCategory} onChange={e=>setRecurringCategory(e.target.value)}>{categories.map(item=><option key={item} value={item}>{item}</option>)}</select></label>
                <label>Frequência<select value={recurringFrequency} onChange={e=>setRecurringFrequency(e.target.value as "semanal" | "mensal" | "anual")}><option value="semanal">Toda semana</option><option value="mensal">Todo mês</option><option value="anual">Todo ano</option></select></label>
                <label>Primeira ocorrência<input required type="date" value={recurringStart} onChange={e=>setRecurringStart(e.target.value)}/></label>
                <label>Última ocorrência (opcional)<input type="date" min={recurringStart} value={recurringEnd} onChange={e=>setRecurringEnd(e.target.value)}/></label>
                <label>Observação (opcional)<input maxLength={180} value={recurringNote} onChange={e=>setRecurringNote(e.target.value)} placeholder="Detalhes adicionais"/></label>
              </div>
              <button className="primary-button" type="submit" disabled={recurringBusy || !recurringDescription.trim() || !recurringAmount || (recurringEnd !== "" && recurringEnd < recurringStart)}>{recurringBusy ? "Salvando..." : "Adicionar recorrência"}</button>
            </form>
            <div className="recurring-list">
              {recurringItems.length === 0 ? <p className="empty-state">Nenhuma recorrência cadastrada. Crie uma acima.</p> : recurringItems.map(item=><article className="recurring-card" key={item.id}>
                <div className="recurring-card-main"><div><b>{item.description}</b><small>{item.kind==="entrada"?"Receita":"Despesa"} · {item.category} · {item.frequency==="semanal"?"Semanal":item.frequency==="mensal"?"Mensal":"Anual"}</small><small>Próxima ocorrência: {new Date(item.nextDate+"T12:00:00").toLocaleDateString("pt-BR")}{item.endDate ? " · Até " + new Date(item.endDate+"T12:00:00").toLocaleDateString("pt-BR") : ""}</small></div><strong className={item.kind==="entrada"?"income-text":""}>{money(item.amount)}</strong></div>
                {item.note && <p className="recurring-note">{item.note}</p>}
                <div className="recurring-actions"><span className={item.active?"recurring-status active":"recurring-status"}>{item.active?"Ativa":"Pausada"}</span><button type="button" className="secondary-button" onClick={()=>void toggleRecurring(item)}>{item.active?"Pausar":"Ativar"}</button><button type="button" className="secondary-button recurring-delete" onClick={()=>void deleteRecurring(item.id)}>Excluir</button></div>
              </article>)}
            </div>
            <p className="recurring-footnote">As ocorrências vencidas são lançadas automaticamente nas transações quando você abre o aplicativo. As transações já geradas permanecem no histórico mesmo se você pausar ou excluir uma recorrência.</p>
          </div>
        </section>
        <section className="panel settings-panel" id="configuracoes"><div className="transactions-heading"><div><h3>Configurações da conta</h3><p>Informações e acesso da sua Conta Clara</p></div><Settings size={20}/></div><div className="settings-content">
          <div className="settings-row"><span>E-mail da conta</span><b>{session.user.email || "Minha conta"}</b></div>
          <form className="settings-form" onSubmit={saveAccountName}><h4>Nome de exibição</h4><p>Como seu nome aparece no aplicativo.</p><label>Seu nome<input value={accountName} onChange={e=>setAccountName(e.target.value)} maxLength={80} placeholder="Digite seu nome"/></label><button className="primary-button" type="submit" disabled={settingsBusy || !accountName.trim()}>Salvar nome</button></form>
          <form className="settings-form" onSubmit={saveNewPassword}><h4>Alterar senha</h4><p>Escolha uma senha nova com pelo menos 6 caracteres.</p><label>Nova senha<input type="password" minLength={6} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Digite a nova senha"/></label><label>Confirmar nova senha<input type="password" minLength={6} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Digite novamente"/></label><button className="primary-button" type="submit" disabled={settingsBusy || !newPassword || !confirmPassword}>Atualizar senha</button></form>
          {settingsError && <p className="settings-feedback error" role="alert">{settingsError}</p>}{settingsMessage && <p className="settings-feedback success" role="status">{settingsMessage}</p>}
          <div className="settings-row"><span>Armazenamento</span><b>Sincronizado com a nuvem</b></div><div className="settings-row"><span>Privacidade</span><b>Seus dados são separados por conta</b></div>
          <section className="backup-tools"><div><h4>Backup e restauração</h4><p>Exporte uma cópia das suas transações, metas, recorrências e orçamento. A restauração acrescenta apenas registros que ainda não existem.</p></div><div className="backup-actions"><button type="button" className="secondary-button" onClick={exportBackup} disabled={!goalsLoaded || !budgetLoaded}>Baixar backup</button><label className="secondary-button backup-file-label">{backupBusy ? "Restaurando..." : "Restaurar backup"}<input type="file" accept="application/json,.json" onChange={importBackup} disabled={backupBusy}/></label></div>{backupError && <p className="settings-feedback error" role="alert">{backupError}</p>}{backupMessage && <p className="settings-feedback success" role="status">{backupMessage}</p>}<small>Guarde seu arquivo de backup em local seguro. A restauração não apaga dados atuais.</small></section>
          <div className="settings-security"><b>Segurança da conta</b><p>Suas informações são protegidas pelo login e pelas regras de acesso do banco de dados. Nunca compartilhe sua senha.</p></div>
          <div className="settings-security settings-delete"><b>Excluir conta</b><p>A exclusão definitiva exige uma operação protegida no servidor. Essa opção ainda não está disponível no aplicativo; não vamos exibir um botão que não consiga concluir a exclusão com segurança.</p></div>
          <button className="settings-logout" onClick={handleLogout}><LogOut size={17}/> Sair da conta</button></div></section>
        <footer className="page-footer">Feito para deixar sua vida financeira mais leve. <b>Conta Clara ♥</b></footer>
      </div>
    </main>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false);}}><form className="transaction-modal" onSubmit={save}><div className="modal-heading"><div><h3>{editing?"Editar transação":"Nova transação"}</h3><p>Preencha os dados da movimentação</p></div><button type="button" className="icon-button" onClick={()=>setModal(false)} aria-label="Fechar"><X/></button></div><div className="kind-switch"><button type="button" className={kind==="entrada"?"selected-income":""} onClick={()=>setKind("entrada")}>Entrada</button><button type="button" className={kind==="saída"?"selected-expense":""} onClick={()=>setKind("saída")}>Saída</button></div><label>Descrição<input required autoFocus value={description} onChange={e=>setDescription(e.target.value)} placeholder="Ex.: Conta de água"/></label><div className="form-two-columns"><label>Valor (R$)<input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0,00"/></label><label>Data<input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></div><label>Categoria<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button type="submit" className="primary-button modal-submit">{editing?"Salvar alterações":"Salvar transação"}</button></form></div>}
  </div>;
}
function Metric({title,value,note,tone,icon}:{title:string;value:string;note:string;tone:"green"|"amber"|"blue";icon:React.ReactNode}) { return <div className="metric-card"><div className="metric-heading">{title}<span className={`metric-icon ${tone}`}>{icon}</span></div><strong className="metric-value">{value}</strong><p>{note}</p></div>; }
