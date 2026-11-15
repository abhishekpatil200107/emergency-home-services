import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  ShieldAlert,
  User,
  History,
  LayoutDashboard,
  PlusCircle,
  Wrench,
  Shield,
  LogOut,
  Menu,
  X,
  Zap,
} from "lucide-react";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch {
      setUser(null);
    }
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/70 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center text-white shadow-md shadow-blue-500/25 group-hover:scale-105 transition-all duration-200 ring-2 ring-blue-500/10">
                <ShieldAlert size={22} className="text-white drop-shadow-xs" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
            </div>
            <div>
              <span className="font-extrabold text-xl text-slate-900 tracking-tight flex items-center gap-1">
                ResQ<span className="text-blue-600 font-black">Dispatch</span>
              </span>
              <span className="block text-[9px] uppercase font-bold tracking-widest text-slate-400 -mt-0.5">
                Emergency Home Services
              </span>
            </div>
          </Link>

          {/* Live Operational Status Pill (Center) */}
          <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50/80 border border-slate-200/80 text-[11px] font-semibold text-slate-600 shadow-2xs">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-slate-700 font-bold">2dsphere Engine Active</span>
            <span className="text-slate-300">•</span>
            <span className="text-blue-600 font-bold">&lt; 45s Proximity SLA</span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                {user.role === "customer" && (
                  <>
                    <Link
                      to="/customer/dashboard"
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-150 flex items-center gap-1.5 ${
                        isActive("/customer/dashboard")
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                          : "text-slate-700 hover:text-blue-600 hover:bg-blue-50/70"
                      }`}
                    >
                      <LayoutDashboard size={15} className={isActive("/customer/dashboard") ? "text-white" : "text-blue-600"} />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      to="/request"
                      className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-md shadow-blue-500/25 hover:shadow-blue-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 flex items-center gap-1.5"
                    >
                      <Zap size={14} className="text-amber-300 fill-amber-300" />
                      <span>New Emergency</span>
                    </Link>

                    <Link
                      to="/history"
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-150 flex items-center gap-1.5 ${
                        isActive("/history")
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                          : "text-slate-700 hover:text-blue-600 hover:bg-blue-50/70"
                      }`}
                    >
                      <History size={15} className={isActive("/history") ? "text-white" : "text-blue-600"} />
                      <span>Service History</span>
                    </Link>
                  </>
                )}

                {user.role === "technician" && (
                  <Link
                    to="/technician/dashboard"
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-150 flex items-center gap-2 ${
                      isActive("/technician/dashboard")
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                        : "text-slate-700 hover:text-blue-600 hover:bg-blue-50/70"
                    }`}
                  >
                    <Wrench size={15} className={isActive("/technician/dashboard") ? "text-white" : "text-blue-600"} />
                    <span className="font-bold">Technician Console</span>
                  </Link>
                )}

                {user.role === "admin" && (
                  <Link
                    to="/admin/dashboard"
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-150 flex items-center gap-2 ${
                      isActive("/admin/dashboard")
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                        : "text-slate-700 hover:text-blue-600 hover:bg-blue-50/70"
                    }`}
                  >
                    <Shield size={15} className={isActive("/admin/dashboard") ? "text-white" : "text-blue-600"} />
                    <span className="font-bold">Admin Operations HQ</span>
                  </Link>
                )}

                <div className="h-5 w-px bg-slate-200 mx-2" />

                {/* Profile Pill */}
                <Link
                  to="/profile"
                  className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all flex items-center gap-2 ${
                    isActive("/profile")
                      ? "border-blue-400 bg-blue-50 text-blue-800 shadow-xs"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="h-6 w-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-[11px] shadow-xs">
                    {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <span className="font-bold text-slate-800">{user.name?.split(" ")[0]}</span>
                  <span className="text-[9px] uppercase font-black px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {user.role}
                  </span>
                </Link>

                {/* Sign Out */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-blue-600 hover:bg-slate-100 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/request"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-md shadow-blue-500/25 transition-all flex items-center gap-1.5"
                >
                  <Zap size={14} className="text-amber-300 fill-amber-300" />
                  <span>Emergency Request</span>
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile menu trigger */}
          <div className="md:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-2.5 shadow-xl">
          {user ? (
            <>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-sm">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  {user.role}
                </span>
              </div>

              {user.role === "customer" && (
                <>
                  <Link
                    to="/customer/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <LayoutDashboard size={16} className="text-blue-600" /> Dashboard
                  </Link>
                  <Link
                    to="/request"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-blue-600 hover:bg-blue-50"
                  >
                    <PlusCircle size={16} /> New Emergency Request
                  </Link>
                  <Link
                    to="/history"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <History size={16} /> Service History
                  </Link>
                </>
              )}

              {user.role === "technician" && (
                <Link
                  to="/technician/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Wrench size={16} className="text-blue-600" /> Technician Console
                </Link>
              )}

              {user.role === "admin" && (
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Shield size={16} className="text-blue-600" /> Admin Operations HQ
                </Link>
              )}

              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <User size={16} className="text-slate-500" /> Profile & Settings
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-2.5 py-2.5 px-3 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 text-left border-t border-slate-100 pt-3"
              >
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200"
              >
                Sign In
              </Link>
              <Link
                to="/request"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl text-xs font-bold bg-blue-600 text-white shadow-md shadow-blue-500/20"
              >
                Emergency Request
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
