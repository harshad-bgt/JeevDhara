import React from 'react';

/**
 * SkeletonLoader — Premium shimmer skeleton placeholders
 * Provides accessible, content-matched placeholders while asynchronous data loads.
 */
export const CardSkeleton = () => (
  <div className="card-panel p-5 space-y-4" style={{ border: '1px solid var(--card-border)' }}>
    <div className="flex items-center justify-between">
      <div className="space-y-2 flex-1">
        <div className="h-4 w-32 rounded-lg skeleton-shimmer" />
        <div className="h-3 w-48 rounded-lg skeleton-shimmer" />
      </div>
      <div className="w-10 h-10 rounded-full skeleton-shimmer shrink-0" />
    </div>
    <div className="space-y-2 pt-2">
      <div className="h-3 w-full rounded-lg skeleton-shimmer" />
      <div className="h-3 w-4/5 rounded-lg skeleton-shimmer" />
    </div>
    <div className="grid grid-cols-2 gap-2 pt-2">
      <div className="h-8 rounded-xl skeleton-shimmer" />
      <div className="h-8 rounded-xl skeleton-shimmer" />
    </div>
  </div>
);

export const KpiCardSkeleton = () => (
  <div className="card-panel p-5 space-y-2" style={{ border: '1px solid var(--card-border)' }}>
    <div className="h-3 w-24 rounded-lg skeleton-shimmer" />
    <div className="h-8 w-16 rounded-lg skeleton-shimmer" />
    <div className="h-2 w-32 rounded-lg skeleton-shimmer" />
  </div>
);

export const TableRowSkeleton = () => (
  <div className="flex items-center justify-between p-3.5 rounded-xl space-x-4" style={{ background: 'var(--subtle-bg)' }}>
    <div className="h-4 w-36 rounded-lg skeleton-shimmer" />
    <div className="h-4 w-12 rounded-lg skeleton-shimmer" />
    <div className="h-4 w-20 rounded-lg skeleton-shimmer" />
    <div className="h-4 w-16 rounded-lg skeleton-shimmer" />
  </div>
);

export const DashboardHeaderSkeleton = () => (
  <div className="space-y-2 pb-4" style={{ borderBottom: '1px solid var(--card-border)' }}>
    <div className="h-7 w-56 rounded-xl skeleton-shimmer" />
    <div className="h-4 w-96 max-w-full rounded-lg skeleton-shimmer" />
  </div>
);

export default CardSkeleton;
