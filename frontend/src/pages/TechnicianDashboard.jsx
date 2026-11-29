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
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-950 border-2 border-indigo-400/50 text-white p-7 sm:p-8 shadow-2xl shadow-indigo-950/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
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
            className="p-3.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition shadow-2xs hover:scale-105 active:scale-95 cursor-pointer"
            title="Refresh Status"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-blue-600" : ""} />
          </button>
          <button
            type="button"
            onClick={updateAvailability}
            disabled={updatingAvailability}
            className={`px-7 py-3.5 rounded-full font-black text-xs tracking-wider uppercase shadow-lg transition-all duration-200 flex items-center justify-center gap-2.5 hover:scale-[1.03] active:scale-95 cursor-pointer font-display ${
              isOnline
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/30"
                : "bg-slate-800 hover:bg-slate-900 text-white shadow-slate-800/25"
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${isOnline ? "bg-emerald-300 animate-ping" : "bg-slate-400"}`} />
            {isOnline ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span>{isOnline ? "Duty: Online & Ready" : "Duty: Offline (Click to Start)"}</span>
          </button>
        </div>
      </div>

      {/* 2. Four Metric Quick-Tiles (Stylish Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="p-5 sm:p-6 rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">ACTIVE JOBS</p>
            <p className="text-2xl sm:text-3xl font-black text-slate-950 font-display mt-1">{activeJobs.length}</p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">In progress & assigned</p>
          </div>
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shadow-xs shrink-0">
            <BriefcaseBusiness size={22} />
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">PENDING CALLS</p>
            <p className="text-2xl sm:text-3xl font-black text-amber-600 font-display mt-1">
              {visiblePendingRequests.length}
            </p>
            <p className="text-[11px] text-amber-700/80 font-medium mt-0.5">Open & timed-out</p>
          </div>
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shadow-xs shrink-0">
            <Inbox size={22} />
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">COMPLETED</p>
            <p className="text-2xl sm:text-3xl font-black text-emerald-600 font-display mt-1">
              {technician?.completedJobs || completedJobsList.length}
            </p>
            <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">Successfully finished</p>
          </div>
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-xs shrink-0">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="p-5 sm:p-6 rounded-3xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">RATING</p>
            <p className="text-2xl sm:text-3xl font-black text-amber-500 font-display mt-1 flex items-center gap-1.5">
              <Star size={22} className="fill-amber-400 text-amber-400" />
              {technician?.averageRating || "5.0"}
            </p>
            <p className="text-[11px] text-amber-700/80 font-medium mt-0.5">Customer verified</p>
          </div>
          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-amber-50 text-amber-500 border border-amber-100 flex items-center justify-center shadow-xs shrink-0">
            <Sparkles size={22} />
          </div>
        </div>
      </div>

        {/* Main Console Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Jobs & Assignments (Left 2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BriefcaseBusiness size={18} className="text-blue-600" />
                  Active Jobs ({activeJobs.length})
                </h2>
                <button
                  type="button"
                  onClick={loadDashboard}
                  className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1"
                >
                  <RefreshCw size={13} /> Refresh
                </button>
              </div>

              {activeJobs.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Clock size={24} />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    No active jobs assigned
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    {isOnline
                      ? "You are Online. Nearby customer requests will appear here automatically."
                      : "You are currently Offline. Turn your status to Online above to receive job requests."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeJobs.map((job) => {
                    const remaining = secondsRemaining[job._id];

                    return (
                      <div
                        key={job._id}
                        className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-sm hover:shadow-xl transition-all duration-300 space-y-4 relative overflow-hidden"
                      >
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-blue-600 text-white shadow-xs tracking-wider">
                              {job.serviceType?.replaceAll("_", " ")}
                            </span>
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase bg-blue-50 text-blue-800 border border-blue-200">
                              Status: {job.status?.replaceAll("_", " ")}
                            </span>
                          </div>

                          {job.status === "assigned" && (
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                              <Clock size={14} className="text-amber-600" /> Accept within:{" "}
                              <span className="text-sm font-black text-amber-700">
                                {remaining !== undefined ? `${remaining}s` : "45s"}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Customer & Issue Details */}
                        <div className="space-y-1">
                          <h3 className="font-black text-slate-900 text-base font-display">
                            {job.description}
                          </h3>
                          <p className="text-xs text-slate-600 flex items-center gap-1.5 font-medium">
                            <MapPin size={14} className="text-blue-600 shrink-0" />
                            {job.address}
                          </p>
                        </div>

                        {job.customer && (
                          <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold text-slate-800">
                                Customer: {job.customer.name}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Contact: {job.customer.phone || job.customer.email || "No phone provided"}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {job.address && (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
                                  title="Open in Google Maps"
                                >
                                  <Navigation size={13} className="text-blue-600" />
                                  <span>Open Map</span>
                                </a>
                              )}
                              {job.customer.phone && (
                                <a
                                  href={`tel:${job.customer.phone}`}
                                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
                                >
                                  <Phone size={13} /> Call
                                </a>
                              )}
                            </div>
                          </div>
                        )}

                        {/* 4-Step Progressive Workflow Controller */}
                        <div className="flex flex-wrap gap-3 pt-2">
                          {job.status === "assigned" && (
                            <div className="flex flex-wrap items-center gap-3 w-full">
                              <button
                                type="button"
                                onClick={() => handleJobAction(job._id, "accept")}
                                disabled={actionJobId === job._id}
                                className="flex-1 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95"
                              >
                                <Check size={16} /> Accept Emergency Dispatch
                              </button>
                              <button
                                type="button"
                                onClick={() => handleJobAction(job._id, "decline")}
                                disabled={actionJobId === job._id}
                                className="px-5 py-3.5 rounded-full bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200 hover:border-red-300 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5 active:scale-95 shadow-2xs"
                                title="Pass or decline dispatch to auto-reassign to next technician"
                              >
                                <X size={15} /> Decline / Pass
                              </button>
                            </div>
                          )}

                          {job.status === "accepted" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "start-trip")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95"
                            >
                              <Navigation size={16} /> Start Trip / En Route
                            </button>
                          )}

                          {job.status === "on_the_way" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "start")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95"
                            >
                              <Play size={16} /> Arrived On-Site & Begin Work
                            </button>
                          )}

                          {job.status === "in_progress" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "complete")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-500/25 transition flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95"
                            >
                              <CheckCircle2 size={16} /> Confirm Issue Resolved
                            </button>
                          )}

                          <Link
                            to={`/request/${job._id}`}
                            className="px-5 py-3.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-black text-xs uppercase tracking-wider transition flex items-center gap-2 shadow-xs hover:scale-105 active:scale-95"
                          >
                            <Radio size={14} className="text-blue-600" />
                            <span>Live Map</span>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pending Requests & Open Dispatches (Calls not accepted within 45s or queued) */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center shrink-0 shadow-xs">
                    <Inbox size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                        OPEN CALL POOL
                      </span>
                      {visiblePendingRequests.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white shadow-xs">
                          {visiblePendingRequests.length} Available
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-black text-slate-950 font-display">
                      Pending Requests
                    </h3>
                  </div>
                </div>

                {ignoredIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreDismissed}
                    className="text-xs text-blue-600 hover:text-blue-700 font-bold hover:underline py-1.5 px-3 rounded-xl bg-blue-50/70 border border-blue-200/60 transition flex items-center gap-1.5"
                  >
                    <RotateCcw size={13} />
                    Restore Deleted ({ignoredIds.length})
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Incoming emergency calls in your trade role ({technician?.skills ? technician.skills.map((s) => s.replaceAll("_", " ")).join(", ") : "your specialty"}). You can accept to claim the call immediately or delete it from your list if you don't wish to take it.
              </p>

              {visiblePendingRequests.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/60">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Inbox size={20} />
                  </div>
                  <p className="text-xs font-bold text-slate-800">No open requests right now</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                    When a customer books a request matching your trade role, it will appear here in real-time for you to accept or delete from your list.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visiblePendingRequests.map((req) => (
                    <div
                      key={req._id}
                      className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs hover:shadow-lg transition-all duration-300 space-y-4 relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400" />
                      
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-amber-500 text-white shadow-xs tracking-wider">
                            {req.serviceType?.replaceAll("_", " ")}
                          </span>
                          <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase bg-amber-50 text-amber-900 border border-amber-200">
                            PENDING CALL
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-slate-100 text-slate-700">
                            {req.urgency || "Emergency"}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">
                          Received {new Date(req.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h4 className="font-bold text-slate-900 text-base font-display">
                          {req.description}
                        </h4>
                        <p className="text-xs text-slate-600 flex items-center gap-1.5 font-medium">
                          <MapPin size={14} className="text-amber-600 shrink-0" />
                          {req.address}
                        </p>
                      </div>

                      {req.customer && (
                        <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/90 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-bold text-slate-800">
                              Customer: {req.customer.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Contact: {req.customer.phone || req.customer.email || "No phone provided"}
                            </p>
                          </div>
                          {req.distanceKm && (
                            <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                              ~{req.distanceKm} km away (ETA ~{req.estimatedArrivalMinutes || 15} mins)
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => handleClaimPending(req._id)}
                          disabled={actionJobId === req._id}
                          className="flex-1 py-3.5 px-6 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Check size={16} /> Accept Call Now
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissPending(req._id)}
                          disabled={actionJobId === req._id}
                          className="py-3.5 px-5 rounded-full bg-red-50 hover:bg-red-100 active:scale-95 text-red-700 hover:text-red-800 border border-red-200/80 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                          title="Delete / ignore this call from your list"
                        >
                          <Trash2 size={15} className="text-red-600" /> Delete from List
                        </button>
                        <Link
                          to={`/request/${req._id}`}
                          className="py-3.5 px-5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 font-bold text-xs uppercase tracking-wider transition shadow-2xs"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Completed Jobs History Section (Matching PDF Page 5 Format) */}
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    SERVICE RECORDS ARCHIVE
                  </span>
                  <h3 className="text-lg font-black text-slate-950 font-display">
                    Completed Field Services ({completedJobsList.length})
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {completedJobsList.length} total resolved
                </span>
              </div>

              {completedJobsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center italic">
                  No completed service jobs recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {completedJobsList.slice(0, 5).map((cj) => (
                    <div
                      key={cj._id}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                            {cj.serviceType?.replaceAll("_", " ")} service
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                            RESOLVED
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium ml-auto sm:ml-0">
                            {new Date(cj.createdAt).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-sm truncate font-display">
                          {cj.description || `${cj.serviceType?.replaceAll("_", " ")} Repair`}
                        </h4>

                        <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                          <MapPin size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate">{cj.address}</span>
                        </p>
                      </div>

                      <Link
                        to={`/request/${cj._id}`}
                        className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-600 font-bold text-xs uppercase tracking-wider transition shrink-0 self-end sm:self-center shadow-2xs"
                      >
                        View Details →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live GPS Radar Sharing & Interactive Map */}
          <div className="space-y-6">
            <TechnicianLocationSharing technician={technician} activeJobs={activeJobs} />
          </div>
        </div>
    </div>
  );
}
