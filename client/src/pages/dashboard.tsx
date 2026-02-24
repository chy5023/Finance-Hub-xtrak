import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n-context";
import { formatCurrency, getCategoryDisplayName } from "@/lib/i18n";
import { Receipt, TrendingUp, Calendar, Clock, Download } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { Expense, Category, Store } from "@shared/schema";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useSubscriptionStatus } from "@/hooks/use-subscription";
import { SubscriptionBanner } from "@/components/subscription-banner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

const CHART_COLORS = [
  "hsl(142, 76%, 36%)",
  "hsl(173, 58%, 39%)",
  "hsl(197, 37%, 24%)",
  "hsl(43, 74%, 49%)",
  "hsl(27, 87%, 50%)",
  "hsl(262, 52%, 47%)",
  "hsl(340, 75%, 55%)",
  "hsl(200, 80%, 50%)",
  "hsl(12, 76%, 61%)",
  "hsl(280, 65%, 60%)",
];

type Period = "thisWeek" | "thisMonth" | "lastMonth" | "last3Months" | "thisYear" | "allTime";
type ChartView = "category" | "store";

function getPeriodRange(period: Period): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (period) {
    case "thisWeek": {
      const start = new Date(now);
      const day = start.getDay();
      const diff = day === 0 ? 6 : day - 1;
      start.setDate(start.getDate() - diff);
      start.setHours(0, 0, 0, 0);
      return { start, end };
    }
    case "thisMonth":
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end };
    case "lastMonth": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { start: s, end: e };
    }
    case "last3Months":
      return { start: new Date(now.getFullYear(), now.getMonth() - 2, 1), end };
    case "thisYear":
      return { start: new Date(now.getFullYear(), 0, 1), end };
    case "allTime":
      return { start: new Date(2000, 0, 1), end };
  }
}

function exportCSV(expenses: Expense[], categories: Category[], stores: Store[], currency: string) {
  const categoryMap = new Map(categories.map(c => [c.id, c]));
  const storeMap = new Map(stores.map(s => [s.id, s]));

  const header = "Date,Description,Amount,Currency,Category,Sub-category,Store\n";
  const rows = expenses.map(e => {
    const cat = categoryMap.get(e.categoryId || "");
    const parentCat = cat?.parentId ? categoryMap.get(cat.parentId) : null;
    const store = storeMap.get(e.storeId || "");
    const date = format(new Date(e.date), "yyyy-MM-dd");
    const desc = (e.description || "").replace(/"/g, '""');
    const catName = parentCat ? parentCat.name : (cat?.name || "");
    const subCatName = parentCat ? (cat?.name || "") : "";
    return `${date},"${desc}",${e.amount},${e.currency || currency},"${catName}","${subCatName}","${store?.name || ""}"`;
  });

  const csv = header + rows.join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `xtrak-expenses-${format(new Date(), "yyyy-MM-dd")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function DashboardPage() {
  const { t, currency, language } = useI18n();
  const { canWrite } = useSubscriptionStatus();
  const [period, setPeriod] = useState<Period>("thisMonth");
  const [chartView, setChartView] = useState<ChartView>("category");

  const { data: expenses = [], isLoading: expensesLoading } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: stores = [] } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const { start, end } = useMemo(() => getPeriodRange(period), [period]);

  const filteredExpenses = useMemo(
    () => expenses.filter(e => {
      const d = new Date(e.date);
      return d >= start && d <= end;
    }),
    [expenses, start, end]
  );

  const totalFiltered = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + parseFloat(String(e.amount)), 0),
    [filteredExpenses]
  );

  const now = new Date();
  const isClosedPeriod = period === "lastMonth";
  const effectiveEnd = isClosedPeriod ? end : now;
  const daysInRange = Math.max(1, Math.round((effectiveEnd.getTime() - start.getTime()) / 86400000) + 1);
  const avgPerDay = daysInRange > 0 ? totalFiltered / daysInRange : 0;

  const categoryMap = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
  const storeMap = useMemo(() => new Map(stores.map(s => [s.id, s])), [stores]);

  const categoryPieData = useMemo(() => {
    const totals = new Map<string, number>();
    filteredExpenses.forEach(e => {
      let catId = e.categoryId || "uncategorized";
      const cat = categoryMap.get(catId);
      if (cat?.parentId) catId = cat.parentId;
      totals.set(catId, (totals.get(catId) || 0) + parseFloat(String(e.amount)));
    });
    return Array.from(totals.entries())
      .map(([catId, total]) => {
        const cat = categoryMap.get(catId);
        return {
          name: cat ? getCategoryDisplayName(cat.name, cat.isDefault, language) : "Other",
          value: total,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses, categoryMap, language]);

  const storePieData = useMemo(() => {
    const totals = new Map<string, number>();
    filteredExpenses.forEach(e => {
      const storeId = e.storeId || "unknown";
      totals.set(storeId, (totals.get(storeId) || 0) + parseFloat(String(e.amount)));
    });
    return Array.from(totals.entries())
      .map(([storeId, total]) => {
        const store = storeMap.get(storeId);
        return {
          name: store?.name || "—",
          value: total,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses, storeMap]);

  const activePieData = chartView === "category" ? categoryPieData : storePieData;
  const grandTotal = activePieData.reduce((s, d) => s + d.value, 0);

  const recentExpenses = useMemo(
    () => [...filteredExpenses]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5),
    [filteredExpenses]
  );

  const periodOptions: { value: Period; label: string }[] = [
    { value: "thisWeek", label: t("dashboard.thisWeek") },
    { value: "thisMonth", label: t("dashboard.thisMonth") },
    { value: "lastMonth", label: t("dashboard.lastMonth") },
    { value: "last3Months", label: t("dashboard.last3Months") },
    { value: "thisYear", label: t("dashboard.thisYear") },
    { value: "allTime", label: t("dashboard.allTime") },
  ];

  if (expensesLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <h1 className="text-2xl font-serif font-bold">{t("dashboard.title")}</h1>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="p-5">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-32" />
            </Card>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-5">
            <Skeleton className="h-4 w-32 mb-4" />
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full mb-2" />)}
          </Card>
          <Card className="p-5">
            <Skeleton className="h-4 w-32 mb-4" />
            <Skeleton className="h-48 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      {!canWrite && <SubscriptionBanner />}

      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-serif font-bold" data-testid="text-dashboard-title">{t("dashboard.title")}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-[160px]" data-testid="select-period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periodOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value} data-testid={`period-${opt.value}`}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => exportCSV(filteredExpenses, categories, stores, currency)}
            data-testid="button-export-csv"
          >
            <Download className="w-4 h-4" />
            {t("dashboard.export")}
          </Button>
          <Link href="/expenses">
            <Button variant="default" className="gap-2" data-testid="button-add-expense-dashboard">
              <Receipt className="w-4 h-4" />
              {t("expenses.add")}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp className="w-4 h-4" />
            <p className="text-sm">{t("dashboard.totalInPeriod")}</p>
          </div>
          <p className="text-2xl font-bold" data-testid="text-total-period">{formatCurrency(totalFiltered, currency)}</p>
        </Card>
        <Card className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <p className="text-sm">{t("dashboard.totalExpenses")}</p>
          </div>
          <p className="text-2xl font-bold" data-testid="text-expense-count">{filteredExpenses.length}</p>
        </Card>
        <Card className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="w-4 h-4" />
            <p className="text-sm">{t("dashboard.avgPerDay")}</p>
          </div>
          <p className="text-2xl font-bold" data-testid="text-avg-day">{formatCurrency(avgPerDay, currency)}</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="font-semibold mb-4">{t("dashboard.recentExpenses")}</h3>
          {recentExpenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Receipt className="w-10 h-10 text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">{t("dashboard.noExpenses")}</p>
              <p className="text-xs text-muted-foreground mt-1">{t("dashboard.noExpensesDesc")}</p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentExpenses.map((expense) => {
                const cat = categoryMap.get(expense.categoryId || "");
                return (
                  <div key={expense.id} className="flex items-center justify-between py-2.5 border-b last:border-0" data-testid={`expense-item-${expense.id}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: cat?.color || "#888" }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{expense.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {cat ? getCategoryDisplayName(cat.name, cat.isDefault, language) : "—"} · {format(new Date(expense.date), "MMM d")}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-medium ml-3 flex-shrink-0">
                      {formatCurrency(expense.amount, expense.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
            <h3 className="font-semibold">
              {chartView === "category" ? t("dashboard.byCategory") : t("dashboard.byStore")}
            </h3>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={chartView === "category" ? "default" : "ghost"}
                onClick={() => setChartView("category")}
                data-testid="button-view-category"
                className="toggle-elevate"
              >
                {t("dashboard.byCategory")}
              </Button>
              <Button
                size="sm"
                variant={chartView === "store" ? "default" : "ghost"}
                onClick={() => setChartView("store")}
                data-testid="button-view-store"
                className="toggle-elevate"
              >
                {t("dashboard.byStore")}
              </Button>
            </div>
          </div>
          {activePieData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Receipt className="w-10 h-10 text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">{t("common.noData")}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={activePieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {activePieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value, currency)}
                    contentStyle={{
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--card-foreground))",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="w-full mt-3 space-y-1.5">
                {activePieData.map((entry, idx) => {
                  const pct = grandTotal > 0 ? (entry.value / grandTotal) * 100 : 0;
                  return (
                    <div key={entry.name} className="flex items-center justify-between gap-2 text-sm" data-testid={`legend-item-${idx}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        <span className="truncate">{entry.name}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0 text-muted-foreground">
                        <span>{formatCurrency(entry.value, currency)}</span>
                        <span className="w-12 text-right">{pct.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
