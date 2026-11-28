import { useState, type FormEvent } from "react";
import { Wallet, Eye, EyeOff } from "lucide-react";
import { signIn, signUp } from "@/lib/supabase-rest";

export function AuthScreen({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (mode === "signup") {
        const session = await signUp(email.trim(), password);
        if (session) onAuthenticated();
        else setMessage("Conta criada! Enviamos um link de confirmação para seu e-mail. Abra a mensagem e confirme seu endereço antes de entrar.");
      } else {
        await signIn(email.trim(), password);
        onAuthenticated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-card">
      <div className="auth-brand"><span className="brand-mark"><Wallet size={22}/></span><div><b>Conta Clara</b><small>Sua vida financeira</small></div></div>
      <p className="auth-eyebrow">CONTROLE FINANCEIRO PESSOAL</p>
      <h1>{mode === "login" ? "Bem-vindo de volta!" : "Crie sua conta"}</h1>
      <p className="auth-description">{mode === "login" ? "Entre para acompanhar suas finanças com tranquilidade." : "Seus dados financeiros ficarão privados e vinculados à sua conta."}</p>
      <form className="auth-form" onSubmit={submit}>
        <label>E-mail<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="voce@email.com"/></label>
        <label>Senha<span className="password-field"><input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={event => setPassword(event.target.value)} placeholder="Pelo menos 6 caracteres"/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
        {error && <p className="auth-alert error" role="alert">{error}</p>}
        {message && <p className="auth-alert success" role="status">{message}</p>}
        <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar minha conta"}</button>
      </form>
      <p className="auth-toggle">{mode === "login" ? "Ainda não tem uma conta?" : "Já tem uma conta?"} <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage(""); }}>{mode === "login" ? "Criar conta" : "Fazer login"}</button></p>
      <p className="auth-privacy">Seus registros são protegidos e só podem ser acessados pela sua conta.</p>
    </section>
  </main>;
}
