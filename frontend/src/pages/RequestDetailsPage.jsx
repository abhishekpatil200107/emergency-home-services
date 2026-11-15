import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Wrench,
  Radio,
  MapPin,
  Phone,
  ShieldAlert,
  AlertTriangle,
  Star,
  Navigation,
  XCircle,
  Check,
  Flame,
  Zap,
  Wind,
  Tv,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import TrackingMap from "../components/TrackingMap";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STEP_ORDER = [
  { key: "assigned", label: "Dispatched", desc: "Technician assigned" },
  { key: "accepted", label: "Accepted", desc: "Job accepted" },
  { key: "on_the_way", label: "On the Way", desc: "Technician en route" },
  { key: "in_progress", label: "In Progress", desc: "Fixing emergency" },
  { key: "completed", label: "Completed", desc: "Service finished" },
];

export default function RequestDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [technicianPosition, setTechnicianPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trackingMessage, setTrackingMessage] = useState(
    "Connecting to real-time dispatch network..."
  );
  const [isTracking, setIsTracking] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Load the request details
  const fetchRequest = async () => {
    try {
      const response = await api.get(`/service-requests/${id}`);
      const data =
        response.data.data || response.data.request || response.data;
      setRequest(data);

      const coordinates = data.assignedTechnician?.location?.coordinates;
      if (
        Array.isArray(coordinates) &&
        coordinates.length === 2 &&
        coordinates.every(Number.isFinite) &&
        (coordinates[0] !== 0 || coordinates[1] !== 0)
      ) {
        setTechnicianPosition([coordinates[1], coordinates[0]]); // [lat, lng]
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load service request details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequest();
  }, [id]);

  // Subscribe to real-time Socket.io events
  useEffect(() => {
    if (!id) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      socket.emit("request:subscribe", id, (res) => {
        if (res?.success) {
          setIsTracking(true);
          setTrackingMessage("Connected to live GPS tracking.");
        } else {
          setTrackingMessage(res?.message || "Connected.");
        }
      });
    });

    // Listen for live location updates from technician
    socket.on("technician:location", (update) => {
      if (update?.requestId !== id) return;
      const lat = Number(update.latitude);
      const lng = Number(update.longitude);

      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setTechnicianPosition([lat, lng]);
        setIsTracking(true);
        setTrackingMessage(
          `Technician GPS ping received at ${new Date(
            update.updatedAt || Date.now()
          ).toLocaleTimeString()}`
        );
      }
    });

    // Listen for live status changes (accepted, on_the_way, in_progress, completed, reassigned)
    socket.on("request:updated", (updated) => {
      if (updated?._id === id) {
        setRequest(updated);

        const coords = updated.assignedTechnician?.location?.coordinates;
        if (
          Array.isArray(coords) &&
          coords.length === 2 &&
          (coords[0] !== 0 || coords[1] !== 0)
        ) {
          setTechnicianPosition([coords[1], coords[0]]);
        }

        if (updated.status === "completed") {
          setTrackingMessage("Service work has been completed.");
        } else if (updated.status === "on_the_way") {
          setTrackingMessage("Technician is currently driving to your location.");
        } else if (updated.status === "in_progress") {
          setTrackingMessage("Technician has arrived and work is underway.");
        }
      }
    });

    socket.on("connect_error", () => {
      setIsTracking(false);
      setTrackingMessage("Tracking connection interrupted. Retrying...");
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  const handleCancelRequest = async () => {
    if (!window.confirm("Are you sure you want to cancel this emergency request?")) {
      return;
    }

    setCancelling(true);
    try {
      await api.patch(`/service-requests/${id}/cancel`);
      await fetchRequest();
    } catch (err) {
      alert(err.response?.data?.message || "Could not cancel request.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600 font-semibold animate-pulse">
            Loading emergency tracking status...
          </p>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <AlertTriangle size={48} className="text-red-500 mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-1">
            Service Request Not Found
          </h2>
          <p className="text-xs text-slate-500 mb-4">{error}</p>
          <Link
            to="/customer/dashboard"
            className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const customerCoords =
    request.location?.coordinates?.length === 2
      ? [request.location.coordinates[1], request.location.coordinates[0]]
      : null;

  const currentStepIndex = STEP_ORDER.findIndex(
    (s) => s.key === request.status
  );

  const canCancel = ["pending", "assigned", "unassigned"].includes(
    request.status
  );

  return (
    <div className="min-h-screen bg-mesh flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 sm:px-6">
        {/* Navigation back */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/customer/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition"
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>

          <span className="text-xs text-slate-400 font-mono">
            Request ID: #{request._id.slice(-6)}
          </span>
        </div>

        {/* Live Dispatch Header Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 text-white p-7 sm:p-8 mb-8 shadow-2xl">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                    request.status === "completed"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : request.status === "cancelled"
                      ? "bg-slate-800 text-slate-300 border border-slate-700"
                      : "bg-blue-500/20 text-blue-400 border border-blue-500/30 animate-pulse"
                  }`}
                >
                  {request.status.replaceAll("_", " ")}
                </span>
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {request.serviceType?.replaceAll("_", " ")}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Emergency Response Live Tracker
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 flex items-center gap-2">
                <MapPin size={15} className="text-blue-400 shrink-0" />
                {request.address}
              </p>
            </div>

            {/* ETA Counter Banner */}
            {["assigned", "accepted", "on_the_way", "in_progress"].includes(
              request.status
            ) && (
              <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-2xl p-5 shadow-xl shadow-blue-500/25 shrink-0 text-center min-w-[170px] border border-blue-400/30">
                <p className="text-[10px] uppercase font-black tracking-wider text-blue-200">
                  Estimated Arrival
                </p>
                <p className="text-3xl sm:text-4xl font-black mt-0.5">
                  ~{request.estimatedArrivalMinutes || 12}{" "}
                  <span className="text-sm font-semibold">mins</span>
                </p>
                {request.distanceKm && (
                  <p className="text-[11px] text-blue-200 mt-0.5 font-bold">
                    {request.distanceKm} km away
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Stepper Progress Bar */}
          <div className="relative z-10 mt-8 pt-6 border-t border-slate-800">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STEP_ORDER.map((step, idx) => {
                const isPassed =
                  currentStepIndex >= 0 && idx <= currentStepIndex;
                const isCurrent =
                  currentStepIndex >= 0 && idx === currentStepIndex;

                return (
                  <div
                    key={step.key}
                    className={`p-3 rounded-2xl border text-center transition ${
                      isCurrent
                        ? "border-blue-500 bg-blue-500/20 text-white shadow-md shadow-blue-500/10"
                        : isPassed
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-slate-800 bg-slate-900/60 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-center mb-1">
                      {isPassed ? (
                        <Check size={16} className="text-emerald-400 font-bold" />
                      ) : (
                        <span className="text-xs font-bold text-slate-500">
                          {idx + 1}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold leading-tight">
                      {step.label}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5 hidden sm:block">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Map & Dispatch Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Cols: Live Map */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Radio
                    size={16}
                    className={
                      isTracking
                        ? "text-green-500 animate-pulse"
                        : "text-slate-400"
                    }
                  />
                  <span className="text-xs font-bold text-slate-700">
                    {trackingMessage}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={fetchRequest}
                  className="text-xs text-blue-600 font-semibold hover:underline"
                >
                  Refresh State
                </button>
              </div>

              {/* Map Rendering */}
              {customerCoords ? (
                <TrackingMap
                  customerPosition={customerCoords}
                  technicianPosition={technicianPosition}
                />
              ) : (
                <div className="h-64 bg-slate-100 rounded-2xl flex items-center justify-center text-xs text-slate-400">
                  Location coordinates unavailable.
                </div>
              )}
            </div>

            {/* Issue Description Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                Emergency Description & Symptoms
              </h3>
              <p className="text-sm text-slate-800 leading-relaxed">
                {request.description}
              </p>

              {request.imageUrl && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                    Attached Issue Photo
                  </p>
                  <img
                    src={request.imageUrl}
                    alt="Emergency Issue Photo"
                    className="max-h-60 rounded-xl border border-slate-200 object-cover"
                  />
                </div>
              )}
            </div>

            {/* Live Audit Trail & Status Change Logs */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center justify-between">
                <span>Dispatch Event Timeline & Status Logs</span>
                <span className="text-[11px] font-semibold text-slate-400 lowercase">
                  {request.statusLogs?.length || 0} events recorded
                </span>
              </h3>

              {request.statusLogs && request.statusLogs.length > 0 ? (
                <div className="relative pl-6 space-y-4 border-l-2 border-slate-100">
                  {request.statusLogs.map((log, idx) => (
                    <div key={idx} className="relative">
                      {/* Timeline dot */}
                      <div className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-600 ring-2 ring-blue-100" />
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-800">
                          {log.status?.replace(/_/g, " ")}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : "Just now"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {log.note}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  Initial dispatch event pending...
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Assigned Technician & Actions */}
          <div className="space-y-6">
            {/* Technician Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                Assigned Emergency Specialist
              </h3>

              {request.assignedTechnician ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                      <Wrench size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">
                        {request.assignedTechnician.user?.name || "Technician"}
                      </h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Star size={12} className="text-amber-500 fill-amber-500" />
                        {request.assignedTechnician.averageRating || 4.9} Verified Rating
                      </p>
                    </div>
                  </div>

                  {request.assignedTechnician.user?.phone && (
                    <a
                      href={`tel:${request.assignedTechnician.user.phone}`}
                      className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition"
                    >
                      <Phone size={15} /> Call Technician (
                      {request.assignedTechnician.user.phone})
                    </a>
                  )}

                  <div className="p-3 bg-blue-50 rounded-xl text-xs text-blue-800 leading-relaxed border border-blue-100">
                    The technician has been dispatched with standard emergency toolkits and replacement parts.
                  </div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <Clock size={32} className="mx-auto text-amber-500 animate-spin mb-2" />
                  <p className="text-xs font-bold text-slate-800">
                    Dispatch Engine Matching...
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Locating the closest certified specialist.
                  </p>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Emergency Request Actions
              </h3>

              {request.status === "completed" && (
                <Link
                  to="/history"
                  className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
                >
                  <Star size={15} /> Rate & Review Service
                </Link>
              )}

              {canCancel && (
                <button
                  type="button"
                  onClick={handleCancelRequest}
                  disabled={cancelling}
                  className="w-full py-3 rounded-2xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <XCircle size={15} />
                  {cancelling ? "Cancelling..." : "Cancel Emergency Request"}
                </button>
              )}

              <Link
                to="/customer/dashboard"
                className="w-full py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center transition"
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
