import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RequireAuth } from "@/components/layout/RequireAuth";
import { useAuth } from "@/hooks/useAuth";
import { useSeo } from "@/hooks/useSeo";
import { getErrorMessage } from "@/lib/format";
import { DeleteAccountForm } from "@/components/account/DeleteAccountForm";
import { useState } from "react";

export function DeleteAccountPage() {
  const { t } = useTranslation();
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");

  useSeo({
    title: t("deleteAccount.seoTitle"),
    description: t("deleteAccount.seoDescription"),
    path: "/delete-account",
    noIndex: true,
  });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!password) {
      toast.error(t("deleteAccount.enterCurrentPassword"));
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount(password);
      toast.success(t("deleteAccount.deleted"));
      navigate("/");
    } catch (error) {
      toast.error(getErrorMessage(error, t("common.error")));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <RequireAuth>
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6 py-4 sm:py-10">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="-ms-2">
            <Link to="/account">
              <ArrowLeft className="rtl:-scale-x-100" />
              {t("deleteAccount.backToAccount")}
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" aria-hidden="true" />
              {t("deleteAccount.title")}
            </CardTitle>
            <CardDescription>
              {t("deleteAccount.description")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-4">
              {t("deleteAccount.signsOut")}
            </p>
            <DeleteAccountForm
              value={password}
              onChange={(value) => setPassword(value)}
              deleting={deleting}
              onSubmit={handleSubmit}
              submitLabel={t("deleteAccount.submit")}
            />
          </CardContent>
        </Card>
      </div>
    </RequireAuth>
  );
}
