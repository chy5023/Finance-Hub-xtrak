import { useEffect, useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider, useTheme } from "@/lib/theme-provider";
import { I18nProvider, useI18n } from "@/lib/i18n-context";
import { useAuth } from "@/hooks/use-auth";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Moon, Sun, Globe } from "lucide-react";
import { SUPPORTED_LANGUAGES, t as translate } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import type { UserPreferences } from "@shared/schema";
import LandingPage from "@/pages/landing";
import DashboardPage from "@/pages/dashboard";
import ExpensesPage from "@/pages/expenses";
import CategoriesPage from "@/pages/categories";
import SettingsPage from "@/pages/settings";
import StoresPage from "@/pages/stores";
import SubscriptionPage from "@/pages/subscription";
import SharePage from "@/pages/share";
import FeedbackPage from "@/pages/feedback";
import HelpPage from "@/pages/help";
import FaqPage from "@/pages/faq";
import AdminFeedbackPage from "@/pages/admin-feedback";
import NotFound from "@/pages/not-found";
import { Skeleton } from "@/components/ui/skeleton";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <Button size="icon" variant="ghost" onClick={toggleTheme} data-testid="button-theme-toggle-app">
      {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </Button>
  );
}

function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  const { toast } = useToast();

  function handleLanguageChange(code: string) {
    if (code === language) return;
    setLanguage(code);
    toast({
      title: SUPPORTED_LANGUAGES.find(l => l.code === code)?.name || code,
      description: translate("language.switchHint", code),
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" data-testid="button-language-switcher" className="gap-1.5 px-2">
          <Globe className="w-4 h-4" />
          <span className="text-xs font-mono uppercase">{language}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {SUPPORTED_LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            className={language === lang.code ? "font-semibold" : ""}
            data-testid={`menu-language-${lang.code}`}
          >
            <span className="uppercase text-xs font-mono w-6">{lang.code}</span>
            <span>{lang.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AuthenticatedRouter() {
  return (
    <Switch>
      <Route path="/" component={DashboardPage} />
      <Route path="/expenses" component={ExpensesPage} />
      <Route path="/categories" component={CategoriesPage} />
      <Route path="/stores" component={StoresPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/subscription" component={SubscriptionPage} />
      <Route path="/share" component={SharePage} />
      <Route path="/feedback" component={FeedbackPage} />
      <Route path="/help" component={HelpPage} />
      <Route path="/faq" component={FaqPage} />
      <Route path="/admin/feedback" component={AdminFeedbackPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function PreferencesBootstrap() {
  const { language, setLanguage, setCurrency } = useI18n();
  const { data: prefs } = useQuery<UserPreferences>({
    queryKey: ["/api/preferences"],
    queryFn: async () => {
      const res = await fetch(`/api/preferences?lang=${encodeURIComponent(language)}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch preferences");
      return res.json();
    },
    staleTime: Infinity,
  });

  useEffect(() => {
    if (prefs) {
      setLanguage(prefs.language);
      setCurrency(prefs.defaultCurrency);
    }
  }, [prefs, setLanguage, setCurrency]);

  return null;
}

function HeaderTitle() {
  const { t } = useI18n();
  return (
    <span className="text-sm font-medium truncate" data-testid="text-header-title">
      {t("app.name")}
    </span>
  );
}

const LOCALE_MAP: Record<string, string> = {
  de: "de-CH",
  fr: "fr-CH",
  it: "it-CH",
  en: "en-GB",
  es: "es-ES",
};

function HeaderDateTime() {
  const { language } = useI18n();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, []);

  const locale = LOCALE_MAP[language] || "en-GB";
  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);

  return (
    <span className="text-xs text-muted-foreground whitespace-nowrap truncate" data-testid="text-header-datetime">
      {formatted}
    </span>
  );
}

function AuthenticatedApp() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <PreferencesBootstrap />
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 p-2 border-b sticky top-0 z-50 bg-background/80 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <HeaderTitle />
            </div>
            <HeaderDateTime />
            <div className="flex items-center">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto">
            <AuthenticatedRouter />
            <footer className="py-4 text-center text-xs text-muted-foreground border-t">
              &copy; 2026 Xtrak. All rights reserved.
            </footer>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="space-y-4 text-center">
        <Skeleton className="h-10 w-10 rounded-md mx-auto" />
        <Skeleton className="h-4 w-32 mx-auto" />
      </div>
    </div>
  );
}

function AppRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <LandingPage />;
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider>
          <TooltipProvider>
            <Toaster />
            <AppRouter />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
