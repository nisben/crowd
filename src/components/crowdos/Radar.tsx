import { useStore } from "@/store/useStore";

export default function Radar() {
  const people = useStore((s) => s.people);
  const zones = useStore((s) => s.zones);
  const emergency = useStore((s) => s.emergency);

  return (
    <div className="glass rounded-2xl p-3 w-[180px]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-display text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          Radar
        </span>
        <span className="font-mono-ui text-[10px] text-primary animate-pulse">●</span>
      </div>
      <div className="relative aspect-square rounded-full overflow-hidden border border-primary/40 neon-border">
        <div className="absolute inset-0 bg-[radial-gradient(circle,hsl(var(--primary)/0.15),transparent_70%)]" />
        {/* sweep */}
        <div
          className="absolute inset-0 origin-center animate-spin-slow"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, hsl(var(--primary)/0.5) 30deg, transparent 60deg)",
          }}
        />
        {/* rings */}
        {[0.33, 0.66, 1].map((r, i) => (
          <div
            key={i}
            className="absolute rounded-full border border-primary/25"
            style={{
              inset: `${(1 - r) * 50}%`,
            }}
          />
        ))}
        <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-primary/20" />
        <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-primary/20" />

        {/* dots */}
        <svg viewBox="-1 -1 2 2" className="absolute inset-0 w-full h-full">
          {zones.map((z) => (
            <circle
              key={z.id}
              cx={z.x}
              cy={z.z}
              r={0.06 + z.density * 0.05}
              fill={emergency ? "hsl(var(--danger))" : `hsl(${140 - z.density * 140} 100% 55% / 0.7)`}
            />
          ))}
          {people.slice(0, 80).map((p) => (
            <circle
              key={p.id}
              cx={p.x}
              cy={p.z}
              r="0.012"
              fill={emergency ? "hsl(var(--danger))" : "hsl(var(--primary))"}
            />
          ))}
        </svg>
      </div>
      <div className="mt-2 flex justify-between font-mono-ui text-[9px] text-muted-foreground">
        <span>SCAN</span>
        <span>360°</span>
      </div>
    </div>
  );
}