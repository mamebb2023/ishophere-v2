import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/EmptyState";
import type { LucideIcon } from "lucide-react";

interface AdminListStateProps {
  loading: boolean;
  error: string | null;
  empty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: React.ReactNode;
  icon: LucideIcon;
  skeletonCount?: number;
  skeletonHeight?: string;
}

export function AdminListState({
  loading,
  error,
  empty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  icon: Icon,
  skeletonCount = 5,
  skeletonHeight = "h-16",
}: AdminListStateProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <Skeleton key={index} className={`${skeletonHeight} w-full`} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="Could not load" className="mb-4">
        <p>{error}</p>
      </Alert>
    );
  }

  if (empty) {
    return (
      <EmptyState
        icon={Icon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return null;
}
