import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Device-local UI preferences (not stored in the backend user config).
interface UiPrefsState {
  sidebarCollapsed: boolean;
  theater: boolean;
  continueCollapsed: boolean;
  setSidebarCollapsed: (value: boolean) => void;
  setTheater: (value: boolean) => void;
  setContinueCollapsed: (value: boolean) => void;
}

export const useUiPrefsStore = create<UiPrefsState>()(
  persist(
    set => ({
      sidebarCollapsed: false,
      theater: false,
      continueCollapsed: false,
      setSidebarCollapsed: sidebarCollapsed => set({ sidebarCollapsed }),
      setTheater: theater => set({ theater }),
      setContinueCollapsed: continueCollapsed => set({ continueCollapsed }),
    }),
    { name: 'ta-ui-prefs' },
  ),
);
