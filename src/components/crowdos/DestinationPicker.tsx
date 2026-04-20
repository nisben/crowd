import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useStore, type Destination } from "@/store/useStore";
import { DoorOpen, UtensilsCrossed, LogOut, Crown, Navigation, ChevronDown } from "lucide-react";

const ICONS: Record<Destination["category"], React.ReactNode> = {
  gate: <DoorOpen className="w-3.5 h-3.5" />,
  food: <UtensilsCrossed className="w-3.5 h-3.5" />,
  exit: <LogOut className="w-3.5 h-3.5" />,
  vip: <Crown className="w-3.5 h-3.5" />,
};

const CATEGORY_LABELS: Record<Destination["category"], string> = {
  gate: "Gates",
  food: "Food",
  exit: "Exits",
  vip: "VIP",
};

const ORIGIN = { x: -0.9, z: 0.9 };

export default function DestinationPicker() {
  const [open, setOpen] = useState(true);
  const destinations = useStore((s) => s.destinations);
  const zones = useStore((s) => s.zones);
  const destinationId = useStore((s) => s.destinationId);
  const setRoute = useStore((s) => s.setRoute);

  const grouped = destinations.reduce<Record<string, Destination[]>>((acc, d) => {
    (acc[d.category] ||= []).push(d);
    return acc;
  }, {});

  const pick = async (d: Destination) => {
    const { generateRoute } = await import("@/services/socket");
    const route = generateRoute(ORIGIN, { x: d.x, z: d.z }, zones);
    setRoute(route, { x: d.x, z: d.z }, d.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.5 }}
      className="glass-strong rounded-2xl overflow-hidden w-[260px]"
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-primary/5 transition-colors"
      >
        <Navigation className="w-3.5 h-3.5 text-primary" />
        <span className="font-display text-[10px] uppercase tracking-[0.2em] text-foreground">
          Navigate To
        </span>
        {destinationId && (
          <span className="ml-auto font-mono-ui text-[10px] text-secondary truncate max-w-[100px]">
            {destinations.find((d) => d.id === destinationId)?.label}
          </span>
        )}
        <motion.span animate={{ rotate: open ? 0 : -90 }}>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-1 space-y-2.5 max-h-[260px] overflow-y-auto hide-scrollbar">
              {(["gate", "food", "vip", "exit"] as const).map((cat) => {
                const items = grouped[cat];
                if (!items?.length) return null;
                return (
                  <div key={cat}>
                    <div className="font-mono-ui text-[9px] uppercase tracking-widest text-muted-foreground/70 mb-1 flex items-center gap-1.5">
                      {ICONS[cat]} {CATEGORY_LABELS[cat]}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {items.map((d) => {
                        const active = d.id === destinationId;
                        return (
                          <motion.button
                            key={d.id}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => pick(d)}
                            className={`relative px-2 py-1.5 rounded-lg text-left text-[10px] font-mono-ui border transition-all ${
                              active
                                ? "border-secondary/70 bg-secondary/15 text-secondary"
                                : "border-border bg-background/30 text-foreground/80 hover:border-primary/40 hover:bg-primary/5"
                            }`}
                            style={
                              active
                                ? { boxShadow: "0 0 14px hsl(var(--secondary) / 0.4)" }
                                : undefined
                            }
                          >
                            {d.label}
                            {active && (
                              <motion.span
                                layoutId="dest-dot"
                                className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-secondary"
                                style={{ boxShadow: "0 0 8px hsl(var(--secondary))" }}
                              />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
