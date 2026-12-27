import { useState } from "react";
import { ArrowRight, BarChart3, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[#10264a] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-16 h-[300px] w-[300px] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500"><BarChart3 size={22} /></span><span className="text-lg font-bold">RetailIntel</span></div>
        <div className="relative max-w-xl">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-blue-300">Clarity for independent retail</p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">Know what’s selling.<br />Decide what’s next.</h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">Turn everyday sales and stock data into clear, practical decisions for your business.</p>
          <div className="mt-10 flex items-center gap-3 text-sm text-slate-300"><ShieldCheck size={18} className="text-emerald-300" /> Your business data stays private to your account</div>
        </div>
        <p className="relative text-xs text-slate-400">RetailIntel · Retail performance, clearly.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white"><BarChart3 size={20} /></span><span className="font-bold">RetailIntel</span></div>
          <p className="text-sm font-semibold text-brand-600">{isRegister ? "Get started" : "Welcome back"}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink">{isRegister ? "Create your account" : "Sign in to your workspace"}</h2>
          <p className="mt-3 text-sm leading-6 text-muted">{isRegister ? "Set up your private retail analytics workspace." : "Your latest business insights are waiting."}</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            {isRegister && <label className="block text-sm font-medium text-slate-700">Full name<input required minLength="2" maxLength="100" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="form-input mt-2" placeholder="Alex Morgan" /></label>}
            <label className="block text-sm font-medium text-slate-700">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-input mt-2" placeholder="you@shop.com" /></label>
            <label className="block text-sm font-medium text-slate-700">Password<div className="relative mt-2"><input required minLength="10" maxLength="128" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="form-input pr-11" placeholder={isRegister ? "At least 10 characters" : "Enter your password"} /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"} {!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="mt-7 text-center text-sm text-muted">{isRegister ? "Already have an account?" : "New to RetailIntel?"} <Link to={isRegister ? "/login" : "/register"} className="font-semibold text-brand-600 hover:text-brand-700">{isRegister ? "Sign in" : "Create an account"}</Link></p>
        </div>
      </section>
    </div>
  );
}
