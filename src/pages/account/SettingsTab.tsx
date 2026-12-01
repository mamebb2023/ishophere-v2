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
  const remaining = Math.max(0, UNLOCK_CLICKS - deleteUnlockCount);

  function handleUnlockClick() {
    if (deleteUnlocked) return;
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
        {!deleteUnlocked && (
          <div
            className="absolute inset-0 bg-red-500/10 rounded-2xl flex flex-col items-center justify-center"
            onClick={handleUnlockClick}
            role="button"
            tabIndex={0}
            aria-label={`Unlock account deletion: ${remaining} clicks remaining`}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleUnlockClick();
              }
            }}
          >
            <span className="text-sm font-medium text-red-600">
              Click {remaining} more time{remaining === 1 ? "" : "s"} to unlock
              account deletion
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
