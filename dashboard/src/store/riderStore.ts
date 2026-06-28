import { create } from 'zustand';
import type { LocationSnapshot } from '../types/location';
import type { SosEvent } from '../types/sos';

interface RiderState {
  riderName: string | null;
  riderPhone: string | null;
  location: LocationSnapshot | null;
  activeSos: SosEvent | null;
  sosHistory: SosEvent[];
  isOnline: boolean;
  setRiderInfo: (name: string | null, phone: string | null) => void;
  setLocation: (loc: LocationSnapshot) => void;
  setActiveSos: (sos: SosEvent | null) => void;
  setSosHistory: (events: SosEvent[]) => void;
  resolveSos: (sosId: string) => void;
  setOnlineStatus: (online: boolean) => void;
}

export const useRiderStore = create<RiderState>((set) => ({
  riderName: null,
  riderPhone: null,
  location: null,
  activeSos: null,
  sosHistory: [],
  isOnline: false,

  setRiderInfo: (name, phone) => set({ riderName: name, riderPhone: phone }),
  setLocation: (loc) => set({ location: loc }),
  setActiveSos: (sos) => set({ activeSos: sos }),
  setSosHistory: (events) => set({ sosHistory: events }),

  resolveSos: (sosId) =>
    set((state) => ({
      activeSos: state.activeSos?.id === sosId ? null : state.activeSos,
      sosHistory: state.sosHistory.map((e) =>
        e.id === sosId ? { ...e, status: 'resolved' as const } : e
      ),
    })),

  setOnlineStatus: (online) => set({ isOnline: online }),
}));
