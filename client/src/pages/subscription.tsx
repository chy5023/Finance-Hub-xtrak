import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n-context";
import { useToast } from "@/hooks/use-toast";
import { Check, Clock, AlertTriangle, CreditCard, Sparkles, Settings, User, Users, Home, Gift } from "lucide-react";
import type { Subscription } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";

interface StripePrice {
  product_id: string;
  product_name: string;
  product_metadata: Record<string, string>;
  price_id: string;
  unit_amount: number;
  currency: string;
  recurring: { interval: string; trial_period_days?: number };
}

type AccountType = "single" | "couple" | "family";

export default function SubscriptionPage() {
  const { t } = useI18n();
  const { toast } = useToast();

  const urlParams = new URLSearchParams(window.location.search);
  const checkoutSuccess = urlParams.get("success") === "true";
  const checkoutCanceled = urlParams.get("canceled") === "true";

  const { data: subscription, isLoading } = useQuery<Subscription>({
    queryKey: ["/api/subscription"],
  });

  const { data: prices, isLoading: pricesLoading } = useQuery<StripePrice[]>({
    queryKey: ["/api/stripe/prices"],
  });

  const [selectedAccountType, setSelectedAccountType] = useState<AccountType | null>(null);
  const [referralCode, setReferralCode] = useState("");

  const { data: referralStatus } = useQuery<{ applied: { code: string } | null }>({
    queryKey: ["/api/referral/status"],
  });

  const applyReferralMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("POST", "/api/referral/apply", { code });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/referral/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
      setReferralCode("");
      toast({ title: t("referral.applied"), description: t("referral.appliedDesc") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const activeAccountType: AccountType = (subscription?.accountType as AccountType) || "single";
  const displayAccountType = selectedAccountType ?? activeAccountType;

  const accountTypeMutation = useMutation({
    mutationFn: async (accountType: AccountType) => {
      const res = await apiRequest("PATCH", "/api/subscription/account-type", { accountType });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
      queryClient.invalidateQueries({ queryKey: ["/api/household-members"] });
      setSelectedAccountType(null);
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async (priceId: string) => {
      if (selectedAccountType && selectedAccountType !== activeAccountType) {
        await apiRequest("PATCH", "/api/subscription/account-type", { accountType: selectedAccountType });
        queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
      }
      const res = await apiRequest("POST", "/api/stripe/checkout", { priceId });
      return res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) {
        window.location.href = data.url;
      }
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

  const portalMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/stripe/portal");
      return res.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  if (isLoading || pricesLoading) {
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

  const getPricesForType = (accountType: AccountType) => {
    if (!prices) return { monthly: null, yearly: null };
    const monthly = prices.find(p =>
      p.recurring?.interval === "month" &&
      (p.product_metadata?.accountType || "single") === accountType
    );
    const yearly = prices.find(p =>
      p.recurring?.interval === "year" &&
      (p.product_metadata?.accountType || "single") === accountType
    );
    return { monthly, yearly };
  };

  const currentPrices = getPricesForType(displayAccountType);

  const formatPrice = (amount: number, currency: string) => {
    return `${currency.toUpperCase()} ${(amount / 100).toFixed(2)}`;
  };

  const features = [
    t("subscription.feature1"),
    t("subscription.feature2"),
    t("subscription.feature3"),
    t("subscription.feature4"),
    t("subscription.feature5"),
  ];

  const accountTypes: { type: AccountType; icon: typeof User; label: string; desc: string }[] = [
    { type: "single", icon: User, label: t("household.single"), desc: t("household.singleDesc") },
    { type: "couple", icon: Users, label: t("household.couple"), desc: t("household.coupleDesc") },
    { type: "family", icon: Home, label: t("household.family"), desc: t("household.familyDesc") },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-serif font-bold" data-testid="text-subscription-title">{t("subscription.title")}</h1>

      {checkoutSuccess && (
        <Card className="p-5 border-primary/30 bg-primary/5">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 flex-shrink-0">
              <Check className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold">{t("subscription.successTitle")}</h3>
              <p className="text-sm text-muted-foreground">{t("subscription.successDesc")}</p>
            </div>
          </div>
        </Card>
      )}

      {checkoutCanceled && (
        <Card className="p-5 border-muted-foreground/30">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-muted flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold">{t("subscription.canceledTitle")}</h3>
              <p className="text-sm text-muted-foreground">{t("subscription.canceledDesc")}</p>
            </div>
          </div>
        </Card>
      )}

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
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold">
                  {subscription?.plan === "monthly" ? t("subscription.monthly") : t("subscription.yearly")}
                  {" - "}
                  {activeAccountType === "single" ? t("household.single") :
                   activeAccountType === "couple" ? t("household.couple") : t("household.family")}
                </h3>
                <Badge variant="default">{t("subscription.active")}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {subscription?.currentPeriodEnd &&
                  `${t("subscription.nextBilling")}: ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`}
              </p>
              <Button
                variant="outline"
                className="mt-2 gap-2"
                onClick={() => portalMutation.mutate()}
                disabled={portalMutation.isPending}
                data-testid="button-manage-subscription"
              >
                <Settings className="w-4 h-4" />
                {t("subscription.manage")}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {(isTrialActive || isTrialExpired) && !referralStatus?.applied && (
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 flex-shrink-0">
              <Gift className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="font-semibold">{t("referral.enterCode")}</h3>
              <div className="flex gap-2">
                <Input
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder={t("referral.enterCodePlaceholder")}
                  className="flex-1 font-mono tracking-wider"
                  maxLength={12}
                  data-testid="input-apply-referral-code"
                />
                <Button
                  onClick={() => applyReferralMutation.mutate(referralCode)}
                  disabled={!referralCode.trim() || applyReferralMutation.isPending}
                  data-testid="button-apply-referral"
                >
                  {applyReferralMutation.isPending ? t("common.loading") : t("referral.apply")}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {referralStatus?.applied && (
        <Card className="p-5 border-primary/30 bg-primary/5">
          <div className="flex items-start gap-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 flex-shrink-0">
              <Gift className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold">{t("referral.applied")}</h3>
              <p className="text-sm text-muted-foreground">{t("referral.appliedDesc")}</p>
            </div>
          </div>
        </Card>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-3" data-testid="text-account-type-label">{t("subscription.accountTypeLabel")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {accountTypes.map(({ type, icon: Icon, label, desc }) => (
            <Card
              key={type}
              className={`p-4 cursor-pointer transition-colors ${
                displayAccountType === type ? "border-primary bg-primary/5" : ""
              } hover-elevate`}
              onClick={() => setSelectedAccountType(type)}
              data-testid={`card-account-type-${type}`}
            >
              <div className="flex items-center gap-3">
                <div className={`flex items-center justify-center w-10 h-10 rounded-md flex-shrink-0 ${
                  displayAccountType === type ? "bg-primary/10" : "bg-muted"
                }`}>
                  <Icon className={`w-5 h-5 ${displayAccountType === type ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium">{label}</p>
                    {activeAccountType === type && isSubscribed && (
                      <Badge variant="secondary" className="text-xs">{t("subscription.currentPlan")}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
        {selectedAccountType && selectedAccountType !== activeAccountType && !isSubscribed && (
          <div className="mt-2 flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => accountTypeMutation.mutate(selectedAccountType)}
              disabled={accountTypeMutation.isPending}
              data-testid="button-save-account-type"
            >
              {accountTypeMutation.isPending ? t("common.loading") : t("subscription.selectPlan")}
            </Button>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card className={`p-6 space-y-4 ${subscription?.plan === "monthly" && isSubscribed && displayAccountType === activeAccountType ? "border-primary" : ""}`}>
          <div className="space-y-1">
            <h3 className="font-semibold text-lg">{t("subscription.monthly")}</h3>
            <p className="text-3xl font-bold" data-testid="text-monthly-price">
              {currentPrices.monthly ? formatPrice(currentPrices.monthly.unit_amount, currentPrices.monthly.currency) : "---"}
            </p>
            <p className="text-xs text-muted-foreground">{t("subscription.perMonth")}</p>
          </div>
          <ul className="space-y-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{f}</span>
              </li>
            ))}
            {displayAccountType !== "single" && (
              <li className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{displayAccountType === "couple" ? t("subscription.couplePlanDesc") : t("subscription.familyPlanDesc")}</span>
              </li>
            )}
          </ul>
          <Button
            className="w-full gap-2"
            onClick={() => currentPrices.monthly && checkoutMutation.mutate(currentPrices.monthly.price_id)}
            disabled={checkoutMutation.isPending || !currentPrices.monthly || (isSubscribed && subscription?.plan === "monthly" && displayAccountType === activeAccountType)}
            data-testid="button-subscribe-monthly"
          >
            <CreditCard className="w-4 h-4" />
            {isSubscribed && subscription?.plan === "monthly" && displayAccountType === activeAccountType
              ? t("subscription.active")
              : t("subscription.subscribe")}
          </Button>
        </Card>

        <Card className={`p-6 space-y-4 ${subscription?.plan === "yearly" && isSubscribed && displayAccountType === activeAccountType ? "border-primary" : ""}`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-lg">{t("subscription.yearly")}</h3>
              <Badge variant="secondary">{t("subscription.save30")}</Badge>
            </div>
            <p className="text-3xl font-bold" data-testid="text-yearly-price">
              {currentPrices.yearly ? formatPrice(currentPrices.yearly.unit_amount, currentPrices.yearly.currency) : "---"}
            </p>
            <p className="text-xs text-muted-foreground">{t("subscription.perYear")}</p>
          </div>
          <ul className="space-y-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{f}</span>
              </li>
            ))}
            {displayAccountType !== "single" && (
              <li className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{displayAccountType === "couple" ? t("subscription.couplePlanDesc") : t("subscription.familyPlanDesc")}</span>
              </li>
            )}
          </ul>
          <Button
            className="w-full gap-2"
            onClick={() => currentPrices.yearly && checkoutMutation.mutate(currentPrices.yearly.price_id)}
            disabled={checkoutMutation.isPending || !currentPrices.yearly || (isSubscribed && subscription?.plan === "yearly" && displayAccountType === activeAccountType)}
            data-testid="button-subscribe-yearly"
          >
            <CreditCard className="w-4 h-4" />
            {isSubscribed && subscription?.plan === "yearly" && displayAccountType === activeAccountType
              ? t("subscription.active")
              : t("subscription.subscribe")}
          </Button>
        </Card>
      </div>

      {currentPrices.monthly?.recurring?.trial_period_days && !isSubscribed && (
        <p className="text-xs text-center text-muted-foreground" data-testid="text-trial-info">
          {t("subscription.trialIncluded")}
        </p>
      )}
    </div>
  );
}
