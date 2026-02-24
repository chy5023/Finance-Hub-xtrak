import { useQuery } from "@tanstack/react-query";
import type { Subscription } from "@shared/schema";

export function useSubscriptionStatus() {
  const { data: subscription } = useQuery<Subscription>({
    queryKey: ["/api/subscription"],
  });

  const isTrialActive = subscription?.plan === "trial" && subscription?.status === "active";
  const isTrialExpired = subscription?.plan === "trial" && subscription?.status === "expired";
  const isSubscribed = subscription?.plan !== "trial" && subscription?.status === "active";
  const canWrite = isTrialActive || isSubscribed;

  return { subscription, isTrialActive, isTrialExpired, isSubscribed, canWrite };
}
