import { motion } from "framer-motion";
import { useStore } from "@/store/useStore";

export default function ZonesList() {
  const zones = useStore((s) => s.zones);
  const setRoute = useStore((s) => s.setRoute);

  const goTo = async (x: number, z: number) => {
    const { generateRoute } = await import("@/services/socket");
    const r = generateRoute({ x: -0.9, z: 0.9 }, { x, z }, zones);
    setRoute(r, { x, z });
  };

  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="font-display text-xs uppercase tracking-[0.25em] text-muted-foreground">
          Zone Telemetry
        </span>
        <span className="font-mono-ui text-[10px] text-primary">LIVE</span>
      </div>
      <div className="flex flex-col gap-2">
        {zones.map((z, i) => {
          const hue = 140 - z.density * 140;
          const status = z.density > 0.7 ? "CRIT" : z.density > 0.45 ? "HIGH" : "OK";
          return (
            <motion.button
              key={z.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i }}
              onClick={() => goTo(z.x, z.z)}
              className="group text-left"
            >
              <div className="flex items-center justify-between text-[11px] font-mono-ui">
                <span className="text-foreground/80 group-hover:text-foreground transition">
                  <span className="text-primary mr-2">{z.id}</span>
                  {z.label.replace(/^Zone . · /, "")}
                </span>
                <span style={{ color: `hsl(${hue} 100% 60%)` }}>
                  {status}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  animate={{ width: `${z.density * 100}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  style={{
                    background: `linear-gradient(90deg, hsl(152 100% 50%), hsl(${hue} 100% 55%))`,
                    boxShadow: `0 0 10px hsl(${hue} 100% 55% / 0.6)`,
                  }}
                />
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}