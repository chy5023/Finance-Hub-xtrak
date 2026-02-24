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
import { useI18n } from "@/lib/i18n-context";
import { getCategoryDisplayName } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, FolderOpen, ChevronRight } from "lucide-react";
import type { Category } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { SubscriptionBanner } from "@/components/subscription-banner";

const PRESET_COLORS = [
  "#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6",
  "#06b6d4", "#ec4899", "#f97316", "#14b8a6", "#6366f1",
  "#16a34a", "#d97706", "#7c3aed", "#0891b2",
];

export default function CategoriesPage() {
  const { t, language } = useI18n();
  const { toast } = useToast();
  const { canWrite } = useSubscriptionStatus();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [parentIdForNew, setParentIdForNew] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", icon: "receipt", color: "#22c55e" });

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const parentCategories = categories.filter(c => !c.parentId).sort((a, b) => a.name.localeCompare(b.name));
  const getChildren = (parentId: string) => categories.filter(c => c.parentId === parentId).sort((a, b) => a.name.localeCompare(b.name));

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/categories", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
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
      const res = await apiRequest("PATCH", `/api/categories/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setDialogOpen(false);
      setEditCat(null);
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
      await apiRequest("DELETE", `/api/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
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
    setFormData({ name: "", icon: "receipt", color: "#22c55e" });
    setParentIdForNew(null);
  }

  function openAdd(parentId?: string) {
    setEditCat(null);
    if (parentId) {
      const parent = categories.find(c => c.id === parentId);
      setFormData({ name: "", icon: parent?.icon || "receipt", color: parent?.color || "#22c55e" });
      setParentIdForNew(parentId);
    } else {
      resetForm();
    }
    setDialogOpen(true);
  }

  function openEdit(cat: Category) {
    setEditCat(cat);
    setFormData({ name: cat.name, icon: cat.icon, color: cat.color });
    setParentIdForNew(cat.parentId || null);
    setDialogOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editCat) {
      updateMutation.mutate({ id: editCat.id, data: formData });
    } else {
      createMutation.mutate({ ...formData, parentId: parentIdForNew || null });
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <h1 className="text-2xl font-serif font-bold">{t("categories.title")}</h1>
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-serif font-bold" data-testid="text-categories-title">{t("categories.title")}</h1>
        <Button onClick={() => openAdd()} className="gap-2" disabled={!canWrite} data-testid="button-add-category">
          <Plus className="w-4 h-4" />
          {t("categories.add")}
        </Button>
      </div>

      {!canWrite && <SubscriptionBanner />}

      {categories.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10">
          <FolderOpen className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="font-medium text-muted-foreground">{t("categories.noCategories")}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {parentCategories.map((cat) => {
            const children = getChildren(cat.id);
            return (
              <Card key={cat.id} className="overflow-visible" data-testid={`category-item-${cat.id}`}>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm font-medium truncate">
                      {getCategoryDisplayName(cat.name, cat.isDefault, language)}
                    </span>
                    {children.length > 0 && (
                      <span className="text-xs text-muted-foreground">
                        ({children.length})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openAdd(cat.id)}
                      title={t("categories.addSub")}
                      disabled={!canWrite}
                      data-testid={`button-add-sub-${cat.id}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => openEdit(cat)} data-testid={`button-edit-cat-${cat.id}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    {!cat.isDefault && (
                      <Button size="icon" variant="ghost" onClick={() => setDeleteId(cat.id)} data-testid={`button-delete-cat-${cat.id}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                {children.length > 0 && (
                  <div className="border-t px-4 py-2 space-y-1">
                    {children.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-3 py-1.5 pl-4"
                        data-testid={`category-item-${sub.id}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                          <div
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: sub.color }}
                          />
                          <span className="text-sm truncate">
                            {getCategoryDisplayName(sub.name, sub.isDefault, language)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(sub)} data-testid={`button-edit-cat-${sub.id}`}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          {!sub.isDefault && (
                            <Button size="icon" variant="ghost" onClick={() => setDeleteId(sub.id)} data-testid={`button-delete-cat-${sub.id}`}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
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
            <DialogTitle>
              {editCat
                ? t("categories.edit")
                : parentIdForNew
                  ? t("categories.addSub")
                  : t("categories.add")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {parentIdForNew && !editCat && (
              <div className="text-sm text-muted-foreground">
                {t("categories.parentCategory")}:{" "}
                <span className="font-medium text-foreground">
                  {getCategoryDisplayName(
                    categories.find(c => c.id === parentIdForNew)?.name || "",
                    categories.find(c => c.id === parentIdForNew)?.isDefault || false,
                    language
                  )}
                </span>
              </div>
            )}
            <div className="space-y-2">
              <Label>{t("categories.name")}</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                required
                data-testid="input-category-name"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("categories.color")}</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`w-7 h-7 rounded-md transition-all ${formData.color === c ? "ring-2 ring-offset-2 ring-primary" : ""}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setFormData(p => ({ ...p, color: c }))}
                    data-testid={`color-${c}`}
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("expenses.cancel")}
              </Button>
              <Button type="submit" disabled={isPending} data-testid="button-save-category">
                {isPending ? t("common.loading") : t("categories.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("categories.delete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("expenses.confirmDelete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("expenses.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)} data-testid="button-confirm-delete-cat">
              {deleteMutation.isPending ? t("common.loading") : t("categories.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
