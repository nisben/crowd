import { AnimatePresence } from "framer-motion";
import { Suspense, lazy, useEffect, useState } from "react";
import { useStore } from "@/store/useStore";
import { startSimulation, stopSimulation } from "@/services/socket";
import BootScreen from "@/components/crowdos/BootScreen";
import TopBar from "@/components/crowdos/TopBar";
import HUD from "@/components/crowdos/HUD";
import AlertsPanel from "@/components/crowdos/AlertsPanel";
import Radar from "@/components/crowdos/Radar";
import ZonesList from "@/components/crowdos/ZonesList";
import ControlBar from "@/components/crowdos/ControlBar";
import Ticker from "@/components/crowdos/Ticker";
import EmergencyOverlay from "@/components/crowdos/EmergencyOverlay";
import Map2D from "@/components/crowdos/Map2D";
import DestinationPicker from "@/components/crowdos/DestinationPicker";

const Stadium3D = lazy(() => import("@/components/crowdos/Stadium3D"));

const Index = () => {
  const [booted, setBooted] = useState(false);
  const view = useStore((s) => s.view);
  const emergency = useStore((s) => s.emergency);

  useEffect(() => {
    document.title = "CROWDOS · AI Crowd Operating System";
    const meta =
      document.querySelector('meta[name="description"]') ||
      Object.assign(document.createElement("meta"), { name: "description" });
    meta.setAttribute(
      "content",
      "CROWDOS — real-time AI command center for crowd intelligence, density mapping, and emergency routing."
    );
    if (!meta.parentNode) document.head.appendChild(meta);
  }, []);

  useEffect(() => {
    if (booted) startSimulation();
    return () => stopSimulation();
  }, [booted]);

  useEffect(() => {
    document.body.classList.toggle("emergency", emergency);
  }, [emergency]);

  return (
    <>
      <AnimatePresence>
        {!booted && <BootScreen onDone={() => setBooted(true)} />}
      </AnimatePresence>

      <main className="fixed inset-0 overflow-hidden">
        {/* 3D / 2D viewport */}
        <div className="absolute inset-0">
          {view === "3d" ? (
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center font-mono-ui text-xs text-muted-foreground">
                  Loading scene...
                </div>
              }
            >
              <Stadium3D />
            </Suspense>
          ) : (
            <Map2D />
          )}
        </div>

        {/* Vignette */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,hsl(var(--background))_95%)]" />

        {/* Top */}
        <div className="absolute top-3 left-3 right-3 z-20 pointer-events-auto">
          <TopBar />
        </div>

        {/* Left column: HUD + zones */}
        <div className="absolute top-20 left-3 z-20 w-[280px] flex flex-col gap-3 pointer-events-auto">
          <HUD />
          <ZonesList />
        </div>

        {/* Right column: alerts + radar */}
        <div className="absolute top-20 right-3 z-20 flex flex-col items-end gap-3">
          <Radar />
          <DestinationPicker />
          <AlertsPanel />
        </div>

        {/* Bottom */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-end gap-3 pointer-events-auto">
          <ControlBar />
          <div className="flex-1 max-w-[520px]">
            <Ticker />
          </div>
        </div>

        {/* Emergency */}
        <EmergencyOverlay />
      </main>
    </>
  );
};

export default Index;
