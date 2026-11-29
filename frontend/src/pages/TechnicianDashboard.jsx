import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  RefreshCw,
  UserRound,
  Wifi,
  WifiOff,
  Wrench,
  Phone,
  Flame,
  Zap,
  Wind,
  Tv,
  AlertTriangle,
  Play,
  Check,
  X,
  Navigation,
  Bell,
  Star,
  ShieldCheck,
  Radio,
  ExternalLink,
  Sparkles,
  Inbox,
  EyeOff,
  Trash2,
  RotateCcw,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import TechnicianLocationSharing from "../components/TechnicianLocationSharing";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

export default function TechnicianDashboard() {
  const navigate = useNavigate();

  const [technician, setTechnician] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [ignoredIds, setIgnoredIds] = useState(() => {
    try {
      const saved = localStorage.getItem("technician_ignored_jobs");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(true);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [actionJobId, setActionJobId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [incomingAlert, setIncomingAlert] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState({});
  const [activeTab, setActiveTab] = useState("all"); // "all" | "active" | "pending" | "completed"

  const loadDashboard = useCallback(async () => {
    setError("");

    try {
      const [profileRes, jobsRes, pendingRes] = await Promise.all([
        api.get("/technicians/me"),
        api.get("/technicians/jobs"),
        api.get("/technicians/pending-requests").catch(() => ({ data: { data: [] } })),
      ]);

      const techData = profileRes.data.technician || profileRes.data.data;
      setTechnician(techData || null);

      const jobList = jobsRes.data.data || jobsRes.data.jobs || [];
      setJobs(Array.isArray(jobList) ? jobList : []);

      const pendingList = pendingRes.data.data || [];
      setPendingRequests(Array.isArray(pendingList) ? pendingList : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not load technician dashboard. Check your technician account."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Connect to Socket.IO for real-time dispatch alerts
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      console.log("[Technician Console] Connected to real-time dispatch room.");
    });

    socket.on("job:assigned", (newJob) => {
      console.log("[Technician Console] Incoming emergency job dispatched!", newJob);
      setIncomingAlert(newJob);
      loadDashboard();
    });

    socket.on("job:new_pool_request", (newReq) => {
      console.log("[Technician Console] New pool request in your role:", newReq);
      setNotice(`New ${newReq.serviceType?.replaceAll("_", " ")} emergency request booked nearby.`);
      loadDashboard();
    });

    socket.on("request:new_pending", () => {
      loadDashboard();
    });

    socket.on("request:pool:updated", () => {
      loadDashboard();
    });

    socket.on("job:timeout", () => {
      setIncomingAlert(null);
      loadDashboard();
    });

    socket.on("job:cancelled", () => {
      setIncomingAlert(null);
      setNotice("The assigned emergency job was cancelled by the customer.");
      loadDashboard();
    });

    socket.on("request:claimed", () => {
      loadDashboard();
    });

    socket.on("request:updated", () => {
      loadDashboard();
    });

    return () => {
      socket.disconnect();
    };
  }, [loadDashboard]);

  // Countdown timer for 45s timeout on assigned jobs and incoming alerts
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const updatedSeconds = {};

      jobs.forEach((job) => {
        if (job.status === "assigned" && (job.acceptanceDeadline || job.assignmentTimeout)) {
          const deadline = new Date(job.acceptanceDeadline || job.assignmentTimeout).getTime();
          const diff = Math.max(0, Math.ceil((deadline - now) / 1000));
          updatedSeconds[job._id] = diff;
        }
      });

      if (incomingAlert && (incomingAlert.acceptanceDeadline || incomingAlert.assignmentTimeout)) {
        const deadline = new Date(incomingAlert.acceptanceDeadline || incomingAlert.assignmentTimeout).getTime();
        const diff = Math.max(0, Math.ceil((deadline - now) / 1000));
        updatedSeconds[incomingAlert._id] = diff;
      }

      setSecondsRemaining(updatedSeconds);
    }, 1000);

    return () => clearInterval(timer);
  }, [jobs, incomingAlert]);

  const updateAvailability = async () => {
    if (!technician) return;
    setUpdatingAvailability(true);
    setError("");
    setNotice("");

    const targetAvailability =
      technician.availability === "offline" ? "available" : "offline";

    try {
      const res = await api.patch("/technicians/availability", {
        availability: targetAvailability,
      });

      const updated = res.data.technician || res.data.data;
      setTechnician(updated);
      setNotice(
        targetAvailability === "available"
          ? "You are now ONLINE and ready to receive emergency dispatches."
          : "You are now OFFLINE. New emergency dispatches will not be routed to you."
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update availability status."
      );
    } finally {
      setUpdatingAvailability(false);
    }
  };

  const handleJobAction = async (jobId, action) => {
    setActionJobId(jobId);
    setError("");
    setNotice("");

    try {
      let endpoint = `/technicians/jobs/${jobId}/accept`;
      if (action === "decline") endpoint = `/technicians/jobs/${jobId}/decline`;
      if (action === "start-trip") endpoint = `/technicians/jobs/${jobId}/start-trip`;
      if (action === "start") endpoint = `/technicians/jobs/${jobId}/start`;
      if (action === "complete") endpoint = `/technicians/jobs/${jobId}/complete`;

      const res = await api.patch(endpoint);
      setNotice(res.data.message || "Job status updated successfully.");
      setIncomingAlert(null);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update job status.");
    } finally {
      setActionJobId("");
    }
  };

  const handleClaimPending = async (jobId) => {
    setActionJobId(jobId);
    setError("");
    setNotice("");

    try {
      const res = await api.patch(`/technicians/jobs/${jobId}/claim`);
      setNotice(res.data.message || "Request accepted! You are now assigned to this call.");
      setIgnoredIds((prev) => {
        const next = prev.filter((id) => id !== jobId);
        try {
          localStorage.setItem("technician_ignored_jobs", JSON.stringify(next));
        } catch {}
        return next;
      });
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to claim request.");
    } finally {
      setActionJobId("");
    }
  };

  const handleDismissPending = async (jobId) => {
    // Instantly remove from UI and local storage
    setIgnoredIds((prev) => {
      const next = [...new Set([...prev, jobId])];
      try {
        localStorage.setItem("technician_ignored_jobs", JSON.stringify(next));
      } catch {}
      return next;
    });
    setPendingRequests((prev) => prev.filter((r) => r._id !== jobId));
    setNotice("Request deleted from your pending list.");

    // Sync to backend technician profile
    try {
      await api.patch(`/technicians/jobs/${jobId}/ignore`);
    } catch (err) {
      console.warn("Could not sync dismiss to backend:", err.message);
    }
  };

  const handleIgnorePending = handleDismissPending;

  const handleRestoreDismissed = async () => {
    setIgnoredIds([]);
    try {
      localStorage.removeItem("technician_ignored_jobs");
    } catch {}

    try {
      await api.post("/technicians/jobs/restore-dismissed");
    } catch (err) {
      console.warn("Could not restore on backend:", err.message);
    }

    setNotice("Dismissed requests restored to pending list.");
    await loadDashboard();
  };

  const isOnline = technician?.availability === "available" || technician?.availability === "busy";

  const activeJobs = jobs.filter(
    (j) => !["completed", "cancelled"].includes(j.status)
  );

  const completedJobsList = jobs.filter((j) => j.status === "completed");

  const visiblePendingRequests = pendingRequests.filter(
    (req) =>
      !ignoredIds.includes(req._id) &&
      !jobs.some(
        (j) =>
          j._id === req._id &&
          ["accepted", "on_the_way", "in_progress", "completed"].includes(j.status)
      )
  );

  const alertRemaining = incomingAlert
    ? secondsRemaining[incomingAlert._id] !== undefined
      ? secondsRemaining[incomingAlert._id]
      : incomingAlert.acceptanceDeadline
      ? Math.max(0, Math.ceil((new Date(incomingAlert.acceptanceDeadline).getTime() - Date.now()) / 1000))
      : 45
    : 45;

  return (
    <div className="space-y-6">
        {/* Real-time Emergency Dispatch Alert Toast */}
        {incomingAlert && (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-950 border-2 border-indigo-400/50 text-white p-6 sm:p-7 shadow-2xl shadow-indigo-950/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 via-indigo-300 to-cyan-300" />
            <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center gap-4 relative z-10">
              <div className="h-14 w-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-lg">
                <Bell size={26} className="text-white" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 text-white border border-white/30 px-2.5 py-0.5 rounded-full">
                    Incoming Emergency Dispatched Nearby
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest bg-amber-400 text-amber-950 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                    <Clock size={11} /> {alertRemaining}s left
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white font-display">
                  {incomingAlert.serviceType?.toUpperCase()} Emergency — {incomingAlert.address}
                </h3>
                <p className="text-xs text-indigo-100 max-w-lg leading-relaxed font-medium">
                  {incomingAlert.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto relative z-10 shrink-0">
              <button
                type="button"
                onClick={() => handleJobAction(incomingAlert._id, "decline")}
                className="flex-1 sm:flex-none px-5 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-wider uppercase border border-white/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <X size={15} /> Decline
              </button>
              <button
                type="button"
                onClick={() => handleJobAction(incomingAlert._id, "accept")}
                className="flex-1 sm:flex-none px-8 py-4 rounded-2xl bg-white text-indigo-950 hover:bg-indigo-50 font-black text-xs tracking-wider uppercase shadow-xl hover:scale-105 active:scale-95 border border-white transition-all flex items-center justify-center gap-2"
              >
                <Check size={16} /> Accept Emergency Call Now
              </button>
            </div>
          </div>
        )}

        {/* Notices */}
        {notice && (
          <div className="p-4 bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xs">
            <CheckCircle size={18} className="text-blue-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xs">
            <AlertTriangle size={18} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

      {/* 1. Open Executive Header (Matching PDF Luxury Format) */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-slate-800 border border-slate-200 shadow-2xs">
              {isOnline ? "Duty Status: Online & Ready" : "Duty Status: Shift Offline"}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white text-slate-800 border border-slate-200 shadow-2xs">
              <Radio size={12} className="text-slate-900" />
              GPS Active · Ready for Nearby Requests
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight font-display">
            {technician?.user?.name ? `${technician.user.name.split(" ")[0]}’s Dashboard` : "Technician Dashboard"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-medium max-w-xl">
            View assigned service requests, customer addresses, and update job progress.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition shadow-2xs active:scale-95 cursor-pointer"
            title="Refresh Status"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-blue-600" : ""} />
          </button>
          <button
            type="button"
            onClick={updateAvailability}
            disabled={updatingAvailability}
            className={`px-5 py-2.5 rounded-xl font-semibold text-xs shadow-xs transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 cursor-pointer font-sans ${
              isOnline
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20"
                : "bg-slate-800 hover:bg-slate-900 text-white"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-emerald-300 animate-pulse" : "bg-slate-400"}`} />
            {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span>{isOnline ? "Duty: Online & Ready" : "Duty: Offline (Click to Start)"}</span>
          </button>
        </div>
      </div>

      {/* 2. Unified Metric Operations Ribbon (Clickable tiles to filter & view data) */}
      <div className="w-full rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-3.5 sm:p-4 font-sans">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {/* Tile 1: Active Dispatches */}
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "active" ? "all" : "active")}
            className={`flex items-center gap-3.5 p-2.5 sm:px-3 rounded-xl text-left transition-all duration-200 cursor-pointer ${
              activeTab === "active"
                ? "bg-blue-50/90 ring-2 ring-blue-500/40 shadow-xs"
                : "hover:bg-slate-50/80"
            }`}
            title="Click to view Active Dispatches"
          >
            <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs transition-colors ${
              activeTab === "active" ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600"
            }`}>
              <BriefcaseBusiness size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-2xl font-bold text-slate-900 font-sans leading-none">{activeJobs.length}</p>
                {activeTab === "active" && (
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100/90 px-1.5 py-0.5 rounded font-sans">Filtered</span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-700 font-sans mt-1">Active Dispatches</p>
              <p className="text-[10px] text-slate-400 font-medium truncate">Click to show ({activeJobs.length})</p>
            </div>
          </button>

          {/* Tile 2: Pending Calls */}
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "pending" ? "all" : "pending")}
            className={`flex items-center gap-3.5 p-2.5 sm:px-3 pt-3 sm:pt-2.5 rounded-xl text-left transition-all duration-200 cursor-pointer ${
              activeTab === "pending"
                ? "bg-amber-50/90 ring-2 ring-amber-500/40 shadow-xs"
                : "hover:bg-slate-50/80"
            }`}
            title="Click to view Pending Calls Pool"
          >
            <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs transition-colors ${
              activeTab === "pending" ? "bg-amber-500 text-white" : "bg-amber-50 text-amber-600"
            }`}>
              <Inbox size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-2xl font-bold text-amber-600 font-sans leading-none">{visiblePendingRequests.length}</p>
                {activeTab === "pending" && (
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 px-1.5 py-0.5 rounded font-sans">Filtered</span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-700 font-sans mt-1">Pending Calls</p>
              <p className="text-[10px] text-amber-700/80 font-medium truncate">Click to show ({visiblePendingRequests.length})</p>
            </div>
          </button>

          {/* Tile 3: Completed Services */}
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "completed" ? "all" : "completed")}
            className={`flex items-center gap-3.5 p-2.5 sm:px-3 pt-3 sm:pt-2.5 rounded-xl text-left transition-all duration-200 cursor-pointer ${
              activeTab === "completed"
                ? "bg-emerald-50/90 ring-2 ring-emerald-500/40 shadow-xs"
                : "hover:bg-slate-50/80"
            }`}
            title="Click to view Completed Field Services"
          >
            <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs transition-colors ${
              activeTab === "completed" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-600"
            }`}>
              <CheckCircle2 size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-2xl font-bold text-emerald-600 font-sans leading-none">
                  {technician?.completedJobs || completedJobsList.length}
                </p>
                {activeTab === "completed" && (
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/90 px-1.5 py-0.5 rounded font-sans">Filtered</span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-700 font-sans mt-1">Completed Services</p>
              <p className="text-[10px] text-emerald-700/80 font-medium truncate">Click to view history</p>
            </div>
          </button>

          {/* Tile 4: Verified CSAT Rating */}
          <div className="flex items-center gap-3.5 p-2.5 sm:px-3 pt-3 sm:pt-2.5 rounded-xl">
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 shadow-2xs">
              <Star size={20} className="fill-amber-400 text-amber-400" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold text-amber-500 font-sans leading-none">{technician?.averageRating || "5.0"}</p>
              <p className="text-xs font-semibold text-slate-700 font-sans mt-1">Verified CSAT</p>
              <p className="text-[10px] text-slate-400 font-medium">Customer rating</p>
            </div>
          </div>
        </div>
      </div>

        {/* Main Console Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Jobs & Assignments (Left 2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Segment Filter Pill Bar */}
            <div className="flex items-center justify-between pb-1 flex-wrap gap-2 font-sans">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/80 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab("all")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTab === "all"
                      ? "bg-white text-slate-900 font-bold shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All Data
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("active")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "active"
                      ? "bg-white text-blue-700 font-bold shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Active Dispatches</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800 font-bold">
                    {activeJobs.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("pending")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "pending"
                      ? "bg-white text-amber-700 font-bold shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Pending Calls</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 font-bold">
                    {visiblePendingRequests.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("completed")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "completed"
                      ? "bg-white text-emerald-700 font-bold shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Completed Archive</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                    {completedJobsList.length}
                  </span>
                </button>
              </div>

              {activeTab !== "all" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("all")}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold hover:underline flex items-center gap-1 cursor-pointer font-sans"
                >
                  <span>Reset to View All</span>
                </button>
              )}
            </div>

            {/* 1. Active Dispatches Ledger */}
            {(activeTab === "all" || activeTab === "active") && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden font-sans">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <BriefcaseBusiness size={16} />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2 font-sans">
                        <span>Active Dispatches</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800">
                          {activeJobs.length} Live
                        </span>
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={loadDashboard}
                    className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1 font-sans cursor-pointer p-1.5 rounded-lg hover:bg-white transition"
                  >
                    <RefreshCw size={12} /> <span>Refresh</span>
                  </button>
                </div>

                {activeJobs.length === 0 ? (
                  <div className="py-12 text-center space-y-2 p-6">
                    <div className="h-12 w-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Clock size={24} />
                    </div>
                    <p className="text-sm font-bold text-slate-800">No active jobs assigned</p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                      {isOnline
                        ? "You are Online. Nearby customer requests will appear here automatically."
                        : "You are currently Offline. Turn your status to Online above to receive job requests."}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activeJobs.map((job) => {
                      const remaining = secondsRemaining[job._id];

                      return (
                        <div
                          key={job._id}
                          className="p-5 sm:p-6 hover:bg-slate-50/50 transition-colors space-y-3.5 relative"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase bg-blue-50 text-blue-800 border border-blue-200">
                                {job.serviceType?.replaceAll("_", " ")}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase bg-slate-100 text-slate-700">
                                Status: {job.status?.replaceAll("_", " ")}
                              </span>
                            </div>

                            {job.status === "assigned" && (
                              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                                <Clock size={13} className="text-amber-600" /> Accept within:{" "}
                                <span className="font-extrabold text-amber-700">
                                  {remaining !== undefined ? `${remaining}s` : "45s"}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Description */}
                          <div>
                            <h3 className="font-bold text-slate-900 text-base font-sans">
                              {job.description}
                            </h3>
                          </div>

                          {/* Connected Inline Location & Customer Bar */}
                          <div className="flex flex-wrap items-center justify-between gap-3 text-xs py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <div className="flex items-center gap-1.5 text-slate-700 font-medium min-w-0">
                              <MapPin size={14} className="text-blue-600 shrink-0" />
                              <span className="truncate">{job.address}</span>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {job.customer && (
                                <span className="text-slate-600 font-medium">
                                  Customer: <span className="text-slate-900 font-bold">{job.customer.name}</span>
                                </span>
                              )}
                              {job.address && (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold transition flex items-center gap-1 shadow-2xs"
                                >
                                  <Navigation size={12} className="text-blue-600" />
                                  <span>Directions</span>
                                </a>
                              )}
                              {job.customer?.phone && (
                                <a
                                  href={`tel:${job.customer.phone}`}
                                  className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition flex items-center gap-1 shadow-2xs"
                                >
                                  <Phone size={12} />
                                  <span>Call</span>
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Progressive Workflow Actions Toolbar */}
                          <div className="flex flex-wrap gap-2 pt-1 font-sans">
                            {job.status === "assigned" && (
                              <div className="flex flex-wrap items-center gap-2 w-full">
                                <button
                                  type="button"
                                  onClick={() => handleJobAction(job._id, "accept")}
                                  disabled={actionJobId === job._id}
                                  className="flex-1 py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer font-sans"
                                >
                                  <Check size={14} /> <span>Accept Emergency Dispatch</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleJobAction(job._id, "decline")}
                                  disabled={actionJobId === job._id}
                                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-xs transition flex items-center justify-center gap-1.5 active:scale-95 shadow-2xs cursor-pointer font-sans"
                                >
                                  <X size={13} /> <span>Decline</span>
                                </button>
                              </div>
                            )}

                            {job.status === "accepted" && (
                              <button
                                type="button"
                                onClick={() => handleJobAction(job._id, "start-trip")}
                                disabled={actionJobId === job._id}
                                className="flex-1 py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer font-sans"
                              >
                                <Navigation size={14} /> <span>Start Trip / En Route</span>
                              </button>
                            )}

                            {job.status === "on_the_way" && (
                              <button
                                type="button"
                                onClick={() => handleJobAction(job._id, "start")}
                                disabled={actionJobId === job._id}
                                className="flex-1 py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer font-sans"
                              >
                                <Play size={14} /> <span>Arrived On-Site & Begin Work</span>
                              </button>
                            )}

                            {job.status === "in_progress" && (
                              <button
                                type="button"
                                onClick={() => handleJobAction(job._id, "complete")}
                                disabled={actionJobId === job._id}
                                className="flex-1 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer font-sans"
                              >
                                <CheckCircle2 size={14} /> <span>Confirm Issue Resolved</span>
                              </button>
                            )}

                            <Link
                              to={`/request/${job._id}`}
                              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-900 text-slate-800 hover:text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer font-sans"
                            >
                              <Radio size={13} className="text-blue-600 group-hover:text-white" />
                              <span>Live Map</span>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. Pending Requests Pool */}
            {(activeTab === "all" || activeTab === "pending") && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden font-sans">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Inbox size={16} />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2 font-sans">
                        <span>Pending Requests Pool</span>
                        {visiblePendingRequests.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500 text-white shadow-2xs">
                            {visiblePendingRequests.length} Available
                          </span>
                        )}
                      </h2>
                    </div>
                  </div>

                  {ignoredIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRestoreDismissed}
                      className="text-xs text-blue-600 hover:text-blue-700 font-semibold hover:underline py-1 px-2.5 rounded-lg bg-white border border-slate-200 shadow-2xs transition flex items-center gap-1 cursor-pointer font-sans"
                    >
                      <RotateCcw size={12} />
                      <span>Restore Dismissed ({ignoredIds.length})</span>
                    </button>
                  )}
                </div>

                {visiblePendingRequests.length === 0 ? (
                  <div className="py-10 text-center space-y-2 p-6">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Inbox size={20} />
                    </div>
                    <p className="text-xs font-bold text-slate-800">No open requests right now</p>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                      When a customer books a request matching your trade role, it will appear here in real-time for you to accept or dismiss.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {visiblePendingRequests.map((req) => (
                      <div
                        key={req._id}
                        className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase bg-amber-50 text-amber-900 border border-amber-200">
                              {req.serviceType?.replaceAll("_", " ")}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase bg-slate-100 text-slate-700">
                              {req.urgency || "Emergency"}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              Received {new Date(req.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>

                          <h4 className="font-bold text-slate-900 text-sm font-sans truncate">
                            {req.description}
                          </h4>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1 font-medium">
                              <MapPin size={13} className="text-amber-600 shrink-0" />
                              {req.address}
                            </span>
                            {req.customer && (
                              <span className="text-slate-600">
                                Customer: <span className="text-slate-800 font-semibold">{req.customer.name}</span>
                              </span>
                            )}
                            {req.distanceKm && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
                                ~{req.distanceKm} km (ETA ~{req.estimatedArrivalMinutes || 15}m)
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto pt-1 md:pt-0">
                          <button
                            type="button"
                            onClick={() => handleClaimPending(req._id)}
                            disabled={actionJobId === req._id}
                            className="flex-1 md:flex-none py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer font-sans active:scale-95"
                          >
                            <Check size={14} />
                            <span>Accept Call</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissPending(req._id)}
                            disabled={actionJobId === req._id}
                            className="py-2 px-3 rounded-xl border border-slate-200 hover:border-red-200 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 text-xs font-semibold transition flex items-center justify-center gap-1 shadow-2xs cursor-pointer font-sans active:scale-95"
                            title="Dismiss from list"
                          >
                            <Trash2 size={13} />
                            <span className="hidden sm:inline">Dismiss</span>
                          </button>
                          <Link
                            to={`/request/${req._id}`}
                            className="py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-900 text-slate-800 hover:text-white font-semibold text-xs transition shadow-2xs font-sans"
                          >
                            Details
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. Completed Jobs History Section */}
            {(activeTab === "all" || activeTab === "completed") && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4 font-sans">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 font-sans">
                      Completed Field Services ({completedJobsList.length})
                    </h3>
                    <p className="text-xs text-slate-500 font-sans mt-0.5">
                      Historical resolved dispatches and customer service records.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/80 font-sans">
                    {completedJobsList.length} resolved
                  </span>
                </div>

                {completedJobsList.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center italic font-sans">
                    No completed service jobs recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {completedJobsList.slice(0, 5).map((cj) => (
                      <div
                        key={cj._id}
                        className="py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase bg-blue-50 text-blue-700 border border-blue-200/60 font-sans">
                              {cj.serviceType?.replaceAll("_", " ")}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-sans">
                              Resolved
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium ml-auto sm:ml-0 font-sans">
                              {new Date(cj.createdAt).toLocaleDateString([], {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                          </div>

                          <h4 className="font-semibold text-slate-900 text-xs sm:text-sm truncate font-sans">
                            {cj.description || `${cj.serviceType?.replaceAll("_", " ")} Repair`}
                          </h4>

                          <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate font-sans">
                            <MapPin size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate">{cj.address}</span>
                          </p>
                        </div>

                        <Link
                          to={`/request/${cj._id}`}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-900 text-slate-700 hover:text-white font-semibold text-xs transition shrink-0 self-end sm:self-center shadow-2xs font-sans"
                        >
                          Details →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Live GPS Radar Sharing & Interactive Map */}
          <div className="space-y-6">
            <TechnicianLocationSharing technician={technician} activeJobs={activeJobs} />
          </div>
        </div>
    </div>
  );
}
