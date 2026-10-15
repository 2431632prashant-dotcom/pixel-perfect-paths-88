import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function TripMap({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { scrollWheelZoom: false }).setView([lat, lng], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    L.circleMarker([lat, lng], { radius: 10, color: "#E2693B", fillOpacity: 0.8 }).addTo(map).bindPopup(label).openPopup();
    return () => { map.remove(); };
  }, [lat, lng, label]);
  return <div ref={ref} className="relative z-0 h-64 w-full overflow-hidden rounded-xl" />;
}
