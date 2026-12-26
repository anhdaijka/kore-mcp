import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { queryClient } from "./lib/query/client";
import { useThemeStore } from "./kernel/useThemeStore";
import { DesktopShell } from "./shell/DesktopShell";
import { FinderApp } from "./apps/system/FinderApp";
import { ApprovalCenterApp } from "./apps/system/ApprovalCenterApp";
import { AppStoreApp } from "./apps/system/AppStoreApp";
import { SettingsApp } from "./apps/system/SettingsApp";
import { ActualBudgetApp } from "./apps/satellites/ActualBudgetApp";
import { GhostfolioApp } from "./apps/satellites/GhostfolioApp";
import { KnowledgeVaultApp } from "./apps/satellites/KnowledgeVaultApp";
import { KarakeepApp } from "./apps/satellites/KarakeepApp";
import { DevHubApp } from "./apps/satellites/DevHubApp";
import { LearningSrsApp } from "./apps/native/LearningSrsApp";
import { ReflectionHabitsApp } from "./apps/native/ReflectionHabitsApp";
import { QuickFinanceApp } from "./apps/native/QuickFinanceApp";

function renderAppById(appId: string) {
  switch (appId) {
    case "system-finder":
      return <FinderApp />;
    case "system-approvals":
      return <ApprovalCenterApp />;
    case "system-app-store":
      return <AppStoreApp />;
    case "system-settings":
      return <SettingsApp />;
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
    case "native-learning-srs":
      return <LearningSrsApp />;
    case "native-reflection-habits":
      return <ReflectionHabitsApp />;
    case "native-quick-finance":
      return <QuickFinanceApp />;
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
  const reducedMotion = useThemeStore((s) => s.reducedMotion);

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
