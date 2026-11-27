import React from 'react';
import { MapPin, User, Clock, MessageSquare, AlertCircle } from 'lucide-react';
import BloodGroupBadge from './BloodGroupBadge';
import StatusBadge from './StatusBadge';

const RequestCard = ({ request, onContact }) => {
  const {
    patientName,
    bloodGroup,
    hospitalAddress,
    unitsRequired,
    createdAt,
    requesterId,
    urgency
  } = request;

  const getRemainingHoursStr = () => {
    if (!createdAt) return 'Active';
    const createdDate = new Date(createdAt);
    const expiresDate = new Date(createdDate.getTime() + 24 * 60 * 60 * 1000);
    const now = new Date();
    const diffMs = expiresDate - now;
    if (diffMs <= 0) return 'Expired';
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    return diffHrs > 0 ? `${diffHrs}h ${diffMins}m left` : `${diffMins}m left`;
  };

  const remainingText = getRemainingHoursStr();
  const requesterName = requesterId?.name || 'Authorized Requester';
  const requesterPhone = requesterId?.phone || '';

  const requesterWhatsAppLink = requesterPhone
    ? `https://wa.me/91${requesterPhone}?text=${encodeURIComponent(
        `Hi, I saw your urgent request on JeevDhara for ${bloodGroup} blood for patient ${patientName} at ${hospitalAddress}. I am reaching out to assist.`
      )}`
    : '#';

  const isCritical = urgency === 'Critical' || urgency === 'Immediate';

  return (
    <div
      className={`card-panel transition-all duration-300 p-5 relative overflow-hidden group hover:shadow-xl ${
        isCritical ? 'urgent-pulse' : ''
      }`}
      style={{
        border: '1px solid var(--card-border)',
        borderLeft: isCritical ? '4px solid #c62828' : '4px solid #e53935'
      }}
    >
      {/* HEADER: STATUS & TTL COUNTDOWN */}
      <div className="flex items-center justify-between mb-4">
        <StatusBadge status={isCritical ? 'critical' : 'urgent'} customLabel={urgency || 'Urgent Need'} size="sm" />
        <span
          className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full"
          style={{
            background: 'rgba(245, 158, 11, 0.1)',
            color: '#d97706',
            border: '1px solid rgba(245, 158, 11, 0.25)'
          }}
        >
          <Clock className="w-2.5 h-2.5" />
          <span>{remainingText}</span>
        </span>
      </div>

      {/* PATIENT & BLOOD GROUP */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="space-y-1 flex-1 min-w-0">
          <h3
            className="text-base font-bold leading-snug truncate"
            style={{ color: 'var(--text-heading)' }}
            title={patientName}
          >
            {patientName}
          </h3>
          <div
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">By: {requesterName}</span>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <BloodGroupBadge bloodGroup={bloodGroup || 'O+'} size="md" />
          <span
            className="text-[10px] font-bold text-center mt-1 uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            {unitsRequired} {unitsRequired === 1 ? 'Unit' : 'Units'}
          </span>
        </div>
      </div>

      {/* HOSPITAL LOCATION */}
      <div
        className="flex items-start gap-1.5 text-xs mb-5 p-3 rounded-xl"
        style={{
          background: 'var(--subtle-bg)',
          border: '1px solid var(--card-border)',
          color: 'var(--text-heading)'
        }}
      >
        <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0 mt-0.5" />
        <span className="leading-relaxed font-semibold truncate" title={hospitalAddress}>
          {hospitalAddress}
        </span>
      </div>

      {/* ACTION */}
      {requesterPhone ? (
        <a
          href={requesterWhatsAppLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2 text-xs font-bold py-2.5 rounded-xl transition-all text-white bg-brand-600 hover:bg-brand-700 shadow-md shadow-brand-600/20 btn-blood-glow"
        >
          <MessageSquare className="w-3.5 h-3.5 fill-current" />
          <span>Contact Requester</span>
        </a>
      ) : (
        <button
          onClick={onContact}
          className="w-full flex items-center justify-center gap-2 text-xs font-bold py-2.5 rounded-xl transition-all cursor-pointer"
          style={{
            background: 'var(--subtle-bg)',
            border: '1px solid var(--card-border)',
            color: 'var(--text-heading)'
          }}
        >
          <MessageSquare className="w-3.5 h-3.5 text-brand-600 fill-current" />
          <span>View Contact Details</span>
        </button>
      )}
    </div>
  );
};

export default RequestCard;
