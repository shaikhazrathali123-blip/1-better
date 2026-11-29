import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="pt-safe px-margin">
      <div className="h-11" />
      <Skeleton className="h-9 w-40" />
      <div className="mt-4 flex items-center gap-4">
        <Skeleton className="h-[72px] w-[72px] rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-40" />
        </div>
      </div>
      <Skeleton className="mx-auto mt-8 aspect-[5/7] w-[72%] rounded-[26px]" />
    </div>
  );
}
