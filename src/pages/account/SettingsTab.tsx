import { Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppLockSettings } from "@/components/account/AppLockSettings";
import { NotificationsCard } from "./NotificationsCard";
import { PasswordCard } from "./PasswordCard";
import { DangerZone } from "./DangerZone";

interface SettingsTabProps {
  currentPassword: string;
  setCurrentPassword: (value: string) => void;
  newPassword: string;
  setNewPassword: (value: string) => void;
  confirmNewPassword: string;
  setConfirmNewPassword: (value: string) => void;
  changingPassword: boolean;
  handleSavePassword: () => void;
  cancelPasswordEdit: () => void;
  deleteOpen: boolean;
  setDeleteOpen: (open: boolean) => void;
  deletePassword: string;
  setDeletePassword: (value: string) => void;
  deletingAccount: boolean;
  handleDeleteAccount: () => void;
  deleteUnlockCount: number;
  setDeleteUnlockCount: (count: number) => void;
  deleteUnlocked: boolean;
  setDeleteUnlocked: (unlocked: boolean) => void;
}

const UNLOCK_CLICKS = 5;
const EXIT_MS = 300;

export function SettingsTab({
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmNewPassword,
  setConfirmNewPassword,
  changingPassword,
  handleSavePassword,
  cancelPasswordEdit,
  deleteOpen,
  setDeleteOpen,
  deletePassword,
  setDeletePassword,
  deletingAccount,
  handleDeleteAccount,
  deleteUnlockCount,
  setDeleteUnlockCount,
  deleteUnlocked,
  setDeleteUnlocked,
}: SettingsTabProps) {
  const { t } = useTranslation();
  const [exiting, setExiting] = useState(false);
  const remaining = Math.max(0, UNLOCK_CLICKS - deleteUnlockCount);
  const showOverlay = !deleteUnlocked || exiting;

  // Start the fade-out once the overlay is unlocked.
  useEffect(() => {
    if (deleteUnlocked && !exiting) {
      setExiting(true);
    }
  }, [deleteUnlocked, exiting]);

  // After the exit animation finishes, stop rendering the overlay. The parent
  // keeps `deleteUnlocked` true so it does not come back during this session.
  useEffect(() => {
    if (!exiting) return;
    const timer = setTimeout(() => setExiting(false), EXIT_MS);
    return () => clearTimeout(timer);
  }, [exiting]);

  function handleUnlockClick() {
    if (deleteUnlocked || exiting) return;
    const next = deleteUnlockCount + 1;
    setDeleteUnlockCount(next);
    if (next >= UNLOCK_CLICKS) {
      setDeleteUnlocked(true);
    }
  }

  return (
    <>
      <NotificationsCard />
      <PasswordCard
        currentPassword={currentPassword}
        setCurrentPassword={setCurrentPassword}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        confirmNewPassword={confirmNewPassword}
        setConfirmNewPassword={setConfirmNewPassword}
        changingPassword={changingPassword}
        handleSavePassword={handleSavePassword}
        cancelPasswordEdit={cancelPasswordEdit}
      />
      <AppLockSettings />

      <div className="relative">
        {/* Blur the underlying content while the unlock layer is present. */}
        {!deleteUnlocked && !exiting && (
          <div
            className="absolute inset-0 backdrop-blur-md bg-white/40 transition-all duration-300 z-10"
            aria-hidden="true"
          />
        )}

        {/* Click-to-unlock layer over the delete container. */}
        {showOverlay && (
          <div
            className={`
              group absolute inset-0 bg-red-500/10 rounded-2xl
              flex flex-col items-center justify-center
              cursor-pointer select-none
              transition-opacity duration-300 ease-out
              ${exiting ? "opacity-0" : "opacity-100"}
              ${!exiting ? "pointer-events-auto" : "pointer-events-none"}
              z-20
            `}
            onClick={handleUnlockClick}
            role="button"
            tabIndex={0}
            aria-label={t("account.danger.unlockLabel", { count: remaining })}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleUnlockClick();
              }
            }}
          >
            <Lock className="h-8 w-8 text-red-600 mb-2 group-active:scale-95 transition-transform duration-100" />
            <span
              className="text-sm font-semibold"
              style={{
                color: "#dc2626",
                letterSpacing: "0.025em",
                textTransform: "uppercase",
                fontSize: "0.875rem",
              }}
            >
              {remaining === 1
                ? t("account.danger.unlockTextOne")
                : t("account.danger.unlockTextOther", { count: remaining })}
            </span>
          </div>
        )}

        <DangerZone
          deleteOpen={deleteOpen}
          setDeleteOpen={setDeleteOpen}
          deletePassword={deletePassword}
          setDeletePassword={setDeletePassword}
          deletingAccount={deletingAccount}
          handleDeleteAccount={handleDeleteAccount}
        />
      </div>
    </>
  );
}
