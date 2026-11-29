import { PostSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="pt-safe px-margin">
      <div className="h-11" />
      <Skeleton className="h-9 w-24" />
      <Skeleton className="mb-4 mt-4 h-9 w-full rounded-[10px]" />
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <PostSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
