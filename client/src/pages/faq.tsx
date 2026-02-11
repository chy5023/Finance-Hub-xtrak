import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n-context";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CreditCard, MessageSquare } from "lucide-react";

const faqItems = [
  { questionKey: "faq.trialQuestion", answerKey: "faq.trialAnswer" },
  { questionKey: "faq.plansQuestion", answerKey: "faq.plansAnswer" },
  { questionKey: "faq.householdPlans.q", answerKey: "faq.householdPlans.a" },
  { questionKey: "faq.householdManage.q", answerKey: "faq.householdManage.a" },
  { questionKey: "faq.autoRenewalQuestion", answerKey: "faq.autoRenewalAnswer" },
  { questionKey: "faq.cancelQuestion", answerKey: "faq.cancelAnswer" },
  { questionKey: "faq.cancelYearlyQuestion", answerKey: "faq.cancelYearlyAnswer" },
  { questionKey: "faq.paymentQuestion", answerKey: "faq.paymentAnswer" },
  { questionKey: "faq.dataQuestion", answerKey: "faq.dataAnswer" },
  { questionKey: "faq.currencyQuestion", answerKey: "faq.currencyAnswer" },
  { questionKey: "faq.languageQuestion", answerKey: "faq.languageAnswer" },
  { questionKey: "faq.dataStorageQuestion", answerKey: "faq.dataStorageAnswer" },
  { questionKey: "faq.securityQuestion", answerKey: "faq.securityAnswer" },
  { questionKey: "faq.referralQuestion", answerKey: "faq.referralAnswer" },
  { questionKey: "faq.contactQuestion", answerKey: "faq.contactAnswer" },
];

export default function FaqPage() {
  const { t } = useI18n();

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold" data-testid="text-faq-title">{t("faq.title")}</h1>
        <p className="text-sm text-muted-foreground mt-1" data-testid="text-faq-subtitle">{t("faq.subtitle")}</p>
      </div>

      <Card className="p-4 sm:p-6">
        <Accordion type="single" collapsible className="w-full">
          {faqItems.map((item, index) => (
            <AccordionItem
              key={item.questionKey}
              value={`item-${index}`}
              data-testid={`faq-item-${index}`}
            >
              <AccordionTrigger
                className="text-left text-sm font-medium"
                data-testid={`faq-trigger-${index}`}
              >
                {t(item.questionKey)}
              </AccordionTrigger>
              <AccordionContent
                className="text-sm text-muted-foreground"
                data-testid={`faq-answer-${index}`}
              >
                {t(item.answerKey)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link href="/subscription">
          <Button variant="outline" className="gap-2 w-full sm:w-auto" data-testid="link-faq-subscription">
            <CreditCard className="w-4 h-4" />
            {t("nav.subscription")}
          </Button>
        </Link>
        <Link href="/feedback">
          <Button variant="outline" className="gap-2 w-full sm:w-auto" data-testid="link-faq-feedback">
            <MessageSquare className="w-4 h-4" />
            {t("nav.feedback")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
