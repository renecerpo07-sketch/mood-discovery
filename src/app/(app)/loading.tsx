import { GridSkeleton } from "@/components/layout/primitives";

export default function Loading() {
  return (
    <div className="space-y-10">
      <div className="h-24 w-2/3 animate-pulse rounded-2xl bg-line/50" />
      <GridSkeleton />
    </div>
  );
}
