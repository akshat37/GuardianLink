import { Phone } from 'lucide-react';
import { useRiderStore } from '../../store/riderStore';
import { Card } from '../ui/Card';

export function RiderContactInfo() {
  const { riderPhone, riderName } = useRiderStore();

  return (
    <Card title="Contact">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">{riderPhone ?? 'No phone on file'}</span>
        {riderPhone && (
          <a
            href={`tel:${riderPhone}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-safe px-3 py-2 text-sm font-semibold text-white hover:bg-safe-light transition-colors"
          >
            <Phone size={14} />
            Call {riderName ?? 'Rider'}
          </a>
        )}
      </div>
    </Card>
  );
}
