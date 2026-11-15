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
} from "lucide-react";
import api from "../api/axios";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    email: "adminhome@gmail.com",
    pass: "adminhome@123",
    icon: Shield,
    badge: "Operations HQ",
    color: "from-purple-600 to-indigo-600",
    borderActive: "border-purple-500 bg-purple-50/60",
    badgeColor: "bg-purple-100 text-purple-700",
  },
  {
    role: "Customer",
    email: "customer@example.com",
    pass: "customer@123",
    icon: User,
    badge: "Raise Emergency",
    color: "from-blue-600 to-cyan-600",
    borderActive: "border-blue-500 bg-blue-50/60",
    badgeColor: "bg-blue-100 text-blue-700",
  },
  {
    role: "Plumber",
    email: "plumber.suresh@example.com",
    pass: "technician@123",
    icon: Wrench,
    badge: "Available (GPS)",
    color: "from-emerald-600 to-teal-600",
    borderActive: "border-emerald-500 bg-emerald-50/60",
    badgeColor: "bg-emerald-100 text-emerald-700",
  },
  {
    role: "Electrician",
    email: "electrician.amit@example.com",
    pass: "technician@123",
    icon: Zap,
    badge: "Available (GPS)",
    color: "from-amber-600 to-yellow-600",
    borderActive: "border-amber-500 bg-amber-50/60",
    badgeColor: "bg-amber-100 text-amber-700",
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
    <main className="min-h-screen bg-mesh text-slate-900 flex items-center justify-center p-4 font-sans antialiased">
      <div className="w-full max-w-lg space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center text-white shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform duration-200">
              <ShieldAlert size={24} className="text-white" />
            </div>
            <span className="font-black text-2xl text-slate-900 tracking-tight">
              ResQ<span className="text-blue-600 font-black">Dispatch</span>
            </span>
          </Link>
          <p className="text-xs text-slate-500 font-medium">
            Emergency Home Services Auto-Dispatch Console
          </p>
        </div>

        {/* 1-Click Evaluation Demo Cards */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-500" />
              1-Click Demo Profiles
            </span>
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Instant Autofill</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              const isSelected = activeQuickRole === acc.role;

              return (
                <button
                  type="button"
                  key={acc.role}
                  onClick={() => handleQuickLogin(acc)}
                  className={`p-3 rounded-2xl border text-left transition-all duration-200 flex items-center gap-2.5 ${
                    isSelected
                      ? acc.borderActive
                      : "border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-xl bg-gradient-to-tr ${acc.color} flex items-center justify-center text-white shrink-0 shadow-sm`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{acc.role}</p>
                    <p className="text-[10px] text-slate-500 truncate">{acc.badge}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sign In Form Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Sign In to Account</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Access your emergency portal, live dispatch radar, or technician console.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
              <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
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
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50/60 border border-slate-300 text-slate-900 text-xs placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Password
                </label>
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
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-slate-50/60 border border-slate-300 text-slate-900 text-xs placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition"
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
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-bold text-xs tracking-wide uppercase shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 disabled:opacity-50 transition-all duration-200 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Console</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Need a new customer account?{" "}
              <Link
                to="/register"
                className="font-bold text-blue-600 hover:text-blue-700 transition underline underline-offset-4"
              >
                Register Here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
