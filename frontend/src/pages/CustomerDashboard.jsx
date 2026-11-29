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

const SERVICE_LABELS = {
  plumbing: "Emergency Plumbing",
  electrical: "Electrical Repair",
  ac_repair: "AC & HVAC Repair",
  appliance_repair: "Appliance Repair",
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
  const [filterView, setFilterView] = useState("all"); // "all" | "active" | "trades" | "completed"
  const [selectedActiveId, setSelectedActiveId] = useState(null);

  const scrollToSection = (id, tabName) => {
    if (tabName) setFilterView(tabName);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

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
  const primaryActive =
    (selectedActiveId ? activeRequests.find((r) => r._id === selectedActiveId) : null) ||
    activeRequests[0] ||
    null;

  return (
    <div className="relative space-y-12 pb-16">
      {/* Ambient background glow matching Public Site */}
      <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-gradient-to-r from-blue-100/60 via-indigo-100/40 to-cyan-100/60 rounded-full blur-3xl -z-10 pointer-events-none" />

      {/* ========================================================================= */}
      {/* 1. HERO HEADER WITH SIMPLE, CLEAR ENGLISH                                */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
        <div className="max-w-3xl">
          {/* Live Service Status Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 border border-blue-200/80 text-xs text-slate-700 shadow-xs mb-4">
            <span className="font-semibold text-blue-900">Emergency Service Online</span>
            <span className="text-slate-400 font-bold">·</span>
            <span className="text-slate-800 font-medium">{dashboardSummary?.activeUnitsCount || 13} Technicians Available</span>
            <span className="text-slate-400 font-bold">·</span>
            <span className="text-blue-600 font-medium">Fast Response</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.08] font-display">
            {user?.name ? `Welcome, ${user.name.split(" ")[0]}!` : "Welcome Back!"}
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 mt-1 text-2xl sm:text-3xl lg:text-4xl">
              Emergency Home Services When You Need Them.
            </span>
          </h1>

          {/* Sub-headline */}
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed font-normal mt-3">
            Need urgent repairs for plumbing, electrical, or AC issues? Book a service now and a certified technician will arrive at your home quickly.
          </p>

          {/* Quick 1-Click Common Issues */}
          <div className="flex flex-wrap items-center gap-2 pt-4">
            <span className="text-xs font-semibold text-slate-400 font-sans mr-1">Quick Select:</span>
            <Link
              to="/request?service=plumbing"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/95 hover:bg-blue-50/80 border border-slate-200 hover:border-blue-300 text-xs font-semibold text-slate-700 hover:text-blue-700 shadow-2xs hover:-translate-y-0.5 transition-all duration-200 font-sans"
            >
              <Flame size={13} className="text-blue-600" />
              <span>Burst Pipe / Plumbing</span>
            </Link>
            <Link
              to="/request?service=electrical"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/95 hover:bg-amber-50/80 border border-slate-200 hover:border-amber-300 text-xs font-semibold text-slate-700 hover:text-amber-700 shadow-2xs hover:-translate-y-0.5 transition-all duration-200 font-sans"
            >
              <Zap size={13} className="text-amber-500 fill-amber-500" />
              <span>Short Circuit / Electrical</span>
            </Link>
            <Link
              to="/request?service=ac_repair"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/95 hover:bg-cyan-50/80 border border-slate-200 hover:border-cyan-300 text-xs font-semibold text-slate-700 hover:text-cyan-700 shadow-2xs hover:-translate-y-0.5 transition-all duration-200 font-sans"
            >
              <Wind size={13} className="text-cyan-600" />
              <span>AC Failure</span>
            </Link>
            <Link
              to="/request?service=appliance_repair"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/95 hover:bg-purple-50/80 border border-slate-200 hover:border-purple-300 text-xs font-semibold text-slate-700 hover:text-purple-700 shadow-2xs hover:-translate-y-0.5 transition-all duration-200 font-sans"
            >
              <Tv size={13} className="text-purple-600" />
              <span>Major Appliance</span>
            </Link>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition shadow-xs hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center"
            title="Refresh Status"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin text-blue-600" : ""}
            />
          </button>

          <Link
            to="/request"
            className="relative inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-500/25 hover:shadow-lg transition-all active:scale-95 cursor-pointer overflow-hidden group font-sans"
          >
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            <Zap size={15} className="fill-white text-white" />
            <span>Book Emergency Service</span>
            <ArrowRight size={15} className="stroke-[2.2]" />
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
      {/* 2. INTERACTIVE METRIC RIBBON & LIVE TELEMETRY TILES                      */}
      {/* ========================================================================= */}
      <div className="w-full rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-2 sm:p-2.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          {/* Card 1: Active Requests / Faster Response */}
          <button
            type="button"
            onClick={() => scrollToSection("active-mission", "active")}
            className={`text-center p-3.5 sm:p-4 rounded-xl transition-all duration-200 cursor-pointer border ${
              filterView === "active"
                ? "bg-blue-50/80 border-blue-200 ring-2 ring-blue-500/10 shadow-2xs"
                : "bg-transparent border-transparent hover:bg-slate-50/80 hover:border-slate-200/70"
            }`}
            title="Click to view active requests"
          >
            <div className="flex items-center justify-center gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-blue-600 font-sans tracking-tight">
                {activeRequests.length > 0 ? `${activeRequests.length} Live` : "82%"}
              </span>
              {filterView === "active" && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-600 text-white font-sans shadow-2xs">
                  Filtered
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">
              {activeRequests.length > 0 ? "Active Requests" : "Faster Response"}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">
              {activeRequests.length > 0 ? "Live technician tracking" : "Quick arrival at your door"}
            </p>
          </button>

          {/* Card 2: Fast Matching / Available Trades */}
          <button
            type="button"
            onClick={() => scrollToSection("services-grid", "trades")}
            className={`text-center p-3.5 sm:p-4 rounded-xl transition-all duration-200 cursor-pointer border ${
              filterView === "trades"
                ? "bg-blue-50/80 border-blue-200 ring-2 ring-blue-500/10 shadow-2xs"
                : "bg-transparent border-transparent hover:bg-slate-50/80 hover:border-slate-200/70"
            }`}
            title="Click to browse emergency trades"
          >
            <div className="flex items-center justify-center gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-indigo-600 font-sans tracking-tight">&lt; 45s</span>
              {filterView === "trades" && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-600 text-white font-sans shadow-2xs">
                  Filtered
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">Fast Matching</p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">4 certified emergency trades</p>
          </button>

          {/* Card 3: Completed Repairs */}
          <button
            type="button"
            onClick={() => scrollToSection("recent-history", "completed")}
            className={`text-center p-3.5 sm:p-4 rounded-xl transition-all duration-200 cursor-pointer border ${
              filterView === "completed"
                ? "bg-violet-50/80 border-violet-200 ring-2 ring-violet-500/10 shadow-2xs"
                : "bg-transparent border-transparent hover:bg-slate-50/80 hover:border-slate-200/70"
            }`}
            title="Click to view resolved repairs"
          >
            <div className="flex items-center justify-center gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-violet-600 font-sans tracking-tight">
                {completedRequests.length > 0 ? `${completedRequests.length} Done` : "99%"}
              </span>
              {filterView === "completed" && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-600 text-white font-sans shadow-2xs">
                  Filtered
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">Completed Repairs</p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">Fixed on first visit</p>
          </button>

          {/* Card 4: Customer Rating */}
          <button
            type="button"
            onClick={() => scrollToSection("recent-history", "all")}
            className="text-center p-3.5 sm:p-4 rounded-xl transition-all duration-200 cursor-pointer border border-transparent hover:bg-slate-50/80 hover:border-slate-200/70"
            title="Click to view reviews and history"
          >
            <p className="text-2xl sm:text-3xl font-bold text-amber-500 font-sans tracking-tight flex items-center justify-center gap-1.5">
              <Star size={22} className="fill-amber-400 text-amber-400" /> 4.9
            </p>
            <p className="text-xs font-semibold text-slate-800 mt-1 font-sans">Customer CSAT</p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium font-sans">From verified homeowners</p>
          </button>
        </div>
      </div>

      {/* Quick Segment Filter Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 shadow-2xs font-sans">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 px-1 font-sans">View Filter:</span>
          {[
            { id: "all", label: "All Data", count: requests.length },
            { id: "active", label: "Active Requests", count: activeRequests.length },
            { id: "trades", label: "Emergency Trades", count: services.length },
            { id: "completed", label: "Resolved Archive", count: completedRequests.length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilterView(tab.id);
                if (tab.id === "active") scrollToSection("active-mission");
                else if (tab.id === "trades") scrollToSection("services-grid");
                else if (tab.id === "completed") scrollToSection("recent-history");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 cursor-pointer font-sans ${
                filterView === tab.id
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 hover:bg-slate-200/80 text-slate-700"
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                filterView === tab.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {filterView !== "all" && (
          <button
            type="button"
            onClick={() => setFilterView("all")}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 px-2 py-1 transition cursor-pointer font-sans"
          >
            Show All Sections
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. ACTIVE SERVICE REQUEST TRACKER (STREAMLINED CONSOLE)                   */}
      {/* ========================================================================= */}
      {primaryActive ? (
        <div id="active-mission" className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-5 relative overflow-hidden font-sans">
          {/* Top Color Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

          {/* Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-sans shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Dispatch
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-xs font-semibold text-slate-700 font-sans">
                Request #{primaryActive._id.slice(-6)}
              </span>

              {/* Multiple active requests selector switcher */}
              {activeRequests.length > 1 && (
                <div className="flex items-center gap-1.5 ml-1">
                  <span className="text-[11px] font-medium text-slate-400">Switch:</span>
                  {activeRequests.slice(0, 4).map((req) => (
                    <button
                      key={req._id}
                      type="button"
                      onClick={() => setSelectedActiveId(req._id)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer font-sans ${
                        primaryActive._id === req._id
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                      }`}
                    >
                      #{req._id.slice(-6)}
                    </button>
                  ))}
                  {activeRequests.length > 4 && (
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-200/60 font-sans">
                      +{activeRequests.length - 4} more
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold shadow-xs font-sans">
              <Clock size={13.5} className="text-blue-100" />
              <span>Arriving in ~{primaryActive.estimatedArrivalMinutes || 15} mins</span>
            </div>
          </div>

          {/* Title & Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-950 font-sans tracking-tight">
                  {SERVICE_LABELS[primaryActive.serviceType] || `${primaryActive.serviceType?.charAt(0).toUpperCase()}${primaryActive.serviceType?.slice(1)} Service`}
                </h2>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-sans shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {primaryActive.status === "on_the_way"
                    ? "On The Way"
                    : primaryActive.status === "in_progress"
                    ? "In Progress"
                    : primaryActive.status === "assigned" || primaryActive.status === "accepted"
                    ? "Assigned"
                    : primaryActive.status?.replaceAll("_", " ")}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-sans">
                <span className="font-semibold text-slate-400">Issue:</span>
                <span className="font-medium text-slate-700 bg-slate-100/90 px-2.5 py-0.5 rounded-lg border border-slate-200/60 max-w-lg truncate">
                  {primaryActive.description || "Emergency repair service"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto font-sans">
              <button
                type="button"
                onClick={() => openCancelModal(primaryActive)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-rose-200 bg-white hover:bg-rose-50/80 text-slate-600 hover:text-rose-700 font-semibold text-xs transition-all duration-200 shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer font-sans"
                title="Cancel Request"
              >
                <X size={14} className="text-slate-400 group-hover:text-rose-600" />
                <span>Cancel Request</span>
              </button>

              <Link
                to={`/request/${primaryActive._id}`}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-500/20 hover:shadow-lg transition-all duration-200 active:scale-95 cursor-pointer font-sans"
              >
                <Radio size={13.5} className="animate-pulse" />
                <span>Track Technician</span>
                <ArrowRight size={13.5} />
              </Link>
            </div>
          </div>

          {/* Address & Assigned Technician Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3.5 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100/80">
                <MapPin size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-slate-400 font-sans">Service Address</p>
                <p className="font-semibold text-slate-900 truncate mt-0.5 text-xs font-sans">{primaryActive.address || "Detected GPS Location Pin"}</p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50/70 border border-slate-200/80 p-3.5 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100/80">
                <Wrench size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-slate-400 font-sans">Assigned Specialist</p>
                <p className="font-semibold text-slate-900 truncate mt-0.5 text-xs font-sans">
                  {primaryActive.assignedTechnician?.user?.name
                    ? (() => {
                      const raw = primaryActive.assignedTechnician.user.name;
                      const clean = raw.replace(/(\s*\([^)]*\))+$/gi, "").trim();
                      const trade = primaryActive.serviceType ? primaryActive.serviceType.replaceAll("_", " ") : "Service";
                      const capTrade = trade.charAt(0).toUpperCase() + trade.slice(1);
                      return `${clean} (${capTrade})`;
                    })()
                    : "Assigning Nearby Technician..."}
                </p>
              </div>
            </div>
          </div>

          {/* Modern Progress Stepper */}
          <div className="pt-3 border-t border-slate-100 font-sans">
            <div className="relative pt-2 pb-1">
              {/* Background Track Line */}
              <div className="absolute top-6 left-8 right-8 h-1 bg-slate-100 rounded-full -translate-y-1/2" />
              {/* Active Progress Gradient Track */}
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
                    className="absolute top-6 left-8 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 rounded-full -translate-y-1/2 transition-all duration-500 shadow-2xs"
                    style={{ width: `calc(${progressWidth} * (100% - 4rem) / 100)` }}
                  />
                );
              })()}

              <div className="grid grid-cols-5 relative z-10 text-center font-sans">
                {[
                  { label: "Requested", statusKey: "pending" },
                  { label: "Assigned", statusKey: "assigned" },
                  { label: "On the Way", statusKey: "on_the_way" },
                  { label: "Working", statusKey: "in_progress" },
                  { label: "Completed", statusKey: "completed" },
                ].map((step, idx) => {
                  const statusOrder = ["pending", "assigned", "on_the_way", "in_progress", "completed"];
                  const currentStatus = primaryActive.status === "accepted" ? "assigned" : primaryActive.status;
                  const currentIdx = statusOrder.indexOf(currentStatus);
                  const isCompleted = currentIdx > idx || currentStatus === "completed";
                  const isCurrent = currentIdx === idx && currentStatus !== "completed";

                  return (
                    <div key={idx} className="flex flex-col items-center">
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                          isCompleted
                            ? "bg-blue-600 text-white shadow-2xs"
                            : isCurrent
                            ? "bg-white border-2 border-blue-600 text-blue-600 ring-4 ring-blue-100 shadow-xs"
                            : "bg-white border-2 border-slate-200 text-slate-300"
                        }`}
                      >
                        {isCompleted ? (
                          <Check size={14} className="stroke-[2.8]" />
                        ) : isCurrent ? (
                          <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                        )}
                      </div>
                      <span
                        className={`text-xs mt-2 font-sans transition-colors ${
                          isCurrent
                            ? "text-blue-700 font-bold"
                            : isCompleted
                            ? "text-slate-900 font-semibold"
                            : "text-slate-400 font-normal"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div id="active-mission" className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4 relative overflow-hidden font-sans">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500" />

          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 font-sans">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-900">System Ready</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600 font-medium">{dashboardSummary?.activeUnitsCount || 13} Technicians Online</span>
            </div>

            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 flex items-center gap-1.5 font-sans">
              <Clock size={12} className="text-blue-600" />
              <span>Fast Response</span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-1">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 font-sans tracking-tight">
                  No Active Requests
                </h3>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 font-sans">
                  Ready
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-normal max-w-xl leading-relaxed font-sans">
                You do not have any active service requests right now. When you need help, request below.
              </p>
            </div>

            <Link
              to="/request"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer shrink-0 font-sans"
            >
              <Zap size={14} className="fill-white text-white" />
              <span>Book Emergency Service</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. EMERGENCY TRADES CARDS SECTION                                         */}
      {/* ========================================================================= */}
      <div id="services-grid">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold text-blue-700 flex items-center gap-1.5 mb-1.5 font-sans">
              <Sparkles size={14} className="text-blue-600" /> Available Emergency Services
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight font-sans">
              Emergency Repair Services
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md font-medium font-sans">
            Trained and certified technicians ready to help with your home emergencies.
          </p>
        </div>

        {/* Exact 4 Cards Grid from Public Site */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((item) => {
            const Icon = item.icon;
            const tradeData = dashboardSummary?.byTrade?.[item.id];
            const displayEta = tradeData?.nearestEtaMinutes ? `~${tradeData.nearestEtaMinutes} min` : item.eta;

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 shadow-2xs hover:-translate-y-1 hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden relative font-sans"
              >
                {/* Top Color Accent Line */}
                <div className={`h-1.5 w-full ${item.topAccent}`} />

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`h-11 w-11 rounded-xl ${item.iconBg} flex items-center justify-center shadow-2xs`}>
                        <Icon size={20} />
                      </div>
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border ${item.badgeColor} font-sans`}>
                        {item.badge}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-950 mb-1 font-sans tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mb-5 font-normal">
                      {item.description}
                    </p>

                    <div className="space-y-2 mb-5 pt-3 border-t border-slate-100">
                      {item.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-slate-700 font-medium font-sans">
                          <Check size={13} className="text-emerald-600 shrink-0 stroke-[2.5]" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-3 px-0.5 font-sans">
                      <span className="font-medium">Estimated arrival</span>
                      <strong className="text-slate-900 font-bold font-mono">{displayEta}</strong>
                    </div>

                    <Link
                      to={`/request?service=${item.id}`}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs transition-all active:scale-95 cursor-pointer font-sans"
                    >
                      <span>Book Service</span>
                      <ArrowRight size={13} className="stroke-[2.2]" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. RECENT SERVICE HISTORY (DATA LEDGER TABLE VIEW)                        */}
      {/* ========================================================================= */}
      <div id="recent-history" className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden font-sans">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 font-sans tracking-tight">
              Recent Service History
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Check past bookings, technician details, and service status.
            </p>
          </div>
          <Link
            to="/history"
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5 active:scale-95 shrink-0 cursor-pointer font-sans"
          >
            <span>View All History</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-semibold">
            Loading recent service records...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <ClipboardList size={20} />
            </div>
            <p className="text-sm font-bold text-slate-800 font-sans">No emergency calls logged yet</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              When you face an urgent home issue, trigger instant auto-dispatch.
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-semibold text-slate-500 font-sans">
                    <th className="py-3 px-5">Service & Issue</th>
                    <th className="py-3 px-5">Assigned Specialist</th>
                    <th className="py-3 px-5">Status & Priority</th>
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-sans">
                  {requests
                    .filter((r) => {
                      if (filterView === "completed") return r.status === "completed";
                      if (filterView === "active") return !["completed", "cancelled"].includes(r.status);
                      return true;
                    })
                    .slice(0, 5)
                    .map((r) => {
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
                      <tr key={r._id} className="hover:bg-slate-50/60 transition-colors group">
                        <td className="py-4 px-5">
                          <div className="flex items-start gap-3">
                            <span className="p-2 rounded-xl bg-blue-50 text-blue-700 shrink-0 mt-0.5">
                              <ServiceIcon size={16} />
                            </span>
                            <div className="space-y-0.5">
                              <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1 max-w-xs">
                                {r.description || `${r.serviceType?.replaceAll("_", " ")} Emergency`}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                <MapPin size={11} className="shrink-0" />
                                <span className="truncate max-w-xs">{r.address}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-5">
                          {r.assignedTechnician?.user ? (
                            <div className="space-y-0.5">
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                                <Wrench size={12} className="text-blue-600 shrink-0" />
                                <span>{r.assignedTechnician.user.name?.replace(/(\s*\([^)]*\))+$/gi, "").trim()}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 capitalize">
                                {r.serviceType?.replaceAll("_", " ")} Specialist
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 italic font-sans">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                              Auto-matching GPS...
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold capitalize ${
                              isResolved
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                                : r.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 border border-rose-200/60"
                                : "bg-blue-50 text-blue-700 border border-blue-200/60"
                            }`}>
                              {r.status === "assigned" || r.status === "accepted" ? "Accepted" : r.status?.replaceAll("_", " ")}
                            </span>
                            {r.urgency && (
                              <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium capitalize bg-slate-100 text-slate-600 border border-slate-200/60">
                                {r.urgency}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-5 text-slate-500 whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </td>

                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {["completed", "cancelled"].includes(r.status) && (
                              <button
                                type="button"
                                onClick={() => openDeleteModal(r)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-rose-200 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold transition cursor-pointer font-sans"
                                title="Delete record"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            )}

                            <Link
                              to={`/request/${r._id}`}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition font-sans ${
                                isResolved
                                  ? "bg-slate-900 hover:bg-slate-800 text-white"
                                  : "bg-blue-600 hover:bg-blue-700 text-white"
                              }`}
                            >
                              <span>{isResolved ? "Details" : "Track"}</span>
                              <ArrowRight size={12} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Connected Rows (inside the single container) */}
            <div className="lg:hidden divide-y divide-slate-100">
              {requests
                .filter((r) => {
                  if (filterView === "completed") return r.status === "completed";
                  if (filterView === "active") return !["completed", "cancelled"].includes(r.status);
                  return true;
                })
                .slice(0, 5)
                .map((r) => {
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
                  <div key={r._id} className="p-4 space-y-2.5 hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
                          <ServiceIcon size={14} />
                        </span>
                        <span className="text-xs font-semibold text-slate-900 capitalize">
                          {r.serviceType?.replaceAll("_", " ")}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize ${
                          isResolved
                            ? "bg-emerald-50 text-emerald-700"
                            : r.status === "cancelled"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-blue-50 text-blue-700"
                        }`}>
                          {r.status === "assigned" || r.status === "accepted" ? "Accepted" : r.status?.replaceAll("_", " ")}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-sans">
                        {new Date(r.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-slate-800 line-clamp-2">
                      {r.description || `${r.serviceType?.replaceAll("_", " ")} Emergency`}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400 truncate max-w-xs flex items-center gap-1">
                        <MapPin size={11} /> {r.address}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {["completed", "cancelled"].includes(r.status) && (
                          <button
                            type="button"
                            onClick={() => openDeleteModal(r)}
                            className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold"
                          >
                            Delete
                          </button>
                        )}
                        <Link
                          to={`/request/${r._id}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <span>{isResolved ? "Details" : "Track"}</span>
                          <ArrowRight size={11} />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 6. CANCEL EMERGENCY REQUEST CONFIRMATION MODAL                            */}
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
                    Cancel Service Request?
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Request #{cancelTargetRequest._id.slice(-6)} · {cancelTargetRequest.serviceType?.replaceAll("_", " ")}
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

            {/* Note */}
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs space-y-1">
              <p className="font-extrabold flex items-center gap-1.5">
                <AlertCircle size={14} className="text-amber-700 shrink-0" />
                <span>Notice</span>
              </p>
              <p className="text-amber-800 leading-relaxed font-medium">
                A technician may already be assigned or on the way. Confirming cancellation will cancel this booking.
              </p>
            </div>

            {/* Reason Selection */}
            <div className="space-y-3 font-sans">
              <label className="block text-xs font-bold text-slate-700 font-sans">
                Reason for Cancellation:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  "Issue fixed / No longer needed",
                  "Booked by mistake",
                  "Found another option",
                  "Waiting time too long",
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
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer font-sans"
              >
                Keep Request
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancellingLoading}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-500/20 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 font-sans"
              >
                {cancellingLoading ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancellation</span>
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
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-5 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 font-sans">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-sans">
                    Delete Service History?
                  </h3>
                  <p className="text-xs text-slate-400 font-medium font-sans">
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
              <strong className="text-slate-900 font-semibold capitalize">
                {deleteTargetRequest.serviceType?.replaceAll("_", " ")}
              </strong>{" "}
              record ({new Date(deleteTargetRequest.createdAt).toLocaleDateString()})? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingLoading}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingLoading}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md shadow-red-500/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-sans"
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
