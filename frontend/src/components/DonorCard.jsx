import React from 'react';
import { MessageSquare, MapPin, Navigation, Clock, Sparkles } from 'lucide-react';
import BloodGroupBadge from './BloodGroupBadge';
import StatusBadge from './StatusBadge';

const DonorCard = ({ donor }) => {
  const {
    name,
    bloodGroup,
    location,
    distance,
    lastAvailableChangedAt,
    whatsappLink,
    mapLink,
    aiMatchScore,
    phone,
    coordinates,
    preliminaryStatus,
  } = donor;

  const isExtremelyClose = typeof distance === 'number' && distance <= 5.0;

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    return new Date(timeStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
  const finalWhatsappLink =
    whatsappLink ||
    (cleanPhone
      ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
          `Hi ${name}, I am reaching out from JeevDhara regarding a blood donation request.`
        )}`
      : '#');

  const finalMapLink =
    mapLink ||
    (coordinates?.lat && coordinates?.lng
      ? `https://www.google.com/maps/search/?api=1&query=${coordinates.lat},${coordinates.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location || '')}`);

  return (
    <div
      className={`editorial-card rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden group hover:border-white/25 ${
        isExtremelyClose ? 'border-[#E53935]/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-base font-semibold text-[#F5F5F5] truncate" title={name}>
              {name}
            </h3>
            {preliminaryStatus && <StatusBadge status={preliminaryStatus} />}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#E53935]" />
            <span className="truncate" title={location}>
              {location || 'Location verified'}
            </span>
          </div>
        </div>
        <BloodGroupBadge bloodGroup={bloodGroup || 'O+'} size="md" />
      </div>

      <div className="space-y-2 mb-5">
        {distance != null && (
          <div className="flex justify-between items-center rounded-xl bg-[#101010] border border-white/[0.06] px-3 py-2 text-xs">
            <span className="text-[#A1A1AA]">Distance</span>
            <span className={`font-semibold ${isExtremelyClose ? 'text-[#E53935]' : 'text-[#F5F5F5]'}`}>
              {typeof distance === 'number' ? `${distance.toFixed(1)} km` : distance}
              {isExtremelyClose && ' • Nearby'}
            </span>
          </div>
        )}

        {aiMatchScore != null && (
          <div className="flex justify-between items-center rounded-xl bg-[#C62828]/10 border border-[#E53935]/25 px-3 py-2 text-xs">
            <span className="font-medium flex items-center gap-1.5 text-[#E53935]">
              <Sparkles className="w-3.5 h-3.5" /> Match Score
            </span>
            <span className="font-display font-bold text-[#F5F5F5]">{aiMatchScore}%</span>
          </div>
        )}

        {lastAvailableChangedAt && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#71717A] px-1">
            <Clock className="w-3 h-3" />
            <span>Updated {formatTime(lastAvailableChangedAt)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
        {cleanPhone && (
          <a
            href={finalWhatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#C62828] hover:bg-[#E53935] py-2.5 text-[11px] font-semibold uppercase tracking-wider text-white transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>
        )}
        <a
          href={finalMapLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 hover:border-white/30 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Map</span>
        </a>
      </div>
    </div>
  );
};

export default DonorCard;
