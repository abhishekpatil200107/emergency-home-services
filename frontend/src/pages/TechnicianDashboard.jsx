import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle,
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
  Navigation,
  Bell,
  Star,
  ShieldCheck,
  Radio,
  ExternalLink,
  Sparkles,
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
      const [profileRes, jobsRes] = await Promise.all([
        api.get("/technicians/me"),
        api.get("/technicians/jobs"),
      ]);

      const techData = profileRes.data.technician || profileRes.data.data;
      setTechnician(techData || null);

      const jobList = jobsRes.data.data || jobsRes.data.jobs || [];
      setJobs(Array.isArray(jobList) ? jobList : []);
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

    socket.on("job:timeout", () => {
      setIncomingAlert(null);
      loadDashboard();
    });

    socket.on("job:cancelled", () => {
      setIncomingAlert(null);
      setNotice("The assigned emergency job was cancelled by the customer.");
      loadDashboard();
    });

    return () => {
      socket.disconnect();
    };
  }, [loadDashboard]);

  // Countdown timer for 30s timeout on assigned jobs
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const updatedSeconds = {};

      jobs.forEach((job) => {
        if (job.status === "assigned" && job.assignmentTimeout) {
          const deadline = new Date(job.assignmentTimeout).getTime();
          const diff = Math.max(0, Math.ceil((deadline - now) / 1000));
          updatedSeconds[job._id] = diff;
        }
      });

      setSecondsRemaining(updatedSeconds);
    }, 1000);

    return () => clearInterval(timer);
  }, [jobs]);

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

  const isOnline = technician?.availability === "available" || technician?.availability === "busy";

  const activeJobs = jobs.filter(
    (j) => !["completed", "cancelled"].includes(j.status)
  );

  const completedJobsList = jobs.filter((j) => j.status === "completed");

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Real-time Emergency Dispatch Alert Toast */}
        {incomingAlert && (
          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 text-white shadow-xl shadow-blue-600/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-pulse border border-white/20">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 border border-white/30">
                <Bell size={24} className="text-white animate-bounce" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full text-white border border-white/30">
                  Incoming Emergency Dispatched Nearby
                </span>
                <h3 className="text-lg font-black mt-1">
                  {incomingAlert.serviceType?.toUpperCase()} Emergency — {incomingAlert.address}
                </h3>
                <p className="text-xs text-blue-100 mt-0.5 max-w-lg">
                  {incomingAlert.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleJobAction(incomingAlert._id, "accept")}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white text-blue-700 hover:bg-blue-50 font-black text-xs tracking-wide uppercase shadow-lg transition shrink-0"
            >
              Accept Emergency Call Now
            </button>
          </div>
        )}

        {/* Notices */}
        {notice && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xs">
            <CheckCircle size={18} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xs">
            <AlertTriangle size={18} className="text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Technician Command Deck */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 text-white p-7 sm:p-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-blue-500/30">
              <Wrench size={26} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  Field Console
                </span>
                {technician?.isApproved && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <ShieldCheck size={12} /> Certified Unit
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {technician?.user?.name || "Technician Console"}
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Skills:{" "}
                <span className="font-bold text-blue-300 capitalize">
                  {technician?.skills?.map((s) => s.replace(/_/g, " ")).join(", ") || "General Repairs"}
                </span>
              </p>
            </div>
          </div>

          {/* Availability Switch */}
          <div className="relative z-10 flex items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-4 md:pt-0 border-t md:border-t-0 border-slate-800">
            <div className="text-left md:text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Shift Duty Status
              </p>
              <p
                className={`text-xs font-black flex items-center gap-1.5 md:justify-end ${
                  isOnline ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOnline ? "bg-emerald-400 animate-ping" : "bg-slate-500"
                  }`}
                />
                {isOnline ? "Online & Ready for Calls" : "Shift Offline"}
              </p>
            </div>

            <button
              type="button"
              onClick={updateAvailability}
              disabled={updatingAvailability}
              className={`px-6 py-3.5 rounded-2xl font-black text-xs tracking-wide uppercase shadow-lg transition flex items-center gap-2 disabled:opacity-50 hover:scale-105 active:scale-95 ${
                isOnline
                  ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  : "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-emerald-500/30"
              }`}
            >
              {isOnline ? (
                <>
                  <WifiOff size={16} /> Go Offline
                </>
              ) : (
                <>
                  <Wifi size={16} /> Go Online (Receive Calls)
                </>
              )}
            </button>
          </div>
        </div>

        {/* Performance Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-blue-600" />
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Active Jobs</span>
            <p className="text-3xl font-black text-slate-900 mt-1 flex items-center gap-2">
              {activeJobs.length}
              {activeJobs.length > 0 && <span className="h-2 w-2 rounded-full bg-indigo-600 animate-ping" />}
            </p>
            <p className="text-[10px] text-slate-400 mt-1 font-medium">In transit & on-site</p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Jobs Completed</span>
            <p className="text-3xl font-black text-emerald-600 mt-1">
              {technician?.completedJobs || completedJobsList.length}
            </p>
            <p className="text-[10px] text-slate-400 mt-1 font-medium">100% verified resolve</p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Verified Rating</span>
            <p className="text-3xl font-black text-amber-500 mt-1 flex items-center gap-1.5">
              <Star size={20} className="fill-amber-500" />
              {technician?.averageRating || 5.0}
            </p>
            <p className="text-[10px] text-slate-400 mt-1 font-medium">Verified customer feedback</p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600" />
            <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">Dispatch Status</span>
            <p className="text-sm font-black text-slate-800 mt-2 capitalize flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${
                technician?.availability === "busy" ? "bg-blue-600 animate-pulse" :
                technician?.availability === "available" ? "bg-emerald-500" : "bg-slate-400"
              }`} />
              {technician?.availability || "available"}
            </p>
            <p className="text-[10px] text-blue-600 mt-1 font-bold">Live GPS Auto-Dispatch</p>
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
                  Active Emergency Work ({activeJobs.length})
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
                    No active emergency calls assigned
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    {isOnline
                      ? "You are Online and active on the dispatch radar. The algorithmic engine will route nearby customer emergencies to your console automatically."
                      : "You are currently Offline. Turn availability Online above to start receiving emergency dispatches."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeJobs.map((job) => {
                    const remaining = secondsRemaining[job._id];

                    return (
                      <div
                        key={job._id}
                        className="rounded-3xl border-2 border-blue-500/30 bg-blue-50/20 p-5 sm:p-6 shadow-sm space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-blue-600 text-white shadow-xs">
                              {job.serviceType?.replaceAll("_", " ")}
                            </span>
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase bg-blue-100 text-blue-800">
                              Status: {job.status?.replaceAll("_", " ")}
                            </span>
                          </div>

                          {job.status === "assigned" && (
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold animate-pulse">
                              <Clock size={14} /> Accept within:{" "}
                              <span className="text-sm font-black">
                                {remaining !== undefined ? `${remaining}s` : "30s"}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Customer & Issue Details */}
                        <div>
                          <h3 className="font-bold text-slate-900 text-base">
                            {job.description}
                          </h3>
                          <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1 font-medium">
                            <MapPin size={14} className="text-blue-600 shrink-0" />
                            {job.address}
                          </p>
                        </div>

                        {job.customer && (
                          <div className="p-3.5 bg-white rounded-2xl border border-slate-200/90 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-bold text-slate-800">
                                Customer: {job.customer.name}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Contact: {job.customer.phone || job.customer.email || "No phone provided"}
                              </p>
                            </div>
                            {job.customer.phone && (
                              <a
                                href={`tel:${job.customer.phone}`}
                                className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition shadow-xs flex items-center gap-1.5"
                              >
                                <Phone size={13} /> Call Customer
                              </a>
                            )}
                          </div>
                        )}

                        {/* 4-Step Progressive Workflow Controller */}
                        <div className="flex flex-wrap gap-2.5 pt-2">
                          {job.status === "assigned" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "accept")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                            >
                              <Check size={16} /> Accept Emergency Dispatch
                            </button>
                          )}

                          {job.status === "accepted" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "start-trip")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-purple-600/20 transition flex items-center justify-center gap-2"
                            >
                              <Navigation size={16} /> Start Trip / En Route
                            </button>
                          )}

                          {job.status === "on_the_way" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "start")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-blue-600/20 transition flex items-center justify-center gap-2"
                            >
                              <Play size={16} /> Arrived On-Site & Begin Work
                            </button>
                          )}

                          {job.status === "in_progress" && (
                            <button
                              type="button"
                              onClick={() => handleJobAction(job._id, "complete")}
                              disabled={actionJobId === job._id}
                              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                            >
                              <CheckCircle size={16} /> Complete Emergency Service
                            </button>
                          )}

                          <Link
                            to={`/request/${job._id}`}
                            className="px-4 py-3 rounded-xl border border-slate-300 hover:bg-white text-slate-700 font-bold text-xs transition flex items-center gap-1.5"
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

            {/* Completed Jobs History Section */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
                Completed Services Log ({completedJobsList.length})
              </h3>
              {completedJobsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center italic">
                  No completed service jobs recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {completedJobsList.slice(0, 5).map((cj) => (
                    <div
                      key={cj._id}
                      className="py-3.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-800">
                          {cj.serviceType?.replaceAll("_", " ").toUpperCase()} — {cj.description}
                        </p>
                        <p className="text-slate-400 text-[11px] mt-0.5">
                          {new Date(cj.createdAt).toLocaleDateString()} • {cj.address}
                        </p>
                      </div>
                      <span className="font-black text-[10px] uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        Resolved
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live GPS Radar Sharing */}
          <div className="space-y-6">
            <TechnicianLocationSharing />
          </div>
        </div>
      </main>
    </div>
  );
}
