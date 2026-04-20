import { useStore, type Person, type Zone, type Alert, type Prediction } from "@/store/useStore";

// Simulated real-time engine. Replaces socket.io-client when no backend present.
// Emits crowdUpdate every second and alerts at random intervals.

const ZONE_DEFS: { id: string; x: number; z: number; label: string }[] = [
  { id: "A", x: -0.6, z: -0.6, label: "Zone A · North Gate" },
  { id: "B", x: 0.6, z: -0.55, label: "Zone B · East Stand" },
  { id: "C", x: 0.65, z: 0.6, label: "Zone C · South Gate" },
  { id: "D", x: -0.55, z: 0.6, label: "Zone D · West Stand" },
  { id: "E", x: 0, z: 0, label: "Zone E · Pitch Center" },
  { id: "F", x: 0, z: -0.85, label: "Zone F · VIP Lounge" },
];

const PEOPLE_COUNT = 220;

function seedPeople(): Person[] {
  return Array.from({ length: PEOPLE_COUNT }, (_, i) => ({
    id: i,
    x: (Math.random() - 0.5) * 1.8,
    z: (Math.random() - 0.5) * 1.8,
    vx: (Math.random() - 0.5) * 0.01,
    vz: (Math.random() - 0.5) * 0.01,
  }));
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

let interval: number | null = null;
let alertInterval: number | null = null;

const ALERT_TEMPLATES: Omit<Alert, "id" | "time">[] = [
  { level: "warning", title: "Density Rising", message: "Zone B will be congested in ~2 minutes." },
  { level: "info", title: "Flow Optimized", message: "AI rerouted 38 attendees away from Zone E." },
  { level: "warning", title: "Bottleneck Detected", message: "South Gate throughput dropped 24%." },
  { level: "info", title: "New Route Available", message: "Faster path to West Stand via concourse 2." },
  { level: "danger", title: "Critical Density", message: "Zone A exceeded safe occupancy threshold." },
  { level: "info", title: "Weather Update", message: "Light rain expected in 12 min — covered routes prioritized." },
];

export function startSimulation() {
  if (interval) return;
  const store = useStore.getState();
  store.setPeople(seedPeople());
  store.setConnected(true);

  interval = window.setInterval(() => {
    const s = useStore.getState();
    const emergency = s.emergency;

    // Move people. In emergency, drift toward nearest exit corner.
    const exits = [
      { x: -0.95, z: -0.95 },
      { x: 0.95, z: -0.95 },
      { x: 0.95, z: 0.95 },
      { x: -0.95, z: 0.95 },
    ];
    // Group-flow movement (boids-lite): each person aligns with neighbors,
    // drifts toward an attractor (hot zone in normal mode, exit in emergency)
    // and is repelled by overcrowded zones. Produces coherent streams instead
    // of jitter.
    const people = s.people;
    const NEIGHBOR_R = 0.18;
    const NR2 = NEIGHBOR_R * NEIGHBOR_R;
    const next: Person[] = people.map((p, i) => {
      let { vx, vz } = p;

      // 1. Neighbor alignment + cohesion (sample subset for perf)
      let aVx = 0,
        aVz = 0,
        cX = 0,
        cZ = 0,
        n = 0;
      const step = 3;
      for (let j = (i % step); j < people.length; j += step) {
        if (j === i) continue;
        const q = people[j];
        const dx = q.x - p.x;
        const dz = q.z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < NR2) {
          aVx += q.vx;
          aVz += q.vz;
          cX += q.x;
          cZ += q.z;
          n++;
        }
      }
      if (n > 0) {
        aVx /= n;
        aVz /= n;
        cX = cX / n - p.x;
        cZ = cZ / n - p.z;
        vx += (aVx - vx) * 0.18 + cX * 0.0035;
        vz += (aVz - vz) * 0.18 + cZ * 0.0035;
      }

      // 2. Attractor / goal
      if (emergency) {
        const e = exits.reduce(
          (acc, ex) => {
            const d = (ex.x - p.x) ** 2 + (ex.z - p.z) ** 2;
            return d < acc.d ? { d, ex } : acc;
          },
          { d: Infinity, ex: exits[0] }
        ).ex;
        vx += (e.x - p.x) * 0.018;
        vz += (e.z - p.z) * 0.018;
      } else {
        // Each person sticks to a soft attractor index based on id — coherent streams
        const hot = ZONE_DEFS[p.id % ZONE_DEFS.length];
        vx += (hot.x - p.x) * 0.0022;
        vz += (hot.z - p.z) * 0.0022;
      }

      // 3. Repulsion from over-dense zones (avoid bottlenecks)
      for (const zn of s.zones) {
        if (zn.density < 0.6) continue;
        const dx = p.x - zn.x;
        const dz = p.z - zn.z;
        const d2 = dx * dx + dz * dz + 0.002;
        const force = (zn.density - 0.5) * 0.006 / d2;
        vx += dx * force;
        vz += dz * force;
      }

      // 4. Light damping + tiny noise
      vx = vx * 0.92 + (Math.random() - 0.5) * 0.003;
      vz = vz * 0.92 + (Math.random() - 0.5) * 0.003;

      // 5. Speed cap for smooth motion
      const sp = Math.hypot(vx, vz);
      const MAX = emergency ? 0.028 : 0.018;
      if (sp > MAX) {
        vx = (vx / sp) * MAX;
        vz = (vz / sp) * MAX;
      }

      const nx = clamp(p.x + vx, -0.98, 0.98);
      const nz = clamp(p.z + vz, -0.98, 0.98);
      return { ...p, x: nx, z: nz, vx, vz };
    });

    // Compute density per zone
    const zones: Zone[] = ZONE_DEFS.map((zd) => {
      let count = 0;
      const r2 = 0.18 * 0.18;
      for (const p of next) {
        const dx = p.x - zd.x;
        const dz = p.z - zd.z;
        if (dx * dx + dz * dz < r2) count++;
      }
      const density = clamp(count / 45, 0, 1);
      return { ...zd, density };
    });

    useStore.setState({ people: next, zones });
    useStore.getState().updateStats();
    // Predictive overlay — forecast ~3 min ahead from current flow
    useStore.getState().setPredictions(forecastPredictions(next, zones));
    // Smarter routing — re-route in real time as crowd shifts
    const cur = useStore.getState();
    if (cur.route && cur.destination) {
      const fresh = generateRoute(
        { x: -0.9, z: 0.9 },
        cur.destination,
        zones
      );
      cur.setRoute(fresh, cur.destination, cur.destinationId);
    }
  }, 900);

  alertInterval = window.setInterval(() => {
    const s = useStore.getState();
    if (s.emergency) return;
    const tpl = ALERT_TEMPLATES[Math.floor(Math.random() * ALERT_TEMPLATES.length)];
    s.pushAlert({ ...tpl, id: `a-${Date.now()}`, time: Date.now() });
  }, 7000);
}

// Predict zone density a few seconds/min in the future based on current
// people velocities. We project people forward, recount density, and compute
// a dominant inflow angle for arrow visualization.
function forecastPredictions(people: Person[], zones: Zone[]): Prediction[] {
  const STEPS = 180; // ~3 min projected at simulation speed
  const r = 0.22;
  const r2 = r * r;
  return zones.map((zn) => {
    let count = 0;
    let sumVx = 0;
    let sumVz = 0;
    for (const p of people) {
      const fx = p.x + p.vx * STEPS;
      const fz = p.z + p.vz * STEPS;
      const dx = fx - zn.x;
      const dz = fz - zn.z;
      if (dx * dx + dz * dz < r2) {
        count++;
        sumVx += p.vx;
        sumVz += p.vz;
      }
    }
    const futureDensity = clamp(count / 55, 0, 1);
    const flowAngle = Math.atan2(sumVz, sumVx);
    return {
      zoneId: zn.id,
      x: zn.x,
      z: zn.z,
      futureDensity,
      delta: futureDensity - zn.density,
      flowAngle,
    };
  });
}

export function stopSimulation() {
  if (interval) window.clearInterval(interval);
  if (alertInterval) window.clearInterval(alertInterval);
  interval = null;
  alertInterval = null;
}

// Smarter route generator — grid A* over a coarse cost field that penalizes
// high-density zones, then smoothed for curvy aesthetics. This produces routes
// that genuinely *avoid* red zones rather than just bending around them.
export function generateRoute(
  from: { x: number; z: number },
  to: { x: number; z: number },
  zones: Zone[]
) {
  const N = 22; // grid resolution per axis (-1..1)
  const cellSize = 2 / N;
  const toIdx = (v: number) =>
    Math.max(0, Math.min(N - 1, Math.floor((v + 1) / cellSize)));
  const toWorld = (i: number) => -1 + (i + 0.5) * cellSize;

  // Build cost field from zone densities (higher density = higher traversal cost)
  const cost = new Float32Array(N * N);
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const wx = toWorld(ix);
      const wz = toWorld(iz);
      let c = 1;
      for (const zn of zones) {
        const dx = wx - zn.x;
        const dz = wz - zn.z;
        const d2 = dx * dx + dz * dz;
        // Influence radius ~0.32; danger zones add up to ~30 cost
        const w = Math.max(0, 1 - d2 / 0.1);
        c += zn.density * w * 30;
      }
      cost[iz * N + ix] = c;
    }
  }

  const sx = toIdx(from.x),
    sz = toIdx(from.z);
  const tx = toIdx(to.x),
    tz = toIdx(to.z);

  // A*
  const key = (x: number, z: number) => z * N + x;
  const g = new Float32Array(N * N).fill(Infinity);
  const f = new Float32Array(N * N).fill(Infinity);
  const cameFrom = new Int32Array(N * N).fill(-1);
  const open = new Set<number>();
  const h = (x: number, z: number) => Math.hypot(x - tx, z - tz);
  g[key(sx, sz)] = 0;
  f[key(sx, sz)] = h(sx, sz);
  open.add(key(sx, sz));

  const neigh = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let goal = -1;
  while (open.size) {
    // pick lowest f
    let cur = -1;
    let best = Infinity;
    for (const k of open) if (f[k] < best) (best = f[k]), (cur = k);
    if (cur === -1) break;
    if (cur === key(tx, tz)) {
      goal = cur;
      break;
    }
    open.delete(cur);
    const cx = cur % N;
    const cz = (cur / N) | 0;
    for (const [dx, dz] of neigh) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const k = key(nx, nz);
      const stepCost = (dx && dz ? 1.414 : 1) * cost[k];
      const tentative = g[cur] + stepCost;
      if (tentative < g[k]) {
        cameFrom[k] = cur;
        g[k] = tentative;
        f[k] = tentative + h(nx, nz) * 1.05;
        open.add(k);
      }
    }
  }

  // Reconstruct
  const path: { x: number; z: number }[] = [];
  if (goal !== -1) {
    let c = goal;
    while (c !== -1) {
      const cx = c % N;
      const cz = (c / N) | 0;
      path.push({ x: toWorld(cx), z: toWorld(cz) });
      c = cameFrom[c];
    }
    path.reverse();
  } else {
    path.push(from, to);
  }

  // Smooth (Chaikin-like) for curvy aesthetics
  let smooth = path;
  for (let pass = 0; pass < 2; pass++) {
    const out: { x: number; z: number }[] = [smooth[0]];
    for (let i = 0; i < smooth.length - 1; i++) {
      const a = smooth[i];
      const b = smooth[i + 1];
      out.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
      out.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    out.push(smooth[smooth.length - 1]);
    smooth = out;
  }
  // Snap endpoints to true from/to
  smooth[0] = from;
  smooth[smooth.length - 1] = to;
  return smooth.map((p) => ({
    x: Math.max(-0.98, Math.min(0.98, p.x)),
    z: Math.max(-0.98, Math.min(0.98, p.z)),
  }));
}