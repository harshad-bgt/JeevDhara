import React, { useState, useEffect } from 'react';

/**
 * JeevDharaLoader — Signature Blood-Drop Loading Experience
 * 
 * Elegant SVG blood drop with liquid fill, animated wave surface, 
 * heartbeat pulse transition, and reassuring healthcare messaging.
 */
const DEFAULT_MESSAGES = [
  'Connecting you to life-saving support...',
  'Preparing something meaningful...',
  'Synchronizing real-time emergency network...',
  'Loading JeevDhara...'
];

const JeevDharaLoader = ({
  progress = null, // null for indeterminate wave, 0-100 for determinate fill
  message = null,
  size = 'md', // 'sm' | 'md' | 'lg'
  fullScreen = false,
  className = ''
}) => {
  const [activeMessageIndex, setActiveMessageIndex] = useState(0);

  // Cycle reassuring healthcare messages every 2.4s if message is not hardcoded
  useEffect(() => {
    if (message) return;
    const interval = setInterval(() => {
      setActiveMessageIndex((prev) => (prev + 1) % DEFAULT_MESSAGES.length);
    }, 2400);
    return () => clearInterval(interval);
  }, [message]);

  const displayMessage = message || DEFAULT_MESSAGES[activeMessageIndex];

  // Dimensions based on size prop
  const sizeMap = {
    sm: { width: 56, height: 72, viewBox: '0 0 100 130' },
    md: { width: 90, height: 116, viewBox: '0 0 100 130' },
    lg: { width: 130, height: 168, viewBox: '0 0 100 130' }
  };
  const { width, height, viewBox } = sizeMap[size] || sizeMap.md;

  const isDeterminate = typeof progress === 'number' && !isNaN(progress);
  const clampedProgress = isDeterminate ? Math.min(100, Math.max(0, progress)) : null;
  const isComplete = isDeterminate && clampedProgress >= 100;

  // Calculate liquid fill Y offset:
  // Blood drop path bounds are approx y=10 (tip) to y=120 (bottom rounded curve).
  // Total fill height range = 110.
  // When progress = 0%, fillY = 125 (empty). When progress = 100%, fillY = 5 (fully filled).
  const fillY = isDeterminate
    ? 125 - (clampedProgress / 100) * 120
    : 45; // indeterminate mid-height with rolling wave

  const containerClasses = fullScreen
    ? 'fixed inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-md transition-all duration-300'
    : 'flex flex-col items-center justify-center py-6 px-4';

  const containerBg = fullScreen
    ? { background: 'rgba(248, 250, 252, 0.88)' }
    : {};

  return (
    <div
      className={`${containerClasses} ${className}`}
      style={fullScreen ? containerBg : undefined}
      role="status"
      aria-live="polite"
      aria-label={displayMessage}
    >
      <div className={`relative flex items-center justify-center ${isComplete ? 'animate-heartbeat' : 'animate-drop-pulse'}`}>
        <svg
          width={width}
          height={height}
          viewBox={viewBox}
          className="overflow-visible"
        >
          <defs>
            {/* The signature organic blood-drop outline clipping path */}
            <clipPath id="jeevdhara-drop-clip">
              <path
                d="M 50 10 
                   C 50 10, 88 64, 88 92 
                   A 38 38 0 1 1 12 92 
                   C 12 64, 50 10, 50 10 Z"
              />
            </clipPath>

            {/* Deep Medical Red to Vibrant Crimson liquid gradient */}
            <linearGradient id="blood-liquid-grad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#C62828" />
              <stop offset="60%" stopColor="#E53935" />
              <stop offset="100%" stopColor="#FF5252" />
            </linearGradient>

            {/* Inner gloss reflection gradient */}
            <linearGradient id="drop-gloss" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
            </linearGradient>

            {/* Background container gradient */}
            <linearGradient id="drop-bg-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fee2e2" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#fecaca" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* 1. Subtle Outer Glow */}
          <path
            d="M 50 10 C 50 10, 88 64, 88 92 A 38 38 0 1 1 12 92 C 12 64, 50 10, 50 10 Z"
            fill="none"
            stroke="#E53935"
            strokeWidth="6"
            strokeOpacity="0.15"
            className="filter blur-[3px]"
          />

          {/* 2. Glassy Container Body */}
          <path
            d="M 50 10 C 50 10, 88 64, 88 92 A 38 38 0 1 1 12 92 C 12 64, 50 10, 50 10 Z"
            fill="url(#drop-bg-grad)"
            stroke="#cbd5e1"
            strokeWidth="1.5"
            className="dark:stroke-slate-700 transition-colors"
          />

          {/* 3. Clipped Filling Liquid with Animated Waves */}
          <g clipPath="url(#jeevdhara-drop-clip)">
            {/* The rising liquid body */}
            <rect
              x="0"
              y={fillY}
              width="100"
              height="140"
              fill="url(#blood-liquid-grad)"
              className="transition-all duration-500 ease-out"
            />

            {/* Animated Liquid Wave Crest */}
            {!isComplete && (
              <g
                className="animate-liquid-wave"
                style={{
                  transform: `translateY(${fillY}px)`,
                  transition: 'transform 0.5s ease-out'
                }}
              >
                {/* Sine wave pattern covering 200px width for seamless loop */}
                <path
                  d="M 0 0 
                     Q 25 -6, 50 0 
                     T 100 0 
                     T 150 0 
                     T 200 0 
                     L 200 20 
                     L 0 20 Z"
                  fill="#FF5252"
                  opacity="0.8"
                />
                <path
                  d="M 0 2 
                     Q 25 6, 50 2 
                     T 100 2 
                     T 150 2 
                     T 200 2 
                     L 200 20 
                     L 0 20 Z"
                  fill="#C62828"
                  opacity="0.5"
                />
              </g>
            )}
          </g>

          {/* 4. Elegant Top Glass Curve Reflection */}
          <path
            d="M 44 26 
               C 36 42, 24 66, 24 88 
               C 24 94, 25 100, 27 106 
               C 22 98, 20 90, 20 84 
               C 20 62, 36 38, 44 26 Z"
            fill="url(#drop-gloss)"
          />

          {/* 5. Precision Outline Border */}
          <path
            d="M 50 10 C 50 10, 88 64, 88 92 A 38 38 0 1 1 12 92 C 12 64, 50 10, 50 10 Z"
            fill="none"
            stroke="#E53935"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Heartbeat pulse center icon when completed */}
        {isComplete && (
          <div className="absolute inset-0 flex items-center justify-center pt-5">
            <svg className="w-6 h-6 text-white drop-shadow-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
      </div>

      {/* Progress percentage or reassuring message */}
      <div className="mt-4 text-center max-w-xs space-y-1">
        {isDeterminate && (
          <div className="text-xs font-black text-brand-600 tracking-wider">
            {Math.round(clampedProgress)}%
          </div>
        )}
        <p className="text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-300 transition-opacity duration-300">
          {displayMessage}
        </p>
        <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-widest block">
          JeevDhara Lifeline
        </span>
      </div>
    </div>
  );
};

export default JeevDharaLoader;
