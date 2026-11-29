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
              Fast Response Guarantee
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight font-display leading-[1.08]">
            Request Emergency Service
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl font-medium">
            Quickly request a certified technician to your home address.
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

      {/* 2. DUAL-COLUMN UNIFIED BOOKING CONSOLE */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN (8 COLS): Unified Step-by-Step Console        */}
        {/* ========================================================= */}
        <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200/90 shadow-2xs divide-y divide-slate-100 overflow-hidden font-sans">
          {/* Section 1: Emergency Trade */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center border border-blue-200/60 font-sans">
                  1
                </span>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans tracking-tight">
                  Select Emergency Service Category
                </h2>
              </div>
              <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200/60 font-sans">
                {activeService.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SERVICES.map((srv) => {
                const Icon = srv.icon;
                const isSelected = form.serviceType === srv.value;

                return (
                  <div
                    key={srv.value}
                    onClick={() => setForm({ ...form, serviceType: srv.value })}
                    className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                      isSelected
                        ? "bg-blue-50/70 border-blue-600 ring-2 ring-blue-500/15 shadow-xs"
                        : "bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700 group-hover:bg-blue-50 group-hover:text-blue-600"
                          }`}
                        >
                          <Icon size={18} />
                        </div>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                          isSelected
                            ? "bg-blue-600 text-white font-sans"
                            : "bg-slate-100 text-slate-600 font-sans"
                        }`}>
                          {srv.badge}
                        </span>
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm font-sans mb-0.5 group-hover:text-blue-600 transition-colors">
                        {srv.label}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed font-normal">{srv.desc}</p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-sans">
                      <span className="text-slate-500 font-medium flex items-center gap-1.5">
                        <Clock size={12} className="text-blue-600" /> ETA {srv.eta}
                      </span>
                      <span className={isSelected ? "text-blue-600 font-bold" : "text-slate-400 font-medium"}>
                        {isSelected ? "Selected" : "Select"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Priority Level */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center border border-blue-200/60 font-sans">
                2
              </span>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans tracking-tight">
                Response Priority Level
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { 
                  value: "emergency", 
                  label: "Critical Danger", 
                  badge: "Auto-deploy <10m", 
                  selectedClass: "border-red-600 bg-red-50/70 text-red-950 ring-2 ring-red-500/15 shadow-xs",
                  badgeClass: "bg-red-600 text-white"
                },
                { 
                  value: "high", 
                  label: "High Urgency", 
                  badge: "Within 30 mins", 
                  selectedClass: "border-amber-500 bg-amber-50/70 text-amber-950 ring-2 ring-amber-500/15 shadow-xs",
                  badgeClass: "bg-amber-600 text-white"
                },
                { 
                  value: "normal", 
                  label: "Standard Repair", 
                  badge: "Same-day window", 
                  selectedClass: "border-blue-600 bg-blue-50/70 text-blue-950 ring-2 ring-blue-500/15 shadow-xs",
                  badgeClass: "bg-blue-600 text-white"
                },
              ].map((urg) => {
                const isSelected = form.urgency === urg.value;
                return (
                  <button
                    type="button"
                    key={urg.value}
                    onClick={() => setForm({ ...form, urgency: urg.value })}
                    className={`p-3 rounded-xl border text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? `${urg.selectedClass} font-bold`
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 font-medium"
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-bold font-sans">{urg.label}</p>
                    <span className={`inline-block text-[11px] font-semibold mt-1 px-2 py-0.5 rounded-md font-sans ${
                      isSelected ? urg.badgeClass : "bg-slate-100 text-slate-500"
                    }`}>
                      {urg.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Describe Incident & Symptoms */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center border border-blue-200/60 font-sans">
                3
              </span>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans tracking-tight">
                Incident Description & Evidence
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 font-sans">
                Emergency Situation Description
              </label>
              <textarea
                rows={3}
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Major water pipe burst under bathroom sink, water flowing rapidly into hallway..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50/60 border border-slate-200 text-slate-900 text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition leading-relaxed font-sans placeholder:text-slate-400"
              />
            </div>

            {/* Image / Evidence Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5 font-sans">
                <Camera size={14} className="text-blue-600" />
                <span>Damage Photo / Visual Evidence (Optional)</span>
              </label>

              {imagePreview ? (
                <div className="relative inline-block border border-slate-200 rounded-xl overflow-hidden p-1.5 bg-slate-50 shadow-xs">
                  <img
                    src={imagePreview}
                    alt="Damage Preview"
                    className="h-32 w-52 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-3 right-3 p-1.5 bg-slate-950/80 hover:bg-slate-950 text-white rounded-full shadow-md transition hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/20 transition-all duration-200 flex flex-col items-center justify-center group"
                >
                  <div className="h-10 w-10 rounded-xl bg-slate-100 group-hover:bg-blue-50 text-slate-400 group-hover:text-blue-600 flex items-center justify-center mb-1.5 transition-all">
                    <Upload size={18} />
                  </div>
                  <p className="text-xs font-semibold text-slate-800 font-sans">
                    {uploadingImage ? "Uploading damage proof..." : "Upload photo of damage / issue"}
                  </p>
                  <p className="text-[11px] text-slate-400 font-sans mt-0.5">PNG, JPG, WEBP up to 5 MB</p>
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

          {/* Section 4: Service Address & Location */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center border border-blue-200/60 font-sans">
                  4
                </span>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans tracking-tight">
                  Service Address & GPS Location
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/60 font-sans">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live GPS
              </span>
            </div>

            {/* Auto GPS Detect Button */}
            <button
              type="button"
              onClick={getLocation}
              disabled={locating}
              className="w-full py-2.5 px-4 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer font-sans"
            >
              <Navigation size={14} className={locating ? "animate-spin text-blue-600" : "text-blue-600"} />
              <span>{locating ? "Detecting GPS location..." : "Use Current GPS Location"}</span>
            </button>

            {/* Address Input */}
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 font-sans">
                Street Address / Flat / Landmark
              </label>
              <input
                type="text"
                name="address"
                value={form.address}
                onChange={handleChange}
                required
                placeholder="e.g. Flat 302, Green Avenue, Main Boulevard, Pune"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50/60 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-3 focus:ring-blue-500/10 transition font-sans placeholder:text-slate-400"
              />
            </div>

            {/* Coordinates Lat / Lng */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1 font-sans">
                  Latitude
                </label>
                <input
                  type="number"
                  step="any"
                  name="latitude"
                  value={form.latitude}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-50 font-mono font-medium text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1 font-sans">
                  Longitude
                </label>
                <input
                  type="number"
                  step="any"
                  name="longitude"
                  value={form.longitude}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-50 font-mono font-medium text-slate-800"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN (4 COLS): Sticky Live Dispatch Summary Dock  */}
        {/* ========================================================= */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs space-y-4 font-sans">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 font-sans">
                Dispatch Summary Docket
              </h3>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                Ready to Dispatch
              </span>
            </div>

            {/* Live Service Breakdown */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Service Trade</span>
                <span className="font-semibold text-slate-900">{activeService.label}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Priority Level</span>
                <span className={`font-semibold capitalize ${
                  form.urgency === "emergency" ? "text-red-600" : form.urgency === "high" ? "text-amber-600" : "text-blue-600"
                }`}>
                  {form.urgency}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Dispatch Match SLA</span>
                <span className="font-semibold text-blue-700">&lt; 45 Seconds</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Arrival Guarantee</span>
                <span className="font-semibold text-emerald-700">{activeService.eta ? `${activeService.eta} Guaranteed` : "~8–10m Guaranteed"}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500">Specialist Clearance</span>
                <span className="font-semibold text-slate-900">100% Certified Fleet</span>
              </div>
            </div>

            {/* Primary Action Button */}
            <button
              type="submit"
              disabled={loading || uploadingImage}
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-500/20 hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 font-sans"
            >
              {loading ? (
                <>
                  <LoaderCircle size={16} className="animate-spin text-white" />
                  <span>Matching Proximity Specialist...</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>Request Emergency Service Now</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-400 text-center font-medium leading-relaxed font-sans">
              Live GPS radar tracking activates immediately upon technician dispatch acceptance.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
