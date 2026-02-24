import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { Save, Plus, Trash2, Users, UserPlus, Sun, Moon } from "lucide-react";
import type { UserPreferences, HouseholdMember } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useTheme } from "@/lib/theme-provider";
import { useSubscriptionStatus } from "@/hooks/use-subscription";

export default function SettingsPage() {
  const { t, language, setLanguage, currency, setCurrency } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [selectedLang, setSelectedLang] = useState(language);
  const [selectedCurrency, setSelectedCurrency] = useState(currency);

  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<"partner" | "child">("partner");
  const [newMemberBirthDate, setNewMemberBirthDate] = useState("");

  const { data: prefs, isLoading } = useQuery<UserPreferences>({
    queryKey: ["/api/preferences"],
  });

  const { subscription, canWrite } = useSubscriptionStatus();

  const { data: members = [], isLoading: membersLoading } = useQuery<HouseholdMember[]>({
    queryKey: ["/api/household-members"],
  });

  const accountType = (subscription?.accountType as string) || "single";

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

  const addMemberMutation = useMutation({
    mutationFn: async (data: { name: string; role: string; birthDate?: string | null }) => {
      const res = await apiRequest("POST", "/api/household-members", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/household-members"] });
      setShowAddMember(false);
      setNewMemberName("");
      setNewMemberRole("partner");
      setNewMemberBirthDate("");
      toast({ title: t("settings.saved") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const deleteMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/household-members/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/household-members"] });
      toast({ title: t("settings.saved") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  function handleSave() {
    saveMutation.mutate({ language: selectedLang, defaultCurrency: selectedCurrency });
  }

  function handleAddMember() {
    if (!newMemberName.trim()) return;
    addMemberMutation.mutate({
      name: newMemberName.trim(),
      role: newMemberRole,
      birthDate: newMemberRole === "child" && newMemberBirthDate ? newMemberBirthDate : null,
    });
  }

  function handleDeleteMember(id: string) {
    if (confirm(t("household.confirmRemove"))) {
      deleteMemberMutation.mutate(id);
    }
  }

  const initials = user
    ? `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`.toUpperCase() || "U"
    : "U";

  const partners = members.filter(m => m.role === "partner");
  const children = members.filter(m => m.role === "child");
  const canAddPartner = partners.length < 1;
  const canAddChild = accountType === "family" && children.length < 3;

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <h1 className="text-2xl font-serif font-bold">{t("settings.title")}</h1>
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <h1 className="text-2xl font-serif font-bold" data-testid="text-settings-title">{t("settings.title")}</h1>

      <Card className="p-4 space-y-4">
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
            <div className="space-y-2">
              <Label>{t("settings.theme")}</Label>
              <Button
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={toggleTheme}
                data-testid="button-theme-toggle"
              >
                {theme === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                {theme === "dark" ? t("settings.themeDark") : t("settings.themeLight")}
              </Button>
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

      {accountType !== "single" && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-muted-foreground" />
              <h3 className="font-semibold" data-testid="text-household-title">{t("household.members")}</h3>
            </div>
            <Badge variant="secondary">
              {accountType === "couple" ? t("household.couple") : t("household.family")}
            </Badge>
          </div>

          {membersLoading ? (
            <Skeleton className="h-20" />
          ) : members.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="text-no-members">{t("household.noMembers")}</p>
          ) : (
            <div className="space-y-2">
              {members.map((member) => (
                <div key={member.id} className="flex items-center justify-between gap-3 p-3 rounded-md bg-muted/50" data-testid={`member-row-${member.id}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary/10 flex-shrink-0">
                      <UserPlus className="w-4 h-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate" data-testid={`text-member-name-${member.id}`}>{member.name}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {member.role === "partner" ? t("household.partner") : t("household.child")}
                        </Badge>
                        {member.role === "child" && member.birthDate && (
                          <span className="text-xs text-muted-foreground">
                            {new Date(member.birthDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteMember(member.id)}
                    disabled={deleteMemberMutation.isPending}
                    data-testid={`button-delete-member-${member.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {(canAddPartner || canAddChild) && !showAddMember && (
            <Button variant="outline" className="gap-2" onClick={() => setShowAddMember(true)} disabled={!canWrite} data-testid="button-add-member">
              <Plus className="w-4 h-4" />
              {t("household.addMember")}
            </Button>
          )}

          {showAddMember && (
            <div className="border-t pt-4 space-y-3">
              <h4 className="font-medium text-sm">{t("household.addMember")}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">{t("household.name")}</Label>
                  <Input
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder={t("household.name")}
                    data-testid="input-member-name"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("household.role")}</Label>
                  <Select value={newMemberRole} onValueChange={(v) => setNewMemberRole(v as "partner" | "child")}>
                    <SelectTrigger data-testid="select-member-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {canAddPartner && <SelectItem value="partner">{t("household.partner")}</SelectItem>}
                      {canAddChild && <SelectItem value="child">{t("household.child")}</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {newMemberRole === "child" && (
                <div className="space-y-1">
                  <Label className="text-xs">{t("household.birthDate")}</Label>
                  <Input
                    type="date"
                    value={newMemberBirthDate}
                    onChange={(e) => setNewMemberBirthDate(e.target.value)}
                    data-testid="input-member-birthdate"
                  />
                </div>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => { setShowAddMember(false); setNewMemberName(""); setNewMemberBirthDate(""); }} data-testid="button-cancel-add-member">
                  {t("expenses.cancel")}
                </Button>
                <Button onClick={handleAddMember} disabled={!newMemberName.trim() || addMemberMutation.isPending} className="gap-2" data-testid="button-save-member">
                  <Save className="w-4 h-4" />
                  {addMemberMutation.isPending ? t("common.loading") : t("settings.save")}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {accountType === "single" && (
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-muted-foreground" />
            <div>
              <h3 className="font-semibold">{t("household.members")}</h3>
              <p className="text-sm text-muted-foreground">{t("household.upgradeNeeded")}</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
