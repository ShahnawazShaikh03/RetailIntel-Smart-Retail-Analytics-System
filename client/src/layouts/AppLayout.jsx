import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { BarChart3, Boxes, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Menu, Upload, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/analytics", label: "Sales analytics", icon: BarChart3 },
  { to: "/inventory", label: "Inventory", icon: Boxes },
  { to: "/imports", label: "Data imports", icon: Upload }
];

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {mobileOpen && <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"} ${collapsed ? "w-[88px]" : "w-[260px]"}`}>
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-5">
          <div className={`flex items-center gap-3 ${collapsed ? "lg:mx-auto" : ""}`}>
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><BarChart3 size={21} /></div>
            {!collapsed && <div><p className="font-bold tracking-tight">RetailIntel</p><p className="text-[11px] text-muted">Business insights</p></div>}
          </div>
          <button className="text-slate-400 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19} /></button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-6">
          {!collapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p>}
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-ink"} ${collapsed ? "justify-center" : ""}`}
              title={collapsed ? label : undefined}>
              <Icon size={19} strokeWidth={1.8} /><span className={collapsed ? "lg:hidden" : ""}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <div className={`mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3 ${collapsed ? "justify-center" : ""}`}>
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{user?.name?.slice(0, 1).toUpperCase()}</div>
            {!collapsed && <div className="min-w-0"><p className="truncate text-sm font-semibold">{user?.name}</p><p className="truncate text-xs text-muted">{user?.email}</p></div>}
          </div>
          <button onClick={handleLogout} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-rose-50 hover:text-rose-600 ${collapsed ? "justify-center" : ""}`} title={collapsed ? "Sign out" : undefined}>
            <LogOut size={18} /><span className={collapsed ? "lg:hidden" : ""}>Sign out</span>
          </button>
          <button onClick={() => setCollapsed(!collapsed)} className="mt-2 hidden w-full items-center justify-center rounded-lg py-2 text-slate-400 hover:bg-slate-50 lg:flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
      </aside>
      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? "lg:pl-[88px]" : "lg:pl-[260px]"}`}>
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu size={20} /></button>
            <p className="text-sm text-muted">Your business at a glance</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Workspace active</div>
        </header>
        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9"><Outlet /></main>
      </div>
    </div>
  );
}
