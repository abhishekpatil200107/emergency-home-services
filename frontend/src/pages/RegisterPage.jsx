import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  Lock,
  Phone,
  MapPin,
  ShieldAlert,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Zap,
  Shield,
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
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 font-sans antialiased selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* Dynamic ambient mesh gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[350px] bg-gradient-to-tr from-blue-200/50 via-indigo-200/40 to-violet-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-100/50 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-violet-100/50 rounded-full blur-2xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 my-4">
        {/* Main Card with Modern Clean Architecture */}
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden relative font-sans">
          {/* Top accent line */}
          <div className="h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" />

          <div className="p-6 sm:p-8 space-y-5">
            {/* Top Brand & Home link */}
            <div className="flex items-center justify-between">
              <Link to="/" className="inline-flex items-center gap-2.5 group">
                <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
                  <ShieldAlert size={18} className="text-white" />
                </div>
                <div>
                  <span className="font-bold text-lg text-slate-900 tracking-tight flex items-center gap-1 font-sans">
                    ResQ<span className="text-blue-600">Dispatch</span>
                  </span>
                  <span className="block text-[9px] uppercase font-semibold text-slate-400 font-sans -mt-0.5">
                    Emergency Home Services
                  </span>
                </div>
              </Link>

              <Link
                to="/"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 transition font-sans"
              >
                <span>Home</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            {/* Header Title */}
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-sans">
                Create Account
              </h1>
              <p className="text-xs text-slate-500 font-normal leading-relaxed font-sans">
                Register your address for fast emergency home services and real-time tracking.
              </p>
            </div>

            {/* Alerts */}
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
                <AlertCircle size={15} className="text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-semibold">{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-semibold">{success}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Full Name */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 font-sans">
                  Full Legal Name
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
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans"
                  />
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 font-sans">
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 font-sans">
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
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans"
                    />
                  </div>
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 font-sans">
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
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Service Address */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 font-sans">
                  Primary Home Address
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
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 mt-1 cursor-pointer font-sans"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Resident Account</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>

              {/* Google Sign-In Option */}
              <div className="relative my-2.5 flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-2.5 text-[11px] font-medium text-slate-400 font-sans shrink-0">
                  Or register with Google
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <GoogleAuthButton role="customer" text="Sign up with Google" />
            </form>

            {/* Footer Assistance */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium font-sans">
              <p>
                Already registered?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-blue-600 hover:text-blue-700 transition underline underline-offset-4"
                >
                  Sign In
                </Link>
              </p>

              <Link
                to="/request"
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition flex items-center gap-1 font-sans"
              >
                <Zap size={12} className="text-amber-500" />
                <span>Guest SOS</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
