import { create } from 'zustand';

interface SocketState {
  isConnected: boolean;
  isReconnecting: boolean;
  lastMessageAt: string | null;
  setConnected: (v: boolean) => void;
  setReconnecting: (v: boolean) => void;
  setLastMessageAt: (ts: string) => void;
}

export const useSocketStore = create<SocketState>((set) => ({
  isConnected: false,
  isReconnecting: false,
  lastMessageAt: null,
  setConnected: (v) => set({ isConnected: v }),
  setReconnecting: (v) => set({ isReconnecting: v }),
  setLastMessageAt: (ts) => set({ lastMessageAt: ts }),
}));
