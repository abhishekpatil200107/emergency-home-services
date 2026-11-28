import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ShieldAlert,
  Wrench,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Zap,
  Flame,
  Wind,
  Tv,
  Check,
} from "lucide-react";
import api from "../api/axios";

const SKILL_ICONS = {
  plumbing: Flame,
  electrical: Zap,
  ac_repair: Wind,
  appliance_repair: Tv,
};

export default function AcceptInvitePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [inviteData, setInviteData] = useState(null);
  const [verifying, setVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setVerifying(false);
      setVerifyError("No invitation token found in this link. Please check your invitation email.");
      return;
    }

    const fetchDetails = async () => {
      try {
        setVerifying(true);
        setVerifyError("");
        const res = await api.get(`/technicians/invite-details?token=${encodeURIComponent(token)}`);
        if (res.data.success && res.data.data) {
          setInviteData(res.data.data);
        } else {
          throw new Error(res.data.message || "Invalid invitation.");
        }
      } catch (err) {
        setVerifyError(
          err.response?.data?.message ||
          "This invitation link is invalid or has expired. Please contact your system administrator for a new invite."
        );
      } finally {
        setVerifying(false);
      }
    };

    fetchDetails();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!password || password.length < 8) {
      setSubmitError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match. Please verify both fields.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post("/technicians/accept-invite", {
        token,
        password,
      });

      if (res.data.success && res.data.token) {
        setSuccessMsg(res.data.message || "Account activated successfully!");
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));

        setTimeout(() => {
          navigate("/technician/dashboard", { replace: true });
        }, 1200);
      } else {
        throw new Error(res.data.message || "Failed to set password.");
      }
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
        "Could not set password. The link might have expired."
      );
      setSubmitting(false);
    }
  };

  const isPasswordValid = password.length >= 8;
  const doPasswordsMatch = password && confirmPassword && password === confirmPassword;

  return (
    <main className="min-h-screen py-10 px-4 sm:px-6 flex items-center justify-center bg-mesh">
      <div className="w-full max-w-xl">
        {/* Top Brand Header */}
        <div className="text-center mb-8 space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/25 group-hover:scale-105 transition-transform">
              <ShieldAlert size={26} />
            </div>
            <div className="text-left">
              <span className="font-black text-2xl text-slate-950 tracking-tight font-display">
                ResQ<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600">Dispatch</span>
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Operations Fleet Onboarding
              </span>
            </div>
          </Link>
        </div>

        {/* Verification Loader */}
        {verifying && (
          <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center shadow-lg space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto animate-spin">
              <Wrench size={24} />
            </div>
            <h2 className="text-lg font-black text-slate-900 font-display">
              Verifying Security Invitation Token...
            </h2>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Validating cryptographic enrollment credentials with dispatch operations.
            </p>
          </div>
        )}

        {/* Verification Failure Card */}
        {!verifying && verifyError && (
          <div className="rounded-3xl bg-white border border-red-200 p-8 sm:p-10 text-center shadow-xl space-y-5">
            <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 border border-red-200 flex items-center justify-center mx-auto shadow-xs">
              <AlertCircle size={28} />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-950 font-display">
                Invitation Invalid or Expired
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                {verifyError}
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/login"
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition"
              >
                Go to Sign In
              </Link>
              <Link
                to="/"
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md shadow-blue-500/20 transition"
              >
                Return to Homepage
              </Link>
            </div>
          </div>
        )}

        {/* Successful Setup Message */}
        {successMsg && (
          <div className="rounded-3xl bg-white border border-emerald-300 p-10 text-center shadow-2xl space-y-4">
            <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 size={36} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-950 font-display">
                Password Configured Successfully!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
                {successMsg} Launching your live field console...
              </p>
            </div>
            <div className="h-1.5 w-48 bg-slate-100 rounded-full mx-auto overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full animate-pulse" style={{ width: "100%" }} />
            </div>
          </div>
        )}

        {/* Main Password Setup Form Card */}
        {!verifying && !verifyError && !successMsg && inviteData && (
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden">
            {/* Top Luminous Header Strip */}
            <div className="p-7 sm:p-8 bg-gradient-to-br from-blue-50/90 via-indigo-50/70 to-slate-50 border-b border-blue-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase bg-blue-100 text-blue-900 border border-blue-300">
                  <ShieldCheck size={13} className="text-blue-700" /> Certified Field Specialist Enrollment
                </span>
                <span className="text-[11px] font-bold text-slate-500 font-mono">
                  Expires in 48h
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight font-display">
                Welcome, {inviteData.name}
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                You have been enrolled as a field technician for <strong>{inviteData.email}</strong>. Set your confidential password below to unlock your live dispatch deck.
              </p>

              {/* Assigned Skills Badges */}
              {inviteData.skills && inviteData.skills.length > 0 && (
                <div className="pt-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                    Assigned Emergency Trade Lines:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {inviteData.skills.map((skill) => {
                      const Icon = SKILL_ICONS[skill] || Wrench;
                      return (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black uppercase bg-white border border-slate-200 text-slate-800 shadow-2xs"
                        >
                          <Icon size={13} className="text-blue-600" />
                          {skill.replace("_", " ")}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Form Section */}
            <form onSubmit={handleSubmit} className="p-7 sm:p-8 space-y-5">
              {submitError && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5 shadow-2xs">
                  <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-relaxed">{submitError}</span>
                </div>
              )}

              {/* Password */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5 font-display">
                  Set Your Secure Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-10 pr-11 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5 font-display">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type={showConfirm ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full pl-10 pr-11 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs font-semibold placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    tabIndex={-1}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Password Requirements Checklist */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-[11px]">
                <div className={`flex items-center gap-2 font-medium ${isPasswordValid ? "text-emerald-700 font-bold" : "text-slate-500"}`}>
                  <Check size={13} className={isPasswordValid ? "text-emerald-600" : "text-slate-400"} />
                  <span>At least 8 characters in length</span>
                </div>
                <div className={`flex items-center gap-2 font-medium ${doPasswordsMatch ? "text-emerald-700 font-bold" : "text-slate-500"}`}>
                  <Check size={13} className={doPasswordsMatch ? "text-emerald-600" : "text-slate-400"} />
                  <span>Passwords match exactly</span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting || !isPasswordValid || !doPasswordsMatch}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black text-xs sm:text-sm tracking-wider uppercase font-display shadow-xl shadow-indigo-500/30 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Configuring Security Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Activate Account & Launch Console</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="text-center pt-2">
                <p className="text-xs text-slate-500">
                  Already activated your account?{" "}
                  <Link to="/login" className="font-bold text-blue-600 hover:underline">
                    Sign in here
                  </Link>
                </p>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
