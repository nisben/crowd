import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useStore } from "@/store/useStore";

export default function TopBar() {
  const emergency = useStore((s) => s.emergency);
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const i = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="glass-strong rounded-2xl px-4 py-2.5 flex items-center gap-4"
    >
      <div className="flex items-center gap-2.5">
        <div className="relative w-7 h-7">
          <div className="absolute inset-0 rounded-md border border-primary/60 rotate-45 animate-pulse-glow" />
          <div className="absolute inset-1.5 rounded-sm bg-primary/80" style={{ boxShadow: "var(--shadow-neon)" }} />
        </div>
        <div>
          <div className="font-display text-sm font-bold tracking-[0.2em] neon-text leading-none">
            CROWDOS
          </div>
          <div className="font-mono-ui text-[9px] uppercase tracking-[0.3em] text-muted-foreground mt-0.5">
            AI Crowd Operating System
          </div>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 ml-2">
        <span className="px-2 py-0.5 rounded text-[10px] font-mono-ui border border-primary/40 text-primary">
          v2.1
        </span>
        {emergency ? (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono-ui bg-danger/20 border border-danger/60 text-danger animate-pulse">
            EMERGENCY MODE
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono-ui bg-primary/10 border border-primary/40 text-primary">
            NOMINAL
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-4 font-mono-ui text-xs text-muted-foreground">
        <div className="hidden lg:flex items-center gap-1">
          <span className="opacity-50">VENUE:</span>
          <span className="text-foreground/80">SECTOR-7 ARENA</span>
        </div>
        <div className="text-foreground/80">
          {time.toLocaleTimeString([], { hour12: false })}
        </div>
      </div>
    </motion.header>
  );
}