import React from 'react';

const STATUS_STYLES = {
  verified: 'border-[#00695C]/50 bg-[#00695C]/15 text-[#4DB6AC]',
  eligible: 'border-[#00695C]/50 bg-[#00695C]/15 text-[#4DB6AC]',
  available: 'border-[#00695C]/50 bg-[#00695C]/15 text-[#4DB6AC]',
  fulfilled: 'border-[#00695C]/50 bg-[#00695C]/15 text-[#4DB6AC]',
  accepted: 'border-[#00695C]/50 bg-[#00695C]/15 text-[#4DB6AC]',
  completed: 'border-[#00695C]/50 bg-[#00695C]/15 text-[#4DB6AC]',

  critical: 'border-[#E53935]/50 bg-[#C62828]/20 text-[#FF8A80]',
  high: 'border-[#E53935]/40 bg-[#C62828]/15 text-[#EF9A9A]',
  urgent: 'border-[#E53935]/50 bg-[#C62828]/20 text-[#FF8A80]',
  declined: 'border-[#E53935]/35 bg-[#781D2A]/25 text-[#EF9A9A]',
  deferred: 'border-[#E53935]/35 bg-[#781D2A]/25 text-[#EF9A9A]',

  pending: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  stale: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  medium: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  unverified: 'border-white/15 bg-white/5 text-[#A1A1AA]',
  unavailable: 'border-white/10 bg-white/5 text-[#71717A]',
};

const StatusBadge = ({ status, label, customLabel, className = '' }) => {
  const key = (status || 'unverified').toLowerCase();
  let matched = STATUS_STYLES[key];
  if (!matched) {
    if (key.includes('eligib') || (key.includes('avail') && !key.includes('unavail'))) {
      matched = STATUS_STYLES.available;
    } else if (key.includes('defer')) {
      matched = STATUS_STYLES.deferred;
    } else {
      matched = STATUS_STYLES.unverified;
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${matched} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {customLabel || label || status || 'Unknown'}
    </span>
  );
};

export default StatusBadge;
