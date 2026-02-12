import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Receipt, Globe, Tags, BarChart3, Moon, Sun, ChevronRight, Shield, Zap } from "lucide-react";
import { useTheme } from "@/lib/theme-provider";
import { useI18n } from "@/lib/i18n-context";
import { SUPPORTED_LANGUAGES } from "@/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { t, language, setLanguage } = useI18n();

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-background/80 border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 h-14">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary">
              <Receipt className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm">{t("app.name")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-[120px]" data-testid="select-language-landing">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code} data-testid={`option-lang-${lang.code}`}>
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="icon" variant="ghost" onClick={toggleTheme} data-testid="button-theme-toggle">
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <a href="/api/login">
              <Button variant="default" data-testid="button-login-nav">
                {t("common.login")}
              </Button>
            </a>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight leading-tight">
                  {t("landing.hero.title")}
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg leading-relaxed">
                  {t("landing.hero.subtitle")}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a href="/api/login">
                  <Button size="lg" className="w-full sm:w-auto gap-2" data-testid="button-start-trial">
                    {t("landing.hero.cta")}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </a>
                <Button size="lg" variant="outline" className="w-full sm:w-auto" data-testid="button-learn-more">
                  {t("landing.hero.cta2")}
                </Button>
              </div>

              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  <span>{t("landing.trial")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  <span>{t("landing.nocreditcard")}</span>
                </div>
              </div>

              <p className="text-sm text-muted-foreground max-w-md" data-testid="text-referral-hint">
                {t("landing.referralHint")}
              </p>
            </div>

            <div className="relative hidden lg:block">
              <div className="relative rounded-md overflow-hidden border bg-card p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{t("dashboard.thisMonth")}</h3>
                    <span className="text-2xl font-bold text-primary">$2,847.50</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Food", amount: "$842.30", pct: "30%", color: "bg-chart-1" },
                      { label: "Transport", amount: "$456.20", pct: "16%", color: "bg-chart-2" },
                      { label: "Shopping", amount: "$1,549.00", pct: "54%", color: "bg-chart-4" },
                    ].map((item) => (
                      <Card key={item.label} className="p-3 space-y-2">
                        <div className={`w-2 h-2 rounded-full ${item.color}`} />
                        <p className="text-xs text-muted-foreground">{item.label}</p>
                        <p className="text-sm font-semibold">{item.amount}</p>
                        <p className="text-xs text-muted-foreground">{item.pct}</p>
                      </Card>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {[
                      { desc: "Grocery Store", amount: "-$67.40", time: "Today" },
                      { desc: "Uber Ride", amount: "-$24.50", time: "Yesterday" },
                      { desc: "Amazon Purchase", amount: "-$149.99", time: "2 days ago" },
                    ].map((item) => (
                      <div key={item.desc} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div>
                          <p className="text-sm font-medium">{item.desc}</p>
                          <p className="text-xs text-muted-foreground">{item.time}</p>
                        </div>
                        <span className="text-sm font-medium">{item.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-card/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12 space-y-3">
            <h2 className="text-3xl font-serif font-bold">{t("subscription.features")}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Globe,
                title: t("landing.feature1.title"),
                desc: t("landing.feature1.desc"),
              },
              {
                icon: Tags,
                title: t("landing.feature2.title"),
                desc: t("landing.feature2.desc"),
              },
              {
                icon: BarChart3,
                title: t("landing.feature3.title"),
                desc: t("landing.feature3.desc"),
              },
            ].map((feature) => (
              <Card key={feature.title} className="p-6 space-y-4 hover-elevate">
                <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">{t("app.name")}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} {t("app.name")}
          </p>
        </div>
      </footer>
    </div>
  );
}
