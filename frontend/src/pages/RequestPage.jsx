import { useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ShieldAlert,
  Wrench,
  MapPin,
  FileText,
  ArrowLeft,
  Send,
  LoaderCircle,
  Camera,
  Upload,
  X,
  Zap,
  Flame,
  Wind,
  Tv,
  CheckCircle,
  AlertCircle,
  Navigation,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const SERVICES = [
  {
    value: "plumbing",
    label: "Plumbing Emergency",
    desc: "Pipe leaks, flooding, clogs",
    icon: Flame,
    color: "from-blue-600 to-cyan-500",
  },
  {
    value: "electrical",
    label: "Electrical Hazard",
    desc: "Short circuits, sparks, power loss",
    icon: Zap,
    color: "from-amber-500 to-yellow-400",
  },
  {
    value: "ac_repair",
    label: "AC Breakdown",
    desc: "Gas leaks, compressor failure",
    icon: Wind,
    color: "from-teal-500 to-emerald-400",
  },
  {
    value: "appliance_repair",
    label: "Appliance Failure",
    desc: "Refrigerators, washing machines",
    icon: Tv,
    color: "from-indigo-600 to-purple-500",
  },
];

const PRESET_LOCATIONS = [
  { name: "Pune - FC Road", lat: 18.5204, lng: 73.8567, address: "FC Road, Shivajinagar, Pune" },
  { name: "Pune - Kothrud", lat: 18.5074, lng: 73.8077, address: "Paud Road, Kothrud, Pune" },
  { name: "Pune - Viman Nagar", lat: 18.5679, lng: 73.9143, address: "Phoenix Marketcity Area, Viman Nagar, Pune" },
];

export default function RequestPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const initialService = SERVICES.some(
    (s) => s.value === searchParams.get("service")
  )
    ? searchParams.get("service")
    : "plumbing";

  const [form, setForm] = useState({
    serviceType: initialService,
    description: "",
    urgency: "emergency",
    address: "",
    latitude: "18.5204",
    longitude: "73.8567",
    imageUrl: "",
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleApplyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      latitude: String(preset.lat),
      longitude: String(preset.lng),
      address: preset.address,
    }));
    setMessage(`Location preset applied: ${preset.name}`);
  };

  const getLocation = () => {
    setError("");
    setMessage("");

    if (!navigator.geolocation) {
      setError("Your browser does not support GPS location access.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: String(pos.coords.latitude.toFixed(6)),
          longitude: String(pos.coords.longitude.toFixed(6)),
        }));
        setMessage("GPS coordinates detected accurately!");
        setLocating(false);
      },
      (err) => {
        setError(
          "Could not retrieve GPS location. You can select a preset or type coordinates manually."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPEG, PNG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);

    // Upload to server
    setUploadingImage(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await api.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data.imageUrl) {
        setForm((prev) => ({ ...prev, imageUrl: response.data.imageUrl }));
        setMessage("Issue photo uploaded successfully.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload image.");
      setImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setForm((prev) => ({ ...prev, imageUrl: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.latitude || !form.longitude) {
      setError("Please provide latitude and longitude coordinates.");
      return;
    }

    const lat = Number(form.latitude);
    const lng = Number(form.longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError("Coordinates are out of valid range.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        serviceType: form.serviceType,
        description: form.description.trim(),
        urgency: form.urgency,
        address: form.address.trim(),
        latitude: lat,
        longitude: lng,
        imageUrl: form.imageUrl || null,
      };

      const response = await api.post("/service-requests", payload);
      const reqData = response.data.data || response.data.request || response.data;

      setMessage(
        reqData.status === "assigned"
          ? "Emergency dispatched! Nearest technician successfully assigned."
          : "Emergency request received. System searching for available technicians."
      );

      setTimeout(() => {
        navigate(`/request/${reqData._id}`);
      }, 1000);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.response?.data?.message || "Failed to dispatch emergency request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 sm:px-6">
        <div className="mb-6">
          <Link
            to="/customer/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition mb-3"
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-100 text-blue-600">
              <ShieldAlert size={24} />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Request Emergency Home Service
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                The auto-dispatch engine assigns the nearest verified technician in real time.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-sm flex items-center gap-2.5">
            <AlertCircle size={20} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-sm flex items-center gap-2.5">
            <CheckCircle size={20} className="text-emerald-600 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Service Category Selection */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
              Select Service Category
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SERVICES.map((srv) => {
                const Icon = srv.icon;
                const isSelected = form.serviceType === srv.value;

                return (
                  <button
                    type="button"
                    key={srv.value}
                    onClick={() => setForm({ ...form, serviceType: srv.value })}
                    className={`p-4 rounded-xl border text-left transition flex items-start gap-3.5 ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`h-10 w-10 rounded-xl bg-gradient-to-tr ${srv.color} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{srv.label}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{srv.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Emergency Urgency Tag */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">2</span>
              Priority & Emergency Level
            </h2>

            <div className="grid grid-cols-3 gap-3">
              {[
                { value: "emergency", label: "Emergency", badge: "Immediate Auto-Dispatch (~10m)" },
                { value: "high", label: "High Urgency", badge: "Within 30 mins" },
                { value: "normal", label: "Standard", badge: "Today" },
              ].map((urg) => {
                const isSelected = form.urgency === urg.value;
                return (
                  <button
                    type="button"
                    key={urg.value}
                    onClick={() => setForm({ ...form, urgency: urg.value })}
                    className={`p-3.5 rounded-xl border text-center transition ${
                      isSelected
                        ? urg.value === "emergency"
                          ? "border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-500/20"
                          : "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <p className="font-extrabold text-sm">{urg.label}</p>
                    <p className="text-[10px] text-slate-500 mt-1">{urg.badge}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Location Detection & Address */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">3</span>
                Emergency Location & GPS
              </h2>

              <button
                type="button"
                onClick={getLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition disabled:opacity-50"
              >
                <Navigation size={14} className={locating ? "animate-spin" : ""} />
                {locating ? "Acquiring GPS..." : "Detect Live GPS"}
              </button>
            </div>

            {/* Quick Presets */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Quick Presets:</span>
              {PRESET_LOCATIONS.map((preset) => (
                <button
                  type="button"
                  key={preset.name}
                  onClick={() => handleApplyPreset(preset)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">
                  Street Address / Landmark
                </label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Flat 302, Green Avenue, FC Road, Pune"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    name="latitude"
                    value={form.latitude}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    name="longitude"
                    value={form.longitude}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-slate-50 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 4: Issue Description & Image Upload */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">4</span>
              Problem Description & Photo
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide">
                  Describe the Emergency / Symptoms
                </label>
                <textarea
                  rows={3}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  required
                  placeholder="Describe what happened (e.g. water leaking heavily from kitchen pipe valve, sparks from AC unit)..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Image Upload Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wide flex items-center gap-1.5">
                  <Camera size={15} /> Attach Issue Photo (Optional)
                </label>

                {imagePreview ? (
                  <div className="relative inline-block border border-slate-200 rounded-xl overflow-hidden p-1 bg-slate-50">
                    <img
                      src={imagePreview}
                      alt="Uploaded Issue Preview"
                      className="h-36 w-auto object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute top-2 right-2 p-1.5 bg-slate-800 text-white rounded-full hover:bg-slate-900 shadow-md transition"
                      title="Remove image"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/20 transition flex flex-col items-center justify-center"
                  >
                    <Upload size={24} className="text-slate-400 mb-2" />
                    <p className="text-xs font-bold text-slate-700">
                      {uploadingImage ? "Uploading image..." : "Click or drag photo of the damage/issue"}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      PNG, JPG, WEBP up to 5 MB
                    </p>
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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || uploadingImage}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-base shadow-lg shadow-blue-500/25 transition flex items-center justify-center gap-2.5 disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle size={20} className="animate-spin" />
                Matching Nearest Technician...
              </>
            ) : (
              <>
                <Send size={20} />
                Dispatch Fastest Available Technician
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
