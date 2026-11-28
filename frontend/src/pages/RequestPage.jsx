import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Flame,
  Zap,
  Snowflake,
  Settings,
  AlertTriangle,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Camera,
  Upload,
  X,
  ArrowLeft,
  Navigation,
  ShieldAlert,
  Send,
  LoaderCircle,
  Radio,
  ShieldCheck,
  PhoneCall,
  Sparkles,
} from "lucide-react";
import api from "../api/axios";

const SERVICES = [
  {
    value: "plumbing",
    label: "Emergency Plumbing",
    badge: "24/7 Priority",
    desc: "Pipe bursts, severe flooding, drain overflows",
    icon: Flame,
    color: "from-blue-600 to-cyan-500",
    borderHighlight: "border-blue-200 hover:border-blue-400",
    eta: "~8-10m",
    chips: ["Burst Pipe / Flooding", "Clogged Main Drain", "Water Heater Leak", "Sewage Backup"],
  },
  {
    value: "electrical",
    label: "Electrical Hazard",
    badge: "High Danger",
    desc: "Short circuits, sparks, smoke, total blackout",
    icon: Zap,
    color: "from-amber-500 to-orange-500",
    borderHighlight: "border-amber-200 hover:border-amber-400",
    eta: "~6-8m",
    chips: ["Sparks from Breaker Panel", "Complete Power Blackout", "Burning Wire Odor", "Outlet Smoking"],
  },
  {
    value: "ac_repair",
    label: "AC & HVAC Failure",
    badge: "Same Day",
    desc: "Refrigerant gas leak, compressor breakdown",
    icon: Snowflake,
    color: "from-teal-500 to-emerald-500",
    borderHighlight: "border-teal-200 hover:border-teal-400",
    eta: "~10-12m",
    chips: ["Compressor Shut Off", "Refrigerant Gas Leak", "Blowing Hot Air", "Water Leaking from Unit"],
  },
  {
    value: "appliance_repair",
    label: "Critical Appliance",
    badge: "OEM Verified",
    desc: "Refrigerator, washing machine, stove failure",
    icon: Settings,
    color: "from-indigo-600 to-purple-600",
    borderHighlight: "border-purple-200 hover:border-purple-400",
    eta: "~12-14m",
    chips: ["Refrigerator Not Cooling", "Washing Machine Flood", "Oven / Range Failure", "Motor Vibration"],
  },
];

export default function RequestPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    serviceType: "plumbing",
    description: "",
    urgency: "emergency",
    address: "",
    latitude: 18.5204,
    longitude: 73.8567,
    image: null,
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const serviceParam = searchParams.get("service");
    if (serviceParam && SERVICES.some((s) => s.value === serviceParam)) {
      setForm((prev) => ({ ...prev, serviceType: serviceParam }));
    }
  }, [searchParams]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleChipClick = (chipText) => {
    setForm((prev) => {
      const existing = prev.description.trim();
      const newDesc = existing ? `${existing}. Symptom: ${chipText}` : chipText;
      return { ...prev, description: newDesc };
    });
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: parseFloat(pos.coords.latitude.toFixed(6)),
          longitude: parseFloat(pos.coords.longitude.toFixed(6)),
          address: prev.address || "Detected GPS Location Pin",
        }));
        setLocating(false);
        setMessage("Live GPS coordinates locked via browser hardware.");
      },
      (err) => {
        setLocating(false);
        setError(`GPS lock failed: ${err.message}. Using default sector.`);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    const formData = new FormData();
    formData.append("image", file);

    setUploadingImage(true);
    setError("");

    try {
      const res = await api.post("/service-requests/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({ ...prev, image: res.data.imageUrl }));
      setMessage("Damage photo uploaded successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload photo.");
      setImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setForm((prev) => ({ ...prev, image: null }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.address.trim()) {
      setError("Please enter a destination address or use GPS locate.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        serviceType: form.serviceType,
        description: form.description.trim(),
        urgency: form.urgency,
        address: form.address.trim(),
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
        image: form.image || undefined,
      };

      const res = await api.post("/service-requests", payload);
      const newRequest = res.data.request || res.data.data;

      setMessage("Emergency SOS dispatched! Redirecting to live radar tracking...");
      setTimeout(() => {
        navigate(`/request/${newRequest._id}`);
      }, 900);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to dispatch request. Please try again."
      );
      setLoading(false);
    }
  };

  const activeService = SERVICES.find((s) => s.value === form.serviceType) || SERVICES[0];

  return (
    <div className="space-y-6">
      {/* 1. Sleek Luminous Dispatch Header */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />
        
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase bg-blue-50 text-blue-700 border border-blue-200/60 shadow-xs font-mono">
              <Sparkles size={12} className="text-blue-600" />
              Rapid Auto-Dispatch Engine
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono bg-slate-100 text-slate-700 border border-slate-200/70 shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              &lt; 45s Proximity SLA Lock
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight font-display leading-[1.08]">
            Emergency Service Dispatch Desk
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl font-medium">
            Algorithmically route the closest certified specialist to your location via real-time proximity routing.
          </p>
        </div>

        <Link
          to="/customer/dashboard"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-extrabold text-xs tracking-wider uppercase shadow-xs hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200 shrink-0"
        >
          <ArrowLeft size={14} className="stroke-[2.5]" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-2xs">
          <AlertCircle size={18} className="text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-2xs">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* 2. DUAL-COLUMN EMERGENCY COCKPIT */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN (7 COLS): Trade Selection, Priority & Dossier */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Emergency Trade Cards */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="h-7 w-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center shadow-md shadow-blue-500/25">
                  1
                </span>
                <h2 className="text-base sm:text-lg font-black text-slate-950 font-display tracking-tight">
                  Select Emergency Trade
                </h2>
              </div>
              <span className="text-[11px] font-mono font-black uppercase text-blue-700 bg-blue-50 px-3.5 py-1 rounded-full border border-blue-200/80 shadow-2xs">
                ACTIVE: {activeService.label.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SERVICES.map((srv) => {
                const Icon = srv.icon;
                const isSelected = form.serviceType === srv.value;

                return (
                  <div
                    key={srv.value}
                    onClick={() => setForm({ ...form, serviceType: srv.value })}
                    className={`p-5 rounded-2xl border-2 transition-all duration-300 cursor-pointer flex flex-col justify-between relative overflow-hidden group ${
                      isSelected
                        ? "bg-gradient-to-b from-blue-50/60 to-white border-blue-600 ring-4 ring-blue-500/15 shadow-lg shadow-blue-500/10 scale-[1.01]"
                        : "bg-white hover:bg-slate-50/80 border-slate-200/90 hover:border-slate-300 hover:shadow-md"
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-3.5">
                        <div
                          className={`h-11 w-11 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                            isSelected
                              ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/30 scale-105"
                              : "bg-slate-100 text-slate-700 group-hover:bg-blue-50 group-hover:text-blue-600"
                          }`}
                        >
                          <Icon size={20} className={isSelected ? "stroke-[2.5]" : ""} />
                        </div>

                        <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                          isSelected
                            ? "bg-blue-600 text-white border-blue-600 shadow-2xs font-mono"
                            : "bg-slate-100 text-slate-600 border-slate-200 font-mono"
                        }`}>
                          {srv.badge}
                        </span>
                      </div>

                      <h3 className="font-black text-slate-950 text-base font-display mb-1.5 tracking-tight group-hover:text-blue-600 transition-colors">
                        {srv.label}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">{srv.desc}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-600 font-bold flex items-center gap-1.5">
                        <Clock size={13} className="text-blue-600" /> ETA {srv.eta}
                      </span>
                      <span className={isSelected ? "text-blue-600 font-black flex items-center gap-1" : "text-slate-400 font-bold"}>
                        {isSelected ? "✓ SELECTED" : "SELECT"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 2: Urgency Level */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <span className="h-7 w-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center shadow-md shadow-blue-500/25">
                2
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-950 font-display tracking-tight">
                Emergency Priority Level
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                { 
                  value: "emergency", 
                  label: "Critical Danger", 
                  badge: "Auto-deploy <10m", 
                  selectedClass: "border-red-600 bg-gradient-to-b from-red-50 to-white text-red-950 ring-4 ring-red-500/15 shadow-md shadow-red-500/10",
                  badgeClass: "bg-red-600 text-white"
                },
                { 
                  value: "high", 
                  label: "High Urgency", 
                  badge: "Within 30 mins", 
                  selectedClass: "border-amber-500 bg-gradient-to-b from-amber-50 to-white text-amber-950 ring-4 ring-amber-500/15 shadow-md shadow-amber-500/10",
                  badgeClass: "bg-amber-600 text-white"
                },
                { 
                  value: "normal", 
                  label: "Standard Repair", 
                  badge: "Same-day window", 
                  selectedClass: "border-blue-600 bg-gradient-to-b from-blue-50 to-white text-blue-950 ring-4 ring-blue-500/15 shadow-md shadow-blue-500/10",
                  badgeClass: "bg-blue-600 text-white"
                },
              ].map((urg) => {
                const isSelected = form.urgency === urg.value;
                return (
                  <button
                    type="button"
                    key={urg.value}
                    onClick={() => setForm({ ...form, urgency: urg.value })}
                    className={`p-4 rounded-2xl border-2 text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? `${urg.selectedClass} font-black scale-[1.02]`
                        : "border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 font-bold"
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-black font-display tracking-tight">{urg.label}</p>
                    <span className={`inline-block text-[10px] font-mono font-bold mt-1.5 px-2.5 py-0.5 rounded-full ${
                      isSelected ? urg.badgeClass : "bg-slate-100 text-slate-500"
                    }`}>
                      {urg.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Issue Description & Media */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <span className="h-7 w-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center shadow-md shadow-blue-500/25">
                3
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-950 font-display tracking-tight">
                Describe Incident & Symptoms
              </h2>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-slate-700 mb-2">
                Detailed Emergency Description
              </label>
              <textarea
                rows={3}
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Major water pipe burst under bathroom sink, water flowing rapidly into hallway..."
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-slate-900 text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition shadow-inner leading-relaxed"
              />
            </div>

            {/* Image / Evidence Upload */}
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-700 mb-2 flex items-center gap-1.5">
                <Camera size={15} className="text-blue-600" />
                <span>Damage Photo / Visual Evidence (Optional)</span>
              </label>

              {imagePreview ? (
                <div className="relative inline-block border-2 border-slate-200 rounded-2xl overflow-hidden p-1.5 bg-slate-50 shadow-md">
                  <img
                    src={imagePreview}
                    alt="Damage Preview"
                    className="h-36 w-56 object-cover rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-3.5 right-3.5 p-1.5 bg-slate-950/80 hover:bg-slate-950 text-white rounded-full shadow-lg transition hover:scale-110 active:scale-95 cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/30 transition-all duration-200 flex flex-col items-center justify-center group"
                >
                  <div className="h-12 w-12 rounded-2xl bg-slate-100 group-hover:bg-blue-50 text-slate-400 group-hover:text-blue-600 flex items-center justify-center mb-2 transition-all duration-200 group-hover:scale-110">
                    <Upload size={22} className="stroke-[2.5]" />
                  </div>
                  <p className="text-xs sm:text-sm font-black text-slate-800 font-display">
                    {uploadingImage ? "Uploading damage proof..." : "Upload photo of damage / issue"}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">PNG, JPG, WEBP up to 5 MB</p>
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN (5 COLS): Live GPS Pin & Instant Deploy Card */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="h-7 w-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center shadow-md shadow-blue-500/25">
                  4
                </span>
                <h2 className="text-base sm:text-lg font-black text-slate-950 font-display tracking-tight">
                  Location & GPS Pin
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-black uppercase text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 shadow-2xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                LIVE GPS
              </span>
            </div>

            {/* Auto GPS Detect Button */}
            <button
              type="button"
              onClick={getLocation}
              disabled={locating}
              className="w-full py-3.5 px-4 rounded-full border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-blue-700 text-xs font-black tracking-wider uppercase transition-all duration-200 flex items-center justify-center gap-2 shadow-xs hover:shadow-md hover:scale-[1.01] active:scale-95 cursor-pointer"
            >
              <Navigation size={15} className={locating ? "animate-spin text-blue-600" : "text-blue-600 stroke-[2.5]"} />
              <span>{locating ? "Locking Browser GPS Hardware..." : "Lock Exact GPS Coordinates"}</span>
            </button>

            {/* Address Input */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600">
                STREET ADDRESS / FLAT / LANDMARK
              </label>
              <input
                type="text"
                name="address"
                value={form.address}
                onChange={handleChange}
                required
                placeholder="e.g. Flat 302, Green Avenue, Main Boulevard, Pune"
                className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-xs sm:text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition shadow-inner"
              />
            </div>

            {/* Coordinates Lat / Lng */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 mb-1">
                  LATITUDE
                </label>
                <input
                  type="number"
                  step="any"
                  name="latitude"
                  value={form.latitude}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-mono font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 mb-1">
                  LONGITUDE
                </label>
                <input
                  type="number"
                  step="any"
                  name="longitude"
                  value={form.longitude}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-mono font-bold text-slate-800"
                />
              </div>
            </div>

            {/* SLA Ticket Guarantee */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/30 border border-slate-200/90 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Dispatch Match SLA</span>
                <span className="font-mono font-black text-blue-700">&lt; 45 Seconds</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Specialist Proximity Arrival</span>
                <span className="font-mono font-black text-emerald-700">{activeService.eta ? `${activeService.eta} Guaranteed` : "~8–10m Guaranteed"}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Quality & Safety Protocol</span>
                <span className="font-bold text-slate-950">100% Certified Specialist</span>
              </div>
            </div>

            {/* Giant Submit Button */}
            <button
              type="submit"
              disabled={loading || uploadingImage}
              className="relative w-full py-4.5 px-6 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-600 text-white font-black text-xs sm:text-sm tracking-wider uppercase shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-[1.02] active:scale-95 transition-all duration-300 flex items-center justify-center gap-2.5 overflow-hidden group cursor-pointer disabled:opacity-50"
            >
              {/* Gloss sweep */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin text-white" />
                  <span>Matching Proximity Specialist...</span>
                </>
              ) : (
                <>
                  <span className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center text-white shrink-0">
                    <Send size={13} className="stroke-[2.5]" />
                  </span>
                  <span>DISPATCH EMERGENCY SPECIALIST NOW</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-400 text-center font-medium">
              Real-time telemetry stream activates immediately upon dispatch confirmation.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
