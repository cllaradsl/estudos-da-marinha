import { create } from 'zustand';

interface AppState {
  datasetVersion: number;
  activeSessionId: string | null;
  bumpDatasetVersion: () => void;
  setActiveSessionId: (id: string | null) => void;
}

/** Estado de sessão em memória (não persistido): força reconsulta após importação/envio. */
export const useAppState = create<AppState>((set) => ({
  datasetVersion: 0,
  activeSessionId: null,
  bumpDatasetVersion: () => set((state) => ({ datasetVersion: state.datasetVersion + 1 })),
  setActiveSessionId: (activeSessionId) => set({ activeSessionId }),
}));
