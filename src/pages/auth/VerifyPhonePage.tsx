import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useSeo } from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { isValidPhone } from "@/lib/phone";
import {
  sendPhoneVerificationCode,
  verifyPhoneCode,
} from "@/lib/whatsapp-otp";

export function VerifyPhonePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const phone = (searchParams.get("phone") ?? "").trim();
  const phoneIsValid = isValidPhone(phone);

  const rawNext = searchParams.get("next");
  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/";

  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const sendStartedRef = useRef(false);

  useSeo({
    title: t("verifyPhone.seoTitle"),
    description: t("verifyPhone.seoDescription"),
    path: "/verify-phone",
    noIndex: true,
  });

  const sendCode = useCallback(async () => {
    if (!phoneIsValid) return;

    setSending(true);
    setSendError("");
    try {
      const result = await sendPhoneVerificationCode(phone);
      if (result.alreadyVerified) {
        setAlreadyVerified(true);
        return;
      }
      setSent(true);
      setCooldown(60);
    } catch (error) {
      setSendError(
        getErrorMessage(error, t("verifyPhone.sendErrorFallback")),
      );
    } finally {
      setSending(false);
    }
  }, [phoneIsValid, phone, t]);

  useEffect(() => {
    if (!phoneIsValid || sendStartedRef.current) return;
    sendStartedRef.current = true;
    void sendCode();
  }, [phoneIsValid, sendCode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function handleCodeChange(value: string) {
    setCode(value.replace(/\D/g, "").slice(0, 6));
    if (codeError) setCodeError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (code.length !== 6) {
      setCodeError(t("verifyPhone.codeInvalid"));
      return;
    }

    setVerifying(true);
    setCodeError("");
    try {
      await verifyPhoneCode(phone, code);
      toast.success(t("verifyPhone.verified"));
      navigate(next, { replace: true });
    } catch (error) {
      setCodeError(getErrorMessage(error, t("common.error")));
    } finally {
      setVerifying(false);
    }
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
          {t("verifyPhone.title")}
        </h1>
        {phoneIsValid ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {t("verifyPhone.subtitle", { phone })}
          </p>
        ) : null}
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          {!phoneIsValid ? (
            <>
              <Alert
                variant="error"
                title={t("verifyPhone.missingPhoneTitle")}
              >
                {t("verifyPhone.missingPhoneBody")}
              </Alert>
              <Button asChild size="lg" className="mt-4 w-full">
                <Link to="/auth">{t("verifyPhone.backToSignup")}</Link>
              </Button>
            </>
          ) : alreadyVerified ? (
            <>
              <Alert
                variant="success"
                title={t("verifyPhone.alreadyVerifiedTitle")}
              >
                {t("verifyPhone.alreadyVerifiedBody")}
              </Alert>
              <Button asChild size="lg" className="mt-4 w-full">
                <Link to={next}>{t("verifyPhone.continueToStore")}</Link>
              </Button>
            </>
          ) : (
            <>
              {sent && !sending ? (
                <p className="mb-4 flex items-center gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  {t("verifyPhone.sent", { phone })}
                </p>
              ) : null}

              {sending ? (
                <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner />
                  {t("verifyPhone.sending")}
                </p>
              ) : null}

              {sendError ? (
                <Alert
                  variant="error"
                  title={t("verifyPhone.sendErrorTitle")}
                  className="mb-4"
                >
                  {sendError}
                </Alert>
              ) : null}

              <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-4"
                noValidate
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="otp">{t("verifyPhone.codeLabel")}</Label>
                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder={t("verifyPhone.codePlaceholder")}
                    value={code}
                    onChange={(event) => handleCodeChange(event.target.value)}
                    className="text-center text-xl font-semibold tracking-[0.4em]"
                    aria-invalid={Boolean(codeError)}
                    aria-describedby={codeError ? "otp-error" : undefined}
                  />
                  {codeError ? (
                    <p id="otp-error" className="text-sm text-destructive">
                      {codeError}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={verifying || code.length !== 6}
                >
                  {verifying ? <Spinner /> : null}
                  {verifying
                    ? t("verifyPhone.verifying")
                    : t("verifyPhone.verify")}
                  {!verifying ? (
                    <ArrowRight className="rtl:-scale-x-100" />
                  ) : null}
                </Button>
              </form>

              <div className="mt-4 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-ms-2"
                  onClick={() => void sendCode()}
                  disabled={sending || cooldown > 0}
                >
                  {cooldown > 0
                    ? t("verifyPhone.resendIn", { seconds: cooldown })
                    : t("verifyPhone.resend")}
                </Button>
                <Link
                  to={next}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground hover:underline"
                >
                  {t("verifyPhone.skip")}
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
