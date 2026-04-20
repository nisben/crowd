import { create } from "zustand";

export type Person = {
  id: number;
  x: number; // -1..1 stadium grid
  z: number;
  vx: number;
  vz: number;
};

export type Zone = {
  id: string;
  x: number;
  z: number;
  density: number; // 0..1
  label: string;
};

export type Alert = {
  id: string;
  level: "info" | "warning" | "danger";
  title: string;
  message: string;
  time: number;
};

export type RoutePoint = { x: number; z: number };

export type Destination = {
  id: string;
  label: string;
  category: "gate" | "food" | "exit" | "vip";
  x: number;
  z: number;
};

export type Prediction = {
  zoneId: string;
  x: number;
  z: number;
  futureDensity: number; // 0..1 expected in ~3 min
  delta: number;         // futureDensity - currentDensity
  flowAngle: number;     // radians, dominant inflow direction
};

type State = {
  people: Person[];
  zones: Zone[];
  alerts: Alert[];
  route: RoutePoint[] | null;
  destination: { x: number; z: number } | null;
  destinationId: string | null;
  destinations: Destination[];
  predictions: Prediction[];
  emergency: boolean;
  predictionEnabled: boolean;
  view: "3d" | "2d";
  connected: boolean;
  totalPeople: number;
  highDensityZones: number;
  avgWaitMin: number;
  // History buffers for sparklines (~last 30 samples)
  history: { total: number[]; high: number[]; wait: number[] };
  setPeople: (p: Person[]) => void;
  setZones: (z: Zone[]) => void;
  pushAlert: (a: Alert) => void;
  dismissAlert: (id: string) => void;
  setRoute: (
    r: RoutePoint[] | null,
    dest?: { x: number; z: number } | null,
    destinationId?: string | null
  ) => void;
  setPredictions: (p: Prediction[]) => void;
  toggleEmergency: () => void;
  togglePrediction: () => void;
  setView: (v: "3d" | "2d") => void;
  setConnected: (c: boolean) => void;
  updateStats: () => void;
};

const DESTINATIONS: Destination[] = [
  { id: "gate-n", label: "North Gate", category: "gate", x: -0.6, z: -0.85 },
  { id: "gate-e", label: "East Gate", category: "gate", x: 0.85, z: -0.4 },
  { id: "gate-s", label: "South Gate", category: "gate", x: 0.55, z: 0.85 },
  { id: "gate-w", label: "West Gate", category: "gate", x: -0.85, z: 0.45 },
  { id: "food-1", label: "Food Court A", category: "food", x: -0.35, z: -0.15 },
  { id: "food-2", label: "Food Court B", category: "food", x: 0.4, z: 0.2 },
  { id: "vip", label: "VIP Lounge", category: "vip", x: 0, z: -0.7 },
  { id: "exit-ne", label: "Exit NE", category: "exit", x: 0.95, z: -0.95 },
  { id: "exit-sw", label: "Exit SW", category: "exit", x: -0.95, z: 0.95 },
];

export const useStore = create<State>((set, get) => ({
  people: [],
  zones: [],
  alerts: [],
  route: null,
  destination: null,
  destinationId: null,
  destinations: DESTINATIONS,
  predictions: [],
  emergency: false,
  predictionEnabled: true,
  view: "3d",
  connected: false,
  totalPeople: 0,
  highDensityZones: 0,
  avgWaitMin: 0,
  history: { total: [], high: [], wait: [] },
  setPeople: (people) => set({ people }),
  setZones: (zones) => set({ zones }),
  pushAlert: (a) =>
    set((s) => ({ alerts: [a, ...s.alerts].slice(0, 6) })),
  dismissAlert: (id) =>
    set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) })),
  setRoute: (route, destination = null, destinationId = null) =>
    set({ route, destination, destinationId }),
  setPredictions: (predictions) => set({ predictions }),
  toggleEmergency: () => {
    const next = !get().emergency;
    set({ emergency: next });
    if (next) {
      get().pushAlert({
        id: `em-${Date.now()}`,
        level: "danger",
        title: "EMERGENCY PROTOCOL ACTIVE",
        message: "All routes recalculated to nearest exits.",
        time: Date.now(),
      });
    }
  },
  togglePrediction: () =>
    set((s) => ({ predictionEnabled: !s.predictionEnabled })),
  setView: (view) => set({ view }),
  setConnected: (connected) => set({ connected }),
  updateStats: () => {
    const { people, zones } = get();
    const totalPeople = people.length;
    const highDensityZones = zones.filter((z) => z.density > 0.7).length;
    const avgWaitMin =
      Math.round(
        (zones.reduce((a, z) => a + z.density, 0) / Math.max(zones.length, 1)) *
          12 *
          10
      ) / 10;
    const h = get().history;
    const push = (arr: number[], v: number) => {
      const n = [...arr, v];
      if (n.length > 30) n.shift();
      return n;
    };
    set({
      totalPeople,
      highDensityZones,
      avgWaitMin,
      history: {
        total: push(h.total, totalPeople),
        high: push(h.high, highDensityZones),
        wait: push(h.wait, avgWaitMin),
      },
    });
  },
}));