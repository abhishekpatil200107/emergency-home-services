import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  Lock,
  Phone,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Radio,
  Clock,
  Sparkles,
  Zap,
  Activity,
} from "lucide-react";
import api from "../api/axios";
import GoogleAuthButton from "../components/GoogleAuthButton";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/register", {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        address: form.address.trim(),
      });

      const data = response.data;
      const token = data.token || data.accessToken;

      if (token) {
        localStorage.setItem("token", token);

        if (data.user) {
          localStorage.setItem("user", JSON.stringify(data.user));
        }

        setSuccess("Account created successfully. Redirecting to emergency portal...");

        setTimeout(() => {
          navigate("/customer/dashboard", { replace: true });
        }, 900);
      } else {
        setSuccess("Account registered! Please sign in with your credentials.");

        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 1200);
      }
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstValidationError = Array.isArray(validationErrors)
        ? validationErrors[0]?.message
        : null;

      setError(
        firstValidationError ||
          err.response?.data?.message ||
          err.response?.data?.error ||
          "Registration failed. Please check your information and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans antialiased selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* Ambient background glow elements */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl rounded-[32px] bg-white border border-slate-200/90 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative text-slate-900 my-4">
        {/* ========================================================= */}
        {/* LEFT PANEL: Visual Showcase & Resident Perks              */}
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
                  Resident Priority Network
                </span>
              </div>
            </Link>

            {/* Headline */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-black uppercase tracking-wider font-mono">
                <Sparkles size={11} className="text-amber-400 fill-amber-400" />
                Priority Emergency Access
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug font-display">
                Zero-Delay Home Protection.
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed font-normal">
                Register your verified home coordinates once to unlock 1-click autonomous emergency dispatch 24/7.
              </p>
            </div>

            {/* Platform Perks List */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs">
                <div className="h-8 w-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Clock size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white font-display">Instant Proximity Match</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Automated priority dispatch locks nearest active plumber or electrician in &lt; 45s.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs">
                <div className="h-8 w-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white font-display">100% Certified Specialists</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Police-verified, licensed contractors with transparent standard diagnostic pricing.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur-xs">
                <div className="h-8 w-8 rounded-xl bg-violet-500/20 text-violet-400 flex items-center justify-center shrink-0">
                  <Radio size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-white font-display">Live Vehicle Telemetry</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Monitor approaching service vehicle with live map GPS tracking and exact arrival ETA.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Security Badge */}
          <div className="relative z-10 pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span className="flex items-center gap-1.5 font-mono">
              <Activity size={13} className="text-blue-400" />
              Encrypted Resident Vault
            </span>
            <span className="text-slate-400 font-mono text-[10px]">24/7 PRIORITY RADAR</span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANEL: Pure & Refined Registration Form             */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between bg-white space-y-5">
          <div>
            {/* Navigation & Tab Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="inline-flex p-1 rounded-xl bg-slate-100/80 border border-slate-200/60">
                <Link
                  to="/login"
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-900 transition font-display"
                >
                  Sign In
                </Link>
                <span className="px-4 py-1.5 rounded-lg text-xs font-black bg-white text-slate-900 shadow-xs font-display">
                  Create Account
                </span>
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
                Create Account
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-normal">
                Join thousands of protected homes with instant autonomous service dispatch.
              </p>
            </div>
          </div>

          {/* Alerts */}
          {error && (
            <div className="p-4 rounded-2xl bg-red-50/80 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 shadow-2xs">
              <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-semibold">{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 shadow-2xs">
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-semibold">{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Full Name */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 mb-1.5 uppercase tracking-wider font-display">
                Full Name
              </label>
              <div className="relative">
                <UserRound
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. John Doe"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
              </div>
            </div>

            {/* Email & Phone Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 mb-1.5 uppercase tracking-wider font-display">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 mb-1.5 uppercase tracking-wider font-display">
                Password (min 8 characters)
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-2.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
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

            {/* Home Address */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 mb-1.5 uppercase tracking-wider font-display">
                Primary Service Address
              </label>
              <div className="relative">
                <MapPin
                  size={16}
                  className="absolute left-3.5 top-3 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  name="address"
                  required
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Apartment, Street Address, City, Postal Code"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-900 text-xs font-semibold placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black text-xs sm:text-sm tracking-wide font-display shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 mt-1"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Your Resident Account...</span>
                </>
              ) : (
                <>
                  <span>Create Resident Account</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>

            {/* Google Sign-In Option */}
            <div className="relative my-2.5 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 font-display shrink-0">
                Or Fast Google Sign-Up
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            <GoogleAuthButton role="customer" text="Sign up with Google" />
          </form>

          {/* Footer Assistance */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 font-medium">
            <p>
              Already registered?{" "}
              <Link
                to="/login"
                className="font-black text-blue-600 hover:text-blue-700 transition underline underline-offset-4 font-display"
              >
                Sign In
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
