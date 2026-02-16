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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n-context";
import { useToast } from "@/hooks/use-toast";
import { Plus, MessageSquare, Lightbulb, HelpCircle, Paperclip, X, Image as ImageIcon, Coins, Monitor, Reply } from "lucide-react";
import { format } from "date-fns";
import type { Feedback } from "@shared/schema";
import { isUnauthorizedError } from "@/lib/auth-utils";

const WTP_OPTIONS = [
  { value: "0", labelKey: "feedback.wtpNone" },
  { value: "0.50", labelKey: "feedback.wtpSmall" },
  { value: "1.00", labelKey: "feedback.wtpMedium" },
  { value: "2.00", labelKey: "feedback.wtpLarge" },
];

function compressImage(file: File, maxWidth = 1200, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = (h * maxWidth) / w;
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function FeedbackPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: "feedback" as "feature" | "feedback" | "support",
    subject: "",
    message: "",
    attachmentUrl: null as string | null,
    willingnessToPay: null as string | null,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: feedbackList = [], isLoading } = useQuery<Feedback[]>({
    queryKey: ["/api/feedback"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData & { deviceInfo?: string }) => {
      const res = await apiRequest("POST", "/api/feedback", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      setDialogOpen(false);
      setFormData({ type: "feedback", subject: "", message: "", attachmentUrl: null, willingnessToPay: null });
      toast({ title: t("feedback.submitted") });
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

  function getDeviceInfo(): string {
    const ua = navigator.userAgent;
    const platform = navigator.platform || "";
    const screenSize = `${window.screen.width}x${window.screen.height}`;
    let os = "Unknown OS";
    if (/Windows NT 10/.test(ua)) os = "Windows 10/11";
    else if (/Windows NT/.test(ua)) os = "Windows";
    else if (/Mac OS X (\d+[._]\d+)/.test(ua)) os = `macOS ${ua.match(/Mac OS X (\d+[._]\d+)/)?.[1]?.replace(/_/g, ".")}`;
    else if (/iPhone OS (\d+_\d+)/.test(ua)) os = `iOS ${ua.match(/iPhone OS (\d+_\d+)/)?.[1]?.replace(/_/g, ".")}`;
    else if (/iPad.*OS (\d+_\d+)/.test(ua)) os = `iPadOS ${ua.match(/OS (\d+_\d+)/)?.[1]?.replace(/_/g, ".")}`;
    else if (/Android (\d+\.?\d*)/.test(ua)) os = `Android ${ua.match(/Android (\d+\.?\d*)/)?.[1]}`;
    else if (/Linux/.test(ua)) os = "Linux";
    else if (/CrOS/.test(ua)) os = "ChromeOS";

    let browser = "Unknown Browser";
    if (/Edg\//.test(ua)) browser = `Edge ${ua.match(/Edg\/([\d.]+)/)?.[1]}`;
    else if (/Chrome\/([\d.]+)/.test(ua) && !/Edg\//.test(ua)) browser = `Chrome ${ua.match(/Chrome\/([\d.]+)/)?.[1]}`;
    else if (/Safari\/([\d.]+)/.test(ua) && !/Chrome/.test(ua)) browser = `Safari ${ua.match(/Version\/([\d.]+)/)?.[1] || ""}`;
    else if (/Firefox\/([\d.]+)/.test(ua)) browser = `Firefox ${ua.match(/Firefox\/([\d.]+)/)?.[1]}`;

    const isMobile = /Mobile|Android|iPhone|iPad/.test(ua);
    return `${os} | ${browser} | ${isMobile ? "Mobile" : "Desktop"} | ${screenSize}`;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.subject.trim() || !formData.message.trim()) return;
    createMutation.mutate({ ...formData, deviceInfo: getDeviceInfo() });
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: t("common.error"), description: "Only image files are supported", variant: "destructive" });
      return;
    }
    try {
      const compressed = await compressImage(file);
      setFormData(p => ({ ...p, attachmentUrl: compressed }));
    } catch {
      toast({ title: t("common.error"), description: "Failed to process image", variant: "destructive" });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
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

  if (isLoading) {
    return (
      <div className="p-3 sm:p-4 space-y-4">
        <h1 className="text-2xl font-serif font-bold">{t("feedback.title")}</h1>
        <div className="space-y-2">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold" data-testid="text-feedback-title">{t("feedback.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("feedback.description")}</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="gap-2" data-testid="button-new-feedback">
          <Plus className="w-4 h-4" />
          {t("feedback.new")}
        </Button>
      </div>

      {feedbackList.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-10">
          <MessageSquare className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="font-medium text-muted-foreground">{t("feedback.noFeedback")}</p>
          <p className="text-sm text-muted-foreground mt-1">{t("feedback.noFeedbackDesc")}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {feedbackList.map((fb) => (
            <Card key={fb.id} className="p-4" data-testid={`feedback-row-${fb.id}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="mt-0.5 text-muted-foreground flex-shrink-0">
                    {typeIcon(fb.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {fb.ticketNumber && (
                        <span className="text-xs font-mono text-muted-foreground" data-testid={`text-ticket-${fb.id}`}>
                          {fb.ticketNumber}
                        </span>
                      )}
                      <p className="text-sm font-medium">{fb.subject}</p>
                      <Badge variant={statusVariant(fb.status)} data-testid={`badge-status-${fb.id}`}>
                        {statusLabel(fb.status)}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{fb.message}</p>
                    {fb.attachmentUrl && (
                      <button
                        type="button"
                        className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground hover-elevate rounded-md px-1.5 py-0.5"
                        onClick={() => setPreviewImage(fb.attachmentUrl)}
                        data-testid={`button-view-attachment-${fb.id}`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        {t("feedback.attachment")}
                      </button>
                    )}
                    <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5 flex-wrap">
                      <span>{typeLabel(fb.type)} · {format(new Date(fb.createdAt), "MMM d, yyyy HH:mm")}</span>
                      {fb.type === "feature" && fb.willingnessToPay && Number(fb.willingnessToPay) > 0 && (
                        <Badge variant="outline" data-testid={`badge-wtp-${fb.id}`}>
                          <Coins className="w-3 h-3 mr-1" />
                          {t("feedback.wtpLabel")}: +CHF {Number(fb.willingnessToPay).toFixed(2)}
                        </Badge>
                      )}
                    </p>
                    {fb.deviceInfo && (
                      <p className="text-xs text-muted-foreground/60 mt-1 flex items-center gap-1" data-testid={`text-device-info-${fb.id}`}>
                        <Monitor className="w-3 h-3" />
                        {fb.deviceInfo}
                      </p>
                    )}
                    {fb.adminResponse && (
                      <div className="mt-3 rounded-md border p-3 bg-muted/30" data-testid={`text-admin-response-${fb.id}`}>
                        <div className="flex items-center gap-1.5 mb-1">
                          <Reply className="w-3.5 h-3.5 text-muted-foreground" />
                          <p className="text-xs font-medium text-muted-foreground">{t("feedback.adminResponse")}</p>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{fb.adminResponse}</p>
                        {fb.adminRespondedAt && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(fb.adminRespondedAt), "MMM d, yyyy HH:mm")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("feedback.new")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>{t("feedback.type")}</Label>
              <Select value={formData.type} onValueChange={(v) => setFormData(p => ({ ...p, type: v as any, willingnessToPay: v === "feature" ? p.willingnessToPay : null }))}>
                <SelectTrigger data-testid="select-feedback-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feature">
                    <span className="flex items-center gap-2">
                      <Lightbulb className="w-3.5 h-3.5" />
                      {t("feedback.typeFeature")}
                    </span>
                  </SelectItem>
                  <SelectItem value="feedback">
                    <span className="flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5" />
                      {t("feedback.typeFeedback")}
                    </span>
                  </SelectItem>
                  <SelectItem value="support">
                    <span className="flex items-center gap-2">
                      <HelpCircle className="w-3.5 h-3.5" />
                      {t("feedback.typeSupport")}
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("feedback.subject")}</Label>
              <Input
                placeholder={t("feedback.subjectPlaceholder")}
                value={formData.subject}
                onChange={(e) => setFormData(p => ({ ...p, subject: e.target.value }))}
                required
                maxLength={200}
                data-testid="input-feedback-subject"
              />
            </div>

            <div className="space-y-2">
              <Label>{t("feedback.message")}</Label>
              <Textarea
                placeholder={t("feedback.messagePlaceholder")}
                value={formData.message}
                onChange={(e) => setFormData(p => ({ ...p, message: e.target.value }))}
                required
                maxLength={2000}
                rows={5}
                data-testid="input-feedback-message"
              />
            </div>

            {formData.type === "feature" && (
              <div className="space-y-2">
                <Label>{t("feedback.willingnessToPay")}</Label>
                <Select
                  value={formData.willingnessToPay ?? "0"}
                  onValueChange={(v) => setFormData(p => ({ ...p, willingnessToPay: v === "0" ? null : v }))}
                >
                  <SelectTrigger data-testid="select-willingness-to-pay">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WTP_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          {opt.value !== "0" && <Coins className="w-3.5 h-3.5" />}
                          {t(opt.labelKey as any)}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>{t("feedback.attachment")}</Label>
              {formData.attachmentUrl ? (
                <div className="flex items-center gap-3">
                  <img
                    src={formData.attachmentUrl}
                    alt="Attachment preview"
                    className="w-16 h-16 object-cover rounded-md border"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setFormData(p => ({ ...p, attachmentUrl: null }))}
                    className="gap-1.5"
                    data-testid="button-remove-attachment"
                  >
                    <X className="w-3.5 h-3.5" />
                    {t("feedback.removeAttachment")}
                  </Button>
                </div>
              ) : (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileSelect}
                    data-testid="input-feedback-attachment"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1.5"
                    data-testid="button-attach-image"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    {t("feedback.attachImage")}
                  </Button>
                </div>
              )}
            </div>

            <div className="rounded-md border p-3 bg-muted/30 space-y-1" data-testid="device-info-preview">
              <div className="flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-muted-foreground" />
                <Label className="text-xs font-medium text-muted-foreground">{t("feedback.deviceInfo")}</Label>
              </div>
              <p className="text-xs text-muted-foreground" data-testid="text-device-info">{getDeviceInfo()}</p>
              <p className="text-xs text-muted-foreground/60">{t("feedback.deviceInfoHint")}</p>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel-feedback">
                {t("expenses.cancel")}
              </Button>
              <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-feedback">
                {createMutation.isPending ? t("common.loading") : t("feedback.submit")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("feedback.attachment")}</DialogTitle>
          </DialogHeader>
          {previewImage && (
            <img
              src={previewImage}
              alt="Attachment"
              className="w-full rounded-md"
              data-testid="img-attachment-preview"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
