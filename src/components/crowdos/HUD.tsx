import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store/useStore";
import { Activity, Users, Flame, Clock, Wifi, TrendingUp, TrendingDown, Minus } from "lucide-react";

function useCounter(target: number, duration = 600) {
  const [v, setV] = useState(target);
  useEffect(() => {
    const start = v;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / duration);
      setV(start + (target - start) * k);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return v;
}

function Sparkline({
  data,
  tone,
}: {
  data: number[];
  tone: "primary" | "secondary" | "danger" | "accent";
}) {
  if (data.length < 2) return <div className="h-6" />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const W = 100;
  const H = 22;
  const step = W / (data.length - 1);
  const pts = data
    .map((v, i) => `${(i * step).toFixed(1)},${(H - ((v - min) / range) * H).toFixed(1)}`)
    .join(" ");
  const colorVar = {
    primary: "var(--primary)",
    secondary: "var(--secondary)",
    danger: "var(--danger)",
    accent: "var(--accent)",
  }[tone];
  const last = data[data.length - 1];
  const lx = (data.length - 1) * step;
  const ly = H - ((last - min) / range) * H;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-6 mt-1.5">
      <defs>
        <linearGradient id={`sg-${tone}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={`hsl(${colorVar} / 0.4)`} />
          <stop offset="100%" stopColor={`hsl(${colorVar} / 0)`} />
        </linearGradient>
      </defs>
      <polygon points={`0,${H} ${pts} ${W},${H}`} fill={`url(#sg-${tone})`} />
      <polyline points={pts} fill="none" stroke={`hsl(${colorVar})`} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="1.4" fill={`hsl(${colorVar})`}>
        <animate attributeName="r" values="1.4;2.4;1.4" dur="1.6s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

function TrendBadge({ delta, unit = "" }: { delta: number; unit?: string }) {
  const rounded = Math.round(delta * 10) / 10;
  const Icon = rounded > 0 ? TrendingUp : rounded < 0 ? TrendingDown : Minus;
  const color =
    rounded > 0
      ? "text-accent"
      : rounded < 0
      ? "text-primary"
      : "text-muted-foreground";
  const sign = rounded > 0 ? "+" : "";
  return (
    <span className={`inline-flex items-center gap-0.5 text-[9px] font-mono-ui ${color}`}>
      <Icon className="w-2.5 h-2.5" />
      {sign}
      {rounded}
      {unit}
      <span className="text-muted-foreground/60 ml-0.5">/30s</span>
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  tone = "primary",
  delay = 0,
  series,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  unit?: string;
  tone?: "primary" | "secondary" | "danger" | "accent";
  delay?: number;
  series?: number[];
}) {
  const v = useCounter(value);
  const delta = series && series.length > 1 ? series[series.length - 1] - series[0] : 0;
  const toneText = {
    primary: "neon-text",
    secondary: "neon-text-cyan",
    danger: "neon-text-danger",
    accent: "text-accent",
  }[tone];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3, scale: 1.01 }}
      className="glass rounded-2xl p-4 relative overflow-hidden group"
    >
      <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity">
        <Icon className="w-24 h-24" />
      </div>
      <div className="flex items-center gap-2 text-[10px] font-mono-ui uppercase tracking-[0.18em] text-muted-foreground">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <div className={`mt-2 font-display text-3xl font-bold ${toneText} tabular-nums`}>
        {Math.round(v).toLocaleString()}
        {unit && <span className="text-sm ml-1 opacity-70">{unit}</span>}
      </div>
      {series ? (
        <>
          <div className="mt-1"><TrendBadge delta={delta} unit={unit} /></div>
          <Sparkline data={series} tone={tone} />
        </>
      ) : (
        <div className="mt-2 h-[3px] rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full bg-primary"
            style={{ background: "var(--gradient-neon)" }}
            animate={{ width: ["20%", "100%", "20%"] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      )}
    </motion.div>
  );
}

export default function HUD() {
  const total = useStore((s) => s.totalPeople);
  const high = useStore((s) => s.highDensityZones);
  const wait = useStore((s) => s.avgWaitMin);
  const connected = useStore((s) => s.connected);
  const emergency = useStore((s) => s.emergency);
  const history = useStore((s) => s.history);

  return (
    <div className="grid grid-cols-2 gap-3">
      <StatCard icon={Users} label="Total People" value={total} delay={0.05} series={history.total} />
      <StatCard
        icon={Flame}
        label="High Density"
        value={high}
        tone={emergency ? "danger" : high > 1 ? "danger" : "accent"}
        delay={0.1}
        series={history.high}
      />
      <StatCard icon={Clock} label="Avg Wait" value={wait} unit="min" tone="secondary" delay={0.15} series={history.wait} />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="glass rounded-2xl p-4 flex flex-col justify-between"
      >
        <div className="flex items-center gap-2 text-[10px] font-mono-ui uppercase tracking-[0.18em] text-muted-foreground">
          <Wifi className="w-3.5 h-3.5" />
          System Link
        </div>
        <div className="flex items-center gap-2 mt-2">
          <span className={`relative flex h-2.5 w-2.5`}>
            <span
              className={`animate-ping-soft absolute inline-flex h-full w-full rounded-full ${
                connected ? "bg-primary" : "bg-danger"
              } opacity-70`}
            />
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                connected ? "bg-primary" : "bg-danger"
              }`}
            />
          </span>
          <span className="font-mono-ui text-xs">
            {connected ? "LIVE · 60Hz" : "OFFLINE"}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono-ui">
          <Activity className="w-3 h-3" /> uplink stable
        </div>
      </motion.div>
    </div>
  );
}