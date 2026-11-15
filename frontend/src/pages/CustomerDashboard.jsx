import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Clock,
  Plus,
  RefreshCw,
  Wrench,
  CheckCircle2,
  AlertCircle,
  LayoutDashboard,
  ShieldAlert,
  Zap,
  Flame,
  Wind,
  Tv,
  Star,
  MapPin,
  Compass,
  Phone,
  Radio,
  Sparkles,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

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

const QUICK_SERVICES = [
  {
    type: "plumbing",
    label: "Plumbing Leak",
    desc: "Pipe burst, overflow, drain block",
    badge: "Most Common",
    icon: Flame,
    color: "from-blue-600 to-cyan-500",
    bgHover: "hover:border-blue-300 hover:shadow-blue-500/10",
  },
  {
    type: "electrical",
    label: "Electrical Failure",
    desc: "Short circuit, sparks, blackout",
    badge: "High Danger",
    icon: Zap,
    color: "from-amber-500 to-yellow-400",
    bgHover: "hover:border-amber-300 hover:shadow-amber-500/10",
  },
  {
    type: "ac_repair",
    label: "AC Breakdown",
    desc: "Gas leak, compressor shutdown",
    badge: "Same Day",
    icon: Wind,
    color: "from-teal-500 to-emerald-400",
    bgHover: "hover:border-teal-300 hover:shadow-teal-500/10",
  },
  {
    type: "appliance_repair",
    label: "Appliance Breakdown",
    desc: "Fridge, washer, oven failure",
    badge: "OEM Parts",
    icon: Tv,
    color: "from-indigo-600 to-purple-500",
    bgHover: "hover:border-indigo-300 hover:shadow-indigo-500/10",
  },
];

export default function CustomerDashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadRequests = useCallback(async (isRefresh = false) => {
    try {
      setError("");
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await api.get("/service-requests/my");
      const list = Array.isArray(response.data.data) ? response.data.data : [];
      setRequests(list);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load service requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const activeRequests = requests.filter(
    (r) => !["completed", "cancelled"].includes(r.status)
  );

  const completedRequests = requests.filter((r) => r.status === "completed");

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Customer Operations Deck */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 text-white p-7 sm:p-8 shadow-2xl">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  <span className="h-2 w-2 rounded-full bg-blue-400 animate-ping" />
                  Live Dispatch Network Active
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/60">
                  SLA: Specialist dispatched in &lt; 45s
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Emergency Home Dispatch
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
                Rapid geo-spatial auto-dispatch connects you to the closest certified tradesperson with live GPS navigation.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => loadRequests(true)}
                disabled={refreshing}
                className="p-3.5 rounded-2xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition shadow-md hover:scale-105 active:scale-95"
                title="Refresh Status"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin text-blue-400" : ""}
                />
              </button>
              <Link
                to="/request"
                className="flex-1 sm:flex-none px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white font-extrabold text-xs tracking-wider uppercase shadow-xl shadow-blue-500/30 transition flex items-center justify-center gap-2"
              >
                <Zap size={15} className="text-amber-300 fill-amber-300" />
                <span>Raise Emergency Call</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Real-Time Active Dispatch Radar (Highlighted Banner) */}
        {activeRequests.length > 0 && (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 text-white p-7 sm:p-8 shadow-2xl shadow-blue-600/30 border border-blue-500/40">
            {/* Ambient radar glow circle */}
            <div className="absolute -top-20 -right-20 w-80 h-80 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
            
            <div className="relative z-10 space-y-6">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
                    </span>
                    <span className="text-xs font-black uppercase tracking-widest text-emerald-300 bg-emerald-500/20 px-3 py-0.5 rounded-full border border-emerald-400/30">
                      Active Emergency In Transit ({activeRequests.length})
                    </span>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold border border-white/20">
                      ID: #{activeRequests[0]._id.slice(-6)}
                    </span>
                    <span className="text-xs font-bold text-cyan-200 bg-cyan-500/20 px-2.5 py-0.5 rounded-full border border-cyan-400/30">
                      ETA: ~{activeRequests[0].estimatedArrivalMinutes || 12} mins
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-3xl font-black tracking-tight text-white capitalize flex items-center gap-2">
                    {activeRequests[0].serviceType?.replaceAll("_", " ")} —{" "}
                    <span className="underline decoration-cyan-400/60 decoration-2">
                      {activeRequests[0].status?.replaceAll("_", " ")}
                    </span>
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-100 max-w-2xl leading-relaxed font-medium">
                    {activeRequests[0].description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <span className="flex items-center gap-1.5 font-bold bg-black/25 px-3 py-1.5 rounded-xl border border-white/10 text-white">
                      <MapPin size={14} className="text-cyan-300" />
                      <span className="truncate max-w-xs">{activeRequests[0].address}</span>
                    </span>

                    {activeRequests[0].assignedTechnician?.user && (
                      <span className="flex items-center gap-1.5 font-bold bg-white/15 px-3 py-1.5 rounded-xl border border-white/20 text-white">
                        <Wrench size={14} className="text-amber-300" /> Specialist:{" "}
                        {activeRequests[0].assignedTechnician.user.name}
                      </span>
                    )}
                  </div>
                </div>

                {/* High-Contrast Live Radar Tracker CTA */}
                <div className="flex items-center gap-3 w-full lg:w-auto shrink-0">
                  <Link
                    to={`/request/${activeRequests[0]._id}`}
                    className="w-full lg:w-auto px-8 py-4 rounded-2xl bg-white hover:bg-slate-100 shadow-2xl hover:shadow-cyan-500/30 transition-all duration-200 flex items-center justify-center gap-3 border-2 border-white hover:scale-105 active:scale-95 group"
                    style={{ color: "#0f172a" }}
                  >
                    <Radio size={18} className="text-blue-600 animate-pulse shrink-0" />
                    <span className="text-slate-900 font-black text-xs tracking-wider uppercase" style={{ color: "#0f172a" }}>
                      Open Live Radar Tracker
                    </span>
                    <ArrowRight size={16} className="text-blue-600 group-hover:translate-x-1 transition-transform shrink-0" />
                  </Link>
                </div>
              </div>

              {/* 5-Step Visual Stepper Bar */}
              <div className="pt-4 border-t border-white/20">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-[10px] font-bold">
                  {[
                    { label: "1. Request Logged", active: true },
                    { label: "2. Nearest Tech Locked", active: ["assigned", "accepted", "on_the_way", "in_progress", "completed"].includes(activeRequests[0].status) },
                    { label: "3. Specialist En Route", active: ["on_the_way", "in_progress", "completed"].includes(activeRequests[0].status) },
                    { label: "4. Work In Progress", active: ["in_progress", "completed"].includes(activeRequests[0].status) },
                    { label: "5. Completed", active: activeRequests[0].status === "completed" },
                  ].map((step, idx) => (
                    <div
                      key={idx}
                      className={`py-2 px-2.5 rounded-xl transition font-bold flex items-center justify-center gap-1.5 ${
                        step.active
                          ? "bg-white text-blue-900 font-black shadow-md shadow-black/10 border border-white"
                          : "bg-white/10 text-white/60 border border-white/10"
                      }`}
                      style={step.active ? { color: "#1e3a8a" } : {}}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${step.active ? "bg-blue-600" : "bg-white/40"}`} />
                      <span style={step.active ? { color: "#1e3a8a" } : {}}>{step.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 1-Click Fast Category Launch Cards */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">
                One-Click Instant Service Dispatch
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Automated 2dsphere proximity routing matches verified specialists in under 45 seconds.
              </p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              Pune Metro Zone
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_SERVICES.map((srv) => {
              const Icon = srv.icon;
              return (
                <Link
                  key={srv.type}
                  to={`/request?service=${srv.type}`}
                  className={`group bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden ${srv.bgHover}`}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div
                        className={`h-12 w-12 rounded-2xl bg-gradient-to-tr ${srv.color} flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-110 transition-transform`}
                      >
                        <Icon size={22} />
                      </div>
                      <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80 group-hover:bg-blue-50 group-hover:text-blue-700 group-hover:border-blue-200 transition">
                        {srv.badge}
                      </span>
                    </div>

                    <h3 className="font-black text-slate-900 text-base group-hover:text-blue-600 transition">
                      {srv.label}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {srv.desc}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-black text-slate-500 group-hover:text-blue-600 transition">
                    <span className="flex items-center gap-1">
                      <Clock size={12} /> ~12m ETA
                    </span>
                    <span className="flex items-center gap-1 text-blue-600">
                      Deploy Now <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Operational Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-white via-indigo-50/40 to-indigo-100/30 rounded-3xl border border-indigo-200/80 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Active Emergencies
              </span>
              <span className="p-2.5 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-500/20">
                <Activity size={16} />
              </span>
            </div>
            <p className="text-3xl font-black text-indigo-700 mt-2">
              {activeRequests.length}
            </p>
            <p className="text-[11px] text-indigo-600 mt-1 font-bold">
              Live tracking & transit active
            </p>
          </div>

          <div className="bg-gradient-to-br from-white via-emerald-50/40 to-emerald-100/30 rounded-3xl border border-emerald-200/80 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Resolved Issues
              </span>
              <span className="p-2.5 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/20">
                <CheckCircle2 size={16} />
              </span>
            </div>
            <p className="text-3xl font-black text-emerald-600 mt-2">
              {completedRequests.length}
            </p>
            <p className="text-[11px] text-emerald-700 mt-1 font-bold">
              100% verified completed repairs
            </p>
          </div>

          <div className="bg-gradient-to-br from-white via-blue-50/40 to-blue-100/30 rounded-3xl border border-blue-200/80 p-5 shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Avg Dispatch SLA
              </span>
              <span className="p-2.5 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/20">
                <Clock size={16} />
              </span>
            </div>
            <p className="text-3xl font-black text-slate-900 mt-2">
              &lt; 45s
            </p>
            <p className="text-[11px] text-blue-700 mt-1 font-bold">
              Automated proximity assignment
            </p>
          </div>
        </div>

        {/* Service Requests Table Card */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Emergency Service Activity
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete history of your home emergency dispatches and live tracking links.
              </p>
            </div>
            <Link
              to="/history"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 transition"
            >
              View Full History →
            </Link>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs font-semibold animate-pulse">
              Loading emergency requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <ClipboardList size={22} />
              </div>
              <p className="text-sm font-bold text-slate-700">No emergency requests yet</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                When you face a plumbing leak, power fault, or appliance breakdown, tap below for instant auto-dispatch.
              </p>
              <Link
                to="/request"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition"
              >
                <Zap size={14} className="text-amber-300 fill-amber-300" /> Request Emergency Help
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5">Service</th>
                    <th className="py-3 px-5">Location</th>
                    <th className="py-3 px-5">Specialist</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.slice(0, 5).map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3.5 px-5 font-bold text-slate-800 capitalize whitespace-nowrap">
                        {r.serviceType?.replaceAll("_", " ")}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 max-w-xs truncate">
                        {r.address}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        {r.assignedTechnician?.user ? (
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <Wrench size={13} className="text-blue-500" />
                            {r.assignedTechnician.user.name}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Matching...</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                            STATUS_STYLES[r.status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {r.status?.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Link
                          to={`/request/${r._id}`}
                          className="font-bold text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          View Live Tracking →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
