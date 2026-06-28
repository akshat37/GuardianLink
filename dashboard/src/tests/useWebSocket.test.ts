import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useRiderStore } from '../store/riderStore';
import { useSocketStore } from '../store/socketStore';
import { useAuthStore } from '../store/authStore';

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  url: string;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readyState = 0;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
    // Simulate async open
    setTimeout(() => {
      this.readyState = 1;
      this.onopen?.();
    }, 0);
  }

  close() {
    this.readyState = 3;
    this.onclose?.();
  }

  send(_data: string) {}
}

beforeEach(() => {
  MockWebSocket.instances = [];
  vi.stubGlobal('WebSocket', MockWebSocket);
  // Set token directly in the auth store (the hook reads from the store, not localStorage)
  useAuthStore.setState({ token: 'test-jwt', isAuthenticated: true, user: null, riderId: null });
  useRiderStore.setState({ activeSos: null, location: null, isOnline: false, riderName: null, riderPhone: null, sosHistory: [] });
  useSocketStore.setState({ isConnected: false, isReconnecting: false, lastMessageAt: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  vi.useRealTimers();
});

describe('useWebSocket', () => {
  it('connects on mount with correct URL', async () => {
    vi.useFakeTimers();
    const { unmount } = renderHook(() => useWebSocket('rider-123'));
    await act(async () => { vi.advanceTimersByTime(10); });
    expect(MockWebSocket.instances.length).toBeGreaterThan(0);
    expect(MockWebSocket.instances[0].url).toContain('rider-123');
    expect(MockWebSocket.instances[0].url).toContain('token=test-jwt');
    unmount();
  });

  it('LOCATION_UPDATE message updates riderStore', async () => {
    vi.useFakeTimers();
    const { unmount } = renderHook(() => useWebSocket('rider-123'));
    await act(async () => { vi.advanceTimersByTime(10); });
    const ws = MockWebSocket.instances[0];

    act(() => {
      ws.onmessage?.({
        data: JSON.stringify({
          type: 'LOCATION_UPDATE',
          data: { latitude: 19.076, longitude: 72.877, battery_level: 70, accuracy: null, updated_at: new Date().toISOString() },
          timestamp: new Date().toISOString(),
        }),
      });
    });

    expect(useRiderStore.getState().location?.latitude).toBe(19.076);
    unmount();
  });

  it('SOS_ALERT message sets activeSos in riderStore', async () => {
    vi.useFakeTimers();
    const { unmount } = renderHook(() => useWebSocket('rider-123'));
    await act(async () => { vi.advanceTimersByTime(10); });
    const ws = MockWebSocket.instances[0];

    act(() => {
      ws.onmessage?.({
        data: JSON.stringify({
          type: 'SOS_ALERT',
          data: {
            id: 'sos-1', rider_id: 'rider-123', latitude: 19, longitude: 72,
            incident_type: 'SOS', status: 'active', device_battery: null,
            sms_sent: false, created_at: new Date().toISOString(), resolved_at: null,
          },
          timestamp: new Date().toISOString(),
        }),
      });
    });

    expect(useRiderStore.getState().activeSos?.id).toBe('sos-1');
    unmount();
  });

  it('SOS_RESOLVED message clears activeSos', async () => {
    vi.useFakeTimers();
    useRiderStore.setState({
      activeSos: {
        id: 'sos-1', rider_id: 'r', latitude: 0, longitude: 0,
        incident_type: 'SOS', status: 'active', device_battery: null,
        sms_sent: false, created_at: '', resolved_at: null,
      },
    });
    const { unmount } = renderHook(() => useWebSocket('rider-123'));
    await act(async () => { vi.advanceTimersByTime(10); });
    const ws = MockWebSocket.instances[0];

    act(() => {
      ws.onmessage?.({
        data: JSON.stringify({
          type: 'SOS_RESOLVED',
          data: { id: 'sos-1' },
          timestamp: new Date().toISOString(),
        }),
      });
    });

    expect(useRiderStore.getState().activeSos).toBeNull();
    unmount();
  });

  it('reconnects after disconnect with backoff', async () => {
    vi.useFakeTimers();
    const { unmount } = renderHook(() => useWebSocket('rider-123'));
    await act(async () => { vi.advanceTimersByTime(10); });

    act(() => { MockWebSocket.instances[0].close(); });
    expect(useSocketStore.getState().isConnected).toBe(false);

    await act(async () => { vi.advanceTimersByTime(1100); });
    expect(MockWebSocket.instances.length).toBeGreaterThanOrEqual(2);
    unmount();
  });
});
