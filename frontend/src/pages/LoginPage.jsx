import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ShieldAlert,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Zap,
  Shield,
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
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 font-sans antialiased selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* Dynamic ambient mesh gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-gradient-to-tr from-blue-200/50 via-indigo-200/40 to-violet-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-100/50 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-violet-100/50 rounded-full blur-2xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Main Card with Stylish Glassmorphism */}
        <div className="rounded-[32px] bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-2xl shadow-indigo-950/5 overflow-hidden relative transition-all duration-300">
          {/* Top accent line */}
          <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" />

          <div className="p-7 sm:p-9 space-y-6">
            {/* Top Brand & Home link */}
            <div className="flex items-center justify-between">
              <Link to="/" className="inline-flex items-center gap-3 group">
                <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 group-hover:scale-105 group-hover:rotate-1 transition-all duration-200">
                  <ShieldAlert size={20} className="text-white" />
                </div>
                <div>
                  <span className="font-black text-xl text-slate-950 tracking-tight flex items-center gap-1 font-display">
                    ResQ<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600">Dispatch</span>
                  </span>
                  <span className="block text-[9px] uppercase font-bold tracking-widest text-slate-400 font-mono -mt-0.5">
                    Emergency Home Services
                  </span>
                </div>
              </Link>

              <Link
                to="/"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-slate-500 hover:text-slate-900 bg-slate-100/70 hover:bg-slate-100 border border-slate-200/60 transition group font-display"
              >
                <span>Home</span>
                <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="grid grid-cols-2 p-1.5 rounded-2xl bg-slate-100/80 border border-slate-200/60">
              <span className="py-2 rounded-xl text-xs font-black text-center bg-white text-slate-950 shadow-sm shadow-slate-200/80 font-display">
                Sign In
              </span>
              <Link
                to="/register"
                className="py-2 rounded-xl text-xs font-bold text-center text-slate-500 hover:text-slate-900 transition font-display"
              >
                Create Account
              </Link>
            </div>

            {/* Header Title */}
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight font-display">
                Welcome Back
              </h1>
              <p className="text-xs text-slate-500 font-normal leading-relaxed">
                Sign in to manage service bookings, track emergency technicians, or view reports.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3.5 rounded-2xl bg-red-50/90 border border-red-200/90 text-red-700 text-xs flex items-start gap-2.5 shadow-xs animate-in fade-in">
                <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-semibold">{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider font-display">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50/80 border border-slate-200/90 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider font-display">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline transition font-display"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-slate-50/80 border border-slate-200/90 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-lg transition"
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
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black text-xs sm:text-sm tracking-wide font-display shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 mt-1 cursor-pointer"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>

              {/* Google Sign-In Option */}
              <div className="relative my-3.5 flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 font-display shrink-0">
                  Or Fast Google Sign-In
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <GoogleAuthButton text="Continue with Google" />
            </form>

            {/* Footer Assistance */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium">
              <p>
                New here?{" "}
                <Link
                  to="/register"
                  className="font-black text-blue-600 hover:text-blue-700 transition underline underline-offset-4 font-display"
                >
                  Create Account
                </Link>
              </p>

              <Link
                to="/request"
                className="text-xs font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1 font-display"
              >
                <Zap size={12} className="text-amber-500 fill-amber-500" />
                <span>Guest SOS</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Trust & Social Proof Badges */}
        <div className="mt-5 space-y-2 text-center">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/80 text-[11px] text-slate-600 font-medium shadow-2xs">
            <span className="text-amber-500 font-bold">★ 4.9/5</span>
            <span className="text-slate-300">·</span>
            <span>12,000+ Homeowners</span>
            <span className="text-slate-300">·</span>
            <span className="text-emerald-600 font-bold">24/7 Verified Technicians</span>
          </div>
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium">
            <Shield size={13} className="text-blue-500" />
            <span>256-Bit SSL Encrypted • ISO-27001 Certified Security</span>
          </div>
        </div>
      </div>
    </main>
  );
}
