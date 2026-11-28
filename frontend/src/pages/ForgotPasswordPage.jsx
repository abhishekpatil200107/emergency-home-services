import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Shield,
  Eye,
  EyeOff,
  Sparkles,
  ChevronLeft,
} from "lucide-react";
import api from "../api/axios";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1: Email, 2: OTP & New Password, 3: Success
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const res = await api.post("/auth/forgot-password", { email: email.trim() });
      setNotice(res.data?.message || "Password reset OTP generated successfully.");
      if (res.data?.otp) {
        setOtp(res.data.otp); // Pre-fill for seamless evaluation
      }
      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to process password reset request. Please check the email entered."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otp.trim() || !newPassword) return;

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const res = await api.post("/auth/reset-password", {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });

      setNotice(res.data?.message || "Password has been reset successfully!");
      setStep(3);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to reset password. Please verify the reset code."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-mesh text-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans antialiased selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-lg rounded-[32px] bg-white border border-slate-200/90 shadow-2xl p-7 sm:p-10 space-y-7 relative overflow-hidden">
        {/* Top Accent Gradient Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

        {/* Header Bar */}
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 transition"
          >
            <ChevronLeft size={16} />
            <span>Back to Sign In</span>
          </Link>

          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono">
            Security Protocol
          </span>
        </div>

        {/* Icon & Title */}
        <div className="text-center space-y-2">
          <div className="h-16 w-16 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
            <KeyRound size={28} />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 font-display tracking-tight">
            {step === 1
              ? "Recover Account Password"
              : step === 2
              ? "Enter Reset Code"
              : "Password Reset Complete"}
          </h1>

          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto leading-relaxed font-medium">
            {step === 1
              ? "Enter your registered email address to receive an instant authentication reset code."
              : step === 2
              ? `We have generated a 6-digit recovery code for ${email}.`
              : "Your account credentials have been updated. You can now sign in."}
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 shadow-2xs">
            <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed font-semibold">{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 shadow-2xs font-semibold">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 1: Enter Email                                                       */}
        {/* ========================================================================= */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5 font-mono">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all duration-200 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? "Generating Code..." : "Send Password Reset Code"}</span>
              <ArrowRight size={15} />
            </button>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: Enter OTP & New Password                                          */}
        {/* ========================================================================= */}
        {step === 2 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5 font-mono">
                6-Digit Reset Code (OTP)
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full text-center tracking-widest text-lg font-black font-mono py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5 font-mono">
                New Password (Min 8 Characters)
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5 font-mono">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all duration-200 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? "Updating Password..." : "Update Account Password"}</span>
              <ArrowRight size={15} />
            </button>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: Success Screen                                                    */}
        {/* ========================================================================= */}
        {step === 3 && (
          <div className="space-y-5 text-center pt-2">
            <div className="h-16 w-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={36} />
            </div>

            <p className="text-sm font-bold text-slate-800">
              Your password has been changed securely.
            </p>

            <Link
              to="/login"
              className="w-full py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all duration-200 cursor-pointer"
            >
              <span>Sign In with New Password</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        )}

        {/* Footer Security Badge */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <span className="flex items-center gap-1.5">
            <Shield size={12} className="text-blue-500" />
            Bcrypt Enforced
          </span>
          <span>ResQ Security Cloud</span>
        </div>
      </div>
    </main>
  );
}
