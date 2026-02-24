import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n-context";
import { getCategoryDisplayName } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Store } from "lucide-react";
import type { Store as StoreType, Category } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { SubscriptionBanner } from "@/components/subscription-banner";

export default function StoresPage() {
  const { t, language } = useI18n();
  const { toast } = useToast();
  const { canWrite } = useSubscriptionStatus();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editStore, setEditStore] = useState<StoreType | null>(null);
  const [formData, setFormData] = useState({ name: "", defaultCategoryId: "" });

  const { data: rawStores = [], isLoading } = useQuery<StoreType[]>({
    queryKey: ["/api/stores"],
  });

  const storesList = [...rawStores].sort((a, b) => a.name.localeCompare(b.name));

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/stores", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setDialogOpen(false);
      resetForm();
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

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/stores/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setDialogOpen(false);
      setEditStore(null);
      resetForm();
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

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/stores/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setDeleteId(null);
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

  function resetForm() {
    setFormData({ name: "", defaultCategoryId: "" });
  }

  function openAdd() {
    setEditStore(null);
    resetForm();
    setDialogOpen(true);
  }

  function openEdit(store: StoreType) {
    setEditStore(store);
    setFormData({
      name: store.name,
      defaultCategoryId: store.defaultCategoryId || "",
    });
    setDialogOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: formData.name,
      defaultCategoryId: formData.defaultCategoryId || null,
    };
    if (editStore) {
      updateMutation.mutate({ id: editStore.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const categoryMap = new Map(categories.map(c => [c.id, c]));
  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <h1 className="text-2xl font-serif font-bold">{t("stores.title")}</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-serif font-bold" data-testid="text-stores-title">{t("stores.title")}</h1>
        <Button onClick={openAdd} className="gap-2" disabled={!canWrite} data-testid="button-add-store">
          <Plus className="w-4 h-4" />
          {t("stores.add")}
        </Button>
      </div>

      {!canWrite && <SubscriptionBanner />}

      {storesList.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10">
          <Store className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="font-medium text-muted-foreground">{t("stores.noStores")}</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {storesList.map((store) => {
            const defaultCat = categoryMap.get(store.defaultCategoryId || "");
            return (
              <Card key={store.id} className="p-4 space-y-2" data-testid={`store-item-${store.id}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Store className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium truncate">{store.name}</span>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(store)} data-testid={`button-edit-store-${store.id}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    {!store.isDefault && (
                      <Button size="icon" variant="ghost" onClick={() => setDeleteId(store.id)} data-testid={`button-delete-store-${store.id}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                {defaultCat && (
                  <div className="flex items-center gap-2 pl-7">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: defaultCat.color }} />
                    <span className="text-xs text-muted-foreground">{getCategoryDisplayName(defaultCat.name, defaultCat.isDefault, language)}</span>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editStore ? t("stores.edit") : t("stores.add")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>{t("stores.name")}</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                required
                data-testid="input-store-name"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("stores.defaultCategory")}</Label>
              <Select
                value={formData.defaultCategoryId}
                onValueChange={(v) => setFormData(p => ({ ...p, defaultCategoryId: v }))}
              >
                <SelectTrigger data-testid="select-store-category">
                  <SelectValue placeholder={t("common.none")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("common.none")}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{getCategoryDisplayName(c.name, c.isDefault, language)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("expenses.cancel")}
              </Button>
              <Button type="submit" disabled={isPending} data-testid="button-save-store">
                {isPending ? t("common.loading") : t("stores.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("stores.delete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("stores.confirmDelete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("expenses.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)} data-testid="button-confirm-delete-store">
              {deleteMutation.isPending ? t("common.loading") : t("stores.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
