
import { useEffect } from "react";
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

// Fix default Leaflet marker icons in Vite
const customerIcon = new L.Icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const technicianIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function FitMap({ customerPosition, technicianPosition }) {
  const map = useMap();

  useEffect(() => {
    const points = [customerPosition, technicianPosition].filter(Boolean);

    if (points.length === 2) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
    } else if (points.length === 1) {
      map.setView(points[0], 15);
    }
  }, [map, customerPosition, technicianPosition]);

  return null;
}

export default function TrackingMap({
  customerPosition,
  technicianPosition = null,
}) {
  const defaultCenter = customerPosition || [18.5204, 73.8567];
  const routePoints = technicianPosition
    ? [technicianPosition, customerPosition].filter(Boolean)
    : [];

  return (
    <div className="h-[440px] w-full overflow-hidden rounded-3xl border border-slate-200/90 shadow-inner relative z-0">
      {/* Floating GPS Satellite Telemetry Badge */}
      <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-200/80 shadow-md text-[11px] font-bold text-slate-700 flex items-center gap-2 pointer-events-none">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <span>Live GPS Satellite Stream Active</span>
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {customerPosition && (
          <Marker position={customerPosition} icon={customerIcon}>
            <Popup>Customer service location</Popup>
          </Marker>
        )}

        {technicianPosition && (
          <Marker position={technicianPosition} icon={technicianIcon}>
            <Popup>Technician's latest reported location</Popup>
          </Marker>
        )}

        {routePoints.length === 2 && (
          <Polyline positions={routePoints} color="#2563eb" weight={4} />
        )}

        <FitMap
          customerPosition={customerPosition}
          technicianPosition={technicianPosition}
        />
      </MapContainer>
    </div>
  );
}
