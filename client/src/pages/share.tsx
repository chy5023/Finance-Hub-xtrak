import { useState, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n-context";
import { useToast } from "@/hooks/use-toast";
import { Download, Copy, QrCode, Check } from "lucide-react";

export default function SharePage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const qrRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const appUrl = typeof window !== "undefined"
    ? window.location.origin
    : "";

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      toast({ title: t("share.copied") });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: t("common.error"), variant: "destructive" });
    }
  }, [appUrl, t, toast]);

  const handleDownloadQR = useCallback(() => {
    if (!qrRef.current) return;
    const svg = qrRef.current.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      canvas.width = 600;
      canvas.height = 720;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const qrSize = 480;
      const qrX = (canvas.width - qrSize) / 2;
      const qrY = 40;
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

      ctx.fillStyle = "#000000";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ExpenseTrack", canvas.width / 2, qrY + qrSize + 50);

      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#666666";
      ctx.fillText(appUrl, canvas.width / 2, qrY + qrSize + 80);

      const link = document.createElement("a");
      link.download = "expensetrack-qr.png";
      link.href = canvas.toDataURL("image/png");
      link.click();

      URL.revokeObjectURL(url);
      toast({ title: t("share.downloaded") });
    };
    img.src = url;
  }, [appUrl, t, toast]);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-serif font-bold" data-testid="text-share-title">{t("share.title")}</h1>
      <p className="text-muted-foreground">{t("share.description")}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 flex flex-col items-center space-y-6">
          <div
            ref={qrRef}
            className="bg-white p-6 rounded-md"
            data-testid="qr-code-container"
          >
            <QRCodeSVG
              value={appUrl}
              size={256}
              level="H"
              includeMargin={false}
            />
          </div>
          <div className="text-center space-y-1">
            <p className="font-semibold text-lg">ExpenseTrack</p>
            <p className="text-sm text-muted-foreground break-all">{appUrl}</p>
          </div>
          <div className="flex gap-3 flex-wrap justify-center">
            <Button onClick={handleDownloadQR} className="gap-2" data-testid="button-download-qr">
              <Download className="w-4 h-4" />
              {t("share.downloadQR")}
            </Button>
            <Button variant="outline" onClick={handleCopyLink} className="gap-2" data-testid="button-copy-link">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? t("share.copied") : t("share.copyLink")}
            </Button>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-semibold">{t("share.howToUse")}</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-medium flex-shrink-0">1</div>
              <p className="text-sm text-muted-foreground">{t("share.step1")}</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-medium flex-shrink-0">2</div>
              <p className="text-sm text-muted-foreground">{t("share.step2")}</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-medium flex-shrink-0">3</div>
              <p className="text-sm text-muted-foreground">{t("share.step3")}</p>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2">
            <Label>{t("share.appLink")}</Label>
            <div className="flex gap-2">
              <Input value={appUrl} readOnly className="flex-1" data-testid="input-app-url" />
              <Button size="icon" variant="outline" onClick={handleCopyLink} data-testid="button-copy-link-inline">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-xs text-muted-foreground">{t("share.printHint")}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
