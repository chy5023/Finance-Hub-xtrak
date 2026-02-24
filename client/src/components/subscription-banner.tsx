import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n-context";
import { useLocation } from "wouter";

export function SubscriptionBanner() {
  const { t } = useI18n();
  const [, setLocation] = useLocation();

  return (
    <Card className="p-4 border-destructive/30 bg-destructive/5" data-testid="banner-subscription-required">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center justify-center w-9 h-9 rounded-md bg-destructive/10 flex-shrink-0">
          <AlertTriangle className="w-4 h-4 text-destructive" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{t("subscription.requiredTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("subscription.requiredDesc")}</p>
        </div>
        <Button
          size="sm"
          onClick={() => setLocation("/subscription")}
          data-testid="button-go-subscribe"
        >
          {t("subscription.subscribe")}
        </Button>
      </div>
    </Card>
  );
}
