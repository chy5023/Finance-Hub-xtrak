import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n-context";
import { useToast } from "@/hooks/use-toast";
import { Check, Clock, AlertTriangle, CreditCard, Sparkles } from "lucide-react";
import type { Subscription } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";

export default function SubscriptionPage() {
  const { t } = useI18n();
  const { toast } = useToast();

  const { data: subscription, isLoading } = useQuery<Subscription>({
    queryKey: ["/api/subscription"],
  });

  const subscribeMutation = useMutation({
    mutationFn: async (plan: string) => {
      const res = await apiRequest("POST", "/api/subscription/subscribe", { plan });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
      toast({ title: "Subscribed!", description: "Your subscription is now active." });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({ title: "Unauthorized", description: "Logging in again...", variant: "destructive" });
        setTimeout(() => { window.location.href = "/api/login"; }, 500);
        return;
      }
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <h1 className="text-2xl font-serif font-bold">{t("subscription.title")}</h1>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const isTrialActive = subscription?.plan === "trial" && subscription?.status === "active";
  const isTrialExpired = subscription?.plan === "trial" && subscription?.status === "expired";
  const isSubscribed = subscription?.plan !== "trial" && subscription?.status === "active";

  const trialEndDate = subscription?.trialEndDate ? new Date(subscription.trialEndDate) : null;
  const now = new Date();
  const daysLeft = trialEndDate ? Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))) : 0;

  const features = [
    t("subscription.feature1"),
    t("subscription.feature2"),
    t("subscription.feature3"),
    t("subscription.feature4"),
    t("subscription.feature5"),
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-serif font-bold" data-testid="text-subscription-title">{t("subscription.title")}</h1>

      {isTrialActive && (
        <Card className="p-5 border-primary/30 bg-primary/5">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 flex-shrink-0">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold">{t("subscription.trial")}</h3>
                <Badge variant="secondary">{daysLeft} {t("subscription.daysLeft")}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{t("subscription.trialDesc")}</p>
              {trialEndDate && (
                <p className="text-xs text-muted-foreground">
                  {t("subscription.trialEnds")}: {trialEndDate.toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </Card>
      )}

      {isTrialExpired && (
        <Card className="p-5 border-destructive/30 bg-destructive/5">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-destructive/10 flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold">{t("subscription.expired")}</h3>
              <p className="text-sm text-muted-foreground">{t("subscription.expiredDesc")}</p>
            </div>
          </div>
        </Card>
      )}

      {isSubscribed && (
        <Card className="p-5 border-primary/30 bg-primary/5">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 flex-shrink-0">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold">{subscription?.plan === "monthly" ? t("subscription.monthly") : t("subscription.yearly")}</h3>
                <Badge variant="default">{t("subscription.active")}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {subscription?.currentPeriodEnd &&
                  `Next billing: ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`}
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <Card className={`p-6 space-y-4 ${subscription?.plan === "monthly" && isSubscribed ? "border-primary" : ""}`}>
          <div className="space-y-1">
            <h3 className="font-semibold text-lg">{t("subscription.monthly")}</h3>
            <p className="text-3xl font-bold">{t("subscription.monthlyPrice")}</p>
          </div>
          <ul className="space-y-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <Button
            className="w-full gap-2"
            onClick={() => subscribeMutation.mutate("monthly")}
            disabled={subscribeMutation.isPending || (isSubscribed && subscription?.plan === "monthly")}
            data-testid="button-subscribe-monthly"
          >
            <CreditCard className="w-4 h-4" />
            {isSubscribed && subscription?.plan === "monthly"
              ? t("subscription.active")
              : t("subscription.subscribe")}
          </Button>
        </Card>

        <Card className={`p-6 space-y-4 ${subscription?.plan === "yearly" && isSubscribed ? "border-primary" : ""}`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-lg">{t("subscription.yearly")}</h3>
              <Badge variant="secondary">Save 30%</Badge>
            </div>
            <p className="text-3xl font-bold">{t("subscription.yearlyPrice")}</p>
          </div>
          <ul className="space-y-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <Button
            className="w-full gap-2"
            onClick={() => subscribeMutation.mutate("yearly")}
            disabled={subscribeMutation.isPending || (isSubscribed && subscription?.plan === "yearly")}
            data-testid="button-subscribe-yearly"
          >
            <CreditCard className="w-4 h-4" />
            {isSubscribed && subscription?.plan === "yearly"
              ? t("subscription.active")
              : t("subscription.subscribe")}
          </Button>
        </Card>
      </div>
    </div>
  );
}
