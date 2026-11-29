import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="pt-safe px-margin">
      <div className="h-11" />
      <Skeleton className="h-9 w-20" />
      <Skeleton className="mt-4 h-24 w-full rounded-card" />
      <Skeleton className="mt-8 h-28 w-full rounded-[14px]" />
      <Skeleton className="mt-8 h-48 w-full rounded-[14px]" />
    </div>
  );
}
