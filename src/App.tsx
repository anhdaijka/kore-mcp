import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { Toaster, toast } from "sonner";
import { queryClient } from "./lib/query/client";
import { useEffectiveReducedMotion, useThemeStore } from "./kernel/useThemeStore";
import { kernelBus } from "./kernel/kernelBus";
import { useCaptureInboxStore } from "./kernel/useCaptureInboxStore";
import { useKoreRepository } from "./lib/repositories/useKoreRepository";
import { DesktopShell } from "./shell/DesktopShell";
import { FinderApp } from "./apps/system/FinderApp";
import { ApprovalCenterApp } from "./apps/system/ApprovalCenterApp";
import { ActivityMonitorApp } from "./apps/system/ActivityMonitorApp";
import { AppStoreApp } from "./apps/system/AppStoreApp";
import { SettingsApp } from "./apps/system/SettingsApp";
import { CompanionWindowApp } from "./companion/chat/CompanionWindowApp";
import { ActualBudgetApp } from "./apps/satellites/ActualBudgetApp";
import { GhostfolioApp } from "./apps/satellites/GhostfolioApp";
import { KnowledgeVaultApp } from "./apps/satellites/KnowledgeVaultApp";
import { KarakeepApp } from "./apps/satellites/KarakeepApp";
import { DevHubApp } from "./apps/satellites/DevHubApp";
import { MonicaCrmApp } from "./apps/satellites/MonicaCrmApp";
import { RyotFitnessMediaApp } from "./apps/satellites/RyotFitnessMediaApp";
import { PaperlessVaultApp } from "./apps/satellites/PaperlessVaultApp";
import { HomeboxInventoryApp } from "./apps/satellites/HomeboxInventoryApp";
import { TimeCommsFocusApp } from "./apps/satellites/TimeCommsFocusApp";
import { MealieRecipesApp } from "./apps/satellites/MealieRecipesApp";
import { PlaneProjectsApp } from "./apps/satellites/PlaneProjectsApp";
import { LearningSrsApp } from "./apps/native/LearningSrsApp";
import { ReflectionHabitsApp } from "./apps/native/ReflectionHabitsApp";
import { QuickFinanceApp } from "./apps/native/QuickFinanceApp";
import { CareerOkrApp } from "./apps/native/CareerOkrApp";
import { CreativeStudioApp } from "./apps/native/CreativeStudioApp";
import { MusicPlayerApp } from "./apps/native/MusicPlayerApp";

function renderAppById(appId: string) {
  switch (appId) {
    case "system-finder":
      return <FinderApp />;
    case "system-approvals":
      return <ApprovalCenterApp />;
    case "system-activity-monitor":
      return <ActivityMonitorApp />;
    case "system-app-store":
      return <AppStoreApp />;
    case "system-settings":
      return <SettingsApp />;
    case "system-companion":
      return <CompanionWindowApp />;
    case "sat-actual-budget":
      return <ActualBudgetApp />;
    case "sat-ghostfolio":
      return <GhostfolioApp />;
    case "sat-knowledge-git":
      return <KnowledgeVaultApp />;
    case "sat-karakeep":
      return <KarakeepApp />;
    case "sat-dev-hub":
      return <DevHubApp />;
    case "sat-monica-crm":
      return <MonicaCrmApp />;
    case "sat-ryot-fitness-media":
      return <RyotFitnessMediaApp />;
    case "sat-paperless-vault":
      return <PaperlessVaultApp />;
    case "sat-homebox-inventory":
      return <HomeboxInventoryApp />;
    case "sat-time-comms-focus":
      return <TimeCommsFocusApp />;
    case "sat-mealie-recipes":
      return <MealieRecipesApp />;
    case "sat-plane-projects":
      return <PlaneProjectsApp />;
    case "native-learning-srs":
      return <LearningSrsApp />;
    case "native-reflection-habits":
      return <ReflectionHabitsApp />;
    case "native-quick-finance":
      return <QuickFinanceApp />;
    case "native-career-okr":
      return <CareerOkrApp />;
    case "native-creative-studio":
      return <CreativeStudioApp />;
    case "native-music-player":
      return <MusicPlayerApp />;
    default:
      return (
        <div className="p-6 text-[13px]" style={{ color: "var(--kore-text-secondary)" }}>
          App not registered: {appId}
        </div>
      );
  }
}

export function App() {
  const theme = useThemeStore((s) => s.theme);
  const reducedMotion = useEffectiveReducedMotion();
  const hydrateRepo = useKoreRepository((s) => s.hydrate);

  useEffect(() => {
    void hydrateRepo();
  }, [hydrateRepo]);

  useEffect(() => {
    return kernelBus.on("kore:cross-action", (event) => {
      if (event.action !== "mealie:send-shopping-list") return;
      const recipeTitle = String(event.payload?.recipeTitle ?? "Recipe");
      const ingredients = Array.isArray(event.payload?.ingredients)
        ? (event.payload.ingredients as string[])
        : [];
      if (ingredients.length === 0) return;

      useCaptureInboxStore.getState().submitCapture({
        text: `[Mealie Shopping List · ${recipeTitle}] ${ingredients.join(", ")}`,
        source: "spotlight",
        workspaceId: "shared",
      });
      toast.success(`Added ${ingredients.length} ingredients to Shared Shopping List & Inbox`);
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion={reducedMotion ? "always" : "user"}>
        <DesktopShell renderApp={renderAppById} />
        <Toaster
          position="top-right"
          richColors
          theme={theme === "dark_sapphire" ? "dark" : "light"}
          offset={36}
        />
      </MotionConfig>
    </QueryClientProvider>
  );
}
