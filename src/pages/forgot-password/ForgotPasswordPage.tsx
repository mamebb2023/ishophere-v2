import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Mail, Phone } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { useSeo } from "@/hooks/useSeo";
import { isValidPhone } from "@/lib/phone";

type Method = "phone" | "email";

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [method, setMethod] = useState<Method>("phone");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [resetPending, setResetPending] = useState(false);

  useSeo({
    title: t("forgotPassword.seoTitle"),
    description: t("forgotPassword.seoDescription"),
    path: "/forgot-password",
    noIndex: true,
  });

  function switchMethod(nextMethod: Method) {
    setMethod(nextMethod);
    setPhoneError("");
    setResetPending(false);
  }

  function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValidPhone(phone)) {
      setPhoneError(t("forgotPassword.phoneInvalid"));
      setResetPending(false);
      return;
    }

    setPhoneError("");
    // The WhatsApp reset flow is wired up with the verification backend.
    setResetPending(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 py-4 sm:py-10">
      <div className="text-center">
        <img
          src="/logo.png"
          alt=""
          className="mx-auto mb-3 h-12 w-12 rounded-sm object-cover shadow-sm"
        />
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("forgotPassword.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("forgotPassword.subtitle")}
        </p>
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            <button
              type="button"
              aria-pressed={method === "phone"}
              onClick={() => switchMethod("phone")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
                method === "phone"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              {t("forgotPassword.phoneTab")}
            </button>
            <button
              type="button"
              aria-pressed={method === "email"}
              onClick={() => switchMethod("email")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
                method === "email"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              {t("forgotPassword.emailTab")}
            </button>
          </div>

          {method === "phone" ? (
            <form
              onSubmit={handlePhoneSubmit}
              className="flex flex-col gap-4"
              noValidate
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reset-phone">
                  {t("forgotPassword.phoneLabel")}
                </Label>
                <PhoneInput
                  id="reset-phone"
                  value={phone}
                  onChange={(value) => {
                    setPhone(value);
                    if (phoneError) setPhoneError("");
                  }}
                  invalid={Boolean(phoneError)}
                  aria-describedby={
                    phoneError ? "reset-phone-error" : "reset-phone-hint"
                  }
                />
                {phoneError ? (
                  <p
                    id="reset-phone-error"
                    className="text-sm text-destructive"
                  >
                    {phoneError}
                  </p>
                ) : (
                  <p
                    id="reset-phone-hint"
                    className="text-xs text-muted-foreground"
                  >
                    {t("forgotPassword.phoneHint")}
                  </p>
                )}
              </div>

              <Button type="submit" size="lg">
                {t("forgotPassword.sendCode")}
                <ArrowRight className="rtl:-scale-x-100" />
              </Button>

              {resetPending ? (
                <Alert
                  variant="info"
                  title={t("forgotPassword.phonePendingTitle")}
                >
                  {t("forgotPassword.phonePendingBody")}
                </Alert>
              ) : null}
            </form>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reset-email">
                  {t("forgotPassword.emailLabel")}
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder={t("forgotPassword.emailPlaceholder")}
                    className="ps-9"
                    disabled
                  />
                </div>
              </div>

              <Alert
                variant="info"
                title={t("forgotPassword.emailNoticeTitle")}
              >
                {t("forgotPassword.emailNoticeBody")}
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-center text-sm text-muted-foreground">
        <Link
          to="/auth"
          className="inline-flex items-center justify-center gap-1.5 font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
          {t("forgotPassword.backToLogin")}
        </Link>
      </div>
    </div>
  );
}
