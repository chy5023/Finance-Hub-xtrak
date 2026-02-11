import { Link } from "wouter";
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
} from "lucide-react";

const helpSections = [
  { titleKey: "help.gettingStarted", descKey: "help.gettingStartedDesc", icon: ArrowRight, link: "/" },
  { titleKey: "help.dashboard", descKey: "help.dashboardDesc", icon: LayoutDashboard, link: "/" },
  { titleKey: "help.expenses", descKey: "help.expensesDesc", icon: Receipt, link: "/expenses" },
  { titleKey: "help.expensesSplitting", descKey: "help.expensesSplittingDesc", icon: Split, link: "/expenses" },
  { titleKey: "help.receiptScanning", descKey: "help.receiptScanningDesc", icon: ScanLine, link: "/expenses" },
  { titleKey: "help.categories", descKey: "help.categoriesDesc", icon: FolderOpen, link: "/categories" },
  { titleKey: "help.stores", descKey: "help.storesDesc", icon: Store, link: "/stores" },
  { titleKey: "help.settings", descKey: "help.settingsDesc", icon: Settings, link: "/settings" },
  { titleKey: "help.householdMembers.title", descKey: "help.householdMembers.desc", icon: Users, link: "/settings" },
  { titleKey: "help.subscription", descKey: "help.subscriptionDesc", icon: CreditCard, link: "/subscription" },
  { titleKey: "help.sharing", descKey: "help.sharingDesc", icon: QrCode, link: "/share" },
  { titleKey: "help.feedbackHelp", descKey: "help.feedbackHelpDesc", icon: MessageSquare, link: "/feedback" },
];

export default function HelpPage() {
  const { t } = useI18n();

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold" data-testid="text-help-title">{t("help.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1" data-testid="text-help-subtitle">{t("help.subtitle")}</p>
      </div>

      <div className="space-y-3">
        {helpSections.map((section) => (
          <Link key={section.titleKey} href={section.link}>
            <Card
              className="p-4 hover-elevate cursor-pointer"
              data-testid={`card-help-${section.titleKey.replace("help.", "")}`}
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 mt-0.5 text-primary">
                  <section.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold">{t(section.titleKey)}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{t(section.descKey)}</p>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
