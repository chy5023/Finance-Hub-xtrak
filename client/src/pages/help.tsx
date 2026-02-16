import { useState } from "react";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n-context";
import {
  LayoutDashboard,
  Receipt,
  FolderOpen,
  Store,
  Settings,
  CreditCard,
  QrCode,
  MessageSquare,
  ScanLine,
  Split,
  ArrowRight,
  Users,
  ChevronDown,
} from "lucide-react";

const helpSections = [
  { titleKey: "help.gettingStarted", descKey: "help.gettingStartedDesc", stepsKey: "help.gettingStarted.steps", icon: ArrowRight },
  { titleKey: "help.dashboard", descKey: "help.dashboardDesc", stepsKey: "help.dashboard.steps", icon: LayoutDashboard },
  { titleKey: "help.expenses", descKey: "help.expensesDesc", stepsKey: "help.expenses.steps", icon: Receipt },
  { titleKey: "help.expensesSplitting", descKey: "help.expensesSplittingDesc", stepsKey: "help.expensesSplitting.steps", icon: Split },
  { titleKey: "help.receiptScanning", descKey: "help.receiptScanningDesc", stepsKey: "help.receiptScanning.steps", icon: ScanLine },
  { titleKey: "help.categories", descKey: "help.categoriesDesc", stepsKey: "help.categories.steps", icon: FolderOpen },
  { titleKey: "help.stores", descKey: "help.storesDesc", stepsKey: "help.stores.steps", icon: Store },
  { titleKey: "help.settings", descKey: "help.settingsDesc", stepsKey: "help.settings.steps", icon: Settings },
  { titleKey: "help.householdMembers.title", descKey: "help.householdMembers.desc", stepsKey: "help.householdMembers.steps", icon: Users },
  { titleKey: "help.subscription", descKey: "help.subscriptionDesc", stepsKey: "help.subscription.steps", icon: CreditCard },
  { titleKey: "help.sharing", descKey: "help.sharingDesc", stepsKey: "help.sharing.steps", icon: QrCode },
  { titleKey: "help.feedbackHelp", descKey: "help.feedbackHelpDesc", stepsKey: "help.feedbackHelp.steps", icon: MessageSquare },
];

export default function HelpPage() {
  const { t } = useI18n();
  const [openSection, setOpenSection] = useState<string | null>(null);

  const toggleSection = (key: string) => {
    setOpenSection(prev => prev === key ? null : key);
  };

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div>
        <h1 className="text-2xl font-serif font-bold" data-testid="text-help-title">{t("help.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1" data-testid="text-help-subtitle">{t("help.subtitle")}</p>
      </div>

      <div className="space-y-2">
        {helpSections.map((section) => {
          const isOpen = openSection === section.titleKey;
          const steps = t(section.stepsKey).split("\n");

          return (
            <Card
              key={section.titleKey}
              className="overflow-visible"
              data-testid={`card-help-${section.titleKey.replace("help.", "")}`}
            >
              <button
                type="button"
                className="w-full p-3 text-left hover-elevate rounded-md"
                onClick={() => toggleSection(section.titleKey)}
                data-testid={`button-help-toggle-${section.titleKey.replace("help.", "")}`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 text-primary">
                    <section.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold">{t(section.titleKey)}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{t(section.descKey)}</p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 flex-shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="px-3 pb-3 pt-0">
                  <div className="border-t pt-3 ml-8">
                    <ul className="space-y-2">
                      {steps.map((step, idx) => {
                        const stepText = step.replace(/^\d+\.\s*/, "");
                        return (
                          <li key={idx} className="flex gap-2 text-sm" data-testid={`text-help-step-${section.titleKey.replace("help.", "")}-${idx}`}>
                            <span className="flex-shrink-0 text-muted-foreground font-medium text-xs mt-0.5 w-4 text-right">{idx + 1}.</span>
                            <span className="text-muted-foreground">{stepText}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
