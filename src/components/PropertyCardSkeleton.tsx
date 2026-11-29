import React from 'react';

export const PropertyCardSkeleton: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="bg-white dark:bg-[#111215] rounded-2xl border border-stone-200/80 dark:border-stone-800 overflow-hidden flex flex-col h-full animate-pulse"
    >
      {/* Aspect 4/3 Image Skeleton */}
      <div className="relative aspect-[4/3] bg-stone-200 dark:bg-stone-800/80">
        <div className="absolute top-3 left-3 flex gap-1.5">
          <div className="h-6 w-20 rounded-full bg-stone-300/80 dark:bg-stone-700" />
          <div className="h-6 w-16 rounded-full bg-stone-300/60 dark:bg-stone-700/70" />
        </div>
        <div className="absolute bottom-4 left-4 h-6 w-32 rounded-lg bg-stone-300/80 dark:bg-stone-700" />
      </div>

      {/* Card Body Skeleton */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          <div className="h-3.5 w-2/5 rounded bg-stone-200 dark:bg-stone-800" />
          <div className="h-5 w-11/12 rounded bg-stone-200 dark:bg-stone-800" />
          <div className="h-5 w-3/4 rounded bg-stone-200 dark:bg-stone-800" />
        </div>

        <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-stone-800">
          <div className="flex items-center justify-between">
            <div className="flex gap-3">
              <div className="h-4 w-10 rounded bg-stone-200 dark:bg-stone-800" />
              <div className="h-4 w-10 rounded bg-stone-200 dark:bg-stone-800" />
              <div className="h-4 w-14 rounded bg-stone-200 dark:bg-stone-800" />
            </div>
            <div className="h-5 w-16 rounded bg-stone-200 dark:bg-stone-800" />
          </div>
          <div className="h-9 w-full rounded-xl bg-stone-200 dark:bg-stone-800" />
        </div>
      </div>
    </div>
  );
};

export const PropertyGridSkeleton: React.FC<{
  count?: number;
  columns?: 3 | 4;
}> = ({ count = 4, columns = 4 }) => {
  const gridClass =
    columns === 3
      ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6';

  return (
    <div className={gridClass} aria-label="Loading properties">
      {Array.from({ length: count }).map((_, index) => (
        <PropertyCardSkeleton key={`prop-skeleton-${index}`} />
      ))}
    </div>
  );
};

export const PropertyDetailSkeleton: React.FC = () => {
  return (
    <div
      aria-label="Loading property details"
      className="min-h-screen bg-white dark:bg-[#0B0B0C] pb-24 animate-pulse"
    >
      <div className="border-b border-stone-200 dark:border-stone-800 h-16 bg-white dark:bg-[#111215]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
        <div className="aspect-[16/9] max-h-[460px] w-full rounded-2xl bg-stone-200 dark:bg-stone-800" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 p-8 space-y-4 bg-white dark:bg-[#111215]">
              <div className="flex gap-2">
                <div className="h-6 w-20 rounded-full bg-stone-200 dark:bg-stone-800" />
                <div className="h-6 w-24 rounded-full bg-stone-200 dark:bg-stone-800" />
                <div className="h-6 w-28 rounded-full bg-stone-200 dark:bg-stone-800" />
              </div>
              <div className="h-8 w-3/4 rounded-lg bg-stone-200 dark:bg-stone-800" />
              <div className="h-4 w-1/2 rounded bg-stone-200 dark:bg-stone-800" />
              <div className="h-10 w-56 rounded-lg bg-stone-200 dark:bg-stone-800 pt-4" />
            </div>
            <div className="h-48 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#111215]" />
          </div>
          <div className="lg:col-span-1">
            <div className="h-80 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#111215]" />
          </div>
        </div>
      </div>
    </div>
  );
};
