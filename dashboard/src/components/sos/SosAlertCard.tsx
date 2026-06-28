import { MapPin } from 'lucide-react';
import type { SosEvent } from '../../types/sos';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { formatTimestamp, getGoogleMapsUrl } from '../../lib/utils';

interface SosAlertCardProps {
  event: SosEvent;
  onResolve?: (id: string) => void;
  isResolving?: boolean;
}

const incidentBadgeVariant = {
  SOS: 'danger',
  CRASH: 'warning',
  OVERDUE: 'warning',
  TEST: 'neutral',
} as const;

export function SosAlertCard({ event, onResolve, isResolving }: SosAlertCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Badge variant={incidentBadgeVariant[event.incident_type]}>
            {event.incident_type}
          </Badge>
          <Badge variant={event.status === 'active' ? 'danger' : 'success'}>
            {event.status}
          </Badge>
        </div>
        <span className="text-xs text-gray-500">{formatTimestamp(event.created_at)}</span>
      </div>

      <a
        href={getGoogleMapsUrl(event.latitude, event.longitude)}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-3 flex items-center gap-1 text-sm text-blue-600 hover:underline"
      >
        <MapPin size={13} />
        {event.latitude.toFixed(5)}, {event.longitude.toFixed(5)}
      </a>

      {event.status === 'active' && onResolve && (
        <Button
          variant="primary"
          loading={isResolving}
          onClick={() => onResolve(event.id)}
          className="text-xs"
        >
          Mark Resolved
        </Button>
      )}
    </div>
  );
}
