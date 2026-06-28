export interface LocationSnapshot {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  battery_level: number | null;
  updated_at: string;
}
