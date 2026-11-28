import React from 'react';
import { MapPin, User, Clock, MessageSquare } from 'lucide-react';
import BloodGroupBadge from './BloodGroupBadge';
import StatusBadge from './StatusBadge';

const RequestCard = ({ request }) => {
  const {
    patientName,
    bloodGroup,
    hospitalAddress,
    unitsRequired,
    createdAt,
    requesterId,
    urgency,
  } = request;

  const getRemainingHoursStr = () => {
    if (!createdAt) return 'Active';
    const expiresDate = new Date(new Date(createdAt).getTime() + 24 * 60 * 60 * 1000);
    const diffMs = expiresDate - new Date();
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
      className={`editorial-card rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden ${
        isCritical ? 'border-l-4 border-l-[#C62828]' : 'border-l-4 border-l-[#E53935]/60'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <StatusBadge status={isCritical ? 'critical' : 'urgent'} customLabel={urgency || 'Urgent Need'} />
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
          <Clock className="w-2.5 h-2.5" />
          <span>{remainingText}</span>
        </span>
      </div>

      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="space-y-1 flex-1 min-w-0">
          <h3 className="font-display text-base font-semibold text-[#F5F5F5] truncate" title={patientName}>
            {patientName}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">By: {requesterName}</span>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <BloodGroupBadge bloodGroup={bloodGroup || 'O+'} size="md" />
          <span className="text-[10px] font-semibold text-[#71717A] mt-1 uppercase tracking-wider">
            {unitsRequired} {unitsRequired === 1 ? 'Unit' : 'Units'}
          </span>
        </div>
      </div>

      <div className="flex items-start gap-2 text-xs mb-5 p-3 rounded-xl bg-[#101010] border border-white/[0.06] text-[#F5F5F5]">
        <MapPin className="w-3.5 h-3.5 text-[#E53935] shrink-0 mt-0.5" />
        <span className="leading-relaxed truncate" title={hospitalAddress}>
          {hospitalAddress}
        </span>
      </div>

      {requesterPhone ? (
        <a
          href={requesterWhatsAppLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider py-2.5 rounded-full text-white bg-[#C62828] hover:bg-[#E53935] transition-colors"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Contact Requester</span>
        </a>
      ) : (
        <div className="w-full text-center text-[11px] uppercase tracking-wider text-[#71717A] py-2 border-t border-white/[0.06]">
          Coordinated via Hospital Desk
        </div>
      )}
    </div>
  );
};

export default RequestCard;
