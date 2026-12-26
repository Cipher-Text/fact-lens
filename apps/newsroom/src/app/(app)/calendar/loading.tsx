import { LoadingFrame, Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingFrame label="Loading the publishing calendar">
      <div className="max-w-3xl space-y-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </LoadingFrame>
  );
}
