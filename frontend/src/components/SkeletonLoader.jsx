import React from 'react';

const SkeletonLoader = ({ className = '', count = 1 }) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`animate-pulse rounded-xl bg-[#171717] border border-white/5 ${className}`}
        />
      ))}
    </div>
  );
};

export default SkeletonLoader;
