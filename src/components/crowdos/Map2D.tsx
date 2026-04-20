import { useStore } from "@/store/useStore";
import { motion } from "framer-motion";

export default function Map2D() {
  const people = useStore((s) => s.people);
  const zones = useStore((s) => s.zones);
  const route = useStore((s) => s.route);
  const emergency = useStore((s) => s.emergency);
  const destination = useStore((s) => s.destination);
  const setRoute = useStore((s) => s.setRoute);
  const predictions = useStore((s) => s.predictions);
  const destinations = useStore((s) => s.destinations);
  const destinationId = useStore((s) => s.destinationId);
  const predictionEnabled = useStore((s) => s.predictionEnabled);

  const px = (n: number) => `${(n + 1) * 50}%`;

  const handleClick = async (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const z = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const { generateRoute } = await import("@/services/socket");
    const r = generateRoute({ x: -0.9, z: 0.9 }, { x, z }, zones);
    setRoute(r, { x, z });
  };

  return (
    <div className="absolute inset-0 grid-bg">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full cursor-crosshair"
        onClick={handleClick}
      >
        {/* outer ring */}
        <ellipse cx="50" cy="50" rx="46" ry="46" fill="none" stroke="hsl(var(--primary)/0.4)" strokeWidth="0.3" />
        <ellipse cx="50" cy="50" rx="48" ry="48" fill="none" stroke="hsl(var(--secondary)/0.3)" strokeWidth="0.15" />

        {/* zones */}
        {zones.map((z) => {
          const hue = emergency ? 0 : 140 - z.density * 140;
          return (
            <g key={z.id}>
              <circle
                cx={(z.x + 1) * 50}
                cy={(z.z + 1) * 50}
                r={9 + z.density * 4}
                fill={`hsl(${hue} 100% 50% / ${0.1 + z.density * 0.35})`}
              />
              <circle
                cx={(z.x + 1) * 50}
                cy={(z.z + 1) * 50}
                r={2}
                fill={`hsl(${hue} 100% 60%)`}
              />
              <text
                x={(z.x + 1) * 50}
                y={(z.z + 1) * 50 - 4}
                fontSize="2"
                textAnchor="middle"
                fill="hsl(var(--foreground))"
                opacity="0.7"
                className="font-mono-ui"
              >
                {z.id}
              </text>
            </g>
          );
        })}

        {/* predictive ghost overlay */}
        {!emergency && predictionEnabled &&
          predictions
            .filter((p) => p.futureDensity >= 0.4)
            .map((p) => {
              const hue = 40 - p.futureDensity * 40;
              const cx = (p.x + 1) * 50;
              const cy = (p.z + 1) * 50;
              const ax = cx + Math.cos(p.flowAngle) * 6;
              const ay = cy + Math.sin(p.flowAngle) * 6;
              return (
                <g key={`pred-${p.zoneId}`} opacity={0.7}>
                  <circle cx={cx} cy={cy} r={11} fill="none" stroke={`hsl(${hue} 100% 55% / 0.5)`} strokeWidth="0.25" strokeDasharray="0.6 0.6">
                    <animate attributeName="r" from="9" to="16" dur="2.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" from="0.7" to="0" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                  <line x1={cx} y1={cy} x2={ax} y2={ay} stroke={`hsl(${hue} 100% 60%)`} strokeWidth="0.4" />
                  <polygon
                    points={`${ax},${ay} ${ax - Math.cos(p.flowAngle - 0.4) * 1.5},${ay - Math.sin(p.flowAngle - 0.4) * 1.5} ${ax - Math.cos(p.flowAngle + 0.4) * 1.5},${ay - Math.sin(p.flowAngle + 0.4) * 1.5}`}
                    fill={`hsl(${hue} 100% 60%)`}
                  />
                </g>
              );
            })}

        {/* destination POIs */}
        {destinations.map((d) => {
          const active = d.id === destinationId;
          const color =
            d.category === "exit"
              ? "hsl(var(--danger))"
              : d.category === "vip"
              ? "hsl(var(--accent))"
              : "hsl(var(--secondary))";
          return (
            <g key={d.id}>
              <circle
                cx={(d.x + 1) * 50}
                cy={(d.z + 1) * 50}
                r={active ? 1.5 : 0.9}
                fill={color}
                opacity={active ? 1 : 0.7}
              />
              <text
                x={(d.x + 1) * 50}
                y={(d.z + 1) * 50 + 3.2}
                fontSize="1.6"
                textAnchor="middle"
                fill="hsl(var(--foreground))"
                opacity="0.6"
                className="font-mono-ui"
              >
                {d.label}
              </text>
            </g>
          );
        })}

        {/* people */}
        {people.map((p) => (
          <circle
            key={p.id}
            cx={(p.x + 1) * 50}
            cy={(p.z + 1) * 50}
            r="0.5"
            fill={emergency ? "hsl(var(--danger))" : "hsl(var(--primary))"}
            opacity="0.85"
          />
        ))}

        {/* route */}
        {route && (
          <polyline
            points={route.map((r) => `${(r.x + 1) * 50},${(r.z + 1) * 50}`).join(" ")}
            fill="none"
            stroke="hsl(var(--secondary))"
            strokeWidth="0.5"
            strokeDasharray="1.4 0.8"
            style={{ filter: "drop-shadow(0 0 1.5px hsl(var(--secondary)))" }}
          />
        )}

        {destination && (
          <circle
            cx={(destination.x + 1) * 50}
            cy={(destination.z + 1) * 50}
            r="1.2"
            fill="none"
            stroke="hsl(var(--secondary))"
            strokeWidth="0.4"
          >
            <animate attributeName="r" from="1.2" to="3.5" dur="1.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" from="1" to="0" dur="1.5s" repeatCount="indefinite" />
          </circle>
        )}
      </svg>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 font-mono-ui text-[10px] text-muted-foreground"
      >
        TAP ANYWHERE TO ROUTE · {people.length} ENTITIES TRACKED
      </motion.div>
    </div>
  );
}