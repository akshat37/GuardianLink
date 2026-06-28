export type IncidentType = 'SOS' | 'CRASH' | 'OVERDUE' | 'TEST';
export type SosStatus = 'active' | 'resolved';

export interface SosEvent {
  id: string;
  rider_id: string;
  latitude: number;
  longitude: number;
  incident_type: IncidentType;
  status: SosStatus;
  device_battery: number | null;
  sms_sent: boolean;
  sms_sent_to?: string | null;
  created_at: string;
  resolved_at: string | null;
}

export type WsMessageType =
  | 'SOS_ALERT'
  | 'SOS_RESOLVED'
  | 'LOCATION_UPDATE'
  | 'RIDER_ONLINE'
  | 'RIDER_OFFLINE';

export interface WsMessage<T = unknown> {
  type: WsMessageType;
  data: T;
  timestamp: string;
}
