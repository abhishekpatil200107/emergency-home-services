import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ShieldAlert,
  Sparkles,
  Wrench,
  Zap,
  User,
  Shield,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Radio,
  Clock,
  Check,
  Compass,
} from "lucide-react";
import api from "../api/axios";
import GoogleAuthButton from "../components/GoogleAuthButton";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    title: "Operations HQ",
    email: "adminhome@gmail.com",
    pass: "adminhome@123",
    icon: Shield,
    badge: "Super Admin",
    color: "from-blue-600 via-indigo-600 to-violet-600",
    borderActive: "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20",
    badgeColor: "bg-blue-100 text-blue-800",
  },
  {
    role: "Customer",
    title: "Homeowner SOS",
    email: "customer@example.com",
    pass: "customer@123",
    icon: User,
    badge: "Resident",
    color: "from-blue-600 via-indigo-600 to-cyan-600",
    borderActive: "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20",
    badgeColor: "bg-blue-100 text-blue-800",
  },
  {
    role: "Plumber",
    title: "Field Specialist",
    email: "plumber.suresh@example.com",
    pass: "technician@123",
    icon: Wrench,
    badge: "Available GPS",
    color: "from-blue-700 via-indigo-600 to-sky-600",
    borderActive: "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20",
    badgeColor: "bg-indigo-100 text-indigo-800",
  },
  {
    role: "Electrician",
    title: "Field Specialist",
    email: "electrician.amit@example.com",
    pass: "technician@123",
    icon: Zap,
    badge: "Available GPS",
    color: "from-amber-500 via-orange-500 to-yellow-500",
    borderActive: "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20",
    badgeColor: "bg-amber-100 text-amber-800",
  },
];

export default function LoginPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeQuickRole, setActiveQuickRole] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleQuickLogin = (acc) => {
    setFormData({ email: acc.email, password: acc.pass });
    setActiveQuickRole(acc.role);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/auth/login", {
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });

      const token = data.token || data.accessToken;
      const user = data.user;

      if (user?.role === "technician" && user.approvalStatus !== "approved") {
        setError(
          "Your technician account is awaiting admin approval. Please check with operations."
        );
        return;
      }
      if (!token || !user?.role) {
        throw new Error("Invalid login response from server.");
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      switch (user.role) {
        case "customer":
          navigate("/customer/dashboard", { replace: true });
          break;
        case "technician":
          navigate("/technician/dashboard", { replace: true });
          break;
        case "admin":
          navigate("/admin/dashboard", { replace: true });
          break;
        default:
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          throw new Error("Invalid account role.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to sign in. Please verify your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-mesh text-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans antialiased selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-5xl rounded-[32px] bg-white border border-slate-200/90 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative">
        {/* ========================================================= */}
        {/* LEFT PANEL (5 COLS): Visual Showcase & 1-Click Evaluation */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-6">
            {/* Logo */}
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 group-hover:scale-105 transition-transform">
                <ShieldAlert size={22} className="text-white" />
              </div>
              <div>
                <span className="font-black text-xl text-white tracking-tight flex items-center gap-1 font-outfit">
                  ResQ<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-300">Dispatch</span>
                </span>
                <span className="block text-[9px] uppercase font-bold tracking-widest text-slate-400 font-mono">
                  Emergency Auto-Dispatch
                </span>
              </div>
            </Link>

            {/* Headline */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-black uppercase tracking-wider mb-2.5 font-outfit">
                <Radio size={11} className="text-cyan-400" />
                Live Dispatch Platform
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug font-outfit">
                Autonomous Emergency Home Services.
              </h2>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed font-medium">
                Instant proximity locking routes verified plumbers, electricians, and AC specialists to homeowners in seconds.
              </p>
            </div>

            {/* 1-Click Evaluation Profiles Deck */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5 font-outfit">
                  <Sparkles size={14} className="text-amber-400 fill-amber-400" />
                  Instant Test Accounts
                </span>
                <span className="text-[10px] text-blue-300 font-mono font-bold">1-Click Autofill</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  const isSelected = activeQuickRole === acc.role;

                  return (
                    <button
                      type="button"
                      key={acc.role}
                      onClick={() => handleQuickLogin(acc)}
                      className={`p-3 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between ${
                        isSelected
                          ? "bg-white/15 border-blue-400 ring-2 ring-blue-400/40 shadow-lg scale-[1.02]"
                          : "bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`h-8 w-8 rounded-xl bg-gradient-to-tr ${acc.color} flex items-center justify-center text-white shadow-xs`}
                        >
                          <Icon size={15} />
                        </div>
                        {isSelected && (
                          <div className="h-4 w-4 rounded-full bg-blue-500 text-white flex items-center justify-center">
                            <Check size={10} />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-black text-white font-outfit">{acc.role}</p>
                        <p className="text-[10px] text-slate-400 font-medium truncate">{acc.title}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Security Badge */}
          <div className="relative z-10 pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span className="flex items-center gap-1.5">
              <Shield size={13} className="text-blue-400" />
              JWT Signed Session
            </span>
            <span className="text-slate-400 font-mono">&lt; 45s SLA Lock</span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANEL (7 COLS): Clean High-End Sign In Form        */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between bg-white space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200 font-outfit">
                Secure Access
              </span>
              <Link
                to="/"
                className="text-xs font-bold text-slate-500 hover:text-blue-600 transition flex items-center gap-1 font-outfit"
              >
                <span>Back to Home</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight font-outfit">
              Sign In to Your Console
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
              Access your emergency service cockpit, live technician radar, or operations center.
            </p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 shadow-2xs">
              <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-semibold">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 mb-1.5 uppercase tracking-wider font-outfit">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider font-outfit">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 transition font-outfit"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black text-xs sm:text-sm tracking-wider uppercase font-outfit shadow-xl shadow-indigo-500/30 hover:scale-[1.01] active:scale-95 transition-all duration-200 flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In & Open Dashboard</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>

            {/* Google Sign-In Option */}
            <div className="relative my-2 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 font-outfit shrink-0">
                Or Fast Google Sign-In
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            <GoogleAuthButton text="Continue with Google" />
          </form>

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 font-medium">
            <p>
              New customer?{" "}
              <Link
                to="/register"
                className="font-black text-blue-600 hover:text-blue-700 transition underline underline-offset-4 font-outfit"
              >
                Create an Account
              </Link>
            </p>

            <Link
              to="/request"
              className="text-xs font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1 font-outfit"
            >
              <Zap size={12} className="text-amber-500" />
              <span>Raise SOS as Guest</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
