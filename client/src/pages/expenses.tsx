import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n-context";
import { formatCurrency, CURRENCIES, getCategoryDisplayName } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Receipt, Search, Camera, X, Store, Repeat } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import type { Expense, Category, Store as StoreType, ExpenseItem, HouseholdMember } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { SubscriptionBanner } from "@/components/subscription-banner";

type ExpenseWithItems = Expense & { items?: ExpenseItem[] };

interface SplitItem {
  categoryId: string;
  amount: string;
  currency: string;
  note: string;
}

export default function ExpensesPage() {
  const { t, currency, language } = useI18n();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editExpense, setEditExpense] = useState<ExpenseWithItems | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterReceipts, setFilterReceipts] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatParentId, setNewCatParentId] = useState("");
  const [newCatTarget, setNewCatTarget] = useState<"main" | number>("main");
  const [showNewStore, setShowNewStore] = useState(false);
  const [newStoreName, setNewStoreName] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState<ExpenseWithItems | null>(null);
  const [pendingPayload, setPendingPayload] = useState<any>(null);

  const [formData, setFormData] = useState({
    amount: "",
    currency: currency,
    description: "",
    categoryId: "",
    storeId: "",
    memberId: "",
    date: format(new Date(), "yyyy-MM-dd"),
    notes: "",
    receiptImage: null as string | null,
    saveReceipt: false,
    isRecurring: false,
    recurrencePattern: "" as string,
    recurrenceDay: null as number | null,
    recurrenceEndDate: "" as string,
  });
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  const [splitItems, setSplitItems] = useState<SplitItem[]>([]);

  const { data: expenses = [], isLoading } = useQuery<ExpenseWithItems[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: stores = [] } = useQuery<StoreType[]>({
    queryKey: ["/api/stores"],
  });

  const { subscription, canWrite } = useSubscriptionStatus();

  const { data: members = [] } = useQuery<HouseholdMember[]>({
    queryKey: ["/api/household-members"],
  });

  const accountType = (subscription?.accountType as string) || "single";
  const showMemberSelect = accountType !== "single" && members.length > 0;

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/expenses", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: t("expenses.save") });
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
      const res = await apiRequest("PATCH", `/api/expenses/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setDialogOpen(false);
      setEditExpense(null);
      resetForm();
      toast({ title: t("expenses.save") });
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
      await apiRequest("DELETE", `/api/expenses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setDeleteId(null);
      toast({ title: t("expenses.delete") });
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

  const createCategoryMutation = useMutation({
    mutationFn: async (data: { name: string; parentId?: string | null }) => {
      const res = await apiRequest("POST", "/api/categories", data);
      return res.json();
    },
    onSuccess: async (newCat: Category) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      if (newCatTarget === "main") {
        setFormData(p => ({ ...p, categoryId: newCat.id }));
      } else if (typeof newCatTarget === "number") {
        updateSplitItem(newCatTarget, "categoryId", newCat.id);
      }
      setShowNewCategory(false);
      setNewCatName("");
      setNewCatParentId("");
      toast({ title: t("categories.add"), description: newCat.name });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const createStoreMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const res = await apiRequest("POST", "/api/stores", data);
      return res.json();
    },
    onSuccess: async (newStore: StoreType) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setFormData(p => ({ ...p, storeId: newStore.id }));
      setShowNewStore(false);
      setNewStoreName("");
      toast({ title: t("stores.add"), description: newStore.name });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  function submitNewStore() {
    if (!newStoreName.trim()) return;
    createStoreMutation.mutate({ name: newStoreName.trim() });
  }

  function openNewCategoryForm(target: "main" | number) {
    setNewCatTarget(target);
    setNewCatName("");
    setNewCatParentId("");
    setShowNewCategory(true);
  }

  function submitNewCategory() {
    if (!newCatName.trim()) return;
    createCategoryMutation.mutate({
      name: newCatName.trim(),
      parentId: newCatParentId || null,
    });
  }

  function resetForm() {
    setFormData({
      amount: "",
      currency: currency,
      description: "",
      categoryId: "",
      storeId: "",
      memberId: "",
      date: format(new Date(), "yyyy-MM-dd"),
      notes: "",
      receiptImage: null,
      saveReceipt: false,
      isRecurring: false,
      recurrencePattern: "",
      recurrenceDay: null,
      recurrenceEndDate: "",
    });
    setSplitItems([]);
  }

  function openAddDialog() {
    setEditExpense(null);
    resetForm();
    setDialogOpen(true);
  }

  function openEditDialog(expense: ExpenseWithItems) {
    setEditExpense(expense);
    setFormData({
      amount: String(expense.amount),
      currency: expense.currency,
      description: expense.description,
      categoryId: expense.categoryId || "",
      storeId: expense.storeId || "",
      memberId: expense.memberId || "",
      date: format(new Date(expense.date), "yyyy-MM-dd"),
      notes: expense.notes || "",
      receiptImage: null,
      saveReceipt: !!expense.receiptImage,
      isRecurring: expense.isRecurring || false,
      recurrencePattern: expense.recurrencePattern || "",
      recurrenceDay: expense.recurrenceDay ?? null,
      recurrenceEndDate: expense.recurrenceEndDate ? format(new Date(expense.recurrenceEndDate), "yyyy-MM-dd") : "",
    });
    if (expense.items && expense.items.length > 0) {
      setSplitItems(expense.items.map(item => ({
        categoryId: item.categoryId || "",
        amount: String(item.amount),
        currency: item.currency || "",
        note: item.note || "",
      })));
    } else {
      setSplitItems([]);
    }
    setDialogOpen(true);
  }

  function buildPayload() {
    const payload: any = {
      amount: formData.amount,
      currency: formData.currency,
      description: formData.description,
      categoryId: formData.categoryId || null,
      storeId: formData.storeId || null,
      memberId: formData.memberId || null,
      date: formData.date,
      notes: formData.notes || null,
      ...(formData.receiptImage !== null ? { receiptImage: formData.saveReceipt ? formData.receiptImage : null } : formData.saveReceipt ? {} : { receiptImage: null }),
      isRecurring: formData.isRecurring,
      recurrencePattern: formData.isRecurring ? formData.recurrencePattern : null,
      recurrenceDay: formData.isRecurring ? formData.recurrenceDay : null,
      recurrenceEndDate: formData.isRecurring && formData.recurrenceEndDate ? formData.recurrenceEndDate : null,
    };
    if (splitItems.length > 0) {
      payload.items = splitItems.map(si => ({
        categoryId: si.categoryId || null,
        amount: si.amount,
        currency: si.currency || null,
        note: si.note || null,
      }));
    }
    return payload;
  }

  function findDuplicate(payload: any): ExpenseWithItems | undefined {
    if (editExpense) return undefined;
    const amt = parseFloat(payload.amount);
    return expenses.find(ex => {
      const sameAmount = Math.abs(parseFloat(String(ex.amount)) - amt) < 0.01;
      const sameDate = ex.date === payload.date;
      const sameStore = payload.storeId && ex.storeId === payload.storeId;
      const sameDesc = payload.description && ex.description?.toLowerCase() === payload.description.toLowerCase();
      return sameAmount && sameDate && (sameStore || sameDesc);
    });
  }

  function submitPayload(payload: any) {
    if (editExpense) {
      updateMutation.mutate({ id: editExpense.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = buildPayload();
    const duplicate = findDuplicate(payload);
    if (duplicate) {
      setDuplicateWarning(duplicate);
      setPendingPayload(payload);
    } else {
      submitPayload(payload);
    }
  }

  function addSplitItem() {
    setSplitItems(prev => [...prev, { categoryId: "", amount: "", currency: "", note: "" }]);
  }

  function removeSplitItem(index: number) {
    setSplitItems(prev => prev.filter((_, i) => i !== index));
  }

  function updateSplitItem(index: number, field: keyof SplitItem, value: string) {
    setSplitItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  const splitTotalSameCurrency = splitItems
    .filter(item => !item.currency || item.currency === formData.currency)
    .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const hasMixedCurrencies = splitItems.some(item => item.currency && item.currency !== formData.currency);
  const totalAmount = parseFloat(formData.amount) || 0;
  const remaining = totalAmount - splitTotalSameCurrency;

  function compressImage(file: File, maxWidth = 1600, quality = 0.8): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas not supported")); return; }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl.split(",")[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Failed to load image")); };
      img.src = url;
    });
  }

  async function handleReceiptScan(file: File) {
    setIsScanning(true);
    try {
      const base64 = await compressImage(file);

      const res = await apiRequest("POST", "/api/receipts/scan", { image: base64 });
      const data = await res.json();

      setFormData(prev => ({
        ...prev,
        amount: data.total ? String(data.total) : prev.amount,
        currency: data.currency || prev.currency,
        description: data.store || prev.description,
        storeId: data.storeId || prev.storeId,
        date: data.date || prev.date,
        receiptImage: `data:image/jpeg;base64,${base64}`,
        saveReceipt: false,
      }));

      if (data.items && data.items.length > 0) {
        setSplitItems(data.items.map((item: any) => ({
          categoryId: item.categoryId || "",
          amount: String(item.amount || 0),
          note: item.description || "",
        })));
      }

      toast({ title: t("expenses.scanReceipt"), description: `${data.store || "Receipt"} - ${data.items?.length || 0} items` });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    } finally {
      setIsScanning(false);
    }
  }

  const categoryMap = new Map(categories.map(c => [c.id, c]));
  const sortedStores = [...stores].sort((a, b) => a.name.localeCompare(b.name));
  const storeMap = new Map(stores.map(s => [s.id, s]));
  const memberMap = new Map(members.map(m => [m.id, m]));

  const parentCats = categories.filter(c => !c.parentId).sort((a, b) =>
    getCategoryDisplayName(a.name, a.isDefault, language).localeCompare(getCategoryDisplayName(b.name, b.isDefault, language))
  );
  const getChildCats = (pid: string) => categories.filter(c => c.parentId === pid).sort((a, b) =>
    getCategoryDisplayName(a.name, a.isDefault, language).localeCompare(getCategoryDisplayName(b.name, b.isDefault, language))
  );

  function renderCategoryOptions() {
    const items: JSX.Element[] = [];
    for (const parent of parentCats) {
      const children = getChildCats(parent.id);
      items.push(
        <SelectItem key={parent.id} value={parent.id}>
          {getCategoryDisplayName(parent.name, parent.isDefault, language)}
        </SelectItem>
      );
      for (const child of children) {
        items.push(
          <SelectItem key={child.id} value={child.id}>
            {"  \u2514 " + getCategoryDisplayName(child.name, child.isDefault, language)}
          </SelectItem>
        );
      }
    }
    return items;
  }

  const filteredExpenses = expenses
    .filter(e => {
      if (filterReceipts && !e.receiptImage) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const storeName = storeMap.get(e.storeId || "")?.name || "";
        if (!e.description.toLowerCase().includes(q) && !storeName.toLowerCase().includes(q)) return false;
      }
      if (filterCategory !== "all") {
        if (e.categoryId !== filterCategory) {
          const expCat = categoryMap.get(e.categoryId || "");
          if (!expCat || expCat.parentId !== filterCategory) return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateDiff !== 0) return dateDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const isPending = createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-serif font-bold">{t("expenses.title")}</h1>
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-serif font-bold" data-testid="text-expenses-title">{t("expenses.title")}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" className="gap-2" onClick={() => { openAddDialog(); setTimeout(() => fileInputRef.current?.click(), 300); }} disabled={!canWrite} data-testid="button-scan-receipt-top">
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline">{t("expenses.scanReceipt")}</span>
          </Button>
          <Button onClick={openAddDialog} className="gap-2" disabled={!canWrite} data-testid="button-add-expense">
            <Plus className="w-4 h-4" />
            {t("expenses.add")}
          </Button>
        </div>
      </div>

      {!canWrite && <SubscriptionBanner />}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("common.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-expenses"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-filter-category">
            <SelectValue placeholder={t("common.filter")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {renderCategoryOptions()}
          </SelectContent>
        </Select>
        <Button
          variant={filterReceipts ? "default" : "outline"}
          size="icon"
          onClick={() => setFilterReceipts(p => !p)}
          title={t("expenses.filterReceipts")}
          data-testid="button-filter-receipts"
        >
          <Camera className="w-4 h-4" />
        </Button>
      </div>

      {filteredExpenses.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10">
          <Receipt className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="font-medium text-muted-foreground">{t("expenses.noExpenses")}</p>
        </Card>
      ) : (
        <div className="space-y-0">
          <div className="sticky top-0 z-30 bg-background border-b px-4 py-2" data-testid="expense-list-header">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-3 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t("expenses.description")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("expenses.store")} · {t("expenses.category")} · {t("expenses.date")} · {t("expenses.currency")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t("expenses.amount")}</span>
                <div className="w-[4.5rem]" />
              </div>
            </div>
          </div>
          <div className="space-y-2 pt-2">
            {filteredExpenses.map((expense) => {
              const cat = categoryMap.get(expense.categoryId || "");
              const store = storeMap.get(expense.storeId || "");
              const member = memberMap.get(expense.memberId || "");
              const hasItems = expense.items && expense.items.length > 0;
              return (
                <Card key={expense.id} className="p-4 flex items-center justify-between gap-4" data-testid={`expense-row-${expense.id}`}>
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cat?.color || "#888" }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium truncate">{expense.description}</p>
                        {expense.isRecurring && (
                          <Badge variant="outline" className="gap-1">
                            <Repeat className="w-3 h-3" />
                            {t("expenses.recurring")}
                          </Badge>
                        )}
                        {expense.receiptImage && (
                          <Badge
                            variant="outline"
                            className="gap-1 cursor-pointer"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                const res = await apiRequest("GET", `/api/expenses/${expense.id}/receipt`);
                                const data = await res.json();
                                setReceiptPreview(data.receiptImage);
                              } catch { /* ignore */ }
                            }}
                            data-testid={`badge-receipt-${expense.id}`}
                          >
                            <Camera className="w-3 h-3" />
                            {t("expenses.receipt")}
                          </Badge>
                        )}
                        {member && <Badge variant="secondary">{member.name}</Badge>}
                        {hasItems && <Badge variant="secondary">{expense.items!.length} items</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {store && <><Store className="w-3 h-3 inline mr-1" />{store.name} · </>}
                        {cat ? getCategoryDisplayName(cat.name, cat.isDefault, language) : "—"} · {format(new Date(expense.date), "MMM d, yyyy")} · {expense.currency}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-sm font-semibold">
                      {formatCurrency(expense.amount, expense.currency)}
                    </span>
                    <Button size="icon" variant="ghost" onClick={() => openEditDialog(expense)} data-testid={`button-edit-${expense.id}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setDeleteId(expense.id)} data-testid={`button-delete-${expense.id}`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editExpense ? t("expenses.edit") : t("expenses.add")}</DialogTitle>
          </DialogHeader>

          <div className="mb-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleReceiptScan(file);
                e.target.value = "";
              }}
              data-testid="input-receipt-file"
            />
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
              data-testid="button-scan-receipt"
            >
              <Camera className="w-4 h-4" />
              {isScanning ? t("expenses.scanning") : t("expenses.scanReceipt")}
            </Button>
            <p className="text-xs text-muted-foreground mt-1 text-center">{t("expenses.scanHint")}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{t("expenses.totalAmount")}</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData(p => ({ ...p, amount: e.target.value }))}
                  required
                  data-testid="input-expense-amount"
                />
              </div>
              <div className="space-y-2">
                <Label>{t("expenses.currency")}</Label>
                <Select value={formData.currency} onValueChange={(v) => setFormData(p => ({ ...p, currency: v }))}>
                  <SelectTrigger data-testid="select-expense-currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} ({c.symbol})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("expenses.description")}</Label>
              <Input
                placeholder={t("expenses.description")}
                value={formData.description}
                onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                required
                data-testid="input-expense-description"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{t("expenses.store")}</Label>
                <Select value={formData.storeId} onValueChange={(v) => setFormData(p => ({ ...p, storeId: v === "none" ? "" : v }))}>
                  <SelectTrigger data-testid="select-expense-store">
                    <SelectValue placeholder={t("common.selectStore")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("common.none")}</SelectItem>
                    {sortedStores.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={() => { setNewStoreName(""); setShowNewStore(true); }}
                  data-testid="button-new-store"
                >
                  + {t("stores.add")}
                </button>
              </div>
              <div className="space-y-2">
                <Label>{t("expenses.category")}</Label>
                <Select value={formData.categoryId} onValueChange={(v) => setFormData(p => ({ ...p, categoryId: v === "none" ? "" : v }))}>
                  <SelectTrigger data-testid="select-expense-category">
                    <SelectValue placeholder={t("common.selectCategory")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("common.none")}</SelectItem>
                    {renderCategoryOptions()}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={() => openNewCategoryForm("main")}
                  data-testid="button-new-category-main"
                >
                  + {t("categories.add")}
                </button>
              </div>
            </div>

            {showNewCategory && (
              <div className="rounded-md border p-3 space-y-3 bg-muted/30">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">{t("categories.add")}</Label>
                  <Button type="button" size="icon" variant="ghost" onClick={() => setShowNewCategory(false)} data-testid="button-close-new-category">
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">{t("categories.name")}</Label>
                    <Input
                      placeholder={t("categories.name")}
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      data-testid="input-new-category-name"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("categories.parentCategory")}</Label>
                    <Select value={newCatParentId || "none"} onValueChange={(v) => setNewCatParentId(v === "none" ? "" : v)}>
                      <SelectTrigger data-testid="select-new-category-parent">
                        <SelectValue placeholder={t("categories.noParent")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t("categories.noParent")}</SelectItem>
                        {parentCats.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {getCategoryDisplayName(c.name, c.isDefault, language)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    onClick={submitNewCategory}
                    disabled={!newCatName.trim() || createCategoryMutation.isPending}
                    data-testid="button-submit-new-category"
                  >
                    {createCategoryMutation.isPending ? t("common.loading") : t("categories.save")}
                  </Button>
                </div>
              </div>
            )}

            {showNewStore && (
              <div className="rounded-md border p-3 space-y-3 bg-muted/30">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold">{t("stores.add")}</Label>
                  <Button type="button" size="icon" variant="ghost" onClick={() => setShowNewStore(false)} data-testid="button-close-new-store">
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder={t("stores.name")}
                    value={newStoreName}
                    onChange={(e) => setNewStoreName(e.target.value)}
                    className="flex-1"
                    data-testid="input-new-store-name"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={submitNewStore}
                    disabled={!newStoreName.trim() || createStoreMutation.isPending}
                    data-testid="button-submit-new-store"
                  >
                    {createStoreMutation.isPending ? t("common.loading") : t("stores.save")}
                  </Button>
                </div>
              </div>
            )}

            {showMemberSelect && (
              <div className="space-y-2">
                <Label>{t("expenses.member")}</Label>
                <Select value={formData.memberId || "owner"} onValueChange={(v) => setFormData(p => ({ ...p, memberId: v === "owner" ? "" : v }))}>
                  <SelectTrigger data-testid="select-expense-member">
                    <SelectValue placeholder={t("expenses.member")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owner">{t("settings.profile")}</SelectItem>
                    {members.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} ({m.role === "partner" ? t("household.partner") : t("household.child")})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>{t("expenses.date")}</Label>
              <div className="flex gap-2">
                <div className="w-[90px]">
                  <Input
                    type="number"
                    min="2020"
                    max="2099"
                    placeholder="YYYY"
                    value={formData.date ? formData.date.split("-")[0] : ""}
                    onChange={(e) => {
                      const parts = (formData.date || "--").split("-");
                      parts[0] = e.target.value;
                      setFormData(p => ({ ...p, date: parts.join("-") }));
                    }}
                    data-testid="input-expense-date-year"
                  />
                </div>
                <div className="flex-1">
                  <Select
                    value={formData.date ? formData.date.split("-")[1] : ""}
                    onValueChange={(v) => {
                      const parts = (formData.date || "--").split("-");
                      parts[1] = v;
                      setFormData(p => ({ ...p, date: parts.join("-") }));
                    }}
                  >
                    <SelectTrigger data-testid="input-expense-date-month">
                      <SelectValue placeholder="MM" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => {
                        const m = String(i + 1).padStart(2, "0");
                        return <SelectItem key={m} value={m}>{m}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Select
                    value={formData.date ? formData.date.split("-")[2] : ""}
                    onValueChange={(v) => {
                      const parts = (formData.date || "--").split("-");
                      parts[2] = v;
                      setFormData(p => ({ ...p, date: parts.join("-") }));
                    }}
                  >
                    <SelectTrigger data-testid="input-expense-date-day">
                      <SelectValue placeholder="DD" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 31 }, (_, i) => {
                        const d = String(i + 1).padStart(2, "0");
                        return <SelectItem key={d} value={d}>{d}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="recurring"
                  checked={formData.isRecurring}
                  onCheckedChange={(checked) => setFormData(p => ({
                    ...p,
                    isRecurring: !!checked,
                    recurrencePattern: checked ? (p.recurrencePattern || "monthly") : "",
                    recurrenceDay: checked ? (p.recurrenceDay ?? new Date().getDate()) : null,
                    recurrenceEndDate: checked ? p.recurrenceEndDate : "",
                  }))}
                  data-testid="checkbox-recurring"
                />
                <Label htmlFor="recurring" className="flex items-center gap-1.5 cursor-pointer">
                  <Repeat className="w-3.5 h-3.5" />
                  {t("expenses.recurring")}
                </Label>
              </div>

              {formData.isRecurring && (
                <div className="rounded-md border p-3 space-y-3 bg-muted/30">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("expenses.recurrencePattern")}</Label>
                      <Select value={formData.recurrencePattern} onValueChange={(v) => setFormData(p => ({ ...p, recurrencePattern: v }))}>
                        <SelectTrigger data-testid="select-recurrence-pattern">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">{t("expenses.weekly")}</SelectItem>
                          <SelectItem value="biweekly">{t("expenses.biweekly")}</SelectItem>
                          <SelectItem value="monthly">{t("expenses.monthly")}</SelectItem>
                          <SelectItem value="quarterly">{t("expenses.quarterly")}</SelectItem>
                          <SelectItem value="yearly">{t("expenses.yearly")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("expenses.recurrenceDay")}</Label>
                      {formData.recurrencePattern === "weekly" || formData.recurrencePattern === "biweekly" ? (
                        <Select value={String(formData.recurrenceDay ?? 1)} onValueChange={(v) => setFormData(p => ({ ...p, recurrenceDay: Number(v) }))}>
                          <SelectTrigger data-testid="select-recurrence-day">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">{t("expenses.dayMon")}</SelectItem>
                            <SelectItem value="2">{t("expenses.dayTue")}</SelectItem>
                            <SelectItem value="3">{t("expenses.dayWed")}</SelectItem>
                            <SelectItem value="4">{t("expenses.dayThu")}</SelectItem>
                            <SelectItem value="5">{t("expenses.dayFri")}</SelectItem>
                            <SelectItem value="6">{t("expenses.daySat")}</SelectItem>
                            <SelectItem value="0">{t("expenses.daySun")}</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Select value={String(formData.recurrenceDay ?? 1)} onValueChange={(v) => setFormData(p => ({ ...p, recurrenceDay: Number(v) }))}>
                          <SelectTrigger data-testid="select-recurrence-day">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="-1">{t("expenses.lastDay")}</SelectItem>
                            <SelectItem value="1">{t("expenses.firstDay")}</SelectItem>
                            {Array.from({ length: 27 }, (_, i) => i + 2).map(d => (
                              <SelectItem key={d} value={String(d)}>{d}.</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("expenses.recurrenceEnd")}</Label>
                    <Input
                      type="date"
                      value={formData.recurrenceEndDate}
                      onChange={(e) => setFormData(p => ({ ...p, recurrenceEndDate: e.target.value }))}
                      placeholder={t("expenses.recurrenceEndOptional")}
                      data-testid="input-recurrence-end"
                    />
                    <p className="text-xs text-muted-foreground">{t("expenses.recurrenceEndHint")}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>{t("expenses.notes")}</Label>
              <Textarea
                placeholder={t("expenses.notes")}
                value={formData.notes}
                onChange={(e) => setFormData(p => ({ ...p, notes: e.target.value }))}
                rows={2}
                data-testid="input-expense-notes"
              />
            </div>

            {(formData.receiptImage || formData.saveReceipt) && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="save-receipt"
                    checked={formData.saveReceipt}
                    onCheckedChange={(checked) => setFormData(p => ({ ...p, saveReceipt: !!checked }))}
                    data-testid="checkbox-save-receipt"
                  />
                  <Label htmlFor="save-receipt" className="text-sm cursor-pointer">{t("expenses.saveReceipt")}</Label>
                </div>
                {formData.receiptImage ? (
                  <div
                    className="w-20 h-20 rounded-md border overflow-hidden cursor-pointer"
                    onClick={() => setReceiptPreview(formData.receiptImage)}
                    data-testid="receipt-thumbnail"
                  >
                    <img src={formData.receiptImage} alt="Receipt" className="w-full h-full object-cover" />
                  </div>
                ) : formData.saveReceipt && editExpense ? (
                  <Badge variant="outline" className="gap-1">
                    <Camera className="w-3 h-3" />
                    {t("expenses.receipt")}
                  </Badge>
                ) : null}
              </div>
            )}

            <div className="border-t pt-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Label className="text-sm font-semibold">{t("expenses.splitItems")}</Label>
                <Button type="button" variant="outline" size="sm" onClick={addSplitItem} data-testid="button-add-split">
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  {t("expenses.addSplit")}
                </Button>
              </div>

              {splitItems.length > 0 && (
                <div className="space-y-3">
                  {splitItems.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 rounded-md bg-muted/50">
                      <div className="flex-1 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Select value={item.categoryId} onValueChange={(v) => updateSplitItem(idx, "categoryId", v === "none" ? "" : v)}>
                              <SelectTrigger data-testid={`select-split-category-${idx}`}>
                                <SelectValue placeholder={t("common.selectCategory")} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">{t("common.none")}</SelectItem>
                                {renderCategoryOptions()}
                              </SelectContent>
                            </Select>
                            <button
                              type="button"
                              className="text-xs text-primary hover:underline"
                              onClick={() => openNewCategoryForm(idx)}
                              data-testid={`button-new-category-split-${idx}`}
                            >
                              + {t("categories.add")}
                            </button>
                          </div>
                          <div className="flex gap-1">
                            <Input
                              type="number"
                              step="0.01"
                              className="flex-1 min-w-0"
                              placeholder={t("expenses.amount")}
                              value={item.amount}
                              onChange={(e) => updateSplitItem(idx, "amount", e.target.value)}
                              data-testid={`input-split-amount-${idx}`}
                            />
                            <Select value={item.currency || ""} onValueChange={(v) => updateSplitItem(idx, "currency", v === "default" ? "" : v)}>
                              <SelectTrigger className="w-[80px] shrink-0" data-testid={`select-split-currency-${idx}`}>
                                <SelectValue placeholder={formData.currency} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="default">{formData.currency}</SelectItem>
                                {CURRENCIES.filter(c => c.code !== formData.currency).map((c) => (
                                  <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <Input
                          placeholder={t("expenses.note")}
                          value={item.note}
                          onChange={(e) => updateSplitItem(idx, "note", e.target.value)}
                          data-testid={`input-split-note-${idx}`}
                        />
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => removeSplitItem(idx)}
                        data-testid={`button-remove-split-${idx}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}

                  {totalAmount > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-sm px-1">
                        <span className="text-muted-foreground">{t("expenses.remaining")} ({formData.currency})</span>
                        <span className={remaining < 0 ? "text-destructive font-medium" : "font-medium"}>
                          {formatCurrency(remaining, formData.currency)}
                        </span>
                      </div>
                      {hasMixedCurrencies && (
                        <p className="text-xs text-muted-foreground px-1" data-testid="text-mixed-currency-note">
                          {t("expenses.mixedCurrencyNote")}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel-expense">
                {t("expenses.cancel")}
              </Button>
              <Button type="submit" disabled={isPending} data-testid="button-save-expense">
                {isPending ? t("common.loading") : t("expenses.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("expenses.delete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("expenses.confirmDelete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">{t("expenses.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? t("common.loading") : t("expenses.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!duplicateWarning} onOpenChange={() => { setDuplicateWarning(null); setPendingPayload(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="text-duplicate-warning-title">{t("expenses.duplicateWarning")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("expenses.duplicateDescription")}
              {duplicateWarning && (
                <span className="block mt-2 font-medium text-foreground">
                  {duplicateWarning.description || duplicateWarning.notes || ""} — {formatCurrency(duplicateWarning.amount, duplicateWarning.currency)} ({duplicateWarning.date})
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-duplicate" onClick={() => { setDuplicateWarning(null); setPendingPayload(null); }}>
              {t("expenses.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-duplicate"
              onClick={() => {
                if (pendingPayload) submitPayload(pendingPayload);
                setDuplicateWarning(null);
                setPendingPayload(null);
              }}
            >
              {t("expenses.saveAnyway")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!receiptPreview} onOpenChange={() => setReceiptPreview(null)}>
        <DialogContent className="max-w-lg p-2">
          <DialogHeader>
            <DialogTitle>{t("expenses.receipt")}</DialogTitle>
          </DialogHeader>
          {receiptPreview && (
            <div className="flex flex-col items-center gap-3">
              <img
                src={receiptPreview}
                alt="Receipt"
                className="max-h-[70vh] w-auto rounded-md"
                data-testid="receipt-full-image"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = receiptPreview;
                  a.download = `receipt-${format(new Date(), "yyyy-MM-dd")}.jpg`;
                  a.click();
                }}
                data-testid="button-download-receipt"
              >
                {t("expenses.downloadReceipt")}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
