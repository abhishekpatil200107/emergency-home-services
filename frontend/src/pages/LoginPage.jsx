import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Radio,
  Clock,
  CheckCircle2,
  Zap,
  Activity,
  MapPin,
} from "lucide-react";
import api from "../api/axios";
import GoogleAuthButton from "../components/GoogleAuthButton";

export default function LoginPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans antialiased selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* Ambient background glow elements */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl rounded-[32px] bg-white border border-slate-200/90 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative text-slate-900">
        {/* ========================================================= */}
        {/* LEFT PANEL: Enterprise Security & Dispatch Showcase       */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Top accent line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500" />
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-7">
            {/* Logo */}
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 group-hover:scale-105 transition-transform">
                <ShieldAlert size={22} className="text-white" />
              </div>
              <div>
                <span className="font-black text-2xl text-white tracking-tight flex items-center gap-1 font-display">
                  ResQ<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-300">Dispatch</span>
                </span>
                <span className="block text-[9px] uppercase font-bold tracking-widest text-slate-400 font-mono">
                  Autonomous Emergency Infrastructure
                </span>
              </div>
            </Link>

            {/* Headline with Live Badge */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Dispatch Network Active
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug font-display">
                Mission-Critical Home Services.
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed font-normal">
                Autonomous dispatch algorithms pair licensed emergency trades with homeowners in under 45 seconds.
              </p>
            </div>

            {/* Operational Assurances (Clean, modern cards) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs">
                <div className="h-8 w-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Clock size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white font-display">Sub-45s Dispatch SLA</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Automated proximity locking identifies and alerts nearest certified specialist instantly.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs">
                <div className="h-8 w-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white font-display">100% Background-Verified</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Licensed plumbers, electricians, and HVAC engineers with vetted trade credentials.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs">
                <div className="h-8 w-8 rounded-xl bg-violet-500/20 text-violet-400 flex items-center justify-center shrink-0">
                  <Radio size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white font-display">Real-Time GPS Telemetry</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Live transit radar map tracking with accurate turn-by-turn arrival calculations.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Security Footer */}
          <div className="relative z-10 pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span className="flex items-center gap-1.5 font-mono">
              <Activity size={13} className="text-emerald-400" />
              99.98% System Uptime
            </span>
            <span className="text-slate-400 font-mono text-[10px]">256-BIT SSL ENCRYPTED</span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANEL: Pure & Refined Sign-In Form                  */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between bg-white space-y-6">
          <div>
            {/* Navigation & Tab Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="inline-flex p-1 rounded-xl bg-slate-100/80 border border-slate-200/60">
                <span className="px-4 py-1.5 rounded-lg text-xs font-black bg-white text-slate-900 shadow-xs font-display">
                  Sign In
                </span>
                <Link
                  to="/register"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-900 transition font-display"
                >
                  Create Account
                </Link>
              </div>

              <Link
                to="/"
                className="text-xs font-bold text-slate-400 hover:text-slate-900 transition flex items-center gap-1.5 group font-display"
              >
                <span>Back to Home</span>
                <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Header Title */}
            <div className="space-y-1">
              <h1 className="text-3xl font-black text-slate-950 tracking-tight font-display">
                Sign In to Console
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-normal">
                Access your emergency dashboard, live service radar, or operations center.
              </p>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 rounded-2xl bg-red-50/80 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 shadow-2xs">
              <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-semibold">{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 mb-1.5 uppercase tracking-wider font-display">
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
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider font-display">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 transition font-display"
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
                  className="w-full pl-10 pr-11 py-3 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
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
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black text-xs sm:text-sm tracking-wide font-display shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>

            {/* Google Sign-In Option */}
            <div className="relative my-3 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 font-display shrink-0">
                Or Continue With Google
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            <GoogleAuthButton text="Continue with Google" />
          </form>

          {/* Footer Assistance */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 font-medium">
            <p>
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-black text-blue-600 hover:text-blue-700 transition underline underline-offset-4 font-display"
              >
                Create Account
              </Link>
            </p>

            <Link
              to="/request"
              className="text-xs font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1.5 font-display"
            >
              <Zap size={13} className="text-amber-500" />
              <span>Raise SOS as Guest</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
