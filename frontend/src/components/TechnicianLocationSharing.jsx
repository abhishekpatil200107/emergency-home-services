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
                  sharing ? "bg-emerald-500" : "bg-slate-400"
                }`}
              />
              {sharing ? "Broadcasting" : "Standby"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed font-medium">
            Streams your real-time vehicle GPS coordinates to customer radar trackers and Admin HQ.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-start gap-2.5 text-xs text-slate-700 font-medium">
        <Radio
          size={16}
          className={`shrink-0 mt-0.5 ${
            sharing ? "text-emerald-600" : "text-slate-400"
          }`}
        />
        <p className="leading-relaxed">{message}</p>
      </div>

      {lastLocation && (
        <div className="space-y-1.5 p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-950 font-mono">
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

      <div>
        {!sharing ? (
          <button
            type="button"
            onClick={startSharing}
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-blue-500/25 hover:scale-[1.02] active:scale-95 transition-all duration-200 disabled:opacity-50"
          >
            <Navigation size={15} />
            <span>Start Live GPS Radar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopSharing}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-300 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-800 shadow-2xs hover:scale-[1.02] active:scale-95 transition"
          >
            <Square size={14} className="text-red-600" />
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
