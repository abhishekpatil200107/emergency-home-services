import { useEffect, useState } from "react";
import {
  User,
  Phone,
  MapPin,
  Lock,
  Mail,
  ShieldCheck,
  Star,
  CheckCircle2,
  AlertCircle,
  Save,
  Wrench,
  Shield,
  KeyRound,
  Radio,
  Zap,
  Activity,
  Layers,
  Sparkles,
  Flame,
  Wind,
  Tv,
  Info,
  ExternalLink,
} from "lucide-react";
import api from "../api/axios";

const ALL_SKILLS = [
  { value: "plumbing", label: "Emergency Plumbing", icon: Flame, color: "text-blue-600 bg-blue-50 border-blue-200" },
  { value: "electrical", label: "Electrical Emergencies", icon: Zap, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { value: "ac_repair", label: "AC & HVAC Servicing", icon: Wind, color: "text-teal-600 bg-teal-50 border-teal-200" },
  { value: "appliance_repair", label: "Critical Appliance Failure", icon: Tv, color: "text-purple-600 bg-purple-50 border-purple-200" },
];

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [activeTab, setActiveTab] = useState("details"); // "details" | "security" | "clearance"

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    skills: [],
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [passNotice, setPassNotice] = useState("");
  const [passError, setPassError] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/auth/me");
      const user = response.data.user;
      setProfile(user);
      setForm({
        name: user.name || "",
        phone: user.phone || "",
        address: user.address || "",
        skills: user.skills || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (profile?.role === "admin") return;

    setNotice("");
    setError("");
    setSaving(true);

    try {
      const response = await api.patch("/auth/profile", form);
      const updatedUser = response.data.user;
      setNotice("Profile updated successfully!");

      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem("user", JSON.stringify({ ...stored, ...updatedUser }));
      setProfile((prev) => ({ ...prev, ...updatedUser }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (profile?.role === "admin") return;

    setPassNotice("");
    setPassError("");

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPassError("New password and confirmation do not match.");
      return;
    }

    setChangingPass(true);

    try {
      await api.patch("/auth/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      setPassNotice("Security password changed successfully!");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setPassError(err.response?.data?.message || "Failed to change password.");
    } finally {
      setChangingPass(false);
    }
  };

  const toggleSkill = (skill) => {
    setForm((prev) => {
      const exists = prev.skills.includes(skill);
      if (exists) {
        if (prev.skills.length <= 1) return prev;
        return { ...prev, skills: prev.skills.filter((s) => s !== skill) };
      } else {
        return { ...prev, skills: [...prev.skills, skill] };
      }
    });
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3 font-sans">
        <div className="h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        <p className="text-slate-600 text-xs font-semibold font-sans">
          Loading Security & Credentials Profile...
        </p>
      </div>
    );
  }

  const role = profile?.role || "customer";
  const isAdmin = role === "admin";
  const isTechnician = role === "technician";
  const isCustomer = role === "customer";

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE PROFILE HEADER BANNER                                        */}
      {/* ========================================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-2xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5 font-sans">
        <div
          className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${
            isAdmin
              ? "from-violet-600 via-purple-600 to-indigo-600"
              : isTechnician
              ? "from-emerald-500 via-teal-600 to-blue-600"
              : "from-blue-600 via-indigo-600 to-sky-500"
          }`}
        />

        <div className="flex items-center gap-4">
          <div
            className={`h-14 w-14 rounded-xl text-white font-bold text-xl flex items-center justify-center shadow-xs shrink-0 ${
              isAdmin
                ? "bg-purple-600 shadow-purple-500/25"
                : isTechnician
                ? "bg-emerald-600 shadow-teal-500/25"
                : "bg-blue-600 shadow-blue-500/25"
            }`}
          >
            {profile?.name?.charAt(0) || "U"}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200/80">
                <ShieldCheck size={13} className={isAdmin ? "text-purple-600" : isTechnician ? "text-emerald-600" : "text-blue-600"} />
                {isAdmin ? "Root Administrative Clearance" : isTechnician ? "Certified Field Specialist" : "Verified Homeowner"}
              </span>

              {isAdmin && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-purple-50 text-purple-800 border border-purple-200">
                  Profile Locked
                </span>
              )}

              {isTechnician && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {profile.isApproved ? "Approved Specialist" : "Pending Review"}
                </span>
              )}

              {isCustomer && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                  24/7 Priority Emergency Access
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-sans">
              {profile?.name || "User Profile"}
            </h1>

            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 font-medium">
              <Mail size={13} className="text-blue-500" /> {profile?.email}
              {profile?.phone && (
                <>
                  <span className="text-slate-300">·</span>
                  <Phone size={13} className="text-emerald-500" /> {profile.phone}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Technician Specific Quality Strip */}
        {isTechnician && (
          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-sans">
            <div className="text-center">
              <p className="text-[11px] text-slate-500 font-semibold font-sans">Rating</p>
              <p className="text-sm font-bold text-amber-500 flex items-center gap-1 justify-center mt-0.5 font-sans">
                <Star size={13} className="fill-amber-400" />
                {profile.averageRating || 5.0}
              </p>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div className="text-center">
              <p className="text-[11px] text-slate-500 font-semibold font-sans">Completed Jobs</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5 font-sans">{profile.completedJobs || 0}</p>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div className="text-center">
              <p className="text-[11px] text-slate-500 font-semibold font-sans">Availability</p>
              <span className={`inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-md font-sans ${
                profile.availability === "available"
                  ? "bg-emerald-100 text-emerald-800"
                  : profile.availability === "busy"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-slate-100 text-slate-700"
              }`}>
                {profile.availability === "available" ? "Online" : profile.availability === "busy" ? "On Job" : "Offline"}
              </span>
            </div>
          </div>
        )}

        {/* Admin Specific Clearance Badge Strip */}
        {isAdmin && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-50/80 border border-purple-200/90 text-xs font-sans">
            <div className="h-8 w-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Lock size={15} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-purple-900 font-sans">Security Status</p>
              <p className="font-semibold text-purple-950 mt-0.5 font-sans">Admin Profile Immutable</p>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. UNIFIED SEGMENTED TABS HUB                                             */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-2 p-1 bg-slate-200/70 rounded-xl w-fit border border-slate-300/60 font-sans text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "details"
              ? "bg-white text-slate-900 shadow-2xs font-bold"
              : "text-slate-600 hover:text-slate-950 font-medium"
          }`}
        >
          <User size={14} className={activeTab === "details" ? "text-blue-600" : "text-slate-400"} />
          <span>{isAdmin ? "Root Identity" : isTechnician ? "Specialist Profile" : "Personal Details"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "security"
              ? "bg-white text-slate-900 shadow-2xs font-bold"
              : "text-slate-600 hover:text-slate-950 font-medium"
          }`}
        >
          <Lock size={14} className={activeTab === "security" ? "text-amber-600" : "text-slate-400"} />
          <span>{isAdmin ? "Security Matrix" : "Password & Security"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("clearance")}
          className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === "clearance"
              ? "bg-white text-slate-900 shadow-2xs font-bold"
              : "text-slate-600 hover:text-slate-950 font-medium"
          }`}
        >
          <ShieldCheck size={14} className={activeTab === "clearance" ? "text-emerald-600" : "text-slate-400"} />
          <span>Platform Clearance & Policies</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 3. UNIFIED SETTINGS WORKSPACE CONTAINER                                   */}
      {/* ========================================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-6 sm:p-7 space-y-6 font-sans">
        {/* ----------------------------------------------------------------------- */}
        {/* TAB 1: DETAILS (Admin Read-Only / Customer & Tech Editable)             */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === "details" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-sans tracking-tight flex items-center gap-2">
                <User size={18} className="text-blue-600" />
                <span>
                  {isAdmin
                    ? "Root Administrative Credentials Dossier"
                    : isTechnician
                    ? "Field Technician Profile & Contact"
                    : "Homeowner Personal Details & Location"}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isAdmin
                  ? "System administrator identity attributes and platform clearance."
                  : isTechnician
                  ? "Managed field identity used for emergency dispatches and customer communications."
                  : "Used to automatically pin and dispatch emergency specialists to your home address."}
              </p>
            </div>

            {notice && (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs sm:text-sm font-semibold border border-emerald-200 flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div className="p-4 bg-red-50 text-red-800 rounded-xl text-xs sm:text-sm font-semibold border border-red-200 flex items-center gap-2.5">
                <AlertCircle size={16} className="text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Admin Read-Only Identity View */}
            {isAdmin ? (
              <div className="space-y-4 max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Administrator Full Name
                    </label>
                    <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800">
                      {profile?.name}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">
                      Root Email Address
                    </label>
                    <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 font-mono">
                      {profile?.email}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    System Authority Level
                  </label>
                  <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 flex items-center justify-between">
                    <span>Super Administrator (Tier-1 Authority)</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      Full Root Access
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Operational Jurisdiction
                  </label>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span>Fleet Management & Global Technician Verification</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span>Live Dispatch Overrides, Incident Diagnostics & Routing</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span>Platform Audit Logs, Analytics & User Governance</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Customer & Technician Editable Form */
              <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Legal Name
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Registered Email (Locked)</span>
                      <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                        <Lock size={10} /> Verified ID
                      </span>
                    </label>
                    <input
                      type="email"
                      value={profile?.email || ""}
                      disabled
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-xs sm:text-sm font-medium cursor-not-allowed font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone Number (SMS Dispatch Alerts)
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9876543210"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isTechnician ? "Primary Operational Base Sector" : "Primary Home Address / Dispatch Location"}
                  </label>
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder={
                      isTechnician
                        ? "e.g. Sector 4, Kothrud Workshop Hub, Pune"
                        : "Enter street address, apartment/flat number, and landmark"
                    }
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition resize-none leading-relaxed"
                  />
                </div>

                {/* Technician Trade Selection */}
                {isTechnician && (
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                      <Wrench size={14} className="text-emerald-600" />
                      <span>Certified Service Skills</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ALL_SKILLS.map((skill) => {
                        const isSelected = form.skills.includes(skill.value);
                        const SkillIcon = skill.icon;
                        return (
                          <button
                            type="button"
                            key={skill.value}
                            onClick={() => toggleSkill(skill.value)}
                            className={`p-3 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-xs"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <SkillIcon size={15} className={isSelected ? "text-emerald-600" : "text-slate-400"} />
                              <span>{skill.label}</span>
                            </div>
                            {isSelected && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className={`py-2.5 px-6 rounded-xl text-white font-semibold text-xs sm:text-sm shadow-xs transition active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-2 font-sans ${
                      isTechnician
                        ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/15"
                        : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/15"
                    }`}
                  >
                    <Save size={15} />
                    <span>{saving ? "Saving Changes..." : isTechnician ? "Save Profile" : "Save Details"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* TAB 2: SECURITY & PASSWORDS (Admin Matrix / Customer & Tech Form)       */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === "security" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-sans tracking-tight flex items-center gap-2">
                <Lock size={18} className="text-amber-600" />
                <span>
                  {isAdmin ? "Administrative Security Architecture" : "Account Password & Authentication"}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isAdmin
                  ? "Active infrastructure encryption schemes and platform token policies."
                  : "Update your login credentials. Use at least 8 characters with a mix of letters and numbers."}
              </p>
            </div>

            {passNotice && (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl text-xs sm:text-sm font-semibold border border-emerald-200 flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{passNotice}</span>
              </div>
            )}

            {passError && (
              <div className="p-4 bg-red-50 text-red-800 rounded-xl text-xs sm:text-sm font-semibold border border-red-200 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-600 shrink-0" />
                <span>{passError}</span>
              </div>
            )}

            {isAdmin ? (
              /* Admin Security Matrix */
              <div className="space-y-4 max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500">Authentication Token</p>
                    <p className="text-xs font-bold text-slate-900">JWT HMAC-SHA256</p>
                    <span className="inline-block text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                      Active
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500">Hash Algorithm</p>
                    <p className="text-xs font-bold text-slate-900">Bcrypt Salted (10 Rounds)</p>
                    <span className="inline-block text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60">
                      Enforced
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500">Storage Cluster</p>
                    <p className="text-xs font-bold text-slate-900">MongoDB Atlas TLS</p>
                    <span className="inline-block text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200/60">
                      Protected
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/80 text-xs text-purple-950 space-y-1">
                  <h4 className="font-bold flex items-center gap-1.5 text-purple-900">
                    <ShieldCheck size={14} className="text-purple-700" />
                    <span>Administrator Credential Protection</span>
                  </h4>
                  <p className="text-purple-800 leading-relaxed font-normal">
                    Administrator passwords and JWT root keys are protected from UI modification. Secret rotations are managed directly via environment-level deployment configuration.
                  </p>
                </div>
              </div>
            ) : (
              /* Customer & Technician Password Change */
              <div className="space-y-6 max-w-xl">
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                      }
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      New Password (Min 8 Characters)
                    </label>
                    <input
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      required
                      minLength={8}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          confirmPassword: e.target.value,
                        })
                      }
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPass}
                    className="py-2.5 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm transition active:scale-95 cursor-pointer flex items-center gap-2 font-sans"
                  >
                    <KeyRound size={14} />
                    <span>{changingPass ? "Updating Password..." : "Update Password"}</span>
                  </button>
                </form>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    <span>Data Encryption Guarantee</span>
                  </p>
                  <p className="leading-relaxed">
                    ResQ Dispatch utilizes signed JWT session keys and salted bcrypt hashes. Your credentials are never stored in plaintext.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------------------------- */}
        {/* TAB 3: PLATFORM CLEARANCE & POLICIES                                    */}
        {/* ----------------------------------------------------------------------- */}
        {activeTab === "clearance" && (
          <div className="space-y-6 max-w-3xl">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-sans tracking-tight flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-600" />
                <span>
                  {isAdmin
                    ? "Administrator Security Protocols & Governance"
                    : isTechnician
                    ? "Technician Field Clearance & Performance SLA"
                    : "Homeowner Protection & Emergency SLAs"}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Standard operating procedures, response commitments, and privacy guarantees.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Activity size={14} className="text-blue-600" />
                  <span>45-Second Technician Matching Pool</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Emergency service requests are pushed instantly to all nearby qualified technicians. If unaccepted within 45 seconds, the request remains available in the technician pool to accept or dismiss.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Radio size={14} className="text-emerald-600" />
                  <span>Real-Time GPS Tracking</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upon dispatch acceptance, encrypted live coordinates stream via WebSockets to customer and technician radar screens for accurate ETA calculation.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Shield size={14} className="text-indigo-600" />
                  <span>100% Certified Field Specialists</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every technician operating on ResQ Dispatch undergoes identity verification, license validation, and ongoing quality review audits.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-600" />
                  <span>24/7 Priority Emergency Hotline</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Customer support specialists are stationed around the clock to escalate high-priority dispatches and coordinate emergency home safety.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
