import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Clock, Smartphone, Users } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuthStore } from '../store/authStore';
import { useRiderStore } from '../store/riderStore';
import { useSocketStore } from '../store/socketStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { sosApi, locationApi } from '../lib/api';
import { RiderMap } from '../components/map/RiderMap';
import { SosAlertBanner } from '../components/sos/SosAlertBanner';
import { RiderStatusCard } from '../components/rider/RiderStatusCard';
import { RiderContactInfo } from '../components/rider/RiderContactInfo';
import { Button } from '../components/ui/Button';
import { formatTimestamp, getGoogleMapsUrl } from '../lib/utils';

export default function Dashboard() {
  const { riderId, user } = useAuthStore();
  const { activeSos, setSosHistory, setLocation, riderName, riderPhone, setRiderInfo, location, isOnline } = useRiderStore();
  const { isReconnecting } = useSocketStore();

  useWebSocket(riderId);

  useEffect(() => {
    if (user) {
      setRiderInfo(user.name, user.phone);
    }
  }, [user, setRiderInfo]);

  useEffect(() => {
    if (!riderId) return;
    locationApi.getLatest(riderId).then((r) => setLocation(r.data)).catch(() => {});
    sosApi.getHistory().then((r) => setSosHistory(r.data)).catch(() => {});
  }, [riderId, setLocation, setSosHistory]);

  const handleExportIncidentPdf = () => {
    if (!activeSos) return;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('GuardianLink — Incident Report', 14, 20);
    doc.setFontSize(12);
    doc.text(`Rider: ${riderName ?? 'Unknown'}`, 14, 35);
    doc.text(`Phone: ${riderPhone ?? 'Unknown'}`, 14, 44);
    doc.text(`Incident Type: ${activeSos.incident_type}`, 14, 53);
    doc.text(`Time: ${formatTimestamp(activeSos.created_at)}`, 14, 62);
    doc.text(`GPS: ${activeSos.latitude}, ${activeSos.longitude}`, 14, 71);
    doc.text(`Maps: ${getGoogleMapsUrl(activeSos.latitude, activeSos.longitude)}`, 14, 80);
    doc.text(`Status: ${activeSos.status}`, 14, 89);
    doc.save(`guardianlink-incident-${activeSos.id.slice(0, 8)}.pdf`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {isReconnecting && (
        <div className="bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-amber-900">
          ⚡ Reconnecting to live updates...
        </div>
      )}

      <div className="flex flex-1 min-h-0 flex-col md:flex-row">
        {/* Map panel */}
        <div className="flex-1 md:flex-[3]" style={{ minHeight: '400px' }}>
          <RiderMap />
        </div>

        {/* Side panel */}
        <div className="w-full md:w-80 lg:w-96 flex-shrink-0 overflow-y-auto border-t border-gray-200 bg-gray-50 p-4 md:border-l md:border-t-0">
          <div className="space-y-4">
            {activeSos && <SosAlertBanner />}
            {!location && !isOnline && !activeSos && (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-5 text-center">
                <Smartphone size={28} className="mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium text-gray-600">Waiting for rider</p>
                <p className="mt-1 text-xs text-gray-400">
                  Open the{' '}
                  <Link to="/rider" className="text-danger hover:underline font-medium">
                    Rider Simulator
                  </Link>{' '}
                  in another tab and start a shift.
                </p>
                {riderPhone === null && (
                  <Link to="/contacts" className="mt-3 inline-flex items-center gap-1 text-xs text-danger hover:underline">
                    <Users size={11} /> Add emergency contacts first
                  </Link>
                )}
              </div>
            )}
            <RiderStatusCard />
            <RiderContactInfo />

            {/* Quick actions */}
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">Quick Actions</h3>
              <div className="flex flex-col gap-2">
                <Link to="/history">
                  <Button variant="secondary" className="w-full gap-2">
                    <Clock size={15} />
                    View History
                  </Button>
                </Link>
                {activeSos && (
                  <Button variant="ghost" className="w-full gap-2" onClick={handleExportIncidentPdf}>
                    <FileText size={15} />
                    Share with Police (PDF)
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
