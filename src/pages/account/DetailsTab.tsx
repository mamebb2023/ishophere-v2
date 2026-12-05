import { UserRound, Pencil, Phone, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { PanelHeader } from "./PanelHeader";
import { formatPhoneNumber, isValidPhone } from "@/lib/phone";

interface DetailsTabProps {
  profileLoading: boolean;
  accountName: string | undefined;
  accountPhone: string | undefined;
  accountEmail: string | undefined;
  editingName: boolean;
  setEditingName: (value: boolean) => void;
  name: string;
  setName: (value: string) => void;
  savingName: boolean;
  handleSaveName: () => void;
  cancelNameEdit: () => void;
  editingPhone: boolean;
  setEditingPhone: (value: boolean) => void;
  phone: string;
  setPhone: (value: string) => void;
  savingPhone: boolean;
  handleSavePhone: () => void;
  cancelPhoneEdit: () => void;
  editingEmail: boolean;
  setEditingEmail: (value: boolean) => void;
  email: string;
  setEmail: (value: string) => void;
  emailPassword: string;
  setEmailPassword: (value: string) => void;
  savingEmail: boolean;
  handleSaveEmail: () => void;
  cancelEmailEdit: () => void;
}

export function DetailsTab({
  profileLoading,
  accountName,
  accountPhone,
  accountEmail,
  editingName,
  setEditingName,
  name,
  setName,
  savingName,
  handleSaveName,
  cancelNameEdit,
  editingPhone,
  setEditingPhone,
  phone,
  setPhone,
  savingPhone,
  handleSavePhone,
  cancelPhoneEdit,
  editingEmail,
  setEditingEmail,
  email,
  setEmail,
  emailPassword,
  setEmailPassword,
  savingEmail,
  handleSaveEmail,
  cancelEmailEdit,
}: DetailsTabProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <PanelHeader
        icon={UserRound}
        title={t("account.contact.title")}
        description={t("account.contact.description")}
      />
      <CardContent className="flex flex-col">
        {profileLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="border-b pb-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <UserRound
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {t("account.contact.name")}
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {accountName || t("account.notAdded")}
                    </p>
                  </div>
                </div>
                {!editingName ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingName(true)}
                  >
                    <Pencil />
                    {accountName ? t("common.edit") : t("common.add")}
                  </Button>
                ) : null}
              </div>

              {editingName ? (
                <form
                  className="mt-3 flex flex-col gap-2 sm:max-w-sm"
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleSaveName();
                  }}
                >
                  <Label htmlFor="account-name">{t("account.contact.name")}</Label>
                  <div className="flex gap-2">
                    <Input
                      id="account-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder={t("account.contact.namePlaceholder")}
                      autoComplete="name"
                    />
                    <Button type="submit" disabled={savingName}>
                      {savingName ? <Spinner /> : null}
                      {t("common.save")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelNameEdit}
                      disabled={savingName}
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>

            <div className="border-b py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <Phone
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {t("account.contact.phone")}
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {accountPhone
                        ? formatPhoneNumber(accountPhone)
                        : t("account.notAdded")}
                    </p>
                  </div>
                </div>
                {!editingPhone ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingPhone(true)}
                  >
                    <Pencil />
                    {accountPhone ? t("common.edit") : t("common.add")}
                  </Button>
                ) : null}
              </div>

              {editingPhone ? (
                <form
                  className="mt-3 flex flex-col gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleSavePhone();
                  }}
                >
                  <Label htmlFor="account-phone">
                    {t("account.contact.phoneNumber")}
                  </Label>
                  <PhoneInput
                    id="account-phone"
                    value={phone}
                    onChange={setPhone}
                    invalid={phone.length > 0 && !isValidPhone(phone)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("account.contact.phoneHint")}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      disabled={savingPhone || !isValidPhone(phone)}
                    >
                      {savingPhone ? <Spinner /> : null}
                      {t("account.contact.savePhone")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelPhoneEdit}
                      disabled={savingPhone}
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>

            <div className="pt-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <Mail
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {t("account.contact.email")}
                    </p>
                    <p className="truncate text-sm font-semibold">
                      {accountEmail || t("account.notAdded")}
                    </p>
                  </div>
                </div>
                {!editingEmail ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingEmail(true)}
                  >
                    <Pencil />
                    {accountEmail ? t("common.change") : t("common.add")}
                  </Button>
                ) : null}
              </div>

              {editingEmail ? (
                <form
                  className="mt-3 flex flex-col gap-3 sm:max-w-sm"
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleSaveEmail();
                  }}
                >
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="account-email">
                      {t("account.contact.email")}
                    </Label>
                    <Input
                      id="account-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="account-email-password">
                      {t("account.contact.currentPassword")}
                    </Label>
                    <Input
                      id="account-email-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder={t("account.contact.currentPasswordPlaceholder")}
                      value={emailPassword}
                      onChange={(event) => setEmailPassword(event.target.value)}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {accountEmail
                      ? t("account.contact.emailHintChange")
                      : t("account.contact.emailHintAdd")}
                  </p>
                  <div className="flex gap-2">
                    <Button type="submit" disabled={savingEmail}>
                      {savingEmail ? <Spinner /> : null}
                      {t("account.contact.saveEmail")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelEmailEdit}
                      disabled={savingEmail}
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                </form>
              ) : !accountEmail ? (
                <p className="mt-1 ps-7 text-xs text-muted-foreground">
                  {t("account.contact.emailOptional")}
                </p>
              ) : null}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
