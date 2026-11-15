import { useEffect, useRef, useState } from "react";
import { MapPin, Radio, Square, Navigation, RefreshCw, Compass } from "lucide-react";
import api from "../api/axios";

export default function TechnicianLocationSharing() {
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState(
    "Click Start GPS Radar to broadcast your real-time transit location to active emergency calls."
  );
  const [lastLocation, setLastLocation] = useState(null);
  const [sending, setSending] = useState(false);

  const watchIdRef = useRef(null);
  const sharingRef = useRef(false);
  const sendingRef = useRef(false);
  const lastSentAtRef = useRef(0);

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

  const startSharing = () => {
    if (!navigator.geolocation) {
      setMessage("This device does not support HTML5 geolocation services.");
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

        // Send immediately, then at most once every 5 seconds.
        if (lastSentAtRef.current && now - lastSentAtRef.current < 5000) {
          return;
        }

        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const accuracy = position.coords.accuracy;

        sendingRef.current = true;
        setSending(true);
        setMessage(
          `GPS lock acquired (accuracy ±${Math.round(accuracy)}m). Broadcasting to dispatch room...`
        );

        try {
          await api.patch("/technicians/location", {
            latitude,
            longitude,
          });

          if (!sharingRef.current) return;

          lastSentAtRef.current = Date.now();
          setLastLocation({
            latitude,
            longitude,
            accuracy,
            updatedAt: new Date(),
          });

          setMessage(
            `Live coordinates synced successfully at ${new Date().toLocaleTimeString()}.`
          );
        } catch (error) {
          if (sharingRef.current) {
            setMessage(
              error.response?.data?.message ||
                "Failed to broadcast coordinates. Verify network connectivity."
            );
          }
        } finally {
          sendingRef.current = false;
          setSending(false);
        }
      },
      (error) => {
        if (!sharingRef.current) return;

        const messages = {
          1: "Location permission denied. Please allow GPS access in browser settings.",
          2: "GPS signal unavailable. Please ensure location services are enabled on device.",
          3: "GPS lock timed out. Retrying with network signal.",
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
        maximumAge: 0,
        timeout: 20000,
      }
    );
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
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20">
          <Navigation size={20} className={sharing ? "animate-spin" : ""} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Live Vehicle Radar
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                sharing
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sharing ? "bg-emerald-500 animate-ping" : "bg-slate-400"
                }`}
              />
              {sharing ? "Broadcasting" : "Standby"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
            Streams your real-time vehicle GPS coordinates to the customer Leaflet tracker and Admin HQ.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
        <Radio
          size={16}
          className={`shrink-0 mt-0.5 ${
            sharing ? "text-emerald-600 animate-pulse" : "text-slate-400"
          }`}
        />
        <p className="leading-relaxed">{message}</p>
      </div>

      {lastLocation && (
        <div className="space-y-1.5 p-3 rounded-2xl bg-blue-50/50 border border-blue-100 text-xs text-blue-900 font-mono">
          <p className="flex items-center gap-1.5">
            <MapPin size={13} className="text-blue-600 shrink-0" />
            <span>
              Lat: {lastLocation.latitude.toFixed(6)}, Lng: {lastLocation.longitude.toFixed(6)}
            </span>
          </p>
          <p className="text-[11px] text-blue-700/80">
            Accuracy: ±{Math.round(lastLocation.accuracy)}m • Synced: {lastLocation.updatedAt.toLocaleTimeString()}
          </p>
        </div>
      )}

      <div>
        {!sharing ? (
          <button
            type="button"
            onClick={startSharing}
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-blue-500/20 hover:from-blue-500 hover:to-indigo-500 transition disabled:opacity-50"
          >
            <Navigation size={15} />
            <span>Start Live GPS Radar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopSharing}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-slate-900 transition"
          >
            <Square size={14} />
            <span>Pause GPS Radar Broadcast</span>
          </button>
        )}
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed text-center">
        Keep browser active during emergency travel. Coordinates are cached and rate-limited to avoid battery drain.
      </p>
    </section>
  );
}
