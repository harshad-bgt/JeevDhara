import React from 'react';

const BloodGroupBadge = ({ group, bloodGroup, size = 'md', className = '' }) => {
  const displayGroup = group || bloodGroup || '—';
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-lg',
  }[size] || 'w-11 h-11 text-sm';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg border border-[#E53935]/40 bg-[#C62828]/15 font-display font-bold tracking-tight text-[#F5F5F5] ${sizes} ${className}`}
    >
      {displayGroup}
    </span>
  );
};

export default BloodGroupBadge;
