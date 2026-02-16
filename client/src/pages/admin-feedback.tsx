import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/lib/i18n-context";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Lightbulb, HelpCircle, Coins, User, Image as ImageIcon, Filter, Shield, Monitor, Smartphone, Reply, Send } from "lucide-react";
import { format } from "date-fns";
import type { Feedback } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { useLocation } from "wouter";

type AdminFeedback = Feedback & { userName: string; userEmail: string | null };

export default function AdminFeedbackPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const { data: feedbackList = [], isLoading, error } = useQuery<AdminFeedback[]>({
    queryKey: ["/api/admin/feedback"],
    retry: false,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/feedback/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feedback"] });
      toast({ title: t("admin.statusUpdated") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  const replyMutation = useMutation({
    mutationFn: async ({ id, adminResponse }: { id: string; adminResponse: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/feedback/${id}/response`, { adminResponse });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/feedback"] });
      setReplyingTo(null);
      setReplyText("");
      toast({ title: t("admin.replySent") });
    },
    onError: (error: Error) => {
      toast({ title: t("common.error"), description: error.message, variant: "destructive" });
    },
  });

  function openReply(fb: AdminFeedback) {
    setReplyingTo(fb.id);
    setReplyText(fb.adminResponse || "");
  }

  if (error && !isLoading) {
    return (
      <div className="p-4 sm:p-6 flex flex-col items-center justify-center min-h-[50vh]">
        <Shield className="w-12 h-12 text-muted-foreground/40 mb-4" />
        <p className="font-medium text-muted-foreground">Access restricted</p>
        <p className="text-sm text-muted-foreground mt-1">This page is only available to administrators.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const typeIcon = (type: string) => {
    switch (type) {
      case "feature": return <Lightbulb className="w-4 h-4" />;
      case "support": return <HelpCircle className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const typeLabel = (type: string) => {
    switch (type) {
      case "feature": return t("feedback.typeFeature");
      case "support": return t("feedback.typeSupport");
      default: return t("feedback.typeFeedback");
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "new": return t("feedback.statusNew");
      case "under_review": return t("feedback.statusUnderReview");
      case "in_progress": return t("feedback.statusInProgress");
      case "resolved": return t("feedback.statusResolved");
      case "closed": return t("feedback.statusClosed");
      default: return status;
    }
  };

  const statusVariant = (status: string) => {
    switch (status) {
      case "under_review": return "default" as const;
      case "in_progress": return "default" as const;
      case "resolved": return "secondary" as const;
      case "closed": return "secondary" as const;
      default: return "outline" as const;
    }
  };

  const filtered = feedbackList.filter(fb => {
    if (filterType !== "all" && fb.type !== filterType) return false;
    if (filterStatus !== "all" && fb.status !== filterStatus) return false;
    return true;
  });

  const statuses = ["new", "under_review", "in_progress", "resolved", "closed"];

  const stats = {
    total: feedbackList.length,
    features: feedbackList.filter(f => f.type === "feature").length,
    support: feedbackList.filter(f => f.type === "support").length,
    feedback: feedbackList.filter(f => f.type === "feedback").length,
    open: feedbackList.filter(f => f.status === "new" || f.status === "under_review" || f.status === "in_progress").length,
    totalWtp: feedbackList
      .filter(f => f.willingnessToPay && Number(f.willingnessToPay) > 0)
      .reduce((sum, f) => sum + Number(f.willingnessToPay), 0),
  };

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <h1 className="text-2xl font-serif font-bold">{t("admin.feedbackTitle")}</h1>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
        <div className="space-y-2">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div>
        <h1 className="text-2xl font-serif font-bold" data-testid="text-admin-feedback-title">
          {t("admin.feedbackTitle")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("admin.feedbackDesc")}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">{t("admin.totalTickets")}</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-admin-total">{stats.total}</p>
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">{t("admin.openTickets")}</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-admin-open">{stats.open}</p>
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">{t("feedback.typeFeature")}</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-admin-features">{stats.features}</p>
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted-foreground">{t("admin.wtpTotal")}</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-admin-wtp">
            CHF {stats.totalWtp.toFixed(2)}
          </p>
        </Card>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[140px]" data-testid="select-admin-filter-type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.allTypes")}</SelectItem>
            <SelectItem value="feature">{t("feedback.typeFeature")}</SelectItem>
            <SelectItem value="feedback">{t("feedback.typeFeedback")}</SelectItem>
            <SelectItem value="support">{t("feedback.typeSupport")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]" data-testid="select-admin-filter-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.allStatuses")}</SelectItem>
            {statuses.map(s => (
              <SelectItem key={s} value={s}>{statusLabel(s)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground ml-auto">
          {filtered.length} {t("admin.results")}
        </span>
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10">
          <MessageSquare className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="font-medium text-muted-foreground">{t("admin.noResults")}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((fb) => (
            <Card key={fb.id} className="p-4" data-testid={`admin-feedback-row-${fb.id}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="mt-0.5 text-muted-foreground flex-shrink-0">
                    {typeIcon(fb.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {fb.ticketNumber && (
                        <span className="text-xs font-mono text-muted-foreground">
                          {fb.ticketNumber}
                        </span>
                      )}
                      <p className="text-sm font-medium">{fb.subject}</p>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{fb.message}</p>
                    {fb.attachmentUrl && (
                      <button
                        type="button"
                        className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground hover-elevate rounded-md px-1.5 py-0.5"
                        onClick={() => setPreviewImage(fb.attachmentUrl)}
                        data-testid={`button-admin-attachment-${fb.id}`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        {t("feedback.attachment")}
                      </button>
                    )}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge variant="outline" className="gap-1">
                        <User className="w-3 h-3" />
                        {fb.userName}
                      </Badge>
                      {fb.userEmail && (
                        <span className="text-xs text-muted-foreground">{fb.userEmail}</span>
                      )}
                    </div>
                    {fb.deviceInfo && (
                      <div className="flex items-center gap-1.5 mt-1.5" data-testid={`text-device-info-${fb.id}`}>
                        {fb.deviceInfo.toLowerCase().includes("mobile") ? (
                          <Smartphone className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <Monitor className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="text-xs text-muted-foreground">{fb.deviceInfo}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="text-xs text-muted-foreground">
                        {typeLabel(fb.type)} · {format(new Date(fb.createdAt), "MMM d, yyyy HH:mm")}
                      </span>
                      {fb.type === "feature" && fb.willingnessToPay && Number(fb.willingnessToPay) > 0 && (
                        <Badge variant="outline">
                          <Coins className="w-3 h-3 mr-1" />
                          +CHF {Number(fb.willingnessToPay).toFixed(2)}/mo
                        </Badge>
                      )}
                    </div>
                    {fb.adminResponse && replyingTo !== fb.id && (
                      <div className="mt-3 rounded-md border p-3 bg-muted/30" data-testid={`text-admin-response-${fb.id}`}>
                        <p className="text-xs font-medium text-muted-foreground mb-1">{t("feedback.adminResponse")}</p>
                        <p className="text-sm whitespace-pre-wrap">{fb.adminResponse}</p>
                        {fb.adminRespondedAt && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(fb.adminRespondedAt), "MMM d, yyyy HH:mm")}
                          </p>
                        )}
                      </div>
                    )}
                    {replyingTo === fb.id ? (
                      <div className="mt-3 space-y-2" data-testid={`reply-form-${fb.id}`}>
                        <Textarea
                          placeholder={t("admin.replyPlaceholder")}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          rows={3}
                          maxLength={5000}
                          data-testid={`input-reply-${fb.id}`}
                        />
                        <div className="flex items-center gap-2 justify-end flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => { setReplyingTo(null); setReplyText(""); }}
                            data-testid={`button-cancel-reply-${fb.id}`}
                          >
                            {t("expenses.cancel")}
                          </Button>
                          <Button
                            size="sm"
                            disabled={!replyText.trim() || replyMutation.isPending}
                            onClick={() => replyMutation.mutate({ id: fb.id, adminResponse: replyText.trim() })}
                            className="gap-1.5"
                            data-testid={`button-send-reply-${fb.id}`}
                          >
                            <Send className="w-3.5 h-3.5" />
                            {replyMutation.isPending ? t("common.loading") : (fb.adminResponse ? t("admin.replyUpdate") : t("admin.replySend"))}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openReply(fb)}
                          className="gap-1.5"
                          data-testid={`button-reply-${fb.id}`}
                        >
                          <Reply className="w-3.5 h-3.5" />
                          {fb.adminResponse ? t("admin.replyUpdate") : t("admin.reply")}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <Select
                    value={fb.status}
                    onValueChange={(status) => statusMutation.mutate({ id: fb.id, status })}
                  >
                    <SelectTrigger className="w-[140px]" data-testid={`select-admin-status-${fb.id}`}>
                      <Badge variant={statusVariant(fb.status)} className="no-default-hover-elevate no-default-active-elevate">
                        {statusLabel(fb.status)}
                      </Badge>
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map(s => (
                        <SelectItem key={s} value={s}>{statusLabel(s)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("feedback.attachment")}</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <img src={previewImage} alt="Attachment" className="w-full rounded-md" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
