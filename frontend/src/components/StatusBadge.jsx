import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ShieldCheck,
  Clock,
  Stethoscope,
  Activity
} from 'lucide-react';

/**
 * StatusBadge — Accessible healthcare status indicator
 * Combines semantic icons, distinct color palettes, and explicit text labels.
 * Never communicates information through color alone.
 */
const STATUS_CONFIGS = {
  // Blood Inventory Availability Statuses
  available: {
    label: 'Available',
    icon: CheckCircle2,
    bg: 'rgba(16, 185, 129, 0.1)',
    text: '#059669',
    border: 'rgba(16, 185, 129, 0.25)'
  },
  'low-stock': {
    label: 'Low Stock',
    icon: AlertTriangle,
    bg: 'rgba(245, 158, 11, 0.12)',
    text: '#d97706',
    border: 'rgba(245, 158, 11, 0.3)'
  },
  unavailable: {
    label: 'Unavailable',
    icon: XCircle,
    bg: 'rgba(239, 68, 68, 0.1)',
    text: '#dc2626',
    border: 'rgba(239, 68, 68, 0.25)'
  },
  unverified: {
    label: 'Unverified',
    icon: HelpCircle,
    bg: 'rgba(100, 116, 139, 0.12)',
    text: '#64748b',
    border: 'rgba(100, 116, 139, 0.25)'
  },

  // Donor Medical Eligibility Statuses
  eligible: {
    label: 'Eligible Donor',
    icon: ShieldCheck,
    bg: 'rgba(16, 185, 129, 0.12)',
    text: '#059669',
    border: 'rgba(16, 185, 129, 0.3)'
  },
  'temporarily-deferred': {
    label: 'Temporarily Deferred',
    icon: Clock,
    bg: 'rgba(245, 158, 11, 0.12)',
    text: '#d97706',
    border: 'rgba(245, 158, 11, 0.3)'
  },
  'needs-medical-review': {
    label: 'Needs Medical Review',
    icon: Stethoscope,
    bg: 'rgba(147, 51, 234, 0.12)',
    text: '#9333ea',
    border: 'rgba(147, 51, 234, 0.3)'
  },

  // Request Urgency Statuses
  critical: {
    label: 'Critical Priority',
    icon: Activity,
    bg: 'rgba(220, 38, 38, 0.15)',
    text: '#c62828',
    border: 'rgba(220, 38, 38, 0.35)',
    pulse: true
  },
  urgent: {
    label: 'Urgent Need',
    icon: AlertTriangle,
    bg: 'rgba(229, 57, 53, 0.1)',
    text: '#e53935',
    border: 'rgba(229, 57, 53, 0.25)'
  },
  standard: {
    label: 'Standard Request',
    icon: Clock,
    bg: 'rgba(2, 132, 199, 0.1)',
    text: '#0284c7',
    border: 'rgba(2, 132, 199, 0.25)'
  }
};

const StatusBadge = ({
  status = 'available',
  customLabel = null,
  size = 'md', // 'sm' | 'md'
  className = ''
}) => {
  const normalizedKey = String(status).toLowerCase().replace(/\s+/g, '-');
  const config = STATUS_CONFIGS[normalizedKey] || {
    label: customLabel || status,
    icon: HelpCircle,
    bg: 'rgba(100, 116, 139, 0.1)',
    text: '#64748b',
    border: 'rgba(100, 116, 139, 0.2)'
  };

  const Icon = config.icon;
  const isSm = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider rounded-full transition-all ${
        isSm ? 'px-2 py-0.5 text-[9px]' : 'px-3 py-1 text-[11px]'
      } ${config.pulse ? 'urgent-pulse' : ''} ${className}`}
      style={{
        backgroundColor: config.bg,
        color: config.text,
        border: `1px solid ${config.border}`
      }}
    >
      <Icon className={isSm ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{customLabel || config.label}</span>
    </span>
  );
};

export default StatusBadge;
