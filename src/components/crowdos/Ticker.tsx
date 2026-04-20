const TICKER_ITEMS = [
  "AI MODEL · v2.1.0 · ONLINE",
  "PREDICTIVE WINDOW · 240s",
  "NEURAL CONFIDENCE · 97.4%",
  "GPU CLUSTER · 8x A100",
  "LATENCY · 14ms",
  "CAMERAS · 142 STREAMS",
  "EDGE NODES · 12 ACTIVE",
  "DATA RATE · 2.4 GB/s",
];

export default function Ticker() {
  return (
    <div className="glass rounded-xl overflow-hidden h-7 flex items-center">
      <div className="bg-primary text-primary-foreground font-display text-[10px] px-2 h-full flex items-center tracking-widest">
        SYS
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div className="flex animate-ticker whitespace-nowrap font-mono-ui text-[10px] text-muted-foreground">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((t, i) => (
            <span key={i} className="px-6 flex items-center gap-2">
              <span className="text-primary">▸</span> {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}