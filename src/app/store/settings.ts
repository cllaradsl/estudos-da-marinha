import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_HYBRID_GENERATED_RATIO,
  DEFAULT_THRESHOLDS,
  DEFAULT_TIMER_MINUTES,
} from '@/shared/constants';
import type {
  Availability,
  Level,
  MockMode,
  PerformanceThresholds,
} from '@/shared/types/domain';
import { mmkvJSONStorage } from './storage';

export interface SettingsState {
  level: Level;
  timerMinutes: number;
  mockMode: MockMode;
  hybridGeneratedRatio: number;
  thresholds: PerformanceThresholds;
  availability: Availability;
  setLevel: (level: Level) => void;
  setTimerMinutes: (minutes: number) => void;
  setMockMode: (mode: MockMode) => void;
  setHybridGeneratedRatio: (ratio: number) => void;
  setThresholds: (thresholds: PerformanceThresholds) => void;
  setAvailability: (availability: Availability) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      level: 'SUPERIOR',
      timerMinutes: DEFAULT_TIMER_MINUTES,
      mockMode: 'OFICIAL',
      hybridGeneratedRatio: DEFAULT_HYBRID_GENERATED_RATIO,
      thresholds: DEFAULT_THRESHOLDS,
      availability: { minutesPerDay: 90, daysOfWeek: [1, 2, 3, 4, 5, 6] },
      setLevel: (level) => set({ level }),
      setTimerMinutes: (minutes) => set({ timerMinutes: Math.max(30, Math.min(240, minutes)) }),
      setMockMode: (mockMode) => set({ mockMode }),
      setHybridGeneratedRatio: (hybridGeneratedRatio) =>
        set({ hybridGeneratedRatio: Math.max(0, Math.min(1, hybridGeneratedRatio)) }),
      setThresholds: (thresholds) => set({ thresholds }),
      setAvailability: (availability) => set({ availability }),
    }),
    { name: 'settings', storage: mmkvJSONStorage },
  ),
);
