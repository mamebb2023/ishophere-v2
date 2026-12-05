import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Price } from "@/components/ui/price";

interface OrderSummaryLine {
  id: string;
  name: string;
  quantity: number;
  priceCents: number;
}

interface OrderSummaryRow {
  label: string;
  value: React.ReactNode;
}

interface OrderSummaryProps {
  lines: OrderSummaryLine[];
  subtotalCents: number;
  /** Amount shown in the total row; defaults to the subtotal. */
  totalCents?: number;
  extraRows?: OrderSummaryRow[];
  cta?: React.ReactNode;
  className?: string;
}

export function OrderSummary({
  lines,
  subtotalCents,
  totalCents,
  extraRows,
  cta,
  className,
}: OrderSummaryProps) {
  const { t } = useTranslation();

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{t("summary.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {lines.length > 0 && (
          <div className="flex flex-col divide-y">
            {lines.map((line) => (
              <div
                key={line.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium">{line.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("summary.qty", { count: line.quantity })} ·{" "}
                    <Price cents={line.priceCents} />
                  </p>
                </div>
                <span className="shrink-0 font-semibold">
                  <Price cents={line.priceCents * line.quantity} />
                </span>
              </div>
            ))}
          </div>
        )}
        {extraRows?.length ? (
          <div className="space-y-2 text-sm">
            {extraRows.map((row, index) => (
              <div key={index} className="flex justify-between">
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-semibold">{row.value}</span>
              </div>
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between border-t pt-3 text-base font-bold">
          <span>{t("summary.total")}</span>
          <Price cents={totalCents ?? subtotalCents} />
        </div>
        {cta}
      </CardContent>
    </Card>
  );
}
