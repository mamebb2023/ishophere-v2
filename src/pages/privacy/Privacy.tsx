import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSeo } from "@/hooks/useSeo";
import { useTranslation } from "react-i18next";

const currentYear = new Date().getFullYear();

export function Privacy() {
  const { t } = useTranslation();

  useSeo({
    title: t("privacy.seoTitle"),
    description: t("privacy.seoDescription"),
    path: "/privacy",
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-4 sm:py-10 lg:px-8">
      <Card>
        <CardHeader className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {t("privacy.title")}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("privacy.effective", { year: currentYear })}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <section className="flex gap-3 text-sm text-muted-foreground">
            <Shield className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p>
              {t("privacy.intro")}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("privacy.collectTitle")}
            </h2>
            <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectAccountLabel")}</strong>{" "}
                {t("privacy.collectAccountText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectOrdersLabel")}</strong>{" "}
                {t("privacy.collectOrdersText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectLocationLabel")}</strong>{" "}
                {t("privacy.collectLocationText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectCartLabel")}</strong>{" "}
                {t("privacy.collectCartText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectDeviceLabel")}</strong>{" "}
                {t("privacy.collectDeviceText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectPushLabel")}</strong>{" "}
                {t("privacy.collectPushText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectPhotosLabel")}</strong>{" "}
                {t("privacy.collectPhotosText")}
              </li>
              <li className="text-sm text-muted-foreground">
                <strong>{t("privacy.collectAppLockLabel")}</strong>{" "}
                {t("privacy.collectAppLockText")}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("privacy.useTitle")}
            </h2>
            <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
              <li>{t("privacy.use1")}</li>
              <li>{t("privacy.use2")}</li>
              <li>{t("privacy.use3")}</li>
              <li>{t("privacy.use4")}</li>
              <li>{t("privacy.use5")}</li>
              <li>{t("privacy.use6")}</li>
              <li>{t("privacy.use7")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("privacy.sharingTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("privacy.sharingText")}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("privacy.retentionTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("privacy.retentionText")} <Link to="/delete-account">{t("privacy.retentionLink")}</Link>{t("privacy.retentionTextAfter")}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("privacy.rightsTitle")}
            </h2>
            <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
              <li>{t("privacy.rights1")}</li>
              <li>{t("privacy.rights2")}</li>
              <li>{t("privacy.rights3")}</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold tracking-tight">
              {t("privacy.contactTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("privacy.contactText")} <a href="mailto:privacy@tofik.store" className="text-primary hover:underline">
                privacy@tofik.store
              </a>
              .
            </p>
          </section>
        </CardContent>
      </Card>

      <div className="flex flex-col items-center gap-4 text-sm text-muted-foreground">
        <p>{t("privacy.copyright", { year: currentYear })}</p>
      </div>
    </div>
  );
}
