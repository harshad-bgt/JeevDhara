import React, { useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const DEFAULT_MESSAGES = [
  'Connecting lives...',
  'Finding blood support...',
  'Preparing JeevDhara...',
];

/**
 * Signature JeevDhara Blood-Drop Loader
 * 1. Outlined drop appears
 * 2. Red liquid rises from bottom with animated surface wave
 * 3. Drop fills crimson and completes with a subtle heartbeat pulse
 */
const JeevDharaLoader = ({
  size = 'md',
  message,
  progress = null, // Optional 0-100 real progress; null = indeterminate
  fullScreen = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (message || prefersReducedMotion) return;
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % DEFAULT_MESSAGES.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [message, prefersReducedMotion]);

  const dimensions = {
    sm: { width: 42, height: 54 },
    md: { width: 68, height: 88 },
    lg: { width: 96, height: 124 },
  }[size] || { width: 68, height: 88 };

  const displayMessage = message || DEFAULT_MESSAGES[msgIndex];
  const hasRealProgress = typeof progress === 'number' && !Number.isNaN(progress);
  const clampedProgress = hasRealProgress ? Math.max(0, Math.min(100, progress)) : null;

  // Map 0..100 progress to SVG y-position (112 = empty bottom, 6 = full top)
  const targetY = hasRealProgress ? 112 - (clampedProgress / 100) * 106 : null;

  const dropPath =
    'M48 6 C48 6 10 52 10 78 C10 99 27 114 48 114 C69 114 86 99 86 78 C86 52 48 6 48 6 Z';

  const content = (
    <div
      className={`inline-flex flex-col items-center justify-center gap-4 select-none ${className}`}
      role="status"
      aria-live="polite"
      aria-label={displayMessage}
    >
      <motion.div
        className="relative flex items-center justify-center"
        animate={
          prefersReducedMotion
            ? {}
            : {
                scale: [1, 1, 1.06, 1, 1.04, 1],
              }
        }
        transition={{
          duration: 2.8,
          repeat: Infinity,
          times: [0, 0.65, 0.74, 0.82, 0.9, 1],
          ease: 'easeInOut',
        }}
      >
        {/* Subtle crimson ambient glow */}
        <div
          className="absolute inset-0 rounded-full blur-xl opacity-35 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #C62828 0%, transparent 70%)' }}
        />

        <svg
          width={dimensions.width}
          height={dimensions.height}
          viewBox="0 0 96 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 overflow-visible"
        >
          <defs>
            <clipPath id={`drop-clip-${uid}`}>
              <path d={dropPath} />
            </clipPath>
            <linearGradient id={`crimson-grad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E53935" />
              <stop offset="55%" stopColor="#C62828" />
              <stop offset="100%" stopColor="#781D2A" />
            </linearGradient>
          </defs>

          {/* Dark inner fill */}
          <path d={dropPath} fill="#101010" />

          {/* Rising Liquid + Wave inside Clipped Drop */}
          <g clipPath={`url(#drop-clip-${uid})`}>
            {prefersReducedMotion ? (
              <rect
                x="0"
                y={hasRealProgress ? targetY : 36}
                width="96"
                height="120"
                fill={`url(#crimson-grad-${uid})`}
              />
            ) : (
              <motion.g
                initial={{ y: 112 }}
                animate={
                  hasRealProgress
                    ? { y: targetY }
                    : {
                        y: [112, 54, 10, 10, 112],
                      }
                }
                transition={
                  hasRealProgress
                    ? { duration: 0.5, ease: 'easeOut' }
                    : {
                        duration: 2.8,
                        repeat: Infinity,
                        times: [0, 0.38, 0.7, 0.9, 1],
                        ease: 'easeInOut',
                      }
                }
              >
                {/* Animated Wave Surface */}
                <g className="animate-wave-slide">
                  <path
                    d="M0 8 Q 12 0, 24 8 T 48 8 T 72 8 T 96 8 T 120 8 T 144 8 T 168 8 T 192 8 L 192 130 L 0 130 Z"
                    fill={`url(#crimson-grad-${uid})`}
                  />
                </g>
              </motion.g>
            )}

            {/* Specular inner highlight */}
            <path
              d="M32 48 C25 60 22 72 24 84"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>

          {/* Crisp Drop Outline */}
          <motion.path
            d={dropPath}
            stroke="rgba(245, 245, 245, 0.7)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        </svg>
      </motion.div>

      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-medium tracking-[0.22em] uppercase text-[#A1A1AA]">
          {displayMessage}
        </span>
        {hasRealProgress && (
          <span className="text-[11px] font-mono text-[#E53935] tabular-nums">
            {Math.round(clampedProgress)}%
          </span>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/95 backdrop-blur-md">
        {content}
      </div>
    );
  }

  return content;
};

export default JeevDharaLoader;
