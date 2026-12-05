import { Trash2, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PanelHeader } from "./PanelHeader";
import { DeleteAccountForm } from "@/components/account/DeleteAccountForm";

interface DangerZoneProps {
  deleteOpen: boolean;
  setDeleteOpen: (open: boolean) => void;
  deletePassword: string;
  setDeletePassword: (value: string) => void;
  deletingAccount: boolean;
  handleDeleteAccount: () => void;
}

export function DangerZone({
  deleteOpen,
  setDeleteOpen,
  deletePassword,
  setDeletePassword,
  deletingAccount,
  handleDeleteAccount,
}: DangerZoneProps) {
  const { t } = useTranslation();

  return (
    <Card className="border-destructive/40 bg-destructive/5">
      <PanelHeader
        icon={TriangleAlert}
        title={t("account.danger.title")}
        description={t("account.danger.description")}
        tone="danger"
      />
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          {t("account.danger.text")}
        </p>
        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogTrigger asChild>
            <Button
              variant="destructive"
              className="ms-auto"
              disabled={deletingAccount}
            >
              {deletingAccount ? <Spinner /> : <Trash2 />}
              {t("account.danger.deleteAccount")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("account.danger.dialogTitle")}</DialogTitle>
              <DialogDescription>
                {t("account.danger.dialogDescription")}
              </DialogDescription>
            </DialogHeader>
            <DeleteAccountForm
              value={deletePassword}
              onChange={setDeletePassword}
              deleting={deletingAccount}
              onSubmit={(event) => {
                event.preventDefault();
                void handleDeleteAccount();
              }}
              submitLabel={t("account.danger.submit")}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteOpen(false)}
                disabled={deletingAccount}
              >
                {t("common.cancel")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
