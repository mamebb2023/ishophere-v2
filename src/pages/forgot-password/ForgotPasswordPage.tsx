import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { Spinner } from "@/components/ui/spinner";
import { useSeo } from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { isValidPhone } from "@/lib/phone";
import {
  resetPasswordWithCode,
  sendPasswordResetCode,
} from "@/lib/whatsapp-otp";

type Method = "phone" | "email";
type PhoneStep = "request" | "verify" | "done";

// Re-enable once Meta approves the WhatsApp business account and template.
const PHONE_RESET_ENABLED = false;

function PasswordVisibilityToggle({
  visible,
  onToggle,
  label,
}: {
  visible: boolean;
  onToggle: () => void;
  label: string;
}) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute end-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={t(
        visible ? "auth.hidePassword" : "auth.showPassword",
        { label },
      )}
      aria-pressed={visible}
    >
      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );
}

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [method, setMethod] = useState<Method>("phone");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [step, setStep] = useState<PhoneStep>("request");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetting, setResetting] = useState(false);

  useSeo({
    title: t("forgotPassword.seoTitle"),
    description: t("forgotPassword.seoDescription"),
    path: "/forgot-password",
    noIndex: true,
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function clearErrors() {
    setSendError("");
    setCodeError("");
    setPasswordError("");
    setConfirmError("");
  }

  function switchMethod(nextMethod: Method) {
    setMethod(nextMethod);
    setStep("request");
    setPhoneError("");
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    setCooldown(0);
    setShowPassword(false);
    setShowConfirmPassword(false);
    clearErrors();
  }

  async function requestCode() {
    setSending(true);
    setSendError("");
    try {
      await sendPasswordResetCode(phone);
      setStep("verify");
      setCooldown(60);
    } catch (error) {
      setSendError(
        getErrorMessage(error, t("forgotPassword.sendErrorFallback")),
      );
    } finally {
      setSending(false);
    }
  }

  async function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValidPhone(phone)) {
      setPhoneError(t("forgotPassword.phoneInvalid"));
      return;
    }

    setPhoneError("");
    await requestCode();
  }

  function handleCodeChange(value: string) {
    setCode(value.replace(/\D/g, "").slice(0, 6));
    if (codeError) setCodeError("");
  }

  async function handleResetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    let valid = true;
    if (code.length !== 6) {
      setCodeError(t("forgotPassword.codeInvalid"));
      valid = false;
    }
    if (newPassword.length < 6) {
      setPasswordError(t("validation.passwordMin"));
      valid = false;
    }
    if (confirmPassword !== newPassword) {
      setConfirmError(t("validation.passwordsMismatch"));
      valid = false;
    }
    if (!valid) return;

    setResetting(true);
    setSendError("");
    try {
      await resetPasswordWithCode(phone, code, newPassword);
      setStep("done");
    } catch (error) {
      setSendError(getErrorMessage(error, t("common.error")));
    } finally {
      setResetting(false);
    }
  }

  function changePhone() {
    setStep("request");
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    setCooldown(0);
    setShowPassword(false);
    setShowConfirmPassword(false);
    clearErrors();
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

          {method === "phone" && !PHONE_RESET_ENABLED ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reset-phone">
                  {t("forgotPassword.phoneLabel")}
                </Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="reset-phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder={t("forgotPassword.phonePlaceholder")}
                    className="ps-9"
                    disabled
                  />
                </div>
              </div>

              <Alert
                variant="info"
                title={t("forgotPassword.phoneNoticeTitle")}
              >
                {t("forgotPassword.phoneNoticeBody")}
              </Alert>
            </div>
          ) : method === "phone" ? (
            step === "request" ? (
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
                      if (sendError) setSendError("");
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

                {sendError ? (
                  <Alert variant="error" title={t("common.error")}>
                    {sendError}
                  </Alert>
                ) : null}

                <Button type="submit" size="lg" disabled={sending}>
                  {sending ? <Spinner /> : null}
                  {t("forgotPassword.sendCode")}
                  {!sending ? (
                    <ArrowRight className="rtl:-scale-x-100" />
                  ) : null}
                </Button>
              </form>
            ) : step === "verify" ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-3 py-2">
                  <span className="min-w-0 text-sm">
                    <span className="text-muted-foreground">
                      {t("forgotPassword.codeSentTo")}
                    </span>{" "}
                    <span className="font-medium" dir="ltr">
                      {phone}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={changePhone}
                    className="shrink-0 text-sm font-medium text-primary hover:underline"
                  >
                    {t("forgotPassword.changePhone")}
                  </button>
                </div>

                <p className="text-xs text-muted-foreground">
                  {t("forgotPassword.codeHint")}
                </p>

                {sendError ? (
                  <Alert variant="error" title={t("common.error")}>
                    {sendError}
                  </Alert>
                ) : null}

                <form
                  onSubmit={handleResetSubmit}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reset-code">
                      {t("forgotPassword.codeLabel")}
                    </Label>
                    <Input
                      id="reset-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]*"
                      maxLength={6}
                      placeholder={t("forgotPassword.codePlaceholder")}
                      value={code}
                      onChange={(event) =>
                        handleCodeChange(event.target.value)
                      }
                      className="text-center text-xl font-semibold tracking-[0.4em]"
                      aria-invalid={Boolean(codeError)}
                      aria-describedby={
                        codeError ? "reset-code-error" : undefined
                      }
                    />
                    {codeError ? (
                      <p
                        id="reset-code-error"
                        className="text-sm text-destructive"
                      >
                        {codeError}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reset-password">
                      {t("forgotPassword.newPassword")}
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reset-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder={t(
                          "forgotPassword.newPasswordPlaceholder",
                        )}
                        className="ps-9 pe-11"
                        value={newPassword}
                        onChange={(event) => {
                          setNewPassword(event.target.value);
                          if (passwordError) setPasswordError("");
                        }}
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={
                          passwordError ? "reset-password-error" : undefined
                        }
                      />
                      <PasswordVisibilityToggle
                        visible={showPassword}
                        onToggle={() => setShowPassword((value) => !value)}
                        label={t("auth.passwordLabel")}
                      />
                    </div>
                    {passwordError ? (
                      <p
                        id="reset-password-error"
                        className="text-sm text-destructive"
                      >
                        {passwordError}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="reset-confirm-password">
                      {t("forgotPassword.confirmNewPassword")}
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reset-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder={t(
                          "forgotPassword.confirmNewPasswordPlaceholder",
                        )}
                        className="ps-9 pe-11"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          if (confirmError) setConfirmError("");
                        }}
                        aria-invalid={Boolean(confirmError)}
                        aria-describedby={
                          confirmError
                            ? "reset-confirm-password-error"
                            : undefined
                        }
                      />
                      <PasswordVisibilityToggle
                        visible={showConfirmPassword}
                        onToggle={() =>
                          setShowConfirmPassword((value) => !value)
                        }
                        label={t("auth.confirmPasswordLabel")}
                      />
                    </div>
                    {confirmError ? (
                      <p
                        id="reset-confirm-password-error"
                        className="text-sm text-destructive"
                      >
                        {confirmError}
                      </p>
                    ) : null}
                  </div>

                  <Button type="submit" size="lg" disabled={resetting}>
                    {resetting ? <Spinner /> : null}
                    {resetting
                      ? t("forgotPassword.resetting")
                      : t("forgotPassword.resetPassword")}
                    {!resetting ? (
                      <ArrowRight className="rtl:-scale-x-100" />
                    ) : null}
                  </Button>
                </form>

                <div className="flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ms-2"
                    onClick={() => void requestCode()}
                    disabled={sending || cooldown > 0}
                  >
                    {cooldown > 0
                      ? t("forgotPassword.resendIn", {
                          seconds: cooldown,
                        })
                      : t("forgotPassword.resend")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <Alert
                  variant="success"
                  title={t("forgotPassword.resetDoneTitle")}
                >
                  {t("forgotPassword.resetDoneBody")}
                </Alert>
                <Button asChild size="lg">
                  <Link to="/auth">{t("forgotPassword.backToLogin")}</Link>
                </Button>
              </div>
            )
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
