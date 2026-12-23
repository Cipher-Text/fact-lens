import { LoadingFrame, Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingFrame label="Loading the performance">
      <div className="max-w-4xl space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-20" />
        <Skeleton className="h-64" />
      </div>
    </LoadingFrame>
  );
}
