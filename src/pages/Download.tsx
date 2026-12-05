import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Download as DownloadIcon,
  ShieldCheck,
  Smartphone,
  Wifi,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { absoluteUrl, useSeo } from "@/hooks/useSeo";
import { useSettings } from "@/hooks/useSettings";
import { apkUrlForVersion, WEB_APP_VERSION } from "@/lib/app-release";
import { isNativeApp } from "@/lib/platform";

const APK_SIZE = "4.01 MB";
const APK_URL = apkUrlForVersion(WEB_APP_VERSION);

const REQUEST_ICONS = [Wifi, ShieldCheck, BadgeCheck];

export function Download() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const native = isNativeApp();
  const { latestRelease, updateAvailable } = useAppUpdate();
  const version = latestRelease?.version ?? WEB_APP_VERSION;
  const apkUrl = absoluteUrl(latestRelease?.apkUrl ?? APK_URL);
  const apkSize = latestRelease?.size || APK_SIZE;

  const installSteps = [
    t("download.step1"),
    t("download.step2"),
    t("download.step3"),
  ];

  const requirements = [
    t("download.req1"),
    t("download.req2"),
    t("download.req3"),
  ];

  useSeo({
    title: t("download.seoTitle"),
    description: t("download.seoDescription", {
      shop: settings.shop_name,
    }),
    path: "/download",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "MobileApplication",
      name: `${settings.shop_name} for Android`,
      operatingSystem: "Android 7.0+",
      applicationCategory: "ShoppingApplication",
      downloadUrl: apkUrl,
      url: absoluteUrl("/download"),
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "SAR",
      },
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-4 sm:py-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ms-2">
          <Link to="/">
            <ArrowLeft className="rtl:-scale-x-100" />
            {t("download.backToShop")}
          </Link>
        </Button>
      </div>

      <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm sm:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-20 -top-20 size-64 rounded-full bg-primary/5"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 start-1/4 size-48 rounded-full bg-primary/5"
        />
        <div className="relative grid gap-8 md:grid-cols-[1.25fr_0.75fr] md:items-center">
          <div>
            <Badge variant="success" className="mb-4">
              {t("download.badge")}
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("download.title", { shop: settings.shop_name })}
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              {t("download.subtitle")}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {native && !updateAvailable ? (
                <Badge variant="success" className="px-3 py-2">
                  <BadgeCheck />
                  {t("download.installed")}
                </Badge>
              ) : (
                <Button asChild size="lg">
                  <a href={apkUrl} download>
                    <DownloadIcon />
                    {t("download.downloadApk")}
                  </a>
                </Button>
              )}
              <Button asChild size="lg" variant="outline">
                <Link to="/">{t("download.keepShopping")}</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {t("download.meta", { version, size: apkSize })}
            </p>
            {native && updateAvailable ? (
              <p className="mt-2 text-xs font-medium text-primary">
                {t("download.newerReady")}
              </p>
            ) : null}
          </div>
          <div className="flex justify-center md:justify-end">
            <img
              src="/icon-512.png"
              alt={t("download.appIconAlt", { shop: settings.shop_name })}
              className="size-36 rounded-4xl shadow-xl sm:size-44"
            />
          </div>
        </div>
      </section>

      <div className={native ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
        {native ? null : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="size-5 text-primary" />
                {t("download.howToInstall")}
              </CardTitle>
              <CardDescription>{t("download.threeSteps")}</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm">
                {installSteps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              {t("download.beforeInstall")}
            </CardTitle>
            <CardDescription>{t("download.whatToExpect")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {requirements.map((text, index) => {
                const Icon = REQUEST_ICONS[index] ?? ShieldCheck;
                return (
                  <li key={text} className="flex gap-3">
                    <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{text}</span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-col items-start gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-medium">{t("download.iphoneTitle")}</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              <Trans
                i18nKey="download.iphoneBody"
                values={{ site: "tofik.store" }}
                components={{
                  site: <span className="font-medium text-foreground" />,
                  addToHome: (
                    <span className="font-medium text-foreground" />
                  ),
                }}
              />
            </p>
          </div>
          <div className="flex items-center gap-3">
            <img
              src="/download-qr.png"
              alt={t("download.qrAlt", { site: "tofik.store" })}
              className="size-28 rounded-xl border bg-white p-1.5"
            />
            <p className="max-w-24 text-xs text-muted-foreground">
              {t("download.scan")}
            </p>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {native && updateAvailable
          ? t("download.footerUpdate", { version })
          : native
            ? t("download.footerNative", { site: "tofik.store" })
            : t("download.footerWeb")}
      </p>
    </div>
  );
}
