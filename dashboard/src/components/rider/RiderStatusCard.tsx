import { formatDistanceToNow } from 'date-fns';
import { useRiderStore } from '../../store/riderStore';
import { Card } from '../ui/Card';
import { cn } from '../../lib/utils';

function BatteryIndicator({ level }: { level: number | null }) {
  if (level === null) return <span className="text-gray-400 text-sm">Battery unknown</span>;

  const color =
    level > 50 ? 'text-green-600' : level > 20 ? 'text-amber-500' : 'text-red-600';

  return (
    <span className={cn('text-sm font-medium', color)}>
      {level < 20 ? '🪫' : '🔋'} {level}%
      {level < 20 && <span className="ml-1 text-xs text-red-500">Low battery</span>}
    </span>
  );
}

export function RiderStatusCard() {
  const { riderName, isOnline, location } = useRiderStore();

  const lastSeen = location?.updated_at
    ? formatDistanceToNow(new Date(location.updated_at), { addSuffix: true })
    : 'Unknown';

  return (
    <Card title="Rider Status">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-gray-800">{riderName ?? 'Rider'}</span>
          <span className="flex items-center gap-1.5 text-sm">
            <span
              className={cn(
                'h-2.5 w-2.5 rounded-full',
                isOnline ? 'bg-green-500' : 'bg-gray-400'
              )}
            />
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="text-sm text-gray-500">
          Last seen: <span className="text-gray-700">{lastSeen}</span>
        </div>

        <BatteryIndicator level={location?.battery_level ?? null} />
      </div>
    </Card>
  );
}
