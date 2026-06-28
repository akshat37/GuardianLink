import { useEffect, useRef, useCallback } from 'react';
import { useRiderStore } from '../store/riderStore';
import { useSocketStore } from '../store/socketStore';
import { useAuthStore } from '../store/authStore';
import { buildWsUrl } from '../lib/websocket';
import type { WsMessage, SosEvent } from '../types/sos';
import type { LocationSnapshot } from '../types/location';

const MAX_BACKOFF_MS = 30_000;

function playAlertSound(): void {
  const audio = new Audio('/alert.mp3');
  audio.volume = 0.8;
  audio.play().catch(() => {});
}

async function sendBrowserNotification(riderName: string, location: string): Promise<void> {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(`SOS from ${riderName}`, { body: location, icon: '/favicon.ico' });
  } else if (Notification.permission !== 'denied') {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification(`SOS from ${riderName}`, { body: location });
    }
  }
}

export function useWebSocket(riderId: string | null) {
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const mountedRef = useRef(true);

  const { setLocation, setActiveSos, resolveSos, setOnlineStatus, riderName } = useRiderStore();
  const { setConnected, setReconnecting, setLastMessageAt } = useSocketStore();
  const { token } = useAuthStore();

  const connect = useCallback(() => {
    if (!riderId || !token || !mountedRef.current) return;

    const url = buildWsUrl(riderId, token);
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return; }
      setConnected(true);
      setReconnecting(false);
      retryCountRef.current = 0;
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      try {
        const msg = JSON.parse(event.data as string) as WsMessage;
        setLastMessageAt(msg.timestamp ?? new Date().toISOString());

        switch (msg.type) {
          case 'LOCATION_UPDATE':
            setLocation(msg.data as LocationSnapshot);
            break;
          case 'SOS_ALERT': {
            const sos = msg.data as SosEvent;
            setActiveSos(sos);
            playAlertSound();
            void sendBrowserNotification(
              riderName ?? 'Rider',
              `${sos.latitude}, ${sos.longitude}`
            );
            break;
          }
          case 'SOS_RESOLVED':
            resolveSos((msg.data as { id: string }).id);
            break;
          case 'RIDER_ONLINE':
            setOnlineStatus(true);
            break;
          case 'RIDER_OFFLINE':
            setOnlineStatus(false);
            break;
        }
      } catch {
        // malformed message — ignore
      }
    };

    ws.onerror = () => {};

    ws.onclose = () => {
      if (!mountedRef.current) return;
      setConnected(false);
      wsRef.current = null;

      const delay = Math.min(1000 * Math.pow(2, retryCountRef.current), MAX_BACKOFF_MS);
      retryCountRef.current += 1;
      setReconnecting(true);

      retryRef.current = setTimeout(() => {
        if (mountedRef.current) connect();
      }, delay);
    };
  }, [riderId, token, setLocation, setActiveSos, resolveSos, setOnlineStatus, riderName, setConnected, setReconnecting, setLastMessageAt]);

  useEffect(() => {
    mountedRef.current = true;
    connect();
    return () => {
      mountedRef.current = false;
      if (retryRef.current) clearTimeout(retryRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
      setConnected(false);
      setReconnecting(false);
    };
  }, [connect, setConnected, setReconnecting]);

  const isConnected = useSocketStore((s) => s.isConnected);
  const isReconnecting = useSocketStore((s) => s.isReconnecting);
  const lastMessageAt = useSocketStore((s) => s.lastMessageAt);
  return { isConnected, isReconnecting, lastMessageAt };
}
