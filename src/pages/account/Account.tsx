import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { LogOut, Settings, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AccountHeader } from "./AccountHeader";
import { ProfileSidebar } from "./ProfileSidebar";
import { DetailsTab } from "./DetailsTab";
import { OrderHistoryCard } from "./OrderHistoryCard";
import { SettingsTab } from "./SettingsTab";
import { SignOutTab } from "./SignOutTab";
import { useAuth } from "@/hooks/useAuth";
import { useSeo } from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { isValidPhone } from "@/lib/phone";
import {
  getUserDisplayName,
  getUserEmail,
  getUserIdentifier,
  getUserName,
  getUserPhone,
} from "@/lib/user";
import type { AccountTab } from "@/components/account/AccountTabs";

type AccountTabId = "details" | "settings" | "sign-out";

const ACCOUNT_TAB_ICONS: Record<AccountTabId, typeof UserRound> = {
  details: UserRound,
  settings: Settings,
  "sign-out": LogOut,
};

export function Account() {
  const { t } = useTranslation();
  const {
    user,
    profile,
    profileLoading,
    isAdmin,
    signOut,
    updateProfile,
    addEmail,
    changePassword,
    deleteAccount,
  } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AccountTabId>("details");
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteUnlockCount, setDeleteUnlockCount] = useState(0);
  const [deleteUnlocked, setDeleteUnlocked] = useState(false);

  useSeo({
    title: t("account.seoTitle"),
    description: t("account.seoDescription"),
    path: "/account",
    noIndex: true,
  });

  const displayName = getUserDisplayName(user, profile);
  const identifier = getUserIdentifier(user, profile);
  const accountName = getUserName(user, profile);
  const accountPhone = getUserPhone(user, profile);
  const accountEmail = getUserEmail(user, profile);
  const accountTabs: readonly AccountTab<AccountTabId>[] = (
    ["details", "settings", "sign-out"] as const
  ).map((id) => {
    const labelKey =
      id === "sign-out" ? "account.tabs.signOut" : `account.tabs.${id}`;
    const descriptionKey =
      id === "sign-out"
        ? "account.tabs.signOutDescription"
        : `account.tabs.${id}Description`;
    return {
      id,
      label: t(labelKey as "account.tabs.details" | "account.tabs.settings" | "account.tabs.signOut"),
      description: t(
        descriptionKey as
          | "account.tabs.detailsDescription"
          | "account.tabs.settingsDescription"
          | "account.tabs.signOutDescription",
      ),
      icon: ACCOUNT_TAB_ICONS[id],
    };
  });

  useEffect(() => {
    setName(accountName);
  }, [accountName]);

  useEffect(() => {
    setPhone(accountPhone);
  }, [accountPhone]);

  async function handleSignOut() {
    try {
      setSigningOut(true);
      await signOut();
      toast.success(t("account.toasts.signedOut"));
      navigate("/");
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setSigningOut(false);
    }
  }

  async function handleDeleteAccount() {
    if (!deletePassword) {
      toast.error(t("account.toasts.enterCurrentPassword"));
      return;
    }
    setDeletingAccount(true);
    try {
      await deleteAccount(deletePassword);
      toast.success(t("account.toasts.accountDeleted"));
      navigate("/");
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setDeletingAccount(false);
      setDeletePassword("");
      setDeleteOpen(false);
    }
  }

  async function handleSaveName() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error(t("account.toasts.nameMin"));
      return;
    }
    if (trimmed.length > 120) {
      toast.error(t("account.toasts.nameMax"));
      return;
    }
    setSavingName(true);
    try {
      await updateProfile({ name: trimmed });
      setEditingName(false);
      toast.success(t("account.toasts.nameUpdated"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setSavingName(false);
    }
  }

  async function handleSavePhone() {
    if (!isValidPhone(phone)) {
      toast.error(t("account.toasts.validPhone"));
      return;
    }
    setSavingPhone(true);
    try {
      await updateProfile({ phone });
      setEditingPhone(false);
      toast.success(t("account.toasts.phoneSaved"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setSavingPhone(false);
    }
  }

  async function handleSaveEmail() {
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error(t("account.toasts.validEmail"));
      return;
    }
    if (emailPassword.length < 6) {
      toast.error(t("account.toasts.enterCurrentPassword"));
      return;
    }
    setSavingEmail(true);
    try {
      await addEmail(trimmed, emailPassword);
      setEditingEmail(false);
      setEmail("");
      setEmailPassword("");
      toast.success(t("account.toasts.emailSaved"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setSavingEmail(false);
    }
  }

  async function handleSavePassword() {
    if (currentPassword.length < 6) {
      toast.error(t("account.toasts.enterCurrentPassword"));
      return;
    }
    if (newPassword.length < 6) {
      toast.error(t("account.toasts.newPasswordMin"));
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error(t("account.toasts.passwordsMismatch"));
      return;
    }
    if (currentPassword === newPassword) {
      toast.error(t("account.toasts.passwordSame"));
      return;
    }
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      toast.success(t("account.toasts.passwordUpdated"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setChangingPassword(false);
    }
  }

  function cancelNameEdit() {
    setEditingName(false);
    setName(accountName);
  }

  function cancelPhoneEdit() {
    setEditingPhone(false);
    setPhone(accountPhone);
  }

  function cancelEmailEdit() {
    setEditingEmail(false);
    setEmail("");
    setEmailPassword("");
  }

  function cancelPasswordEdit() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <AccountHeader />
          <p className="text-sm text-muted-foreground">
            {t("account.subtitle")}
          </p>
        </div>
      </div>

      <div className="grid min-w-0 items-start gap-x-6 gap-y-0 lg:gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
        <ProfileSidebar
          user={user}
          isAdmin={isAdmin}
          displayName={displayName}
          identifier={identifier}
          accountTabs={accountTabs}
          activeTab={activeTab}
          setActiveTab={(id: string) => setActiveTab(id as AccountTabId)}
        />

        <div className="relative z-0 min-w-0">
          <section
            role="tabpanel"
            id="account-panel-details"
            aria-labelledby="account-tab-details"
            tabIndex={0}
            hidden={activeTab !== "details"}
            className="min-w-0 space-y-4 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:animate-in motion-safe:fade-in-0"
          >
            <DetailsTab
              profileLoading={profileLoading}
              accountName={accountName}
              accountPhone={accountPhone}
              accountEmail={accountEmail}
              editingName={editingName}
              setEditingName={setEditingName}
              name={name}
              setName={setName}
              savingName={savingName}
              handleSaveName={handleSaveName}
              editingPhone={editingPhone}
              setEditingPhone={setEditingPhone}
              phone={phone}
              setPhone={setPhone}
              savingPhone={savingPhone}
              handleSavePhone={handleSavePhone}
              editingEmail={editingEmail}
              setEditingEmail={setEditingEmail}
              email={email}
              setEmail={setEmail}
              emailPassword={emailPassword}
              setEmailPassword={setEmailPassword}
              savingEmail={savingEmail}
              handleSaveEmail={handleSaveEmail}
              cancelNameEdit={cancelNameEdit}
              cancelPhoneEdit={cancelPhoneEdit}
              cancelEmailEdit={cancelEmailEdit}
            />
            <OrderHistoryCard userId={user?.id} />
          </section>

          <section
            role="tabpanel"
            id="account-panel-settings"
            aria-labelledby="account-tab-settings"
            tabIndex={0}
            hidden={activeTab !== "settings"}
            className="min-w-0 space-y-4 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:animate-in motion-safe:fade-in-0"
          >
            <SettingsTab
              currentPassword={currentPassword}
              setCurrentPassword={setCurrentPassword}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              confirmNewPassword={confirmNewPassword}
              setConfirmNewPassword={setConfirmNewPassword}
              changingPassword={changingPassword}
              handleSavePassword={handleSavePassword}
              cancelPasswordEdit={cancelPasswordEdit}
              deleteOpen={deleteOpen}
              setDeleteOpen={setDeleteOpen}
              deletePassword={deletePassword}
              setDeletePassword={setDeletePassword}
              deletingAccount={deletingAccount}
              handleDeleteAccount={handleDeleteAccount}
              deleteUnlockCount={deleteUnlockCount}
              setDeleteUnlockCount={setDeleteUnlockCount}
              deleteUnlocked={deleteUnlocked}
              setDeleteUnlocked={setDeleteUnlocked}
            />
          </section>

          <section
            role="tabpanel"
            id="account-panel-sign-out"
            aria-labelledby="account-tab-sign-out"
            tabIndex={0}
            hidden={activeTab !== "sign-out"}
            className="min-w-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:animate-in motion-safe:fade-in-0"
          >
            <SignOutTab signingOut={signingOut} handleSignOut={handleSignOut} />
          </section>
        </div>
      </div>
    </div>
  );
}
