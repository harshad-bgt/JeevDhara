import React from 'react';

/**
 * BloodGroupBadge — Teardrop blood group visual token
 * Displays blood group letters with subtle inner gradient, shadow, and organic drop styling.
 */
const BloodGroupBadge = ({
  bloodGroup = 'O+',
  size = 'md', // 'sm' | 'md' | 'lg'
  isRhNegative = null,
  className = ''
}) => {
  const isNegative = isRhNegative ?? (bloodGroup.includes('-'));

  const sizeClasses = {
    sm: 'w-8 h-8 text-[11px]',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base'
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${sizeClasses[size] || sizeClasses.md} ${className}`}
      title={`Blood Group ${bloodGroup}`}
    >
      {/* Teardrop background geometry */}
      <div
        className={`absolute inset-0 blood-drop shadow-sm transition-transform duration-300 hover:scale-105 ${
          isNegative
            ? 'bg-gradient-to-br from-brand-600 to-brand-850 shadow-brand-700/40'
            : 'bg-gradient-to-br from-brand-500 to-brand-600 shadow-brand-500/30'
        }`}
      />
      {/* Centered blood group text */}
      <span className="relative z-10 text-white font-black drop-shadow-sm select-none">
        {bloodGroup}
      </span>
    </div>
  );
};

export default BloodGroupBadge;
