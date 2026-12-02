import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ReceiptText } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, getErrorMessage } from "@/lib/format";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { OrderStatus } from "@/lib/types";
import { PanelHeader } from "./PanelHeader";

interface OrderSummary {
  id: string;
  status: OrderStatus;
  total_cents: number;
  created_at: string;
}

export function OrderHistoryCard({ userId }: { userId?: string }) {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(
    isSupabaseConfigured && Boolean(userId),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !userId) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    void (async () => {
      const { data, error: fetchError } = await supabase
        .from("orders")
        .select("id, status, total_cents, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!active) return;
      if (fetchError) {
        setError(getErrorMessage(fetchError));
      } else {
        setOrders((data ?? []) as OrderSummary[]);
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <Card>
      <PanelHeader
        icon={ReceiptText}
        title="Order history"
        description="Every order you've placed with this account."
      />
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <Alert variant="error" title="Could not load orders">
            <p>{error}</p>
          </Alert>
        ) : orders.length === 0 ? (
          <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
            No orders yet. Items you order will show up here.
          </p>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/order/${order.id}`}
                  className="flex items-center justify-between gap-3 px-3 py-3 text-sm transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                  <span className="shrink-0 font-semibold">
                    <Price cents={order.total_cents} />
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
