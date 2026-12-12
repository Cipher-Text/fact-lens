import { LoadingFrame, Skeleton } from '@/components/ui';

export default function Loading() {
  return (
    <LoadingFrame label="Loading the news item">
      <div className="space-y-3">
        <div className="flex gap-2"><Skeleton className="h-6 w-20" /><Skeleton className="h-6 w-24" /></div>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Skeleton className="h-96" />
        <div className="space-y-6"><Skeleton className="h-56" /><Skeleton className="h-40" /></div>
      </div>
    </LoadingFrame>
  );
}
