import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/store/useStore";

export default function EmergencyOverlay() {
  const emergency = useStore((s) => s.emergency);
  return (
    <AnimatePresence>
      {emergency && (
        <>
          {/* Subtle screen-shake wrapper */}
          <motion.div
            initial={{ x: 0, y: 0 }}
            animate={{
              x: [0, -2, 3, -2, 2, -1, 0],
              y: [0, 2, -1, 2, -2, 1, 0],
            }}
            transition={{ duration: 0.6, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none fixed inset-0 z-30"
          >
            {/* Expanding shock-wave ring from center */}
            <motion.div
              className="absolute top-1/2 left-1/2 rounded-full border border-danger/60"
              style={{ translateX: "-50%", translateY: "-50%" }}
              initial={{ width: 40, height: 40, opacity: 0.7 }}
              animate={{
                width: ["40px", "1400px"],
                height: ["40px", "1400px"],
                opacity: [0.7, 0],
              }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none fixed inset-0 z-30"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 30%, hsl(var(--danger)/0.18) 100%)",
            }}
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.0, 0.35, 0.0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="pointer-events-none fixed inset-0 z-30 bg-danger/10"
          />
          <div className="pointer-events-none fixed inset-0 z-30 border-[3px] border-danger/70 animate-pulse-danger rounded-none" />
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-40 glass-strong rounded-xl px-5 py-2 border border-danger/60"
            style={{ boxShadow: "var(--shadow-danger)" }}
          >
            <div className="font-display text-sm tracking-[0.4em] neon-text-danger">
              ◢ EMERGENCY EVACUATION ACTIVE ◣
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}