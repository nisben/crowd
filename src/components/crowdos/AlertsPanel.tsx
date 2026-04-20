import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Info, ShieldAlert, X } from "lucide-react";
import { useStore } from "@/store/useStore";

export default function AlertsPanel() {
  const alerts = useStore((s) => s.alerts);
  const dismiss = useStore((s) => s.dismissAlert);

  return (
    <div className="flex flex-col gap-2 w-[320px] pointer-events-auto">
      <div className="flex items-center justify-between px-1">
        <span className="font-display text-xs uppercase tracking-[0.25em] text-muted-foreground">
          AI Alerts
        </span>
        <span className="font-mono-ui text-[10px] text-muted-foreground">
          {alerts.length} active
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {alerts.map((a) => {
            const tone = {
              info: { icon: Info, color: "secondary", bar: "hsl(var(--secondary))" },
              warning: { icon: AlertTriangle, color: "accent", bar: "hsl(var(--accent))" },
              danger: { icon: ShieldAlert, color: "danger", bar: "hsl(var(--danger))" },
            }[a.level];
            const Icon = tone.icon;
            return (
              <motion.div
                key={a.id}
                layout
                initial={{ opacity: 0, x: 60, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 60, scale: 0.9 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="glass-strong rounded-2xl p-3 relative overflow-hidden group"
              >
                <span
                  className="absolute left-0 top-0 bottom-0 w-[3px]"
                  style={{ background: tone.bar, boxShadow: `0 0 12px ${tone.bar}` }}
                />
                <div className="flex items-start gap-2.5 pl-1">
                  <Icon className="w-4 h-4 mt-0.5" style={{ color: tone.bar }} />
                  <div className="flex-1 min-w-0">
                    <div className="font-display text-[11px] uppercase tracking-wider" style={{ color: tone.bar }}>
                      {a.title}
                    </div>
                    <div className="text-xs text-foreground/85 mt-0.5 leading-snug">
                      {a.message}
                    </div>
                    <div className="text-[10px] font-mono-ui text-muted-foreground mt-1">
                      {new Date(a.time).toLocaleTimeString()}
                    </div>
                  </div>
                  <button
                    onClick={() => dismiss(a.id)}
                    className="opacity-50 hover:opacity-100 transition-opacity"
                    aria-label="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {alerts.length === 0 && (
          <div className="glass rounded-2xl p-4 text-center text-xs text-muted-foreground font-mono-ui">
            No active alerts · All zones nominal
          </div>
        )}
      </div>
    </div>
  );
}