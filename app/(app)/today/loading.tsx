import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="pt-safe px-margin">
      <div className="h-11" />
      <Skeleton className="mb-2 h-3 w-40" />
      <Skeleton className="h-9 w-32" />
      <div className="mt-6 flex flex-col items-center">
        <Skeleton className="h-[264px] w-[264px] rounded-full" />
        <Skeleton className="mt-4 h-16 w-24" />
      </div>
      <div className="mt-10 space-y-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[84px] w-full rounded-card" />
        ))}
      </div>
    </div>
  );
}
