import { env } from '../env';

export function buildWsUrl(riderId: string, token: string): string {
  return `${env.VITE_WS_URL}/ws/${riderId}?token=${encodeURIComponent(token)}`;
}
