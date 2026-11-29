import { PostSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="pt-safe px-margin">
      <div className="h-11" />
      <Skeleton className="mt-3 h-9 w-28" />
      <Skeleton className="mt-6 h-[100px] w-full rounded-card" />
      <Skeleton className="mt-3 h-12 w-full rounded-card" />
      <div className="mt-8 space-y-4">
        <PostSkeleton />
      </div>
    </div>
  );
}
