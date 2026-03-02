import { useQuery } from "@tanstack/react-query";
import type { Subscription } from "@shared/schema";

export function useSubscriptionStatus() {
  const { data: subscription } = useQuery<Subscription>({
    queryKey: ["/api/subscription"],
  });

  const { data: adminCheck } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/is-admin"],
  });

  const isAdmin = adminCheck?.isAdmin ?? false;
  const isTrialActive = subscription?.plan === "trial" && subscription?.status === "active";
  const isTrialExpired = subscription?.plan === "trial" && subscription?.status === "expired";
  const isSubscribed = subscription?.plan !== "trial" && subscription?.status === "active";
  const canWrite = isAdmin || isTrialActive || isSubscribed;

  return { subscription, isTrialActive, isTrialExpired, isSubscribed, canWrite };
}
