import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n-context";
import { formatCurrency, getCategoryDisplayName } from "@/lib/i18n";
import { Receipt, TrendingUp, Calendar, Clock } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import type { Expense, Category } from "@shared/schema";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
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
];

export default function DashboardPage() {
  const { t, currency, language } = useI18n();

  const { data: expenses = [], isLoading: expensesLoading } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());

  const monthExpenses = expenses.filter(e => new Date(e.date) >= monthStart);
  const weekExpenses = expenses.filter(e => new Date(e.date) >= weekStart);

  const totalMonth = monthExpenses.reduce((sum, e) => sum + parseFloat(String(e.amount)), 0);
  const totalWeek = weekExpenses.reduce((sum, e) => sum + parseFloat(String(e.amount)), 0);
  const daysInMonth = now.getDate();
  const avgPerDay = daysInMonth > 0 ? totalMonth / daysInMonth : 0;

  const categoryMap = new Map(categories.map(c => [c.id, c]));
  const categoryTotals = new Map<string, number>();
  monthExpenses.forEach(e => {
    let catId = e.categoryId || "uncategorized";
    const cat = categoryMap.get(catId);
    if (cat?.parentId) {
      catId = cat.parentId;
    }
    categoryTotals.set(catId, (categoryTotals.get(catId) || 0) + parseFloat(String(e.amount)));
  });

  const pieData = Array.from(categoryTotals.entries()).map(([catId, total]) => {
    const cat = categoryMap.get(catId);
    return {
      name: cat ? getCategoryDisplayName(cat.name, cat.isDefault, language) : "Other",
      value: total,
      color: cat?.color || "#888",
    };
  });

  const recentExpenses = [...expenses]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  if (expensesLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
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
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-serif font-bold" data-testid="text-dashboard-title">{t("dashboard.title")}</h1>
        <Link href="/expenses">
          <Button variant="default" className="gap-2" data-testid="button-add-expense-dashboard">
            <Receipt className="w-4 h-4" />
            {t("expenses.add")}
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingUp className="w-4 h-4" />
            <p className="text-sm">{t("dashboard.thisMonth")}</p>
          </div>
          <p className="text-2xl font-bold" data-testid="text-total-month">{formatCurrency(totalMonth, currency)}</p>
        </Card>
        <Card className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <p className="text-sm">{t("dashboard.thisWeek")}</p>
          </div>
          <p className="text-2xl font-bold" data-testid="text-total-week">{formatCurrency(totalWeek, currency)}</p>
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
          <h3 className="font-semibold mb-4">{t("dashboard.byCategory")}</h3>
          {pieData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Receipt className="w-10 h-10 text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">{t("common.noData")}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, idx) => (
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
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mt-3">
                {pieData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center gap-1.5">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="text-xs text-muted-foreground">{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
