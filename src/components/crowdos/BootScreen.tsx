import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const LINES = [
  "› Initializing neural mesh...",
  "› Linking 142 camera streams...",
  "› Calibrating density predictor...",
  "› Loading stadium geometry...",
  "› Establishing realtime channel...",
  "› CROWDOS ready.",
];

export default function BootScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= LINES.length) {
      const t = setTimeout(onDone, 450);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((s) => s + 1), 380);
    return () => clearTimeout(t);
  }, [step, onDone]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background overflow-hidden"
    >
      <div className="absolute inset-0 grid-bg opacity-40" />
      <div className="absolute inset-0 scan-line opacity-50" />
      <div className="absolute inset-x-0 h-32 bg-gradient-to-b from-primary/10 to-transparent animate-scan" />

      <div className="relative flex flex-col items-center gap-6 px-6">
        <motion.div
          initial={{ scale: 0.6, opacity: 0, rotate: -45 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-28 h-28"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-primary/40 border-t-primary"
            style={{ boxShadow: "var(--shadow-neon)" }}
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
            className="absolute inset-3 rounded-full border border-secondary/60 border-b-secondary"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-primary animate-pulse-glow" />
          </div>
        </motion.div>

        <div className="text-center">
          <motion.h1
            initial={{ letterSpacing: "0.05em", opacity: 0 }}
            animate={{ letterSpacing: "0.4em", opacity: 1 }}
            transition={{ duration: 1.2 }}
            className="font-display text-3xl md:text-5xl font-black neon-text"
          >
            CROWDOS
          </motion.h1>
          <div className="font-mono-ui text-[10px] uppercase tracking-[0.3em] text-muted-foreground mt-2">
            AI Crowd Operating System · initializing...
          </div>
        </div>

        <div className="w-[320px] md:w-[420px] glass rounded-xl p-4 font-mono-ui text-xs text-foreground/80">
          {LINES.slice(0, step).map((l, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className={i === LINES.length - 1 ? "text-primary" : ""}
            >
              {l}
            </motion.div>
          ))}
          <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              animate={{ width: `${(step / LINES.length) * 100}%` }}
              transition={{ ease: "easeOut" }}
              style={{ boxShadow: "var(--shadow-neon)" }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}