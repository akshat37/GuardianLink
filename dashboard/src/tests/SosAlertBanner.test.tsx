import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SosAlertBanner } from '../components/sos/SosAlertBanner';
import { useRiderStore } from '../store/riderStore';
import type { SosEvent } from '../types/sos';

const mockSosEvent: SosEvent = {
  id: 'sos-123',
  rider_id: 'rider-456',
  latitude: 19.076,
  longitude: 72.8777,
  incident_type: 'SOS',
  status: 'active',
  device_battery: 80,
  sms_sent: true,
  created_at: new Date().toISOString(),
  resolved_at: null,
};

const mockResolveAlert = vi.fn();

vi.mock('../hooks/useSosAlerts', () => ({
  useSosAlerts: () => ({
    get activeSos() {
      return useRiderStore.getState().activeSos;
    },
    sosHistory: [],
    resolveAlert: mockResolveAlert,
    isResolving: false,
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  useRiderStore.setState({
    activeSos: null,
    riderName: 'Test Rider',
    riderPhone: '+919876543210',
    sosHistory: [],
    location: null,
    isOnline: false,
  });
});

describe('SosAlertBanner', () => {
  it('renders when activeSos is not null', () => {
    useRiderStore.setState({ activeSos: mockSosEvent });
    render(<SosAlertBanner />);
    expect(screen.getByText(/SOS ALERT/i)).toBeInTheDocument();
  });

  it('does NOT render when activeSos is null', () => {
    useRiderStore.setState({ activeSos: null });
    render(<SosAlertBanner />);
    expect(screen.queryByText(/SOS ALERT/i)).not.toBeInTheDocument();
  });

  it('Call Rider renders correct tel: href', () => {
    useRiderStore.setState({ activeSos: mockSosEvent, riderPhone: '+919876543210' });
    render(<SosAlertBanner />);
    const callLink = screen.getByRole('link', { name: /call/i });
    expect(callLink).toHaveAttribute('href', 'tel:+919876543210');
  });

  it('Mark as Resolved button calls resolveAlert with correct sosId', () => {
    useRiderStore.setState({ activeSos: mockSosEvent });
    render(<SosAlertBanner />);
    const btn = screen.getByRole('button', { name: /mark as resolved/i });
    fireEvent.click(btn);
    expect(mockResolveAlert).toHaveBeenCalledWith('sos-123');
  });
});
