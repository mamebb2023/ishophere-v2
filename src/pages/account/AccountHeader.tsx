import { useTranslation } from "react-i18next";
import { UserRound } from "lucide-react";

export function AccountHeader() {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-2 py-1">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <UserRound className="h-5 w-5" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {t("account.title")}
      </h1>
    </div>
  );
}
