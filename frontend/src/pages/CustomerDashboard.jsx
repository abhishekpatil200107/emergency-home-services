import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ShieldCheck,
  Zap,
  Clock,
  MapPin,
  Wrench,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Flame,
  Radio,
  Star,
  Sparkles,
  Check,
  X,
  Compass,
  RefreshCw,
  Wind,
  Tv,
  ClipboardList,
  ShieldAlert,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import api from "../api/axios";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  assigned: "bg-blue-50 text-blue-800 border-blue-200",
  accepted: "bg-indigo-50 text-indigo-800 border-indigo-200",
  on_the_way: "bg-purple-50 text-purple-800 border-purple-200",
  in_progress: "bg-violet-50 text-violet-800 border-violet-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-700 border-slate-200",
  unassigned: "bg-orange-50 text-orange-800 border-orange-200",
};

// Exact services array and styling from Public Site (HomePage.jsx)
const services = [
  {
    id: "plumbing",
    title: "Emergency Plumbing",
    badge: "24/7 PRIORITY",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
    topAccent: "bg-blue-500",
    iconBg: "bg-blue-50 text-blue-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Main pipe bursts, ceiling leaks, severe bathroom flooding, and high-pressure drain blockages.",
    icon: Flame,
    features: ["Hydrostatic leak isolation", "Main shutoff valve replacement", "High-flow drain unblocking"],
    eta: "~8–10 min",
  },
  {
    id: "electrical",
    title: "Electrical Emergencies",
    badge: "HIGH DANGER",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
    topAccent: "bg-amber-500",
    iconBg: "bg-amber-50 text-amber-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Short circuits, smoking breaker panels, sparking wall outlets, and total blackout restoration.",
    icon: Zap,
    features: ["Main breaker diagnostics", "Wiring isolation & bypass", "Surge & fire containment"],
    eta: "~6–8 min",
  },
  {
    id: "ac_repair",
    title: "AC & HVAC Breakdown",
    badge: "SAME-DAY FIX",
    badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-200",
    topAccent: "bg-emerald-500",
    iconBg: "bg-emerald-50 text-emerald-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Refrigerant gas leaks, compressor shutdown during extreme heat, and indoor unit flooding.",
    icon: Wind,
    features: ["Eco refrigerant recharge", "Capacitor & fan motor swap", "Coil freeze diagnostics"],
    eta: "~10–12 min",
  },
  {
    id: "appliance_repair",
    title: "Critical Appliance Failure",
    badge: "OEM HARDWARE",
    badgeColor: "bg-purple-50 text-purple-800 border-purple-200",
    topAccent: "bg-purple-500",
    iconBg: "bg-purple-50 text-purple-600",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    description: "Domestic and commercial refrigerators, washing machines, and mission-critical kitchen appliances.",
    icon: Tv,
    features: ["Inverter compressor checks", "Drainage pump realignment", "Thermostat & sensor swap"],
    eta: "~12–14 min",
  },
];

export default function CustomerDashboard() {
  const [requests, setRequests] = useState([]);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Cancel SOS Modal State
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelTargetRequest, setCancelTargetRequest] = useState(null);
  const [cancelReason, setCancelReason] = useState("Issue resolved / Self-fixed");
  const [customReason, setCustomReason] = useState("");
  const [cancellingLoading, setCancellingLoading] = useState(false);

  // Delete Record Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetRequest, setDeleteTargetRequest] = useState(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  })();

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      setError("");
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [summaryRes, requestsRes] = await Promise.allSettled([
        api.get("/service-requests/customer/dashboard-summary"),
        api.get("/service-requests/my"),
      ]);

      if (summaryRes.status === "fulfilled" && summaryRes.value.data?.success) {
        setDashboardSummary(summaryRes.value.data.data);
      }

      if (requestsRes.status === "fulfilled" && requestsRes.value.data?.success) {
        const list = Array.isArray(requestsRes.value.data.data)
          ? requestsRes.value.data.data
          : [];
        setRequests(list);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load service requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadData();
  }, [loadData]);

  // Real-time updates via Socket.IO
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("customer:request:updated", () => loadData(true));
    socket.on("request:updated", () => loadData(true));
    socket.on("technician:status_changed", () => loadData(true));

    return () => socket.disconnect();
  }, [loadData]);

  // Open Cancel SOS Modal
  const openCancelModal = (reqItem) => {
    setCancelTargetRequest(reqItem);
    setCancelReason("Issue resolved / Self-fixed");
    setCustomReason("");
    setCancelModalOpen(true);
  };

  const closeCancelModal = () => {
    setCancelModalOpen(false);
    setCancelTargetRequest(null);
    setCancellingLoading(false);
  };

  // Submit Cancel SOS
  const handleConfirmCancel = async () => {
    if (!cancelTargetRequest) return;
    setCancellingLoading(true);
    setError("");
    setNotice("");
    try {
      const finalReason =
        cancelReason === "other"
          ? customReason.trim() || "Customer requested cancellation."
          : cancelReason;

      const res = await api.patch(
        `/service-requests/${cancelTargetRequest._id}/cancel`,
        { reason: finalReason }
      );
      setNotice(res.data?.message || "Emergency SOS request cancelled successfully.");
      closeCancelModal();
      await loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel service request.");
      setCancellingLoading(false);
    }
  };

  // Open Delete Record Modal
  const openDeleteModal = (reqItem) => {
    setDeleteTargetRequest(reqItem);
    setDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDeleteTargetRequest(null);
    setDeletingLoading(false);
  };

  // Submit Delete Record from History
  const handleConfirmDelete = async () => {
    if (!deleteTargetRequest) return;
    setDeletingLoading(true);
    setError("");
    setNotice("");
    try {
      await api.delete(`/service-requests/my/${deleteTargetRequest._id}`);
      setNotice("Service history record removed successfully.");
      // Optimistically update list
      setRequests((prev) => prev.filter((r) => r._id !== deleteTargetRequest._id));
      closeDeleteModal();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete service history record."
      );
      setDeletingLoading(false);
    }
  };

  const activeRequests = requests.filter(
    (r) => !["completed", "cancelled"].includes(r.status)
  );

  const completedRequests = requests.filter((r) => r.status === "completed");
  const primaryActive = activeRequests[0] || null;

  return (
    <div className="relative space-y-12 pb-16">
      {/* Ambient background glow matching Public Site */}
      <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-gradient-to-r from-blue-100/60 via-indigo-100/40 to-cyan-100/60 rounded-full blur-3xl -z-10 pointer-events-none" />

      {/* ========================================================================= */}
      {/* 1. HERO COCKPIT HEADER (MATCHING PUBLIC SITE HERO FONT & UI FORMAT)       */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
        <div className="max-w-3xl">
          {/* Exact Live Operational Beacon Pill from Public Site */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 border border-blue-200/80 text-xs text-slate-700 shadow-xs mb-4">
            <span className="font-extrabold text-blue-900 uppercase tracking-wide">LIVE AUTONOMOUS DISPATCH ENGINE</span>
            <span className="text-slate-400 font-bold">·</span>
            <span className="text-slate-800 font-medium">{dashboardSummary?.activeUnitsCount || 13} Patrol Units Online</span>
            <span className="text-slate-400 font-bold">·</span>
            <span className="text-blue-600 font-mono font-bold">&lt;{dashboardSummary?.avgResponseSeconds || 45}s SLA</span>
          </div>

          {/* Main Headline with Gradient Text matching Public Site */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.08] font-display">
            {user?.name ? `${user.name.split(" ")[0]}’s Operations Cockpit.` : "Abhishek’s Operations Cockpit."}
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 mt-1 text-2xl sm:text-3xl lg:text-4xl">
              Instant Proximity Lock & Dispatch.
            </span>
          </h1>

          {/* Sub-headline matching Public Site */}
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed font-normal mt-3">
            No hold music. When sudden disasters strike—burst pipes, sparking breaker boxes, or AC shutdowns—the algorithmic proximity engine instantly locks and deploys the closest certified specialist directly to your door.
          </p>
        </div>

        {/* Primary Action Buttons matching Public Site Hero Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="p-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition shadow-xs hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center"
            title="Refresh Telemetry"
          >
            <RefreshCw
              size={18}
              className={refreshing ? "animate-spin text-blue-600" : ""}
            />
          </button>

          <Link
            to="/request"
            className="relative inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-600 text-white font-black text-xs sm:text-sm tracking-wider uppercase shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-[1.02] active:scale-95 transition-all duration-300 cursor-pointer overflow-hidden group"
          >
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            <Zap size={16} className="fill-white text-white" />
            <span>REQUEST INSTANT EMERGENCY SOS</span>
            <ArrowRight size={16} className="stroke-[2.5]" />
          </Link>
        </div>
      </div>

      {notice && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice("")} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError("")} className="text-red-700 hover:text-red-900 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. EXECUTIVE PLATFORM BENCHMARKS RIBBON (EXACT FORMAT FROM PUBLIC SITE)   */}
      {/* ========================================================================= */}
      <div className="w-full rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-md p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="text-center px-3">
            <p className="text-3xl sm:text-4xl font-black text-emerald-600 font-display">82%</p>
            <p className="text-[11px] font-black text-slate-700 mt-1 uppercase tracking-wider font-display">
              Faster Response
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium font-sans">vs Traditional Call Centers</p>
          </div>

          <div className="text-center pt-3 md:pt-0 px-3">
            <p className="text-3xl sm:text-4xl font-black text-blue-600 font-display">&lt; 45s</p>
            <p className="text-[11px] font-black text-slate-700 mt-1 uppercase tracking-wider font-display">
              Auto-Dispatch SLA
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium font-sans">Instant Proximity Lock</p>
          </div>

          <div className="text-center pt-3 md:pt-0 px-3">
            <p className="text-3xl sm:text-4xl font-black text-purple-600 font-display">
              {completedRequests.length > 0 ? `${completedRequests.length} Closed` : "99.2%"}
            </p>
            <p className="text-[11px] font-black text-slate-700 mt-1 uppercase tracking-wider font-display">
              First-Visit Resolution
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium font-sans">Verified OEM Specialists</p>
          </div>

          <div className="text-center pt-3 md:pt-0 px-3">
            <p className="text-3xl sm:text-4xl font-black text-amber-500 font-display flex items-center justify-center gap-1">
              <Star size={24} className="fill-amber-400 text-amber-400" /> 4.9
            </p>
            <p className="text-[11px] font-black text-slate-700 mt-1 uppercase tracking-wider font-display">
              Customer CSAT
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium font-sans">Verified Customer Reviews</p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. ACTIVE IN-FLIGHT MISSION RADAR (BUILT IN PUBLIC SITE CARD ARCHITECTURE) */}
      {/* ========================================================================= */}
      {primaryActive ? (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 p-6 sm:p-8 space-y-6 relative overflow-hidden">
          {/* Top Color Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

          {/* Operational Beacon Status Pill */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-blue-200/80 text-xs text-slate-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-extrabold text-blue-900 uppercase tracking-wide">IN TRANSIT</span>
              <span className="text-slate-400 font-bold">·</span>
              <span className="font-mono text-slate-700">Incident #{primaryActive._id.slice(-6)}</span>
              {activeRequests.length > 1 && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-blue-600 text-[10px] font-bold text-white">
                  +{activeRequests.length - 1} MORE
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 font-mono">
              <Clock size={13} />
              ETA: ~{primaryActive.estimatedArrivalMinutes || 16} mins
            </span>
          </div>

          {/* Title & Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-950 font-display tracking-tight">
                  {primaryActive.serviceType?.replaceAll("_", " ")} Emergency
                </h2>
                <span className="px-3 py-1 rounded-full text-xs font-mono font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 tracking-wider shadow-2xs">
                  {primaryActive.status === "assigned" || primaryActive.status === "accepted" ? "ACCEPTED" : primaryActive.status?.replaceAll("_", " ").toUpperCase()}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-medium italic font-sans">
                "{primaryActive.description || "Active emergency request dispatched to closest verified patrol unit."}"
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openCancelModal(primaryActive)}
                className="relative inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:from-red-700 hover:via-rose-700 hover:to-red-700 text-white font-black text-xs sm:text-sm tracking-wider uppercase shadow-xl shadow-red-500/30 hover:shadow-2xl hover:shadow-red-500/45 hover:scale-[1.03] active:scale-95 transition-all duration-200 cursor-pointer overflow-hidden group"
                title="Cancel emergency dispatch"
              >
                {/* Visual gloss sweep */}
                <div className="absolute inset-0 w-1/3 h-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 -translate-x-full group-hover:translate-x-[400%] transition-transform duration-1000 ease-out pointer-events-none" />
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <X size={14} className="stroke-[3] text-white" />
                </div>
                <span className="font-display font-black tracking-wider">CANCEL SOS</span>
              </button>

              <Link
                to={`/request/${primaryActive._id}`}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-700 hover:via-indigo-700 hover:to-blue-700 text-white font-black text-xs sm:text-sm tracking-wider uppercase shadow-xl shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/35 transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer font-display"
              >
                <Radio size={14} className="animate-pulse" />
                <span>TRACK LIVE RADAR</span>
                <ArrowRight size={14} className="stroke-[2.5]" />
              </Link>
            </div>
          </div>

          {/* Destination & Assigned Specialist Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 shadow-xs">
                <MapPin size={20} className="stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-black tracking-widest text-slate-400 font-mono">DESTINATION</p>
                <p className="font-extrabold text-slate-950 truncate mt-0.5 text-sm font-display tracking-tight">{primaryActive.address}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 shadow-xs">
                <Wrench size={20} className="stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-black tracking-widest text-slate-400 font-mono">ASSIGNED SPECIALIST</p>
                <p className="font-extrabold text-slate-950 truncate mt-0.5 text-sm font-display tracking-tight">
                  {primaryActive.assignedTechnician?.user?.name
                    ? (() => {
                      const raw = primaryActive.assignedTechnician.user.name;
                      const clean = raw.replace(/(\s*\([^)]*\))+$/gi, "").trim();
                      const trade = primaryActive.serviceType ? primaryActive.serviceType.replaceAll("_", " ") : "Emergency";
                      const capTrade = trade.charAt(0).toUpperCase() + trade.slice(1);
                      return `${clean} (${capTrade} Specialist)`;
                    })()
                    : "Locating Nearest Unit..."}
                </p>
              </div>
            </div>
          </div>

          {/* Connected Stepper with Visual Track */}
          <div className="pt-3 border-t border-slate-100">
            <div className="relative">
              {/* Base Track */}
              <div className="absolute top-3.5 left-8 right-8 h-1 bg-slate-200 rounded-full" />

              {/* Dynamic Active Blue Track */}
              {(() => {
                const status = primaryActive.status;
                const progressWidth =
                  status === "completed"
                    ? "100%"
                    : status === "in_progress"
                    ? "75%"
                    : status === "on_the_way"
                    ? "50%"
                    : ["assigned", "accepted"].includes(status)
                    ? "25%"
                    : "0%";
                return (
                  <div
                    className="absolute top-3.5 left-8 h-1 bg-blue-600 rounded-full transition-all duration-500"
                    style={{ width: `calc(${progressWidth} * (100% - 4rem) / 100)` }}
                  />
                );
              })()}

              <div className="grid grid-cols-5 relative z-10 text-center">
                {[
                  { label: "Logged", active: true },
                  { label: "Locked", active: ["assigned", "accepted", "on_the_way", "in_progress", "completed"].includes(primaryActive.status) },
                  { label: "En Route", active: ["on_the_way", "in_progress", "completed"].includes(primaryActive.status) },
                  { label: "Repairs", active: ["in_progress", "completed"].includes(primaryActive.status) },
                  { label: "Resolved", active: primaryActive.status === "completed" },
                ].map((step, idx) => (
                  <div key={idx} className="flex flex-col items-center">
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center transition-all ${
                        step.active
                          ? "bg-white border-2 border-blue-600 ring-4 ring-blue-100 shadow-xs"
                          : "bg-white border-2 border-slate-200 text-slate-300"
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${step.active ? "bg-blue-600" : "bg-transparent"}`} />
                    </div>
                    <span
                      className={`text-xs mt-2.5 font-display ${step.active ? "text-slate-950 font-black" : "text-slate-400 font-bold"
                        }`}
                    >
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-blue-200/80 text-xs text-slate-700 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-extrabold text-blue-900 uppercase tracking-wide">RADAR STANDBY ONLINE</span>
              <span className="text-slate-400 font-bold">·</span>
              <span className="text-slate-800 font-medium">13 Patrol Units In Sector</span>
            </div>

            <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-2 font-mono">
              <Clock size={13} className="text-blue-600" />
              SLA: &lt;45s Auto-Match
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 py-2">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <h3 className="text-2xl sm:text-3xl font-black text-slate-950 font-display tracking-tight">
                  Algorithmic Dispatch Radar Ready
                </h3>
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200 font-mono">
                  STANDBY
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-xl leading-relaxed">
                No active emergency SOS currently in transit. Algorithmic proximity engine is geo-locked to your address.
              </p>
            </div>

            <Link
              to="/request"
              className="relative inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-600 text-white font-black text-xs sm:text-sm tracking-wider uppercase shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-[1.02] active:scale-95 transition-all duration-300 cursor-pointer shrink-0 overflow-hidden group"
            >
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
              <Zap size={16} className="fill-white text-white" />
              <span>REQUEST INSTANT EMERGENCY SOS</span>
              <ArrowRight size={16} className="stroke-[2.5]" />
            </Link>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. EMERGENCY TRADES CARDS SECTION (EXACT PUBLIC SITE SECTION LINES 352-425)*/}
      {/* ========================================================================= */}
      <div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1.5 mb-2">
              <Sparkles size={14} className="text-indigo-600" /> CERTIFIED FIELD SPECIALISTS
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight font-display">
              Emergency Trades Ready on Standby
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md font-medium">
            Verified specialists equipped with mobile diagnostics, OEM replacement hardware, and rapid emergency shutoff gear.
          </p>
        </div>

        {/* Exact 4 Cards Grid from Public Site */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((item) => {
            const Icon = item.icon;
            const tradeData = dashboardSummary?.byTrade?.[item.id];
            const displayEta = tradeData?.nearestEtaMinutes ? `~${tradeData.nearestEtaMinutes} min` : item.eta;

            return (
              <div
                key={item.id}
                className="rounded-3xl bg-white border border-slate-200 shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden relative"
              >
                {/* Top Color Accent Line */}
                <div className={`h-1.5 w-full ${item.topAccent}`} />

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className={`h-12 w-12 rounded-2xl ${item.iconBg} flex items-center justify-center shadow-xs`}>
                        <Icon size={22} />
                      </div>
                      <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-slate-950 mb-1.5 font-display">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mb-6 font-medium">
                      {item.description}
                    </p>

                    <div className="space-y-2.5 mb-6 pt-3 border-t border-slate-100">
                      {item.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                          <Check size={14} className="text-emerald-600 shrink-0 stroke-[2.5]" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-4 px-0.5">
                      <span className="font-medium">Avg arrival SLA</span>
                      <strong className="text-slate-900 font-black font-mono">{displayEta}</strong>
                    </div>

                    <Link
                      to={`/request?service=${item.id}`}
                      className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-95 cursor-pointer font-display"
                    >
                      <span>DEPLOY SPECIALIST</span>
                      <ArrowRight size={14} className="stroke-[2.5]" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. RECENT SERVICE DISPATCHES LEDGER (PUBLIC SITE CARD FORMAT)             */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-blue-600 flex items-center gap-1.5 mb-1">
              <Compass size={14} /> SERVICE RECORDS ARCHIVE
            </span>
            <h3 className="text-2xl font-black text-slate-950 font-display">
              Recent Emergency Dispatches
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Live audit logs, technician dossiers, and resolution timelines.
            </p>
          </div>
          <Link
            to="/history"
            className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-black transition flex items-center gap-2 shadow-2xs hover:scale-105 active:scale-95 shrink-0 cursor-pointer font-display uppercase tracking-wider"
          >
            <span>Full History Archive</span>
            <ArrowRight size={13} className="stroke-[2.5]" />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-bold font-mono">
            Loading emergency service stream...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <ClipboardList size={22} />
            </div>
            <p className="text-sm font-black text-slate-800 font-display">No emergency calls logged yet</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              When you face a plumbing burst, electrical hazard, or AC shutdown, trigger instant auto-dispatch.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.slice(0, 5).map((r) => {
              const isResolved = r.status === "completed";
              const ServiceIcon =
                r.serviceType === "electrical"
                  ? Zap
                  : r.serviceType === "ac_repair"
                  ? Wind
                  : r.serviceType === "appliance_repair"
                  ? Tv
                  : Flame;

              return (
                <div
                  key={r._id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="h-11 w-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs group-hover:scale-105 transition-transform duration-200">
                      <ServiceIcon size={20} />
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-50 text-blue-700 border border-blue-200 font-mono tracking-wider">
                          {r.serviceType?.replaceAll("_", " ")} service
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border font-mono ${STATUS_STYLES[r.status] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                          {r.status === "assigned" || r.status === "accepted" ? "ACCEPTED" : r.status?.replaceAll("_", " ").toUpperCase()}
                        </span>
                        {r.urgency && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200 font-mono">
                            {r.urgency}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400 font-mono font-medium ml-auto sm:ml-0">
                          {new Date(r.createdAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <h4 className="font-black text-slate-950 text-sm capitalize truncate font-display tracking-tight">
                        {r.description || `${r.serviceType?.replaceAll("_", " ")} Emergency`}
                      </h4>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-0.5">
                        <span className="flex items-center gap-1.5 truncate max-w-sm">
                          <MapPin size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate font-medium">{r.address}</span>
                        </span>

                        {r.assignedTechnician?.user && (
                          <span className="flex items-center gap-1.5 font-bold text-slate-800">
                            <Wrench size={13} className="text-blue-600 shrink-0" />
                            <span>{r.assignedTechnician.user.name}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {["completed", "cancelled"].includes(r.status) && (
                      <button
                        type="button"
                        onClick={() => openDeleteModal(r)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 font-black text-xs tracking-wider uppercase shadow-xs hover:shadow-md hover:shadow-rose-500/25 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer group font-display"
                        title="Permanently remove record from history"
                      >
                        <Trash2 size={13} className="text-rose-600 group-hover:text-white transition-colors" />
                        <span>Delete Record</span>
                      </button>
                    )}

                    <Link
                      to={`/request/${r._id}`}
                      className={`px-6 py-2.5 rounded-full font-black text-xs uppercase tracking-wider transition-all duration-200 shadow-xs flex items-center gap-2 hover:scale-105 active:scale-95 cursor-pointer font-display ${isResolved
                        ? "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300"
                        : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20"
                        }`}
                    >
                      {!isResolved && <Radio size={12} className="animate-pulse" />}
                      <span>{isResolved ? "View Dossier →" : "Track Live Radar →"}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 6. CANCEL EMERGENCY SOS CONFIRMATION MODAL                                 */}
      {/* ========================================================================= */}
      {cancelModalOpen && cancelTargetRequest && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Red Accent Top Border */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-500" />

            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0 shadow-2xs">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-950 font-display tracking-tight">
                    Cancel Emergency SOS?
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Incident #{cancelTargetRequest._id.slice(-6)} · {cancelTargetRequest.serviceType?.replaceAll("_", " ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={cancellingLoading}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Warning Note */}
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs space-y-1">
              <p className="font-extrabold flex items-center gap-1.5">
                <AlertCircle size={14} className="text-amber-700 shrink-0" />
                <span>Specialist Mobilization Warning</span>
              </p>
              <p className="text-amber-800 leading-relaxed font-medium">
                Our emergency response system has already locked your destination. Confirming cancellation will immediately recall the specialist and return the patrol unit to general sector patrol.
              </p>
            </div>

            {/* Reason Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                Select Cancellation Reason:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  "Issue resolved / Self-fixed",
                  "Accidental SOS trigger",
                  "Found alternative solution",
                  "Wait time too long",
                  "other",
                ].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setCancelReason(r)}
                    className={`p-3 rounded-xl border text-xs font-bold text-left transition cursor-pointer ${
                      cancelReason === r
                        ? "bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-300/40"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {r === "other" ? "Other reason" : r}
                  </button>
                ))}
              </div>

              {cancelReason === "other" && (
                <input
                  type="text"
                  placeholder="Please specify why you are cancelling..."
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium focus:bg-white focus:outline-none focus:border-rose-500 transition mt-2"
                />
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={cancellingLoading}
                className="px-7 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer font-display"
              >
                <ShieldCheck size={15} />
                <span>Keep SOS Active (Stay Protected)</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancellingLoading}
                className="px-7 py-3.5 rounded-full bg-white hover:bg-rose-50 text-rose-700 border-2 border-rose-200 hover:border-rose-300 font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95 disabled:opacity-50 font-display"
              >
                {cancellingLoading ? (
                  <>
                    <span className="h-3.5 w-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                    <span>Cancelling SOS...</span>
                  </>
                ) : (
                  <>
                    <X size={14} className="stroke-[2.5]" />
                    <span>Confirm Cancellation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. DELETE SERVICE HISTORY RECORD CONFIRMATION MODAL                       */}
      {/* ========================================================================= */}
      {deleteModalOpen && deleteTargetRequest && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Trash2 size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-950 font-display">
                    Delete Service History?
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Permanent removal from your archive
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingLoading}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Are you sure you want to permanently delete this{" "}
              <strong className="text-slate-900 font-extrabold capitalize">
                {deleteTargetRequest.serviceType?.replaceAll("_", " ")}
              </strong>{" "}
              record ({new Date(deleteTargetRequest.createdAt).toLocaleDateString()})? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingLoading}
                className="px-6 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingLoading}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-500/30 hover:scale-105 active:scale-95 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={13} />
                <span>{deletingLoading ? "Deleting..." : "Delete Record"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
