import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="pt-safe px-margin">
      <div className="h-11" />
      <Skeleton className="h-9 w-36" />
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 rounded-card" />
        ))}
      </div>
      <Skeleton className="mt-4 h-72 w-full rounded-card" />
      <Skeleton className="mt-4 h-52 w-full rounded-card" />
    </div>
  );
}
