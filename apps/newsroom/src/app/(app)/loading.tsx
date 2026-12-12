import { LoadingFrame, Skeleton } from '@/components/ui';

/** Shown while a newsroom page is fetching: a heading and a panel of rows, which fits the desk queue and the list pages. Pages with another shape have their own loading.tsx. */
export default function Loading() {
  return (
    <LoadingFrame label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-2 rounded-xl border border-line bg-panel p-4">
        {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10" />)}
      </div>
    </LoadingFrame>
  );
}
