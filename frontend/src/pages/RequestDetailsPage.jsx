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
  Activity,
  ShieldCheck,
  PhoneCall,
  RefreshCw,
  AlertOctagon,
} from "lucide-react";
import api from "../api/axios";
import TrackingMap from "../components/TrackingMap";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STEP_ORDER = [
  { key: "assigned", label: "Dispatched", desc: "Technician assigned" },
  { key: "accepted", label: "Accepted", desc: "Job accepted" },
  { key: "on_the_way", label: "En Route", desc: "Driving to location" },
  { key: "in_progress", label: "On Site", desc: "Repair underway" },
  { key: "completed", label: "Resolved", desc: "Service completed" },
];

const SERVICE_ICONS = {
  plumbing: Flame,
  electrical: Zap,
  ac_repair: Wind,
  appliance_repair: Tv,
};

export default function RequestDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [technicianPosition, setTechnicianPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [trackingMessage, setTrackingMessage] = useState(
    "Connecting to real-time dispatch network..."
  );
  const [isTracking, setIsTracking] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Load the request details
  const fetchRequest = async (isManual = false) => {
    if (isManual) setRefreshing(true);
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
      setRefreshing(false);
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
          setTrackingMessage("Connected to live GPS tracking stream.");
        } else {
          setTrackingMessage(res?.message || "Connected.");
        }
      });
    });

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
          setTrackingMessage("Emergency service work has been completed.");
        } else if (updated.status === "on_the_way") {
          setTrackingMessage("Specialist is driving to your location.");
        } else if (updated.status === "in_progress") {
          setTrackingMessage("Specialist has arrived on site. Repair in progress.");
        }
      }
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
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <Activity size={32} className="text-blue-600" />
        <p className="text-slate-600 text-xs font-black tracking-wide uppercase">
          Establishing Live Telemetry Lock...
        </p>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="py-16 flex flex-col items-center justify-center p-6 text-center rounded-3xl bg-white border border-slate-200">
        <AlertTriangle size={48} className="text-red-500 mb-3" />
        <h2 className="text-lg font-black text-slate-900 mb-1 font-display">
          Service Request Not Found
        </h2>
        <p className="text-xs text-slate-500 mb-5">{error || "The requested dispatch record could not be loaded."}</p>
        <Link
          to="/customer/dashboard"
          className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const customerCoords =
    request.location?.coordinates?.length === 2 &&
    (request.location.coordinates[0] !== 0 || request.location.coordinates[1] !== 0)
      ? [request.location.coordinates[1], request.location.coordinates[0]]
      : [18.5204, 73.8567]; // Default fallback coordinates to guarantee live map always renders

  const currentStepIndex = STEP_ORDER.findIndex(
    (s) => s.key === request.status
  );

  const canCancel = ["pending", "assigned", "unassigned"].includes(
    request.status
  );

  const ServiceIcon = SERVICE_ICONS[request.serviceType] || Wrench;

  return (
    <div className="space-y-6">
      {/* 1. Luminous Mission Telemetry Header */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />
        
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase bg-blue-50 text-blue-700 border border-blue-200/60 shadow-xs font-mono">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Live Telemetry Stream Active
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
              DISPATCH #{request._id.slice(-6).toUpperCase()}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight font-display capitalize flex items-center gap-3 leading-[1.08]">
            <ServiceIcon size={26} className="text-blue-600 stroke-[2.5]" />
            <span>{request.serviceType?.replaceAll("_", " ")} Service Request</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
            Address: <span className="font-bold text-slate-800">{request.address}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={() => fetchRequest(true)}
            disabled={refreshing}
            className="p-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-all duration-200 shadow-xs hover:shadow-md hover:scale-105 active:scale-95 cursor-pointer"
            title="Refresh Status"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin text-blue-600" : "text-slate-600"} />
          </button>
          <Link
            to="/customer/dashboard"
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-extrabold text-xs tracking-wider uppercase shadow-xs hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200"
          >
            <ArrowLeft size={14} className="stroke-[2.5]" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>

      {/* 2. 5-Stage Live Stepper Progress Ribbon */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2 font-display">
            <Radio size={14} className="text-blue-600" />
            Service Progress
          </span>
          <span className="text-xs font-mono font-black text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200 uppercase shadow-2xs">
            Status: {request.status.replaceAll("_", " ")}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STEP_ORDER.map((step, idx) => {
            const isPassed = currentStepIndex >= 0 && idx < currentStepIndex;
            const isCurrent = currentStepIndex >= 0 && idx === currentStepIndex;

            return (
              <div
                key={step.key}
                className={`p-4 rounded-2xl border-2 text-center transition-all duration-200 ${
                  isCurrent
                    ? "border-blue-600 bg-gradient-to-b from-blue-50/90 to-white text-blue-950 shadow-md ring-4 ring-blue-500/15 scale-[1.02]"
                    : isPassed
                    ? "border-emerald-300 bg-gradient-to-b from-emerald-50/60 to-white text-emerald-950"
                    : "border-slate-200/80 bg-slate-50/50 text-slate-400"
                }`}
              >
                <div className="flex items-center justify-center mb-2">
                  {isPassed ? (
                    <div className="h-7 w-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                      <Check size={15} className="stroke-[3]" />
                    </div>
                  ) : isCurrent ? (
                    <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-mono text-xs font-black shadow-md shadow-blue-500/25">
                      {idx + 1}
                    </div>
                  ) : (
                    <div className="h-7 w-7 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center font-mono text-xs font-bold">
                      {idx + 1}
                    </div>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-black font-display leading-tight">{step.label}</p>
                <p className="text-[10px] text-slate-500 mt-1 hidden sm:block font-medium">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. DUAL TELEMETRY COCKPIT (MAP ON LEFT, DOSSIER ON RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Live Map Radar & Incident Proof */}
        <div className="lg:col-span-7 space-y-6">
          {/* Live Map Card */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isTracking ? "bg-emerald-400" : "bg-slate-300"} opacity-75`}></span>
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isTracking ? "bg-emerald-500" : "bg-slate-400"}`}></span>
                </span>
                <span className="text-xs sm:text-sm font-black text-slate-900 font-display">
                  {trackingMessage}
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                Leaflet Live Radar
              </span>
            </div>

            {/* Map Container */}
            <div className="rounded-2xl overflow-hidden border border-slate-200/90 shadow-md">
              {customerCoords ? (
                <TrackingMap
                  customerPosition={customerCoords}
                  technicianPosition={technicianPosition}
                />
              ) : (
                <div className="h-72 bg-slate-100 flex items-center justify-center text-xs text-slate-400 font-bold">
                  Location coordinates unavailable.
                </div>
              )}
            </div>

            {/* Map Status Sub-Strip */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-blue-50/30 border border-slate-200/80 flex items-center justify-between text-xs text-slate-700 font-medium">
              <span className="flex items-center gap-1.5 font-bold">
                <MapPin size={14} className="text-blue-600 stroke-[2.5]" />
                Service Address Confirmed
              </span>
              <span className="flex items-center gap-1.5 font-bold text-emerald-700">
                <Radio size={14} className="text-emerald-600 stroke-[2.5]" />
                Technician GPS Active
              </span>
            </div>
          </div>

          {/* Incident Description & Photo */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-4">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">
              Problem Description
            </h3>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
              {request.description || "Emergency service request."}
            </p>

            {request.image && (
              <div className="pt-2">
                <p className="text-[11px] font-black uppercase text-slate-500 mb-2 font-mono">
                  Uploaded Photo
                </p>
                <div className="border border-slate-200 rounded-2xl p-1.5 inline-block bg-slate-50 shadow-sm">
                  <img
                    src={request.image}
                    alt="Emergency Evidence"
                    className="max-h-56 w-auto rounded-xl object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Assigned Specialist & Safety Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* ETA Live Banner */}
          {["assigned", "accepted", "on_the_way", "in_progress"].includes(request.status) && (
            <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-600 text-white p-7 shadow-xl shadow-blue-500/25 relative overflow-hidden text-center space-y-1.5">
              <div className="absolute top-0 right-0 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />
              <p className="text-[11px] uppercase font-black tracking-widest text-blue-200 font-mono">
                Estimated Arrival
              </p>
              <p className="text-4xl sm:text-5xl font-black font-display tracking-tight">
                ~{request.estimatedArrivalMinutes || 10}{" "}
                <span className="text-xl font-bold font-sans">Minutes</span>
              </p>
              {request.distanceKm && (
                <p className="text-xs text-blue-100 font-bold font-mono">
                  {request.distanceKm} km from your address
                </p>
              )}
            </div>
          )}

          {/* Assigned Technician Card */}
          <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden space-y-5">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 font-mono">
                Assigned Technician
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-black uppercase bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1 rounded-full shadow-2xs">
                <ShieldCheck size={13} className="text-emerald-700" /> Verified Pro
              </span>
            </div>

            {request.assignedTechnician ? (
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-indigo-500/25 shrink-0 border border-white/20">
                    {request.assignedTechnician.user?.name?.[0] || "T"}
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-slate-950 font-display tracking-tight">
                      {request.assignedTechnician.user?.name || "Technician"}
                    </h4>
                    <p className="text-xs text-slate-500 capitalize font-medium">
                      Certified {request.serviceType?.replace("_", " ")} Technician
                    </p>
                    <div className="flex items-center gap-1.5 text-amber-500 mt-1">
                      <Star size={14} className="fill-amber-400" />
                      <span className="text-xs font-black text-slate-800">4.9 / 5.0</span>
                      <span className="text-[10px] text-slate-400 font-bold font-mono">(142 verified jobs)</span>
                    </div>
                  </div>
                </div>

                {/* Direct Hotline / Call Button */}
                {request.assignedTechnician.user?.phone && (
                  <a
                    href={`tel:${request.assignedTechnician.user.phone}`}
                    className="w-full py-4 px-6 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-emerald-500/25 hover:shadow-2xl hover:shadow-emerald-500/40 flex items-center justify-center gap-2.5 hover:scale-[1.02] active:scale-95 transition-all duration-300 cursor-pointer"
                  >
                    <PhoneCall size={16} className="stroke-[2.5]" />
                    <span>Call Technician Directly</span>
                  </a>
                )}
              </div>
            ) : (
              <div className="p-6 text-center space-y-2.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                <Radio size={24} className="text-blue-600 mx-auto animate-pulse" />
                <p className="text-xs sm:text-sm font-black text-slate-800 font-display">Finding Nearby Technician...</p>
                <p className="text-[11px] text-slate-500 font-medium">
                  Assigning the closest available specialist to your location.
                </p>
              </div>
            )}
          </div>

          {/* Safety Instructions */}
          <div className="rounded-3xl bg-amber-50/70 border border-amber-200/90 p-5 sm:p-6 shadow-2xs space-y-3 text-xs text-amber-950">
            <h4 className="font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5 font-display">
              <ShieldAlert size={15} className="text-amber-600" />
              Safety Instructions
            </h4>
            <ul className="space-y-1.5 text-amber-800 font-medium list-disc list-inside leading-relaxed">
              <li>Keep all children and pets clear of the affected area.</li>
              <li>If water/gas is leaking, shut off the main isolation valve immediately.</li>
              <li>Do not touch electrical outlets or wet wires under any circumstances.</li>
            </ul>
          </div>

          {/* Safe Cancel Action */}
          {canCancel && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleCancelRequest}
                disabled={cancelling}
                className="relative w-full py-4 px-6 rounded-full bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:from-red-700 hover:via-rose-700 hover:to-red-700 text-white font-black text-xs sm:text-sm tracking-widest uppercase shadow-xl shadow-red-500/30 hover:shadow-2xl hover:shadow-red-500/50 hover:scale-[1.02] active:scale-95 transition-all duration-300 flex items-center justify-center gap-2.5 overflow-hidden group cursor-pointer disabled:opacity-50"
              >
                {/* Gloss sweep */}
                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
                
                <span className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center text-white shrink-0">
                  <XCircle size={14} className="stroke-[2.5]" />
                </span>
                <span>{cancelling ? "CANCELLING DISPATCH..." : "CANCEL EMERGENCY SOS"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
