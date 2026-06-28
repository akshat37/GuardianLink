import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useRiderStore } from '../../store/riderStore';
import { LocationMarker } from './LocationMarker';

// Fix Leaflet default icon path issue with Vite bundler
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

function MapController() {
  const map = useMap();
  const location = useRiderStore((s) => s.location);

  useEffect(() => {
    if (location) {
      map.setView([location.latitude, location.longitude], 15, { animate: true });
    }
  }, [map, location]);

  return null;
}

export function RiderMap() {
  return (
    <MapContainer
      center={INDIA_CENTER}
      zoom={5}
      className="h-full w-full min-h-[400px]"
      style={{ zIndex: 0 }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MapController />
      <LocationMarker />
    </MapContainer>
  );
}
