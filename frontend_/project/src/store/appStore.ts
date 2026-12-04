import { create } from "zustand";
import type { VehicleEvent } from "@/types";
import { toVehicleEvent, createAIEngine, type AIEngineHandle } from "@/services/aiEngine";

interface DemoPipelineState {
  /** Elapsed seconds since the current replay started, or 0 if idle. */
  elapsed: number;
  playing: boolean;
}

interface AppState {
  events: VehicleEvent[];
  latestDetection: VehicleEvent | null;
  demo: DemoPipelineState;
  inspecting: VehicleEvent | null;
  blacklistAlert: VehicleEvent | null;
  searchResults: VehicleEvent[];
  searchQuery: string;

  loadAmbient: (events: VehicleEvent[]) => void;
  pushDetection: (event: VehicleEvent) => void;
  inspect: (event: VehicleEvent | null) => void;
  setBlacklistAlert: (event: VehicleEvent | null) => void;
  setSearch: (query: string, results: VehicleEvent[]) => void;
  startDemo: () => void;
  stopDemo: () => void;
  tickDemo: (seconds: number) => void;
}

let engine: AIEngineHandle | null = null;
let tickInterval: ReturnType<typeof setInterval> | null = null;

export const useAppStore = create<AppState>((set, get) => ({
  events: [],
  latestDetection: null,
  demo: { elapsed: 0, playing: false },
  inspecting: null,
  blacklistAlert: null,
  searchResults: [],
  searchQuery: "",

  loadAmbient: (rawEvents) => {
    set({ events: rawEvents });
  },

  pushDetection: (event) => {
    set((state) => ({ events: [event, ...state.events], latestDetection: event }));
  },

  inspect: (event) => set({ inspecting: event }),
  setBlacklistAlert: (event: VehicleEvent | null) => set({ blacklistAlert: event }),
  setSearch: (query: string, results: VehicleEvent[]) => set({ searchQuery: query, searchResults: results }),

  startDemo: () => {
    if (get().demo.playing) return;

    set({ demo: { elapsed: 0, playing: true } });

    engine = createAIEngine({
      onAmbientLoad: (raws) => get().loadAmbient(raws.map(toVehicleEvent)),
      onDetection: (raw) => get().pushDetection(toVehicleEvent(raw)),
    });
    engine.start();

    const startedAt = Date.now();
    tickInterval = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      get().tickDemo(elapsed);
      if (elapsed >= 30) {
        get().stopDemo();
      }
    }, 100);
  },

  stopDemo: () => {
    engine?.stop();
    engine = null;
    if (tickInterval) clearInterval(tickInterval);
    tickInterval = null;
    set((state) => ({ demo: { ...state.demo, playing: false } }));
  },

  tickDemo: (seconds) => {
    set((state) => ({ demo: { ...state.demo, elapsed: seconds } }));
  },
}));

