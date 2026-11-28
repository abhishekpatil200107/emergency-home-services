import { useEffect, useRef, useState, useMemo } from "react";
import {
  MapPin,
  Radio,
  Square,
  Navigation,
  RefreshCw,
  Compass,
  Crosshair,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/axios";

// Custom Leaflet icons
const technicianIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const jobIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

// Map Controller for auto-centering or fitting bounds
function MapController({ center, targetPoint }) {
  const map = useMap();

  useEffect(() => {
    if (!center) return;
    if (targetPoint) {
      map.fitBounds([center, targetPoint], { padding: [40, 40], maxZoom: 15 });
    } else {
      map.setView(center, 14, { animate: true });
    }
  }, [map, center, targetPoint]);

  return null;
}

export default function TechnicianLocationSharing({
  technician = null,
  activeJobs = [],
}) {
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState(
    "Click Start GPS Radar to broadcast your real-time vehicle coordinates to active calls."
  );
  const [lastLocation, setLastLocation] = useState(null);
  const [sending, setSending] = useState(false);

  const watchIdRef = useRef(null);
  const sharingRef = useRef(false);
  const sendingRef = useRef(false);
  const lastSentAtRef = useRef(0);

  // Initial fallback coordinates (stored technician coordinates or Pune default)
  const baseCoordinates = useMemo(() => {
    const rawCoords = technician?.location?.coordinates;
    if (
      Array.isArray(rawCoords) &&
      rawCoords.length === 2 &&
      (rawCoords[0] !== 0 || rawCoords[1] !== 0)
    ) {
      // MongoDB GeoJSON is [longitude, latitude] -> Leaflet wants [latitude, longitude]
      return [rawCoords[1], rawCoords[0]];
    }
    return [18.5204, 73.8567]; // Pune central default
  }, [technician]);

  // Current active map center
  const currentCenter = useMemo(() => {
    if (lastLocation?.latitude && lastLocation?.longitude) {
      return [lastLocation.latitude, lastLocation.longitude];
    }
    return baseCoordinates;
  }, [lastLocation, baseCoordinates]);

  // First active job coordinates for routing
  const primaryJob = activeJobs[0] || null;
  const primaryJobCoords = useMemo(() => {
    if (!primaryJob?.location?.coordinates) return null;
    const coords = primaryJob.location.coordinates;
    if (
      Array.isArray(coords) &&
      coords.length === 2 &&
      (coords[0] !== 0 || coords[1] !== 0)
    ) {
      return [coords[1], coords[0]];
    }
    // Fallback: place customer job slightly offset for visual demonstration if missing
    return [baseCoordinates[0] + 0.008, baseCoordinates[1] + 0.008];
  }, [primaryJob, baseCoordinates]);

  const routePolyline = useMemo(() => {
    if (currentCenter && primaryJobCoords) {
      return [currentCenter, primaryJobCoords];
    }
    return [];
  }, [currentCenter, primaryJobCoords]);

  const stopSharing = () => {
    sharingRef.current = false;

    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setSharing(false);
    setSending(false);
    sendingRef.current = false;
    setMessage("GPS sharing paused. Location updates halted.");
  };

  const broadcastCoordinates = async (latitude, longitude, accuracy = 10) => {
    sendingRef.current = true;
    setSending(true);

    try {
      await api.patch("/technicians/location", {
        latitude,
        longitude,
      });

      lastSentAtRef.current = Date.now();
      setLastLocation({
        latitude,
        longitude,
        accuracy,
        updatedAt: new Date(),
      });

      setMessage(
        `Live coordinates synced at ${new Date().toLocaleTimeString()}.`
      );
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Failed to broadcast coordinates. Verify network connectivity."
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const startSharing = () => {
    if (!navigator.geolocation) {
      setMessage("This device does not support HTML5 geolocation. Using fallback radar.");
      simulatePing();
      return;
    }

    if (sharingRef.current) return;

    sharingRef.current = true;
    setSharing(true);
    setMessage("Acquiring high-accuracy satellite GPS coordinates...");

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        if (!sharingRef.current || sendingRef.current) return;

        const now = Date.now();
        // Rate-limit updates to at most once every 5 seconds
        if (lastSentAtRef.current && now - lastSentAtRef.current < 5000) {
          return;
        }

        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const accuracy = position.coords.accuracy || 15;

        await broadcastCoordinates(latitude, longitude, accuracy);
      },
      (error) => {
        if (!sharingRef.current) return;

        const messages = {
          1: "GPS permission not granted in browser. Click 'Simulate GPS Ping' to test live map updates.",
          2: "GPS signal unavailable. Click 'Simulate GPS Ping' to test.",
          3: "GPS lock timed out. Click 'Simulate GPS Ping' to test.",
        };

        setMessage(messages[error.code] || error.message || "Could not acquire GPS coordinates.");

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }

        sharingRef.current = false;
        setSharing(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
  };

  // Allow manual simulated ping for testing or when browser GPS is blocked
  const simulatePing = async () => {
    const lat = currentCenter[0] + (Math.random() - 0.5) * 0.002;
    const lng = currentCenter[1] + (Math.random() - 0.5) * 0.002;
    await broadcastCoordinates(lat, lng, 8);
    setSharing(true);
  };

  useEffect(() => {
    return () => {
      sharingRef.current = false;
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80 shadow-2xs">
          <Navigation size={20} className={sharing ? "animate-spin text-blue-600" : "text-blue-600"} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-950 font-display">
              Live Vehicle Radar
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                sharing
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-slate-100 text-slate-700 border border-slate-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sharing ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              {sharing ? "Broadcasting Live" : "Standby"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed font-medium">
            Real-time interactive GPS map tracking and broadcast to customer & operations center.
          </p>
        </div>
      </div>

      {/* Embedded Live Leaflet Map */}
      <div className="h-[280px] w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-inner relative z-0">
        {/* Floating live pill over map */}
        <div className="absolute top-2.5 right-2.5 z-10 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-slate-200 shadow-sm text-[10px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5 pointer-events-none">
          <span className={`h-2 w-2 rounded-full ${sharing ? "bg-emerald-500 animate-ping" : "bg-blue-500"}`} />
          <span>{sharing ? "GPS Active" : "Map Ready"}</span>
        </div>

        <MapContainer
          center={currentCenter}
          zoom={14}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Technician Marker */}
          <Marker position={currentCenter} icon={technicianIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-slate-900">Your Current Location</p>
                <p className="text-slate-500">
                  {lastLocation
                    ? `Accuracy: ±${Math.round(lastLocation.accuracy)}m`
                    : "Base coordinates"}
                </p>
              </div>
            </Popup>
          </Marker>

          {/* Active Job Marker */}
          {primaryJobCoords && (
            <Marker position={primaryJobCoords} icon={jobIcon}>
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-slate-900">
                    {primaryJob?.serviceType?.replaceAll("_", " ").toUpperCase() || "JOB DESTINATION"}
                  </p>
                  <p className="text-slate-600">{primaryJob?.address || "Customer Location"}</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Route Line */}
          {routePolyline.length === 2 && (
            <Polyline positions={routePolyline} color="#2563eb" weight={3} dashArray="6, 6" />
          )}

          <MapController center={currentCenter} targetPoint={primaryJobCoords} />
        </MapContainer>
      </div>

      {/* Status Message */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-start gap-2.5 text-xs text-slate-700 font-medium">
        <Radio
          size={16}
          className={`shrink-0 mt-0.5 ${
            sharing ? "text-emerald-600 animate-pulse" : "text-slate-400"
          }`}
        />
        <p className="leading-relaxed">{message}</p>
      </div>

      {/* Coordinates readout */}
      {lastLocation && (
        <div className="space-y-1 p-3 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-950 font-mono">
          <p className="flex items-center gap-1.5 font-bold">
            <MapPin size={13} className="text-blue-600 shrink-0" />
            <span>
              Lat: {lastLocation.latitude.toFixed(6)}, Lng: {lastLocation.longitude.toFixed(6)}
            </span>
          </p>
          <p className="text-[11px] text-blue-800">
            Accuracy: ±{Math.round(lastLocation.accuracy)}m | Synced: {lastLocation.updatedAt.toLocaleTimeString()}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2">
        {!sharing ? (
          <button
            type="button"
            onClick={startSharing}
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-blue-500/25 hover:scale-[1.02] active:scale-95 transition-all duration-200 disabled:opacity-50 cursor-pointer font-display"
          >
            <Navigation size={15} />
            <span>Start Live GPS Radar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopSharing}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-300 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-800 shadow-2xs hover:scale-[1.02] active:scale-95 transition cursor-pointer font-display"
          >
            <Square size={14} className="text-red-600" />
            <span>Pause GPS Radar Broadcast</span>
          </button>
        )}

        {/* Quick Test / Simulate Location Button */}
        <button
          type="button"
          onClick={simulatePing}
          disabled={sending}
          className="w-full py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-slate-200/80 active:scale-95 cursor-pointer font-display"
          title="Click to test live map ping without waiting for hardware GPS"
        >
          <Crosshair size={13} className="text-blue-600" />
          <span>Simulate GPS Broadcast Ping</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed text-center">
        Keep browser active during travel. Your GPS ping is broadcasted directly to customers and admin dispatch.
      </p>
    </section>
  );
}