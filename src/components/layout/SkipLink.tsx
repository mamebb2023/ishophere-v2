import { useTranslation } from "react-i18next";

export function SkipLink({ targetId = "main" }: { targetId?: string }) {
  const { t } = useTranslation();

  return (
    <a
      href={`#${targetId}`}
      className="fixed inset-s-4 top-[max(1rem,env(safe-area-inset-top))] z-60 -translate-y-24 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition-transform duration-150 ease-out focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background motion-reduce:transition-none"
    >
      {t("common.skipToContent")}
    </a>
  );
}
