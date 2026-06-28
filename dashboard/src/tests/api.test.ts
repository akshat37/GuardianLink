import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { authApi, sosApi } from '../lib/api';
import type { SosEvent } from '../types/sos';

const BASE = 'http://localhost:8000/api/v1';

const mockSosEvent: SosEvent = {
  id: 'e1', rider_id: 'r1', latitude: 19, longitude: 72,
  incident_type: 'TEST', status: 'active', device_battery: 90,
  sms_sent: false, created_at: new Date().toISOString(), resolved_at: null,
};

const server = setupServer(
  http.post(`${BASE}/auth/send-otp`, async ({ request }) => {
    const body = await request.json() as { phone: string };
    return HttpResponse.json({ message: 'OTP sent', session_id: 'abc', phone: body.phone });
  }),
  http.get(`${BASE}/sos/history`, () => {
    return HttpResponse.json([mockSosEvent]);
  }),
  http.get(`${BASE}/auth/me`, () => {
    return HttpResponse.json({ status: 401 }, { status: 401 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('authApi.sendOtp', () => {
  it('sends correct payload', async () => {
    let capturedPhone = '';
    server.use(
      http.post(`${BASE}/auth/send-otp`, async ({ request }) => {
        const body = await request.json() as { phone: string };
        capturedPhone = body.phone;
        return HttpResponse.json({ message: 'OTP sent', session_id: 'sid' });
      })
    );
    await authApi.sendOtp('+919876543210');
    expect(capturedPhone).toBe('+919876543210');
  });
});

describe('sosApi.getHistory', () => {
  it('returns list of events', async () => {
    const result = await sosApi.getHistory();
    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe('e1');
  });
});

describe('api interceptor', () => {
  it('attaches Authorization header when token is in localStorage', async () => {
    let capturedAuth = '';
    localStorage.setItem('gl_token', 'test-jwt-789');
    server.use(
      http.post(`${BASE}/auth/send-otp`, ({ request }) => {
        capturedAuth = request.headers.get('Authorization') ?? '';
        return HttpResponse.json({ message: 'OTP sent', session_id: 'x' });
      })
    );
    await authApi.sendOtp('+919876543210');
    expect(capturedAuth).toBe('Bearer test-jwt-789');
    localStorage.removeItem('gl_token');
  });

  it('handles 401 response', async () => {
    server.use(
      http.post(`${BASE}/auth/send-otp`, () => {
        return HttpResponse.json({ detail: 'Unauthorized' }, { status: 401 });
      })
    );
    try {
      await authApi.sendOtp('+919876543210');
    } catch {
      // 401 triggers redirect — swallow error in test
    }
    expect(localStorage.getItem('gl_token')).toBeNull();
  });
});
