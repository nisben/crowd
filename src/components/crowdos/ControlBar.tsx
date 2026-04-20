import { motion } from "framer-motion";
import { useStore } from "@/store/useStore";
import { Box, Layers, Navigation, Siren, X, Sparkles } from "lucide-react";

export default function ControlBar() {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const emergency = useStore((s) => s.emergency);
  const toggleEmergency = useStore((s) => s.toggleEmergency);
  const route = useStore((s) => s.route);
  const setRoute = useStore((s) => s.setRoute);
  const predictionEnabled = useStore((s) => s.predictionEnabled);
  const togglePrediction = useStore((s) => s.togglePrediction);

  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.4, duration: 0.6 }}
      className="glass-strong rounded-2xl p-2 flex items-center gap-2"
    >
      <div className="flex p-1 rounded-xl bg-background/40 border border-border">
        <button
          onClick={() => setView("3d")}
          className={`relative px-3 py-1.5 rounded-lg text-xs font-mono-ui uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
            view === "3d" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {view === "3d" && (
            <motion.span
              layoutId="view-pill"
              className="absolute inset-0 rounded-lg bg-primary"
              style={{ boxShadow: "var(--shadow-neon)" }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          <Box className="w-3.5 h-3.5 relative" />
          <span className="relative">3D</span>
        </button>
        <button
          onClick={() => setView("2d")}
          className={`relative px-3 py-1.5 rounded-lg text-xs font-mono-ui uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
            view === "2d" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {view === "2d" && (
            <motion.span
              layoutId="view-pill"
              className="absolute inset-0 rounded-lg bg-primary"
              style={{ boxShadow: "var(--shadow-neon)" }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
          )}
          <Layers className="w-3.5 h-3.5 relative" />
          <span className="relative">2D</span>
        </button>
      </div>

      {route && (
        <button
          onClick={() => setRoute(null)}
          className="px-3 py-2 rounded-xl bg-background/40 border border-border text-xs font-mono-ui uppercase tracking-wider text-muted-foreground hover:text-foreground hover:border-secondary/60 transition flex items-center gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" /> Clear Route
        </button>
      )}

      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={togglePrediction}
        className={`px-3 py-2 rounded-xl text-xs font-mono-ui uppercase tracking-wider flex items-center gap-1.5 border transition-all ${
          predictionEnabled
            ? "border-accent/60 bg-accent/10 text-accent"
            : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
        }`}
        style={
          predictionEnabled
            ? { boxShadow: "0 0 18px hsl(var(--accent) / 0.35)" }
            : undefined
        }
      >
        <Sparkles className="w-3.5 h-3.5" />
        Predict {predictionEnabled ? "On" : "Off"}
      </motion.button>

      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={toggleEmergency}
        className={`ml-auto px-4 py-2 rounded-xl font-display text-xs uppercase tracking-[0.2em] flex items-center gap-2 transition-all border ${
          emergency
            ? "bg-danger text-destructive-foreground border-danger animate-pulse-danger"
            : "bg-background/40 border-danger/40 text-danger hover:bg-danger/10"
        }`}
      >
        {emergency ? <X className="w-4 h-4" /> : <Siren className="w-4 h-4" />}
        {emergency ? "Stand Down" : "Emergency"}
      </motion.button>
    </motion.div>
  );
}