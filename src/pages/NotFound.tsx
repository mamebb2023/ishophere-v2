import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { useSeo } from "@/hooks/useSeo";

export function NotFound() {
  const { t } = useTranslation();

  useSeo({
    title: t("notFound.seoTitle"),
    description: t("notFound.seoDescription"),
    noIndex: true,
  });

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-10">
      <EmptyState
        icon={Compass}
        title={t("notFound.title")}
        description={t("notFound.description")}
        action={
          <Button asChild>
            <Link to="/">{t("notFound.backToShop")}</Link>
          </Button>
        }
      />
    </div>
  );
}
