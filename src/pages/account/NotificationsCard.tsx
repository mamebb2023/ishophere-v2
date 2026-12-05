import { useTranslation } from "react-i18next";
import { BellRing } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { NotificationPreferences } from "@/components/NotificationPreferences";
import { PanelHeader } from "./PanelHeader";

export function NotificationsCard() {
  const { t } = useTranslation();

  return (
    <Card>
      <PanelHeader
        icon={BellRing}
        title={t("account.notifications.title")}
        description={t("account.notifications.description")}
      />
      <CardContent>
        <NotificationPreferences />
      </CardContent>
    </Card>
  );
}
