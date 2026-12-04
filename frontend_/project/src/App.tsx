import React, { useState, useEffect } from "react";
import { Landing } from "@/pages/Landing";
import { TopNav, type TabKey } from "@/components/ui/TopNav";
import { OverviewPage } from "@/pages/Overview";
import { CamerasPage } from "@/pages/Cameras";
import { TrajectoriesPage } from "@/pages/Trajectories";
import { AnalyticsPage } from "@/pages/Analytics";
import { InspectionDrawer } from "@/components/events/InspectionDrawer";
import { PrivacyPanel } from "@/components/ui/PrivacyPanel";
import { useAppStore } from "@/store/appStore";
import type { VehicleEvent } from "@/types";

const SUPPORTED_TABS: TabKey[] = ["overview", "analytics"];

export default function App() {
  const [entered, setEntered] = useState(false);
  const [tab, setTab] = useState<TabKey>("overview");
  const [inspecting, setInspecting] = useState<VehicleEvent | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const { events } = useAppStore();

  // Only allow supported tabs.
  const effectiveTab = SUPPORTED_TABS.includes(tab) ? tab : "overview";

  useEffect(() => {
    (window as any).__DEMO_EVENTS__ = events;
  }, [events]);



  if (!entered) {
    return <Landing onEnter={() => setEntered(true)} />;
  }

  return (
    <div className="min-h-screen">
      <TopNav active={tab} onChange={setTab} onOpenPrivacy={() => setPrivacyOpen(true)} />      <div className="p-4.5">
        {effectiveTab === "overview" && <OverviewPage onInspect={setInspecting} />}
        {effectiveTab === "analytics" && <AnalyticsPage />}
      </div>

      <InspectionDrawer event={inspecting} onClose={() => setInspecting(null)} />
      <PrivacyPanel open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}

