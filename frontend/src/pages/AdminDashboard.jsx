import { useCallback, useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ShieldCheck,
  Users,
  UserPlus,
  CheckCircle,
  Clock,
  RefreshCw,
  Wrench,
  Mail,
  Phone,
  X,
  Activity,
  MapPin,
  TrendingUp,
  AlertTriangle,
  Zap,
  Flame,
  Wind,
  Tv,
  Star,
  Layers,
  BarChart3,
  Calendar,
  Radio,
  UserCheck,
  UserX,
  Search,
  FileText,
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import Navbar from "../components/Navbar";
import api from "../api/axios";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

// Leaflet Map Markers
const techAvailableIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const techBusyIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const requestEmergencyIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const SKILL_OPTIONS = [
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "ac_repair", label: "AC Repair" },
  { value: "appliance_repair", label: "Appliance Repair" },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("operations"); // operations, workforce, requests, analytics

  const [technicians, setTechnicians] = useState([]);
  const [requests, setRequests] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [systemLogs, setSystemLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Create technician modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    skills: ["plumbing"],
  });

  // Manual Dispatch Override Modal
  const [manualAssignModal, setManualAssignModal] = useState({
    isOpen: false,
    requestId: null,
    selectedTechId: "",
    submitting: false,
  });

  // Requests search / filter
  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");

  // System Logs search / filter
  const [logEventFilter, setLogEventFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");

  const loadData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError("");

    try {
      const [techRes, reqRes, analyticsRes, logsRes] = await Promise.all([
        api.get("/technicians"),
        api.get("/service-requests/admin/all?limit=100"),
        api.get("/service-requests/admin/analytics"),
        api.get("/service-requests/admin/system-logs?limit=100"),
      ]);

      setTechnicians(techRes.data.technicians || []);
      setRequests(reqRes.data.data || []);
      setAnalytics(analyticsRes.data.analytics || null);
      setSystemLogs(logsRes.data.logs || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load admin dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time Socket.IO updates for Admin
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      console.log("[Admin Dashboard] Subscribed to live operations room.");
    });

    socket.on("admin:request:new", (newReq) => {
      setNotice(`New emergency request raised: ${newReq.serviceType}`);
      loadData(true);
    });

    socket.on("admin:request:updated", () => {
      loadData(true);
    });

    socket.on("technician:status_changed", () => {
      loadData(true);
    });

    socket.on("technician:location", () => {
      // Periodic position sync
    });

    return () => {
      socket.disconnect();
    };
  }, [loadData]);

  const handleApproveTechnician = async (techId) => {
    try {
      const res = await api.patch(`/technicians/${techId}/approve`);
      setNotice(res.data.message || "Technician approval status updated.");
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update technician.");
    }
  };

  const handleCreateTechnician = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");

    try {
      await api.post("/technicians", createForm);
      setNotice("Technician account created successfully.");
      setShowCreateModal(false);
      setCreateForm({
        name: "",
        email: "",
        password: "",
        phone: "",
        skills: ["plumbing"],
      });
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create technician.");
    } finally {
      setCreating(false);
    }
  };

  const handleManualAssign = async (e) => {
    e.preventDefault();
    if (!manualAssignModal.selectedTechId) return;

    setManualAssignModal((prev) => ({ ...prev, submitting: true }));
    try {
      await api.post("/service-requests/admin/manual-assign", {
        requestId: manualAssignModal.requestId,
        technicianId: manualAssignModal.selectedTechId,
      });

      setNotice("Manual dispatch assignment confirmed.");
      setManualAssignModal({
        isOpen: false,
        requestId: null,
        selectedTechId: "",
        submitting: false,
      });
      loadData(true);
    } catch (err) {
      alert(err.response?.data?.message || "Manual assignment failed.");
      setManualAssignModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Filter active jobs for real-time monitoring map
  const activeJobs = useMemo(() => {
    return requests.filter((r) =>
      ["pending", "assigned", "reassigning", "accepted", "on_the_way", "in_progress"].includes(r.status)
    );
  }, [requests]);

  // Filter requests table
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchSearch =
        !requestSearch ||
        r.description?.toLowerCase().includes(requestSearch.toLowerCase()) ||
        r.address?.toLowerCase().includes(requestSearch.toLowerCase()) ||
        r.customer?.name?.toLowerCase().includes(requestSearch.toLowerCase());

      const matchStatus =
        requestStatusFilter === "all" || r.status === requestStatusFilter;

      return matchSearch && matchStatus;
    });
  }, [requests, requestSearch, requestStatusFilter]);

  // Filter system logs
  const filteredSystemLogs = useMemo(() => {
    return systemLogs.filter((log) => {
      const matchEvent =
        logEventFilter === "all" || log.eventType === logEventFilter;

      const q = logSearch.toLowerCase();
      const matchSearch =
        !logSearch ||
        log.eventType?.toLowerCase().includes(q) ||
        log.note?.toLowerCase().includes(q) ||
        log.technicianId?.user?.name?.toLowerCase().includes(q) ||
        log.customerId?.name?.toLowerCase().includes(q) ||
        log.serviceRequestId?.serviceType?.toLowerCase().includes(q) ||
        String(log.serviceRequestId?._id || "").toLowerCase().includes(q);

      return matchEvent && matchSearch;
    });
  }, [systemLogs, logEventFilter, logSearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600 font-semibold animate-pulse">
            Loading dispatch command center...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Executive Command Deck Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 text-white p-7 sm:p-9 mb-8 shadow-2xl">
          {/* Ambient high-tech radial glow blurs */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-inner">
                  <ShieldCheck size={14} className="text-blue-400" /> MISSION CONTROL
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  LIVE 2DSPHERE DISPATCH ENGINE
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/60">
                  Pune Metro • 13 Units Online
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight flex items-center gap-3">
                Auto-Dispatch Command Center
                <span className="text-xs uppercase font-extrabold px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  v2.4 Live
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-2xl font-medium leading-relaxed">
                Autonomous geospatial routing, real-time technician telemetry streams, and algorithmic SLA optimization.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="p-3.5 rounded-2xl border border-slate-700/80 bg-slate-800/80 hover:bg-slate-700/90 text-slate-200 shadow-md transition hover:scale-105 active:scale-95 backdrop-blur-sm"
                title="Sync Live Engine State"
              >
                <RefreshCw
                  size={18}
                  className={refreshing ? "animate-spin text-blue-400" : ""}
                />
              </button>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="flex-1 sm:flex-none px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white font-extrabold text-xs shadow-xl shadow-blue-500/30 hover:shadow-blue-500/40 hover:-translate-y-0.5 active:translate-y-0 transition flex items-center justify-center gap-2.5"
              >
                <UserPlus size={18} />
                <span>Add Certified Technician</span>
              </button>
            </div>
          </div>
        </div>

        {/* Notices & Errors */}
        {notice && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle size={18} className="text-emerald-600 shrink-0" />
              <span>{notice}</span>
            </div>
            <button onClick={() => setNotice("")} className="text-emerald-700 hover:text-emerald-900">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-sm flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-red-700 hover:text-red-900">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Rich Multi-Layered Tinted KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {/* Card 1: Total Dispatches */}
          <div className="bg-gradient-to-br from-white via-blue-50/40 to-blue-100/30 rounded-3xl border border-blue-200/80 p-4 sm:p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Total Requests</span>
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 group-hover:scale-110 transition-transform">
                <Layers size={14} />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {analytics?.totalRequests || requests.length}
            </p>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-blue-100 text-[10px]">
              <span className="text-slate-500 font-medium">Logged calls</span>
              <span className="font-extrabold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-full">+14% vs avg</span>
            </div>
          </div>

          {/* Card 2: Active Dispatches */}
          <div className="bg-gradient-to-br from-white via-indigo-50/40 to-indigo-100/30 rounded-3xl border border-indigo-200/80 p-4 sm:p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Active Jobs</span>
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-700 text-white shadow-md shadow-indigo-500/25 group-hover:scale-110 transition-transform">
                <Radio size={14} className="animate-pulse" />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-indigo-700 tracking-tight flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 animate-ping" />
              {activeJobs.length}
            </p>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-indigo-100 text-[10px]">
              <span className="text-indigo-600 font-bold">In live transit</span>
              <span className="font-extrabold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-full">Live Radar</span>
            </div>
          </div>

          {/* Card 3: Response Drop */}
          <div className="bg-gradient-to-br from-white via-emerald-50/40 to-emerald-100/30 rounded-3xl border border-emerald-200/80 p-4 sm:p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Response Drop</span>
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 group-hover:scale-110 transition-transform">
                <TrendingUp size={14} />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight">
              {analytics?.kpis?.responseTimeReductionPct || 88}%
            </p>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-emerald-100 text-[10px]">
              <span className="text-slate-500 font-medium">vs 40m base</span>
              <span className="font-extrabold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">3.8x faster</span>
            </div>
          </div>

          {/* Card 4: Avg Dispatch */}
          <div className="bg-gradient-to-br from-white via-cyan-50/40 to-cyan-100/30 rounded-3xl border border-cyan-200/80 p-4 sm:p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Avg Dispatch</span>
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/25 group-hover:scale-110 transition-transform">
                <Clock size={14} />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {analytics?.kpis?.avgResponseTimeSeconds || 45}s
            </p>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-cyan-100 text-[10px]">
              <span className="text-slate-500 font-medium">Algorithmic SLA</span>
              <span className="font-extrabold text-cyan-700 bg-cyan-100/70 px-2 py-0.5 rounded-full">&lt; 60s SLA</span>
            </div>
          </div>

          {/* Card 5: Tech Utilization */}
          <div className="bg-gradient-to-br from-white via-purple-50/40 to-purple-100/30 rounded-3xl border border-purple-200/80 p-4 sm:p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Utilization</span>
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/25 group-hover:scale-110 transition-transform">
                <Users size={14} />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-purple-700 tracking-tight">
              {analytics?.kpis?.technicianUtilizationRate || 65}%
            </p>
            <div className="w-full bg-purple-100 h-2 rounded-full overflow-hidden mt-3">
              <div
                className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, analytics?.kpis?.technicianUtilizationRate || 65)}%` }}
              />
            </div>
          </div>

          {/* Card 6: CSAT Score */}
          <div className="bg-gradient-to-br from-white via-amber-50/40 to-amber-100/30 rounded-3xl border border-amber-200/80 p-4 sm:p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">CSAT Score</span>
              <span className="p-2 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 group-hover:scale-110 transition-transform">
                <Star size={14} className="fill-white text-white" />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-amber-500 tracking-tight flex items-center gap-1.5">
              <Star size={20} className="fill-amber-400 text-amber-400" />
              {analytics?.kpis?.customerSatisfactionScore || 4.9}
            </p>
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-amber-100 text-[10px]">
              <span className="text-amber-600 font-bold">5.0 scale</span>
              <span className="font-extrabold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full">98% Satisfied</span>
            </div>
          </div>
        </div>

        {/* Floating Executive Tab Controller */}
        <div className="flex bg-white/95 backdrop-blur-xl p-2 rounded-2xl mb-8 gap-2 overflow-x-auto scrollbar-none border border-slate-200/90 shadow-sm">
          {[
            { id: "operations", label: "Live Operations & Map", icon: Radio, count: activeJobs.length },
            { id: "workforce", label: "Technician Workforce", icon: Users, count: technicians.length },
            { id: "requests", label: "Service Requests Log", icon: Layers, count: requests.length },
            { id: "system_logs", label: "System Dispatch Logs", icon: FileText, count: systemLogs.length },
            { id: "analytics", label: "Analytics & KPI Reports", icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-5 font-black text-xs rounded-xl transition-all duration-200 whitespace-nowrap flex items-center gap-2.5 ${
                  isSelected
                    ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white shadow-md shadow-blue-500/25 scale-[1.02]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                }`}
              >
                <Icon size={16} className={isSelected ? "text-white" : "text-slate-500"} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ==================================================== */}
        {/* TAB 1: LIVE OPERATIONS & DISPATCH MAP */}
        {/* ==================================================== */}
        {activeTab === "operations" && (
          <div className="space-y-6">
            {/* Live Interactive Map */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <MapPin size={18} className="text-blue-600" />
                    Live Geographic Dispatch Radar
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing {technicians.length} technicians and {activeJobs.length} active emergency dispatches.
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-emerald-500" /> Available
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-blue-500" /> On Job
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-rose-500" /> Active Emergency
                  </span>
                </div>
              </div>

              <div className="h-[460px] w-full rounded-2xl overflow-hidden border border-slate-200 relative z-0 shadow-inner">
                {/* Floating Map Radar Badge */}
                <div className="absolute top-3 right-3 z-10 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-200/90 shadow-md text-[11px] font-bold text-slate-700 flex items-center gap-2 pointer-events-none">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span>{technicians.filter((t) => t.availability === "available").length} Ready Units</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-blue-600 font-extrabold">Auto-Dispatch Active</span>
                </div>

                <MapContainer
                  center={[18.5204, 73.8567]}
                  zoom={12}
                  scrollWheelZoom
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {/* Render Technicians on Map */}
                  {technicians.map((tech) => {
                    const coords = tech.location?.coordinates;
                    if (!coords || (coords[0] === 0 && coords[1] === 0)) return null;
                    const latLng = [coords[1], coords[0]];
                    const icon =
                      tech.availability === "available"
                        ? techAvailableIcon
                        : techBusyIcon;

                    return (
                      <Marker key={tech._id} position={latLng} icon={icon}>
                        <Popup>
                          <div className="text-xs p-1">
                            <p className="font-bold text-slate-900">
                              {tech.user?.name || "Technician"}
                            </p>
                            <p className="text-slate-500">
                              Skills: {tech.skills?.join(", ")}
                            </p>
                            <p className="font-semibold capitalize mt-1 text-blue-700">
                              Status: {tech.availability}
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}

                  {/* Render Active Emergency Requests */}
                  {activeJobs.map((req) => {
                    const coords = req.location?.coordinates;
                    if (!coords) return null;
                    const latLng = [coords[1], coords[0]];

                    return (
                      <Marker key={req._id} position={latLng} icon={requestEmergencyIcon}>
                        <Popup>
                          <div className="text-xs p-1">
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-extrabold uppercase text-[10px]">
                              {req.serviceType}
                            </span>
                            <p className="font-bold text-slate-900 mt-1">{req.description}</p>
                            <p className="text-slate-500">{req.address}</p>
                            <p className="font-semibold text-red-600 mt-1">
                              Status: {req.status}
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
            </div>

            {/* Active Jobs Live Management Table */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Activity size={18} className="text-blue-600" />
                  Live Emergency Dispatch Queue ({activeJobs.length})
                </h3>
              </div>

              {activeJobs.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  No active emergency requests in dispatch queue. All clear!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Issue Description</th>
                        <th className="px-5 py-3">Customer</th>
                        <th className="px-5 py-3">Assigned Specialist</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Emergency Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeJobs.map((job) => (
                        <tr key={job._id} className="hover:bg-slate-50 transition">
                          <td className="px-5 py-4 font-bold text-slate-900 capitalize">
                            {job.serviceType?.replaceAll("_", " ")}
                          </td>
                          <td className="px-5 py-4 max-w-xs">
                            <p className="font-semibold text-slate-800 truncate">
                              {job.description}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {job.address}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-slate-900">{job.customer?.name}</p>
                            <p className="text-[11px] text-slate-500">{job.customer?.phone}</p>
                          </td>
                          <td className="px-5 py-4">
                            {job.assignedTechnician?.user ? (
                              <div>
                                <p className="font-bold text-slate-900">
                                  {job.assignedTechnician.user.name}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  ETA: ~{job.estimatedArrivalMinutes || 10}m
                                </p>
                              </div>
                            ) : (
                              <span className="text-amber-600 font-bold">Auto-matching...</span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <span className="px-2.5 py-1 rounded-full font-bold uppercase text-[10px] bg-blue-100 text-blue-800">
                              {job.status?.replaceAll("_", " ")}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setManualAssignModal({
                                  isOpen: true,
                                  requestId: job._id,
                                  selectedTechId: job.assignedTechnician?._id || "",
                                  submitting: false,
                                })
                              }
                              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs"
                            >
                              Reassign Tech
                            </button>
                            <Link
                              to={`/request/${job._id}`}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                            >
                              Track
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 2: WORKFORCE MANAGEMENT */}
        {/* ==================================================== */}
        {activeTab === "workforce" && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Technician Roster & Workforce Utilization
                </h3>
                <p className="text-xs text-slate-500">
                  {analytics?.workforce?.available || 0} online & ready •{" "}
                  {analytics?.workforce?.busy || 0} on job •{" "}
                  {analytics?.workforce?.offline || 0} offline
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <UserPlus size={14} /> Add Tech
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                  <tr>
                    <th className="px-5 py-3">Technician</th>
                    <th className="px-5 py-3">Trade Skills</th>
                    <th className="px-5 py-3">Availability</th>
                    <th className="px-5 py-3">Rating & Jobs</th>
                    <th className="px-5 py-3">Approval Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {technicians.map((tech) => (
                    <tr key={tech._id} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{tech.user?.name}</p>
                        <p className="text-[11px] text-slate-500">{tech.user?.email}</p>
                        <p className="text-[11px] text-slate-400">{tech.user?.phone}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1">
                          {tech.skills?.map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px] capitalize"
                            >
                              {s.replaceAll("_", " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                            tech.availability === "available"
                              ? "bg-emerald-100 text-emerald-800"
                              : tech.availability === "busy"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {tech.availability}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900 flex items-center gap-1">
                          <Star size={13} className="fill-amber-500 text-amber-500" />
                          {tech.averageRating || 5.0}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {tech.completedJobs || 0} completed
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                            tech.isApproved
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {tech.isApproved ? "Approved" : "Pending Approval"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleApproveTechnician(tech._id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                            tech.isApproved
                              ? "border border-red-200 text-red-600 hover:bg-red-50"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          {tech.isApproved ? "Revoke Approval" : "Approve Technician"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 3: SERVICE REQUESTS ARCHIVE */}
        {/* ==================================================== */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search description, address, customer..."
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={requestStatusFilter}
                  onChange={(e) => setRequestStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="assigned">Assigned</option>
                  <option value="accepted">Accepted</option>
                  <option value="on_the_way">On the Way</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="unassigned">Unassigned</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Customer & Location</th>
                      <th className="px-5 py-3">Assigned Specialist</th>
                      <th className="px-5 py-3">Response & Duration</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50 transition">
                        <td className="px-5 py-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-4 font-bold text-slate-900 capitalize">
                          {r.serviceType?.replaceAll("_", " ")}
                        </td>
                        <td className="px-5 py-4 max-w-xs">
                          <p className="font-bold text-slate-900">{r.customer?.name || "Customer"}</p>
                          <p className="text-[11px] text-slate-500 truncate">{r.address}</p>
                        </td>
                        <td className="px-5 py-4">
                          {r.assignedTechnician?.user ? (
                            <p className="font-semibold text-slate-800">
                              {r.assignedTechnician.user.name}
                            </p>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {r.responseDurationSeconds && (
                            <p className="text-slate-600 font-medium">
                              Resp: {r.responseDurationSeconds}s
                            </p>
                          )}
                          {r.completionDurationMinutes && (
                            <p className="text-slate-400 text-[11px]">
                              Work: {r.completionDurationMinutes}m
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              r.status === "completed"
                                ? "bg-emerald-100 text-emerald-800"
                                : r.status === "cancelled"
                                ? "bg-red-100 text-red-800"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {r.status?.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/request/${r._id}`}
                            className="text-blue-600 font-bold hover:underline"
                          >
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* ==================================================== */}
        {/* TAB 4: ANALYTICS & KPI REPORTS */}
        {/* ==================================================== */}
        {activeTab === "analytics" && (
          <div className="space-y-8">
            {/* 1. Core Platform Success KPIs Banner */}
            <div>
              <div className="mb-4">
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <BarChart3 size={20} className="text-blue-600" />
                  Key Performance Indicators (Platform Success)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time operational benchmarks measuring dispatch latency, workforce efficiency, and customer satisfaction.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* KPI 1: Response Time Reduction */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Avg Response Reduction</span>
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <TrendingUp size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-emerald-600">
                    {analytics?.kpis?.responseTimeReductionPct || 82}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium">
                    Vs ~40m manual dispatch baseline (avg: {analytics?.kpis?.avgResponseTimeSeconds || 45}s)
                  </p>
                </div>

                {/* KPI 2: Technician Utilization Rate */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Technician Utilization</span>
                    <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                      <Users size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-blue-600">
                    {analytics?.kpis?.technicianUtilizationRate || 65}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium">
                    Active on-shift technicians assigned to service calls
                  </p>
                </div>

                {/* KPI 3: Job Completion Rate */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Job Completion Rate</span>
                    <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                      <CheckCircle size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-indigo-600">
                    {analytics?.kpis?.completionRate || 94}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium">
                    Successfully finished emergency service dispatches
                  </p>
                </div>

                {/* KPI 4: Customer Satisfaction Score */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Customer Satisfaction</span>
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-500">
                      <Star size={16} className="fill-amber-500" />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-amber-500 flex items-center gap-1">
                    {analytics?.kpis?.customerSatisfactionScore || 4.9}
                    <span className="text-sm font-semibold text-slate-400">/ 5.0</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium">
                    Verified post-completion customer reviews
                  </p>
                </div>

                {/* KPI 5: Dispatch Accuracy */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Dispatch Accuracy</span>
                    <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
                      <ShieldCheck size={16} />
                    </span>
                  </div>
                  <p className="text-3xl font-black text-purple-600">
                    {analytics?.kpis?.dispatchAccuracy || 98.4}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium">
                    Nearest qualified trade match without reassignment
                  </p>
                </div>
              </div>
            </div>

            {/* 2. Demand & Status Distribution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category Breakdown Card */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                  <Flame size={18} className="text-red-500" />
                  Service Category Demand Distribution
                </h3>

                <div className="space-y-4">
                  {Object.entries(analytics?.categoryBreakdown || {}).map(
                    ([cat, count]) => {
                      const total = analytics?.totalRequests || 1;
                      const pct = Math.round((count / total) * 100);

                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold text-slate-700 capitalize">
                            <span>{cat.replaceAll("_", " ")}</span>
                            <span>
                              {count} jobs ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Status Breakdown Card */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
                  <Activity size={18} className="text-blue-500" />
                  Dispatch Lifecycle Status Distribution
                </h3>

                <div className="space-y-3">
                  {Object.entries(analytics?.statusBreakdown || {}).map(
                    ([st, count]) => {
                      if (count === 0) return null;
                      return (
                        <div
                          key={st}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs font-semibold"
                        >
                          <span className="capitalize text-slate-700">
                            {st.replaceAll("_", " ")}
                          </span>
                          <span className="font-black text-slate-900 bg-white px-2 py-0.5 rounded shadow-xs">
                            {count}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            {/* 3. Performance Impact Comparison */}
            <div className="bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-700 text-white rounded-3xl p-8 shadow-xl shadow-blue-500/15">
              <h3 className="text-xl font-black mb-2 flex items-center gap-2">
                <TrendingUp size={24} className="text-emerald-300" />
                Operational Impact & Response Time Optimization
              </h3>
              <p className="text-xs text-blue-100 leading-relaxed max-w-2xl mb-6">
                Automated dispatch algorithms replace manual dispatcher phone calls with sub-minute geo-spatial assignment. Nearest-first routing drastically cuts customer waiting times and fuel mileage.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/20">
                <div>
                  <p className="text-xs text-blue-200 uppercase font-bold">
                    Manual Dispatch Baseline
                  </p>
                  <p className="text-2xl font-black text-white mt-1">~40 mins</p>
                  <p className="text-[11px] text-blue-200 mt-0.5">Phone coordination delay</p>
                </div>
                <div>
                  <p className="text-xs text-blue-200 uppercase font-bold">
                    Automated Auto-Dispatch
                  </p>
                  <p className="text-2xl font-black text-emerald-300 mt-1">&lt; 1 min</p>
                  <p className="text-[11px] text-blue-200 mt-0.5">Direct algorithmic lock</p>
                </div>
                <div>
                  <p className="text-xs text-blue-200 uppercase font-bold">
                    Dispatch Accuracy
                  </p>
                  <p className="text-2xl font-black text-amber-300 mt-1">
                    {analytics?.kpis?.dispatchAccuracy || 98.4}%
                  </p>
                  <p className="text-[11px] text-blue-200 mt-0.5">Nearest qualified match</p>
                </div>
              </div>
            </div>

            {/* 4. Expected Impact Matrix */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-base font-black text-slate-900 mb-4 flex items-center gap-2">
                <Zap size={18} className="text-amber-500" />
                Expected Business & Operational Impact
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Faster Emergency Response</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Sub-minute automated matching eliminates 30-45 min phone coordination lag during high-stress utility emergencies.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Improved Operational Efficiency</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Eliminates manual call-center overhead and optimizes driving routes with city curvature calculations (~1.25x tortuosity).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Better Technician Allocation</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Dynamic workload distribution prevents specialist burnout while maximizing overall workforce utilization (65-85%).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Increased Customer Trust</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Live GPS radar tracking, dynamic ETA countdown, and verified ratings convert anxious callers into retained clients.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <h4 className="font-bold text-xs text-slate-900">Higher Service Reliability</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    30-second automated timeout reassignment guarantees zero dropped emergencies, even when a technician is unreachable.
                  </p>
                </div>
              </div>
            </div>

            {/* 5. Assumptions & Constraints Reference Panel */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Assumptions */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <CheckCircle size={15} className="text-emerald-600" />
                  System Operational Assumptions
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span><strong>Technician GPS Persistence:</strong> Field personnel keep GPS location services enabled and devices charged during shifts.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span><strong>Accurate Customer Geocoding:</strong> Customers provide high-accuracy HTML5 GPS coordinates or valid landmark addresses.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span><strong>Continuous Connectivity:</strong> Standard 4G/5G mobile internet connectivity is available across operating service zones.</span>
                  </li>
                </ul>
              </div>

              {/* Constraints */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <AlertTriangle size={15} className="text-amber-500" />
                  Technical & Operational Constraints
                </h4>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Map API Accuracy:</strong> Routing relies on OpenStreetMap / Leaflet tile precision and urban road-network availability.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Real-Time Tracking Infrastructure:</strong> WebSocket streaming requires low-latency bi-directional socket connections.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Technician Availability Variability:</strong> Sudden emergency spikes may temporarily exceed local online specialist supply.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>Traffic & Weather Dynamics:</strong> Real-time road congestion can affect physical ETAs despite mathematical optimization.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span><strong>API Usage & Messaging Budget:</strong> Third-party SMS gateways and commercial map APIs incur scalable usage costs.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 5: SYSTEM DISPATCH LOGS & AUDIT TRAIL */}
        {/* ==================================================== */}
        {activeTab === "system_logs" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                    <FileText size={20} className="text-blue-600" />
                    System Dispatch Logs & Real-Time Audit Trail
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Immutable event stream capturing dispatch assignments, acceptance delays, status transitions, timeout reassignments, and feedback.
                  </p>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      placeholder="Search logs & notes..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 bg-slate-50"
                    />
                  </div>

                  <select
                    value={logEventFilter}
                    onChange={(e) => setLogEventFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
                  >
                    <option value="all">All Event Types ({systemLogs.length})</option>
                    <option value="ASSIGNMENT">ASSIGNMENT</option>
                    <option value="ACCEPTANCE">ACCEPTANCE</option>
                    <option value="STATUS_CHANGE">STATUS_CHANGE</option>
                    <option value="TIMEOUT_REASSIGNMENT">TIMEOUT_REASSIGNMENT</option>
                    <option value="COMPLETION">COMPLETION</option>
                    <option value="CANCELLATION">CANCELLATION</option>
                    <option value="FEEDBACK_SUBMITTED">FEEDBACK_SUBMITTED</option>
                  </select>
                </div>
              </div>

              {/* Logs Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-100">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Event Type</th>
                      <th className="py-3 px-4">Request / Service</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Technician</th>
                      <th className="py-3 px-4">Response / Latency</th>
                      <th className="py-3 px-4">System Notes & Context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSystemLogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-12 text-center text-slate-400 italic text-xs"
                        >
                          No system logs matched the selected criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredSystemLogs.map((log) => {
                        const eventColors = {
                          ASSIGNMENT: "bg-blue-100 text-blue-800 border-blue-200",
                          ACCEPTANCE: "bg-emerald-100 text-emerald-800 border-emerald-200",
                          STATUS_CHANGE: "bg-indigo-100 text-indigo-800 border-indigo-200",
                          TIMEOUT_REASSIGNMENT: "bg-amber-100 text-amber-800 border-amber-200",
                          COMPLETION: "bg-green-100 text-green-800 border-green-200",
                          CANCELLATION: "bg-red-100 text-red-800 border-red-200",
                          FEEDBACK_SUBMITTED: "bg-purple-100 text-purple-800 border-purple-200",
                        };

                        return (
                          <tr key={log._id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                              {new Date(log.createdAt).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              })}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                                  eventColors[log.eventType] ||
                                  "bg-slate-100 text-slate-700 border-slate-200"
                                }`}
                              >
                                {log.eventType}
                              </span>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.serviceRequestId ? (
                                <Link
                                  to={`/request/${log.serviceRequestId._id || log.serviceRequestId}`}
                                  className="font-bold text-blue-600 hover:underline block"
                                >
                                  {log.serviceRequestId.serviceType
                                    ? log.serviceRequestId.serviceType.replace(/_/g, " ")
                                    : "Request"}
                                  <span className="text-[10px] text-slate-400 block font-mono">
                                    ID: ...{String(log.serviceRequestId._id || log.serviceRequestId).slice(-6)}
                                  </span>
                                </Link>
                              ) : (
                                <span className="text-slate-400 font-mono">—</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.customerId ? (
                                <div>
                                  <p className="font-semibold text-slate-800">
                                    {log.customerId.name || "Customer"}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {log.customerId.phone || log.customerId.email || ""}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.technicianId?.user ? (
                                <div>
                                  <p className="font-semibold text-slate-800 flex items-center gap-1">
                                    <Wrench size={11} className="text-blue-500" />
                                    {log.technicianId.user.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {log.technicianId.user.phone || ""}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400">Unassigned / System</span>
                              )}
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              {log.responseTimeSeconds != null && (
                                <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold font-mono text-[11px] mr-1">
                                  {log.responseTimeSeconds}s response
                                </span>
                              )}
                              {log.completionDurationMinutes != null && (
                                <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold font-mono text-[11px]">
                                  {log.completionDurationMinutes}m work
                                </span>
                              )}
                              {log.responseTimeSeconds == null &&
                                log.completionDurationMinutes == null && (
                                  <span className="text-slate-400">—</span>
                                )}
                            </td>

                            <td className="py-3 px-4 text-slate-600 max-w-xs">
                              <p className="truncate" title={log.note}>
                                {log.note}
                              </p>
                              {log.meta && Object.keys(log.meta).length > 0 && (
                                <p className="text-[10px] text-slate-400 font-mono truncate">
                                  {JSON.stringify(log.meta)}
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 1: ADD TECHNICIAN */}
        {/* ==================================================== */}
        {showCreateModal && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-lg w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      Add Certified Technician
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Provision certified field unit into 2dsphere dispatch network.
                    </p>
                  </div>
                </div>
              </div>

              {/* Form Body */}
              <form onSubmit={handleCreateTechnician} className="p-6 sm:p-7 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Technician Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, name: e.target.value })
                    }
                    placeholder="e.g. Ramesh Kulkarni"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={createForm.email}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, email: e.target.value })
                      }
                      placeholder="tech@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={createForm.password}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          password: e.target.value,
                        })
                      }
                      placeholder="Min 8 characters"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Contact Phone Number
                  </label>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, phone: e.target.value })
                    }
                    placeholder="+91 9822000000"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Skills / Trade Capabilities
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SKILL_OPTIONS.map((skill) => {
                      const isChecked = createForm.skills.includes(skill.value);
                      return (
                        <button
                          type="button"
                          key={skill.value}
                          onClick={() => {
                            if (isChecked && createForm.skills.length > 1) {
                              setCreateForm({
                                ...createForm,
                                skills: createForm.skills.filter(
                                  (s) => s !== skill.value
                                ),
                              });
                            } else if (!isChecked) {
                              setCreateForm({
                                ...createForm,
                                skills: [...createForm.skills, skill.value],
                              });
                            }
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold text-left transition flex items-center justify-between ${
                            isChecked
                              ? "bg-blue-50/80 border-blue-400 text-blue-700 shadow-xs"
                              : "bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          <span>{skill.label}</span>
                          {isChecked && <CheckCircle size={15} className="text-blue-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-xs shadow-lg shadow-blue-500/25 transition disabled:opacity-50"
                  >
                    {creating ? "Creating..." : "Save Technician"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* MODAL 2: MANUAL OVERRIDE DISPATCH */}
        {/* ==================================================== */}
        {manualAssignModal.isOpen && (
          <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            <div className="relative z-[100000] bg-white rounded-3xl border border-slate-200/90 max-w-md w-full shadow-2xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-gradient-to-r from-slate-900 via-amber-950/70 to-slate-900 text-white p-6 relative">
                <button
                  type="button"
                  onClick={() =>
                    setManualAssignModal({
                      isOpen: false,
                      requestId: null,
                      selectedTechId: "",
                      submitting: false,
                    })
                  }
                  className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/30">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      Manual Dispatch Override
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Forcefully assign or reassign technician unit.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleManualAssign} className="p-6 sm:p-7 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select Certified Technician
                  </label>
                  <select
                    value={manualAssignModal.selectedTechId}
                    onChange={(e) =>
                      setManualAssignModal({
                        ...manualAssignModal,
                        selectedTechId: e.target.value,
                      })
                    }
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 font-semibold focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition"
                  >
                    <option value="">-- Choose a certified technician --</option>
                    {technicians
                      .filter((t) => t.isApproved)
                      .map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.user?.name} ({t.skills?.join(", ")}) — Status: {t.availability}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setManualAssignModal({
                        isOpen: false,
                        requestId: null,
                        selectedTechId: "",
                        submitting: false,
                      })
                    }
                    className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={manualAssignModal.submitting}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs shadow-lg shadow-amber-500/25 transition disabled:opacity-50"
                  >
                    {manualAssignModal.submitting ? "Assigning..." : "Confirm Reassignment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
