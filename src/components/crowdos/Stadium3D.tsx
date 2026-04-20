import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars, Html } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/store/useStore";

const SCALE = 8;

function Particles() {
  const people = useStore((s) => s.people);
  const emergency = useStore((s) => s.emergency);
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      dummy.position.set(p.x * SCALE, 0.15, p.z * SCALE);
      dummy.scale.setScalar(0.18);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (emergency) color.setHSL(0, 1, 0.55);
      else color.setHSL(0.42 - Math.min(0.42, Math.abs(p.vx) * 30 + Math.abs(p.vz) * 30), 1, 0.55);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 240]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshStandardMaterial emissiveIntensity={1.6} emissive="#34ff9c" toneMapped={false} />
    </instancedMesh>
  );
}

function HeatZones() {
  const zones = useStore((s) => s.zones);
  const emergency = useStore((s) => s.emergency);
  const refs = useRef<Record<string, THREE.Mesh | null>>({});

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (const z of zones) {
      const m = refs.current[z.id];
      if (!m) continue;
      const pulse = 1 + Math.sin(t * 2 + z.x * 5) * 0.08 * z.density;
      m.scale.set(pulse, 1, pulse);
      const mat = m.material as THREE.MeshBasicMaterial;
      const hue = emergency ? 0 : 0.33 - z.density * 0.33;
      mat.color.setHSL(hue, 1, 0.5);
      mat.opacity = 0.18 + z.density * 0.45;
    }
  });

  return (
    <group>
      {zones.map((z) => (
        <mesh
          key={z.id}
          ref={(el) => (refs.current[z.id] = el)}
          position={[z.x * SCALE, 0.02, z.z * SCALE]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[1.6, 48]} />
          <meshBasicMaterial transparent opacity={0.3} color="#34ff9c" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function RoutePath() {
  const route = useStore((s) => s.route);
  const lineRef = useRef<THREE.Line | null>(null);
  const glowRef = useRef<THREE.Line | null>(null);
  const startTime = useRef(0);
  const SAMPLES = 140;

  const { geom, glowGeom } = useMemo(() => {
    if (!route || route.length < 2) return { geom: null, glowGeom: null };
    const pts = route.map((p) => new THREE.Vector3(p.x * SCALE, 0.28, p.z * SCALE));
    const curve = new THREE.CatmullRomCurve3(pts);
    const samples = curve.getPoints(SAMPLES);
    const g = new THREE.BufferGeometry().setFromPoints(samples);
    g.setDrawRange(0, 0);
    const gg = new THREE.BufferGeometry().setFromPoints(samples);
    gg.setDrawRange(0, 0);
    startTime.current = performance.now();
    return { geom: g, glowGeom: gg };
  }, [route]);

  useFrame(({ clock }) => {
    if (!geom || !glowGeom) return;
    const elapsed = (performance.now() - startTime.current) / 1000;
    const REVEAL = 1.1;
    const progress = Math.min(1, elapsed / REVEAL);
    const eased = 1 - Math.pow(1 - progress, 3);
    const count = Math.floor(eased * (SAMPLES + 1));
    geom.setDrawRange(0, count);
    glowGeom.setDrawRange(0, count);
    const t = clock.getElapsedTime();
    if (lineRef.current) {
      const mat = lineRef.current.material as THREE.LineBasicMaterial;
      mat.opacity = 0.85 + Math.sin(t * 4) * 0.15;
    }
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.LineBasicMaterial;
      mat.opacity = 0.25 + Math.sin(t * 3) * 0.1;
    }
  });

  if (!geom || !glowGeom || !route) return null;
  return (
    <group>
      {/* Outer glow halo */}
      <line ref={glowRef as never}>
        <primitive object={glowGeom} attach="geometry" />
        <lineBasicMaterial color="#5ee2ff" transparent opacity={0.3} linewidth={2} toneMapped={false} />
      </line>
      {/* Core route */}
      <line ref={lineRef as never}>
        <primitive object={geom} attach="geometry" />
        <lineBasicMaterial color="#5ee2ff" transparent opacity={0.95} toneMapped={false} />
      </line>
    </group>
  );
}

function PredictiveOverlay() {
  const predictions = useStore((s) => s.predictions);
  const emergency = useStore((s) => s.emergency);
  const enabled = useStore((s) => s.predictionEnabled);
  const ringRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const arrowRefs = useRef<Record<string, THREE.Mesh | null>>({});

  useFrame(({ clock }) => {
    if (emergency) return;
    const t = clock.getElapsedTime();
    for (const p of predictions) {
      if (p.futureDensity < 0.4) continue;
      const ring = ringRefs.current[p.zoneId];
      if (ring) {
        // Expanding ghost pulse — 0..1 over 2s
        const phase = (t * 0.5) % 1;
        const radius = 1.2 + phase * 2.4 * p.futureDensity;
        ring.scale.set(radius, radius, 1);
        const mat = ring.material as THREE.MeshBasicMaterial;
        const hue = 0.16 - p.futureDensity * 0.16; // amber → red
        mat.color.setHSL(hue, 1, 0.55);
        mat.opacity = (1 - phase) * 0.45 * p.futureDensity;
      }
      const arrow = arrowRefs.current[p.zoneId];
      if (arrow) {
        arrow.rotation.y = -p.flowAngle - Math.PI / 2;
        const bob = 0.4 + Math.sin(t * 4 + p.x * 3) * 0.08;
        arrow.position.y = bob;
      }
    }
  });

  if (emergency || !enabled) return null;
  return (
    <group>
      {predictions.map((p) =>
        p.futureDensity >= 0.4 ? (
          <group key={p.zoneId} position={[p.x * SCALE, 0.04, p.z * SCALE]}>
            <mesh
              ref={(el) => (ringRefs.current[p.zoneId] = el)}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[1.4, 1.55, 64]} />
              <meshBasicMaterial
                transparent
                opacity={0.3}
                color="#ffb13b"
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
            {/* Flow arrow — cone pointing in dominant flow direction */}
            <mesh
              ref={(el) => (arrowRefs.current[p.zoneId] = el)}
              position={[0, 0.4, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <coneGeometry args={[0.18, 0.55, 12]} />
              <meshBasicMaterial
                color={p.futureDensity > 0.7 ? "#ff4d4d" : "#ffb13b"}
                transparent
                opacity={0.85}
                toneMapped={false}
              />
            </mesh>
            {/* Floating label only on the worst predicted zone */}
            {p.futureDensity > 0.65 && (
              <Html
                position={[0, 1.2, 0]}
                center
                distanceFactor={14}
                style={{ pointerEvents: "none" }}
              >
                <div className="font-mono-ui text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded-md border border-accent/50 bg-background/70 backdrop-blur-sm whitespace-nowrap text-accent">
                  ◈ Congestion in ~3 min
                </div>
              </Html>
            )}
          </group>
        ) : null
      )}
    </group>
  );
}

function DestinationMarker() {
  const destination = useStore((s) => s.destination);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 1.5;
  });
  if (!destination) return null;
  return (
    <group position={[destination.x * SCALE, 0.5, destination.z * SCALE]}>
      <mesh ref={ref}>
        <torusGeometry args={[0.6, 0.06, 12, 36]} />
        <meshBasicMaterial color="#5ee2ff" toneMapped={false} />
      </mesh>
      <pointLight color="#5ee2ff" intensity={2} distance={6} />
    </group>
  );
}

function StadiumFloor({ onPick }: { onPick: (x: number, z: number) => void }) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      onPointerDown={(e) => {
        e.stopPropagation();
        onPick(e.point.x / SCALE, e.point.z / SCALE);
      }}
    >
      <planeGeometry args={[SCALE * 2.2, SCALE * 2.2, 1, 1]} />
      <meshStandardMaterial color="#0a1a22" metalness={0.6} roughness={0.5} />
    </mesh>
  );
}

function StadiumRing() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[SCALE * 0.95, SCALE * 1.02, 96]} />
        <meshBasicMaterial color="#34ff9c" toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[SCALE * 1.06, SCALE * 1.08, 96]} />
        <meshBasicMaterial color="#5ee2ff" transparent opacity={0.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function GridLines() {
  const lines = useMemo(() => {
    const arr: [number, number][] = [];
    for (let i = -5; i <= 5; i++) arr.push([i, 0]);
    return arr;
  }, []);
  return (
    <group>
      {lines.map((_, i) => (
        <mesh key={`gx${i}`} position={[(i - 5) * (SCALE / 5), 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, SCALE * 2]} />
          <meshBasicMaterial color="#1d4a5b" transparent opacity={0.5} />
        </mesh>
      ))}
      {lines.map((_, i) => (
        <mesh key={`gz${i}`} position={[0, 0.005, (i - 5) * (SCALE / 5)]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[SCALE * 2, 0.02]} />
          <meshBasicMaterial color="#1d4a5b" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export default function Stadium3D() {
  const setRoute = useStore((s) => s.setRoute);
  const zones = useStore((s) => s.zones);

  const handlePick = async (x: number, z: number) => {
    const { generateRoute } = await import("@/services/socket");
    const route = generateRoute({ x: -0.9, z: 0.9 }, { x, z }, zones);
    setRoute(route, { x, z });
  };

  return (
    <Canvas
      shadows
      dpr={[1, 1.8]}
      camera={{ position: [12, 12, 14], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
    >
      <color attach="background" args={["#03070a"]} />
      <fog attach="fog" args={["#03070a", 18, 42]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[10, 15, 8]} intensity={0.7} />
      <pointLight position={[0, 8, 0]} intensity={1.2} color="#34ff9c" distance={28} />
      <Stars radius={60} depth={30} count={1200} factor={3} fade speed={0.6} />
      <StadiumFloor onPick={handlePick} />
      <GridLines />
      <StadiumRing />
      <HeatZones />
      <PredictiveOverlay />
      <Particles />
      <RoutePath />
      <DestinationMarker />
      <OrbitControls
        enablePan={false}
        minDistance={10}
        maxDistance={26}
        maxPolarAngle={Math.PI / 2.2}
        autoRotate
        autoRotateSpeed={0.4}
      />
    </Canvas>
  );
}