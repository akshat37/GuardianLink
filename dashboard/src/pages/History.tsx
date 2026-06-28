import React, { useEffect, useState } from 'react';
import { ExternalLink, ChevronDown, ChevronUp, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { sosApi } from '../lib/api';
import { useRiderStore } from '../store/riderStore';
import type { SosEvent } from '../types/sos';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { formatTimestamp, getGoogleMapsUrl, reverseGeocode } from '../lib/utils';
import { formatDuration, intervalToDuration } from 'date-fns';

const PAGE_SIZE = 20;

const incidentVariant = {
  SOS: 'danger',
  CRASH: 'warning',
  OVERDUE: 'warning',
  TEST: 'neutral',
} as const;

function calcDuration(event: SosEvent): string {
  if (!event.resolved_at) return 'Ongoing';
  const dur = intervalToDuration({
    start: new Date(event.created_at),
    end: new Date(event.resolved_at),
  });
  return formatDuration(dur, { format: ['hours', 'minutes', 'seconds'] }) || '< 1s';
}

export default function History() {
  const { sosHistory, setSosHistory } = useRiderStore();
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [geocoded, setGeococed] = useState<Record<string, string>>({});

  useEffect(() => {
    setLoading(true);
    sosApi
      .getHistory(1, PAGE_SIZE)
      .then((r) => {
        setSosHistory(r.data);
        setHasMore(r.data.length === PAGE_SIZE);
      })
      .finally(() => setLoading(false));
  }, [setSosHistory]);

  const loadMore = () => {
    const nextPage = page + 1;
    sosApi.getHistory(nextPage, PAGE_SIZE).then((r) => {
      setSosHistory([...sosHistory, ...r.data]);
      setHasMore(r.data.length === PAGE_SIZE);
      setPage(nextPage);
    });
  };

  const toggleExpand = async (event: SosEvent) => {
    if (expandedId === event.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(event.id);
    const key = `${event.latitude},${event.longitude}`;
    if (!geocoded[key]) {
      const addr = await reverseGeocode(event.latitude, event.longitude);
      setGeococed((prev) => ({ ...prev, [key]: addr }));
    }
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('GuardianLink — SOS History', 14, 18);

    autoTable(doc, {
      startY: 26,
      head: [['Date', 'Type', 'Coordinates', 'Status', 'Duration']],
      body: sosHistory.map((e) => [
        formatTimestamp(e.created_at),
        e.incident_type,
        `${e.latitude}, ${e.longitude}`,
        e.status,
        calcDuration(e),
      ]),
    });

    doc.save('guardianlink-sos-history.pdf');
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">SOS History</h1>
        <Button variant="secondary" className="gap-1.5" onClick={exportPdf}>
          <Download size={14} />
          Export PDF
        </Button>
      </div>

      {sosHistory.length === 0 ? (
        <p className="py-12 text-center text-gray-500">No SOS events recorded</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3 text-left">Date / Time</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Location</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Duration</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sosHistory.map((event) => (
                <React.Fragment key={event.id}>
                  <tr
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => void toggleExpand(event)}
                  >
                    <td className="px-4 py-3 text-gray-700">{formatTimestamp(event.created_at)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={incidentVariant[event.incident_type]}>
                        {event.incident_type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">
                      {event.latitude.toFixed(4)}, {event.longitude.toFixed(4)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={event.status === 'resolved' ? 'success' : 'danger'}>
                        {event.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{calcDuration(event)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <a
                          href={getGoogleMapsUrl(event.latitude, event.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink size={12} />
                          Map
                        </a>
                        {expandedId === event.id ? (
                          <ChevronUp size={14} className="text-gray-400" />
                        ) : (
                          <ChevronDown size={14} className="text-gray-400" />
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedId === event.id && (
                    <tr className="bg-gray-50">
                      <td colSpan={6} className="px-4 py-3 text-xs text-gray-600">
                        <div className="space-y-1">
                          <div><strong>Full coords:</strong> {event.latitude}, {event.longitude}</div>
                          <div>
                            <strong>Address:</strong>{' '}
                            {geocoded[`${event.latitude},${event.longitude}`] ?? 'Loading...'}
                          </div>
                          <div><strong>SMS sent to:</strong> {event.sms_sent ? (event.sms_sent_to ?? 'Yes') : 'No'}</div>
                          <div><strong>Battery:</strong> {event.device_battery !== null ? `${event.device_battery}%` : 'Unknown'}</div>
                          {event.resolved_at && (
                            <div><strong>Resolved at:</strong> {formatTimestamp(event.resolved_at)}</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasMore && (
        <div className="mt-4 text-center">
          <Button variant="secondary" onClick={loadMore}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
