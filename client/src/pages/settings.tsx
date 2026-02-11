import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n-context";
import { SUPPORTED_LANGUAGES, CURRENCIES } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Save } from "lucide-react";
import type { UserPreferences } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";

export default function SettingsPage() {
  const { t, language, setLanguage, currency, setCurrency } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedLang, setSelectedLang] = useState(language);
  const [selectedCurrency, setSelectedCurrency] = useState(currency);

  const { data: prefs, isLoading } = useQuery<UserPreferences>({
    queryKey: ["/api/preferences"],
  });

  useEffect(() => {
    if (prefs) {
      setSelectedLang(prefs.language);
      setSelectedCurrency(prefs.defaultCurrency);
    }
  }, [prefs]);

  const saveMutation = useMutation({
    mutationFn: async (data: { language: string; defaultCurrency: string }) => {
      const res = await apiRequest("PUT", "/api/preferences", data);
      return res.json();
    },
    onSuccess: (data: UserPreferences) => {
      queryClient.invalidateQueries({ queryKey: ["/api/preferences"] });
      setLanguage(data.language);
      setCurrency(data.defaultCurrency);
      toast({ title: t("settings.saved") });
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

  function handleSave() {
    saveMutation.mutate({ language: selectedLang, defaultCurrency: selectedCurrency });
  }

  const initials = user
    ? `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`.toUpperCase() || "U"
    : "U";

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <h1 className="text-2xl font-serif font-bold">{t("settings.title")}</h1>
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-serif font-bold" data-testid="text-settings-title">{t("settings.title")}</h1>

      <Card className="p-5 space-y-6">
        <div>
          <h3 className="font-semibold mb-4">{t("settings.profile")}</h3>
          <div className="flex items-center gap-4">
            <Avatar className="w-14 h-14">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="text-lg bg-muted">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium" data-testid="text-settings-name">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-sm text-muted-foreground" data-testid="text-settings-email">
                {user?.email}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t pt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("settings.language")}</Label>
              <Select value={selectedLang} onValueChange={setSelectedLang}>
                <SelectTrigger data-testid="select-settings-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("settings.currency")}</Label>
              <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                <SelectTrigger data-testid="select-settings-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.code} - {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={saveMutation.isPending} className="gap-2" data-testid="button-save-settings">
              <Save className="w-4 h-4" />
              {saveMutation.isPending ? t("common.loading") : t("settings.save")}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
