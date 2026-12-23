import { LoadingFrame, Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingFrame label="Loading the cards">
      <div className="max-w-5xl space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-32" />
        <div className="grid gap-6 lg:grid-cols-[22rem_1fr]"><Skeleton className="h-96" /><Skeleton className="h-96" /></div>
      </div>
    </LoadingFrame>
  );
}
