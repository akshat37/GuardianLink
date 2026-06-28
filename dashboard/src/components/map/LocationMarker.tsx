import { Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { useRiderStore } from '../../store/riderStore';
import { formatTimestamp } from '../../lib/utils';

const riderIcon = L.divIcon({
  html: '<div style="font-size:28px;line-height:1;">🏍️</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const sosIcon = L.divIcon({
  html: `<div style="
    width:24px;height:24px;
    border-radius:50%;
    background:#D32F2F;
    animation:sos-pulse 1.5s ease-in-out infinite;
    box-shadow:0 0 0 4px rgba(211,47,47,0.4);
  "></div>`,
  className: '',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export function LocationMarker() {
  const { location, activeSos, riderName } = useRiderStore();

  return (
    <>
      {location && (
        <Marker position={[location.latitude, location.longitude]} icon={riderIcon}>
          <Popup>
            <strong>{riderName ?? 'Rider'}</strong>
            <br />
            Last seen: {formatTimestamp(location.updated_at)}
            <br />
            Battery: {location.battery_level !== null ? `${location.battery_level}%` : 'Unknown'}
          </Popup>
        </Marker>
      )}
      {activeSos && (
        <>
          <Marker position={[activeSos.latitude, activeSos.longitude]} icon={sosIcon}>
            <Popup>
              <strong>SOS Alert</strong>
              <br />
              Time: {formatTimestamp(activeSos.created_at)}
              <br />
              Type: {activeSos.incident_type}
            </Popup>
          </Marker>
          <Circle
            center={[activeSos.latitude, activeSos.longitude]}
            radius={50}
            pathOptions={{ color: '#D32F2F', fillColor: '#D32F2F', fillOpacity: 0.15 }}
          />
        </>
      )}
    </>
  );
}
