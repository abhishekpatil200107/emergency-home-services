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
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <div className="h-8 w-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        <p className="text-slate-600 text-xs font-black uppercase tracking-wider font-mono">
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
      {/* 1. LUMINOUS EXECUTIVE PROFILE HEADER                                      */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div
          className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${
            isAdmin
              ? "from-violet-600 via-purple-600 to-indigo-600"
              : isTechnician
              ? "from-emerald-500 via-teal-600 to-blue-600"
              : "from-blue-600 via-indigo-600 to-sky-500"
          }`}
        />

        <div className="flex items-center gap-4">
          <div
            className={`h-16 w-16 rounded-2xl text-white font-black text-2xl flex items-center justify-center shadow-md shrink-0 border border-white/20 ${
              isAdmin
                ? "bg-gradient-to-tr from-violet-600 to-purple-700 shadow-purple-500/25"
                : isTechnician
                ? "bg-gradient-to-tr from-emerald-600 to-teal-700 shadow-teal-500/25"
                : "bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 shadow-indigo-500/25"
            }`}
          >
            {profile?.name?.charAt(0) || "U"}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white text-slate-800 border border-slate-200 shadow-2xs">
                <ShieldCheck size={12} className={isAdmin ? "text-purple-600" : isTechnician ? "text-emerald-600" : "text-blue-600"} />
                {isAdmin ? "Root Administrative Clearance" : isTechnician ? "Certified Field Specialist" : "Verified Homeowner"}
              </span>

              {isAdmin && (
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                  Profile Locked
                </span>
              )}

              {isTechnician && (
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {profile.isApproved ? "Approved Specialist" : "Pending Review"}
                </span>
              )}

              {isCustomer && (
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  24/7 Priority Emergency Access
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight font-display">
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
          <div className="flex items-center gap-5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="text-center">
              <p className="text-[10px] text-slate-400 uppercase font-black">Quality Rating</p>
              <p className="text-base font-black text-amber-500 flex items-center gap-1 justify-center mt-0.5">
                <Star size={14} className="fill-amber-400" />
                {profile.averageRating || 5.0}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="text-center">
              <p className="text-[10px] text-slate-400 uppercase font-black">Completed Jobs</p>
              <p className="text-base font-black text-slate-950 mt-0.5">{profile.completedJobs || 0}</p>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="text-center">
              <p className="text-[10px] text-slate-400 uppercase font-black">Availability</p>
              <span className={`inline-block mt-0.5 text-xs font-black px-2.5 py-0.5 rounded-full border ${
                profile.availability === "available"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                  : profile.availability === "busy"
                  ? "bg-amber-100 text-amber-800 border-amber-300"
                  : "bg-slate-100 text-slate-700 border-slate-300"
              }`}>
                {profile.availability === "available" ? "Online" : profile.availability === "busy" ? "On Job" : "Offline"}
              </span>
            </div>
          </div>
        )}

        {/* Admin Specific Clearance Badge Strip */}
        {isAdmin && (
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-purple-50/80 border border-purple-200/90 text-xs">
            <div className="h-9 w-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Lock size={16} />
            </div>
            <div>
              <p className="text-[10px] uppercase font-black tracking-wider text-purple-900">SECURITY STATUS</p>
              <p className="font-extrabold text-purple-950 mt-0.5">Admin Profile Immutable (Locked)</p>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. ROLE-SPECIFIC WORKSPACES                                               */}
      {/* ========================================================================= */}

      {/* ------------------------------------------------------------------------- */}
      {/* A. ADMIN WORKSPACE: STRICTLY READ-ONLY / PROFILE MODIFICATIONS DISABLED   */}
      {/* ------------------------------------------------------------------------- */}
      {isAdmin && (
        <div className="space-y-6">
          {/* Admin Policy Notice */}
          <div className="p-4 sm:p-5 rounded-3xl bg-slate-900 text-white shadow-md border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Shield size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Administrator Security Protocol Enforced
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-900/60 text-purple-300 border border-purple-500/40">
                    LOCKED
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed max-w-2xl">
                  By system security policy, Administrator accounts are strictly read-only and immutable in the web interface. Root administrator attributes, dispatch roles, and access credentials cannot be modified from the user portal to prevent unauthorized tampering or escalation of privileges.
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/10 border border-white/10 text-xs font-mono font-bold text-slate-200">
              <Lock size={13} className="text-amber-400" />
              <span>READ-ONLY ROOT</span>
            </div>
          </div>

          {/* Admin Credentials & Authority Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Locked Credentials Dossier */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-5">
                <div>
                  <h2 className="text-base font-black text-slate-950 font-display flex items-center gap-2">
                    <ShieldCheck size={18} className="text-purple-600" /> Root Administrative Credentials
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verified system credentials assigned to this platform command session.
                  </p>
                </div>

                <div className="space-y-4 pt-1">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>Administrator Full Legal Name</span>
                      <span className="text-[10px] text-purple-600 font-bold flex items-center gap-1">
                        <Lock size={10} /> Locked
                      </span>
                    </label>
                    <div className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold flex items-center justify-between">
                      <span>{profile?.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">Root Identity</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>Root Command Email Address</span>
                      <span className="text-[10px] text-purple-600 font-bold flex items-center gap-1">
                        <Lock size={10} /> Immutable
                      </span>
                    </label>
                    <div className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold flex items-center justify-between">
                      <span className="font-mono">{profile?.email}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">Primary SuperAdmin</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 mb-1.5">
                      Platform Role & Permission Level
                    </label>
                    <div className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold flex items-center justify-between">
                      <span>Super Administrator (Tier-1 Authority)</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Full Access</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-400 mb-1.5">
                      Operational Jurisdiction
                    </label>
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>Autonomous Emergency Fleet Routing & Geospatial Dispatch</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>Technician Credential Verification & Quality Onboarding</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>Real-time Incident Override, SOS Cancellation & Diagnostics</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span>System Audit Logs, User Governance & Service Records</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium">Admin Profile Modification:</span>
                  <span className="font-black text-rose-600 flex items-center gap-1 font-mono uppercase text-[11px]">
                    <Lock size={12} /> Prohibited by Security Policy
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Platform Security Matrix & Session Integrity */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-5">
                <div>
                  <h2 className="text-base font-black text-slate-950 font-display flex items-center gap-2">
                    <KeyRound size={17} className="text-purple-600" /> Administrative Security Matrix
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Platform encryption and active credential isolation policies.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Authentication Scheme</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5">JWT HMAC-SHA256 Token</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                      Active
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Password Encryption</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5">Bcrypt Salted Hashes (Rounds: 10)</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-800">
                      Enforced
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400">Database Layer</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5">MongoDB Encrypted Cluster</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-purple-800">
                      Protected
                    </span>
                  </div>
                </div>

                {/* Security Advice Notice */}
                <div className="rounded-2xl bg-purple-50/70 border border-purple-200/90 p-4 space-y-1.5 text-xs text-purple-950">
                  <h4 className="font-black uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-purple-700" /> Credential Rotation Notice
                  </h4>
                  <p className="text-purple-800 leading-relaxed font-medium">
                    To rotate administrative secrets or update master server configurations, access the infrastructure environment directly via administrative CLI tools.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------------- */}
      {/* B. CUSTOMER & TECHNICIAN WORKSPACES: FULL EDIT & PASSWORD MGMT            */}
      {/* ------------------------------------------------------------------------- */}
      {!isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (7 cols): Personal Details Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-950 font-display flex items-center gap-2.5 tracking-tight">
                  <User size={20} className="text-blue-600 stroke-[2.5]" />
                  <span>{isTechnician ? "Field Specialist Dossier & Contact" : "Personal Credentials & Delivery Address"}</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                  {isTechnician
                    ? "Maintained for algorithmic emergency matching, dispatch routing, and customer communication."
                    : "Used by the algorithmic proximity engine to auto-route certified specialists to your door."}
                </p>
              </div>

              {notice && (
                <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl text-xs sm:text-sm font-bold border border-emerald-200 flex items-center gap-2.5 shadow-2xs">
                  <CheckCircle2 size={18} className="shrink-0 text-emerald-600 stroke-[2.5]" />
                  <span>{notice}</span>
                </div>
              )}

              {error && (
                <div className="p-4 bg-red-50 text-red-800 rounded-2xl text-xs sm:text-sm font-bold border border-red-200 flex items-center gap-2.5 shadow-2xs">
                  <AlertCircle size={18} className="shrink-0 text-red-600 stroke-[2.5]" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5">
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition shadow-inner"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>Registered Email Address (Locked)</span>
                    <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1 font-mono">
                      <Lock size={10} /> Verified ID
                    </span>
                  </label>
                  <input
                    type="email"
                    value={profile?.email || ""}
                    disabled
                    className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-100 text-slate-500 text-xs sm:text-sm font-semibold cursor-not-allowed font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5">
                    Contact Phone Number (SMS Dispatch Alerts)
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9876543210"
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition shadow-inner font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5">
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
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition resize-none shadow-inner leading-relaxed"
                  />
                </div>

                {/* Technician Trade Selection */}
                {isTechnician && (
                  <div className="pt-2">
                    <label className="block text-[11px] font-black uppercase text-slate-700 mb-2 flex items-center gap-1.5 font-display">
                      <Wrench size={14} className="text-emerald-600 stroke-[2.5]" /> Certified Trade Disciplines
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ALL_SKILLS.map((skill) => {
                        const isSelected = form.skills.includes(skill.value);
                        const SkillIcon = skill.icon;
                        return (
                          <button
                            type="button"
                            key={skill.value}
                            onClick={() => toggleSkill(skill.value)}
                            className={`p-3.5 rounded-2xl border text-xs font-bold text-left transition-all duration-200 flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? "bg-emerald-50/90 border-emerald-500 text-emerald-950 shadow-md ring-2 ring-emerald-500/15 scale-[1.01]"
                                : "bg-slate-50/80 border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <SkillIcon size={16} className={isSelected ? "text-emerald-600" : "text-slate-400"} />
                              <span>{skill.label}</span>
                            </div>
                            {isSelected && <CheckCircle2 size={16} className="text-emerald-600 shrink-0 stroke-[2.5]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className={`w-full py-4 px-6 rounded-full text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl transition-all duration-300 flex items-center justify-center gap-2.5 hover:scale-[1.02] active:scale-95 disabled:opacity-50 mt-5 cursor-pointer ${
                    isTechnician
                      ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-teal-500/25 hover:shadow-2xl hover:shadow-teal-500/40"
                      : "bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-600 shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/40"
                  }`}
                >
                  <Save size={16} className="stroke-[2.5]" />
                  <span>{saving ? "Saving Changes..." : isTechnician ? "Save Specialist Dossier" : "Save Profile Details"}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Right Column (5 cols): Password Change & Security Notice */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />

              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-950 font-display flex items-center gap-2.5 tracking-tight">
                  <Lock size={18} className="text-amber-600 stroke-[2.5]" />
                  <span>Account Security & Password</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                  Update your authentication password with at least 8 characters.
                </p>
              </div>

              {passNotice && (
                <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl text-xs sm:text-sm font-bold border border-emerald-200 flex items-center gap-2 shadow-2xs">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600 stroke-[2.5]" />
                  <span>{passNotice}</span>
                </div>
              )}

              {passError && (
                <div className="p-4 bg-red-50 text-red-800 rounded-2xl text-xs sm:text-sm font-bold border border-red-200 flex items-center gap-2 shadow-2xs">
                  <AlertCircle size={16} className="shrink-0 text-red-600 stroke-[2.5]" />
                  <span>{passError}</span>
                </div>
              )}

              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    }
                    required
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-amber-600 focus:ring-4 focus:ring-amber-500/10 transition shadow-inner"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5">
                    New Password (Min 8 chars)
                  </label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                    }
                    required
                    minLength={8}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-amber-600 focus:ring-4 focus:ring-amber-500/10 transition shadow-inner"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-700 mb-1.5">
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
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-300 text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-amber-600 focus:ring-4 focus:ring-amber-500/10 transition shadow-inner"
                  />
                </div>

                <button
                  type="submit"
                  disabled={changingPass}
                  className="w-full py-4 px-6 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-amber-500/25 hover:shadow-2xl hover:shadow-amber-500/40 transition-all duration-300 disabled:opacity-50 mt-3 hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <KeyRound size={16} className="stroke-[2.5]" />
                  <span>{changingPass ? "Updating Password..." : "Update Security Password"}</span>
                </button>
              </form>
            </div>

            {/* Platform Security Tips */}
            <div className="rounded-3xl bg-amber-50/70 border border-amber-200/90 p-6 shadow-sm space-y-2.5 text-xs text-amber-950">
              <h3 className="font-black uppercase tracking-wider text-amber-900 flex items-center gap-2 font-display">
                <ShieldCheck size={18} className="text-amber-700 stroke-[2.5]" />
                <span>Encrypted Platform Protection</span>
              </h3>
              <p className="text-amber-800 leading-relaxed font-medium">
                {isTechnician
                  ? "Your mobile GPS coordinates are securely encrypted and only transmitted during active emergency dispatch routes."
                  : "ResQ Dispatch utilizes signed JWT session keys and salted bcrypt hashes. Your home location is exclusively shared with the assigned specialist."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
