import { PhoneCall, MapPin, CheckCircle, AlertTriangle } from 'lucide-react';
import { useSosAlerts } from '../../hooks/useSosAlerts';
import { useRiderStore } from '../../store/riderStore';
import { formatTimestamp, getGoogleMapsUrl } from '../../lib/utils';
import { Button } from '../ui/Button';

export function SosAlertBanner() {
  const { activeSos, resolveAlert, isResolving } = useSosAlerts();
  const { riderPhone, riderName } = useRiderStore();

  if (!activeSos) return null;

  const mapsUrl = getGoogleMapsUrl(activeSos.latitude, activeSos.longitude);
  const displayName = riderName ?? 'Rider';

  return (
    <div
      className="rounded-xl text-white overflow-hidden"
      style={{ background: '#C62828', boxShadow: '0 0 24px rgba(198,40,40,0.45)' }}
      role="alert"
      aria-live="assertive"
    >
      {/* Header bar */}
      <div className="flex items-center gap-2 bg-black/20 px-4 py-2.5">
        <AlertTriangle size={16} className="shrink-0 animate-pulse" />
        <span className="font-bold tracking-wide text-sm">SOS ALERT</span>
        <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-medium">
          {activeSos.incident_type}
        </span>
        <span className="ml-auto text-xs opacity-70">{formatTimestamp(activeSos.created_at)}</span>
      </div>

      {/* Body */}
      <div className="px-4 py-3 space-y-3">
        <div className="flex items-start gap-1.5">
          <MapPin size={13} className="mt-0.5 shrink-0 opacity-80" />
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm underline opacity-90 hover:opacity-100 leading-snug"
          >
            {activeSos.latitude.toFixed(5)}, {activeSos.longitude.toFixed(5)}
            <span className="ml-1 text-xs opacity-70">— Open in Maps</span>
          </a>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2">
          {/* Resolve — full width, prominent green */}
          <button
            onClick={() => void resolveAlert(activeSos.id)}
            disabled={isResolving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-500 px-4 py-2.5 text-sm font-bold text-white shadow transition-colors hover:bg-green-600 active:bg-green-700 disabled:opacity-60"
          >
            <CheckCircle size={16} />
            {isResolving ? 'Resolving…' : `Mark ${displayName} as Safe`}
          </button>

          {/* Call button — secondary */}
          {riderPhone && (
            <a href={`tel:${riderPhone}`} className="block">
              <Button
                variant="secondary"
                className="w-full gap-2 bg-white/15 text-white hover:bg-white/25 border-0"
              >
                <PhoneCall size={14} />
                Call {displayName}
              </Button>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
