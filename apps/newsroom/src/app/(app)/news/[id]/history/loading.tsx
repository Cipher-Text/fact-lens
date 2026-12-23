import { LoadingFrame, Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingFrame label="Loading the history">
      <div className="max-w-3xl space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-96" />
      </div>
    </LoadingFrame>
  );
}
