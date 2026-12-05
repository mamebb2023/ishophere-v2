import { useTranslation } from "react-i18next";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { PanelHeader } from "./PanelHeader";

interface SignOutTabProps {
  signingOut: boolean;
  handleSignOut: () => void;
}

export function SignOutTab({ signingOut, handleSignOut }: SignOutTabProps) {
  const { t } = useTranslation();

  return (
    <Card className="border-destructive/40 bg-destructive/5">
      <PanelHeader
        icon={LogOut}
        title={t("account.signOut.title")}
        description={t("account.signOut.description")}
        tone="danger"
      />
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          {t("account.signOut.text")}
        </p>
        <Button
          variant="destructive"
          className="ms-auto"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
        >
          {signingOut ? <Spinner /> : <LogOut className="h-4 w-4" />}
          {t("account.signOut.button")}
        </Button>
      </CardContent>
    </Card>
  );
}
