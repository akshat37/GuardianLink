import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Play, Square, CheckCircle, AlertTriangle, MapPin, Battery, Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/utils';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

type ShiftState = 'IDLE' | 'ON_SHIFT' | 'SOS_ACTIVE' | 'RESOLVED';

interface LogEntry {
  id: number;
  time: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'sos';
}

interface Contact {
  id: string;
  name: string;
  phone: string;
  relationship: string | null;
}

const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

function LocationPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function RiderSim() {
  const { user } = useAuthStore();
  const [shiftState, setShiftState] = useState<ShiftState>('IDLE');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [battery, setBattery] = useState(85);
  const [countdown, setCountdown] = useState(-1);
  const [activeSosId, setActiveSosId] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [sosPreview, setSosPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const logIdRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const locationRef = useRef(location);

  useEffect(() => { locationRef.current = location; }, [location]);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  useEffect(() => {
    api.get<Contact[]>('/users/contacts').then((r) => setContacts(r.data)).catch(() => {});
  }, []);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLog((prev) => [
      { id: ++logIdRef.current, time: new Date().toLocaleTimeString(), message, type },
      ...prev,
    ].slice(0, 60));
  }, []);

  const sendLocation = useCallback(async (lat: number, lng: number, silent = false) => {
    try {
      await api.post('/location/update', {
        latitude: lat,
        longitude: lng,
        battery_level: battery,
        accuracy: 12,
      });
      if (!silent) addLog(`Location sent: ${lat.toFixed(4)}, ${lng.toFixed(4)}`, 'success');
    } catch {
      addLog('Location update failed', 'error');
    }
  }, [battery, addLog]);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setLocation({ lat, lng });
    addLog(`Pin set: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    if (shiftState === 'ON_SHIFT' || shiftState === 'SOS_ACTIVE') {
      void sendLocation(lat, lng);
    }
  }, [shiftState, sendLocation, addLog]);

  const startShift = async () => {
    if (!location) { toast.error('Click the map to set your location first'); return; }
    setShiftState('ON_SHIFT');
    addLog('Shift started — sending location every 30 s', 'success');
    await sendLocation(location.lat, location.lng);
    intervalRef.current = setInterval(() => {
      const loc = locationRef.current;
      if (loc) void sendLocation(loc.lat, loc.lng, true);
    }, 30_000);
  };

  const endShift = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setShiftState('IDLE');
    addLog('Shift ended');
  };

  // SOS countdown
  useEffect(() => {
    if (countdown < 0) return;
    if (countdown === 0) { void fireSos(); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]); // eslint-disable-line react-hooks/exhaustive-deps

  const initiateSos = () => {
    if (!location) { toast.error('Click the map to set your location first'); return; }
    setCountdown(3);
    addLog('SOS countdown started — tap again to cancel');
  };

  const cancelCountdown = () => {
    setCountdown(-1);
    addLog('SOS countdown cancelled');
  };

  const fireSos = async () => {
    setCountdown(-1);
    setLoading(true);
    addLog('🚨 SOS fired! Alerting family dashboard…', 'sos');
    try {
      const resp = await api.post<{
        id: string; latitude: number; longitude: number;
        incident_type: string; status: string; created_at: string;
      }>('/sos', {
        latitude: location!.lat,
        longitude: location!.lng,
        incident_type: 'SOS',
        device_battery: battery,
      });

      setActiveSosId(resp.data.id);
      setShiftState('SOS_ACTIVE');
      addLog('SOS saved + broadcast to dashboard via WebSocket', 'sos');

      // Build SMS preview
      const mapsLink = `https://maps.google.com/?q=${location!.lat.toFixed(6)},${location!.lng.toFixed(6)}`;
      const time = new Date().toLocaleString('en-IN');
      const smsBody =
        `GUARDIANLINK SOS ALERT\n` +
        `Rider: ${user?.phone ?? 'Unknown'}\n` +
        `Time: ${time}\n` +
        `Location: ${mapsLink}\n` +
        `Call them or share with police.`;
      setSosPreview(smsBody);

      if (contacts.length > 0) {
        contacts.forEach((c) => addLog(`SMS → ${c.name} (${c.phone})`, 'info'));
      } else {
        addLog('No emergency contacts — SMS skipped. Add contacts to test SMS.', 'error');
      }
    } catch {
      addLog('SOS request failed', 'error');
      toast.error('SOS failed — check backend');
    } finally {
      setLoading(false);
    }
  };

  const confirmSafe = async () => {
    if (!activeSosId) return;
    setLoading(true);
    try {
      await api.put(`/sos/${activeSosId}/resolve`);
      setShiftState('RESOLVED');
      setActiveSosId(null);
      setSosPreview(null);
      if (intervalRef.current) clearInterval(intervalRef.current);
      addLog('✅ Marked safe — SOS resolved on dashboard', 'success');
    } catch {
      addLog('Resolve failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const stateColor: Record<ShiftState, string> = {
    IDLE: 'bg-gray-100 text-gray-600',
    ON_SHIFT: 'bg-green-100 text-green-700',
    SOS_ACTIVE: 'bg-red-100 text-red-700',
    RESOLVED: 'bg-blue-100 text-blue-700',
  };

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Map */}
      <div className="flex-1 md:flex-[3]" style={{ minHeight: '400px' }}>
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
          <LocationPicker onPick={handleMapClick} />
          {location && <Marker position={[location.lat, location.lng]} />}
        </MapContainer>
      </div>

      {/* Control panel */}
      <div className="w-full md:w-80 lg:w-96 flex-shrink-0 overflow-y-auto border-l border-gray-200 bg-gray-50 p-4 space-y-3">

        {/* Header */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <p className="font-semibold text-gray-900 text-sm">Rider Simulator</p>
            <p className="text-xs text-gray-500">{user?.phone}</p>
          </div>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', stateColor[shiftState])}>
            {shiftState.replace('_', ' ')}
          </span>
        </div>

        {/* Map hint */}
        {!location && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <MapPin size={13} className="shrink-0" />
            Click anywhere on the map to place your rider pin
          </div>
        )}

        {/* SOS button */}
        <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white p-4">
          <button
            disabled={loading || shiftState === 'IDLE' || shiftState === 'RESOLVED'}
            onClick={countdown >= 0 ? cancelCountdown : initiateSos}
            className={cn(
              'h-28 w-28 rounded-full font-bold text-white text-2xl shadow-lg transition-all select-none',
              shiftState === 'SOS_ACTIVE'
                ? 'bg-green-600 cursor-default'
                : countdown >= 0
                ? 'animate-pulse bg-red-800'
                : shiftState === 'IDLE' || shiftState === 'RESOLVED'
                ? 'cursor-not-allowed bg-gray-300'
                : 'bg-red-700 hover:bg-red-800 active:scale-95',
            )}
          >
            {shiftState === 'SOS_ACTIVE' ? '✓ SENT' : countdown >= 0 ? String(countdown) : 'SOS'}
          </button>

          {countdown >= 0 && (
            <p className="text-xs text-gray-500">Tap again to cancel</p>
          )}
          {shiftState === 'ON_SHIFT' && countdown < 0 && (
            <p className="text-xs text-gray-400">Tap SOS to trigger emergency alert</p>
          )}
          {shiftState === 'SOS_ACTIVE' && (
            <Button
              variant="primary"
              className="w-full gap-2 bg-green-600 hover:bg-green-700"
              loading={loading}
              onClick={() => void confirmSafe()}
            >
              <CheckCircle size={15} /> I'm Safe
            </Button>
          )}
        </div>

        {/* Shift controls */}
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Shift</h3>
          {(shiftState === 'IDLE' || shiftState === 'RESOLVED') && (
            <Button variant="primary" className="w-full gap-2" onClick={() => void startShift()}>
              <Play size={14} /> Start Shift
            </Button>
          )}
          {shiftState === 'ON_SHIFT' && (
            <>
              <Button variant="secondary" className="w-full gap-2" onClick={endShift}>
                <Square size={14} /> End Shift
              </Button>
              <p className="mt-2 text-xs text-gray-400">
                <Clock size={11} className="mr-1 inline" />
                Auto-sending location every 30 s
              </p>
            </>
          )}
        </div>

        {/* Battery */}
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="flex items-center gap-1 font-medium text-gray-700">
              <Battery size={14} /> Battery
            </span>
            <span className={cn('font-semibold tabular-nums', battery < 20 ? 'text-red-600' : 'text-green-600')}>
              {battery}%
            </span>
          </div>
          <input
            type="range" min={0} max={100} value={battery}
            onChange={(e) => setBattery(Number(e.target.value))}
            className="w-full accent-red-600"
          />
        </div>

        {/* SMS preview */}
        {sosPreview && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3">
            <h3 className="mb-1 flex items-center gap-1 text-sm font-semibold text-red-700">
              <AlertTriangle size={13} /> SMS Preview
            </h3>
            <p className="mb-2 text-xs text-gray-500">
              Would be sent to {contacts.length} contact{contacts.length !== 1 ? 's' : ''}:
            </p>
            <pre className="whitespace-pre-wrap rounded border border-red-100 bg-white p-2 text-xs text-gray-700">
              {sosPreview}
            </pre>
          </div>
        )}

        {/* Contacts */}
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <h3 className="mb-2 text-sm font-semibold text-gray-700">
            Emergency Contacts ({contacts.length}/5)
          </h3>
          {contacts.length === 0 ? (
            <p className="text-xs text-red-500">
              ⚠ No contacts — SOS SMS won't be sent. Add via the API or a future contacts UI.
            </p>
          ) : (
            <div className="space-y-1">
              {contacts.map((c) => (
                <div key={c.id} className="flex justify-between text-xs">
                  <span className="font-medium text-gray-700">{c.name}</span>
                  <span className="text-gray-500">{c.phone}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity log */}
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Activity Log</h3>
          {log.length === 0 ? (
            <p className="text-xs text-gray-400">No activity yet</p>
          ) : (
            <div className="max-h-52 space-y-1 overflow-y-auto">
              {log.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    'text-xs',
                    entry.type === 'sos' && 'font-semibold text-red-700',
                    entry.type === 'success' && 'text-green-700',
                    entry.type === 'error' && 'text-red-500',
                    entry.type === 'info' && 'text-gray-600',
                  )}
                >
                  <span className="text-gray-400 tabular-nums">{entry.time}</span>{' '}
                  {entry.message}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
