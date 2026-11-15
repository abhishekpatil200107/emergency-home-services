import { useEffect, useState } from "react";
import {
  User,
  Phone,
  MapPin,
  Lock,
  Mail,
  ShieldCheck,
  Star,
  CheckCircle,
  AlertCircle,
  Save,
  Wrench,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const ALL_SKILLS = [
  { value: "plumbing", label: "Plumbing Services" },
  { value: "electrical", label: "Electrical Repairs" },
  { value: "ac_repair", label: "AC & HVAC Servicing" },
  { value: "appliance_repair", label: "Home Appliance Repair" },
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
    setNotice("");
    setError("");
    setSaving(true);

    try {
      const response = await api.patch("/auth/profile", form);
      const updatedUser = response.data.user;
      setNotice("Profile updated successfully!");

      // Update localStorage cached user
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
    setPassNotice("");
    setPassError("");

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPassError("New password and confirmation do not match.");
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPassError("New password must be at least 8 characters long.");
      return;
    }

    setChangingPass(true);
    try {
      await api.patch("/auth/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      setPassNotice("Password changed successfully!");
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
        if (prev.skills.length <= 1) return prev; // Keep at least one
        return { ...prev, skills: prev.skills.filter((s) => s !== skill) };
      } else {
        return { ...prev, skills: [...prev.skills, skill] };
      }
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600 font-semibold animate-pulse">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 sm:px-6">
        {/* Executive Profile Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 text-white p-7 sm:p-8 mb-8 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-xl shadow-blue-500/30 border border-white/20">
              {profile?.name?.charAt(0) || "U"}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  Verified Account
                </span>
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {profile?.role}
                </span>
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">{profile?.name}</h2>
              <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                <Mail size={14} className="text-blue-400" /> {profile?.email}
              </p>
            </div>
          </div>

          {profile?.role === "technician" && (
            <div className="relative z-10 flex items-center gap-6 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-700 backdrop-blur-md">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-black">Rating</p>
                <p className="text-base font-black text-amber-400 flex items-center gap-1 justify-center">
                  <Star size={16} className="text-amber-500 fill-amber-500" />
                  {profile.averageRating || 5.0}
                </p>
              </div>
              <div className="h-8 w-px bg-slate-700" />
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-black">Completed</p>
                <p className="text-base font-black text-white">
                  {profile.completedJobs || 0}
                </p>
              </div>
              <div className="h-8 w-px bg-slate-700" />
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-black">Status</p>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  {profile.isApproved ? "Approved" : "Pending"}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Info Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
                <User size={18} className="text-blue-600" /> Personal Details
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Your contact details are shared with technicians and customers during active dispatch.
              </p>

              {notice && (
                <div className="mb-5 flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 rounded-xl text-sm border border-emerald-200">
                  <CheckCircle size={18} className="shrink-0 text-emerald-600" />
                  <span>{notice}</span>
                </div>
              )}

              {error && (
                <div className="mb-5 flex items-center gap-2 p-3 bg-red-50 text-red-800 rounded-xl text-sm border border-red-200">
                  <AlertCircle size={18} className="shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">
                    Email Address (Read-only)
                  </label>
                  <input
                    type="email"
                    value={profile?.email || ""}
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">
                    Contact Phone Number
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 9876543210"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">
                    Address / Service Area
                  </label>
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Enter street, apartment/building, and city"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {profile?.role === "technician" && (
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-1.5">
                      <Wrench size={14} /> Service Trade Skills
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_SKILLS.map((skill) => {
                        const isSelected = form.skills.includes(skill.value);
                        return (
                          <button
                            type="button"
                            key={skill.value}
                            onClick={() => toggleSkill(skill.value)}
                            className={`p-2.5 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between ${
                              isSelected
                                ? "bg-blue-50 border-blue-500 text-blue-800"
                                : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <span>{skill.label}</span>
                            {isSelected && <CheckCircle size={14} className="text-blue-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-4"
                >
                  <Save size={16} />
                  {saving ? "Saving Changes..." : "Save Profile Details"}
                </button>
              </form>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-1 flex items-center gap-2">
                <Lock size={18} className="text-amber-600" /> Security
              </h3>
              <p className="text-xs text-slate-500 mb-5">
                Update your account password with at least 8 characters.
              </p>

              {passNotice && (
                <div className="mb-4 flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs border border-emerald-200">
                  <CheckCircle size={16} className="shrink-0 text-emerald-600" />
                  <span>{passNotice}</span>
                </div>
              )}

              {passError && (
                <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 text-red-800 rounded-xl text-xs border border-red-200">
                  <AlertCircle size={16} className="shrink-0 text-red-600" />
                  <span>{passError}</span>
                </div>
              )}

              <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    }
                    required
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={changingPass}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition disabled:opacity-50 mt-2"
                >
                  {changingPass ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            </div>

            {/* Quick Security Tips */}
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5 mb-2">
                <ShieldCheck size={16} className="text-amber-700" /> Account Security Notice
              </h4>
              <p className="text-xs text-amber-800 leading-relaxed">
                Emergency Home Services Auto-Dispatch uses encrypted JWT sessions. Never share your password or verification credentials with anyone.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
