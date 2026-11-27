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
    preliminaryStatus
  } = donor;

  const isExtremelyClose = typeof distance === 'number' && distance <= 5.0;

  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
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
      className={`card-panel p-5 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 relative overflow-hidden group ${
        isExtremelyClose ? 'ring-2 ring-brand-500/30' : ''
      }`}
      style={{ border: '1px solid var(--card-border)' }}
    >
      {/* Top subtle highlight */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-600 via-rose-500 to-teal-500 opacity-80" />

      {/* HEADER */}
      <div className="flex items-start justify-between gap-3 mb-4 pt-1">
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3
              className="text-base font-bold leading-snug truncate"
              style={{ color: 'var(--text-heading)' }}
              title={name}
            >
              {name}
            </h3>
            {preliminaryStatus && (
              <StatusBadge status={preliminaryStatus} size="sm" />
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            <MapPin className="w-3.5 h-3.5 shrink-0 text-brand-600" />
            <span className="truncate" title={location}>{location || 'Location verified'}</span>
          </div>
        </div>

        <BloodGroupBadge bloodGroup={bloodGroup || 'O+'} size="md" />
      </div>

      {/* METRIC PILLS */}
      <div className="space-y-2 mb-5">
        {distance != null && (
          <div
            className="flex justify-between items-center rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>Distance</span>
            <span
              className={`font-bold ${isExtremelyClose ? 'text-brand-600' : ''}`}
              style={isExtremelyClose ? {} : { color: 'var(--text-heading)' }}
            >
              {typeof distance === 'number' ? `${distance.toFixed(1)} km` : distance}
              {isExtremelyClose && ' • Immediate Proximity'}
            </span>
          </div>
        )}

        {aiMatchScore != null && (
          <div
            className="flex justify-between items-center rounded-xl px-3 py-2 text-xs"
            style={{
              background: 'rgba(220, 38, 38, 0.05)',
              border: '1px solid rgba(220, 38, 38, 0.15)'
            }}
          >
            <span className="font-semibold flex items-center gap-1.5 text-brand-600">
              <Sparkles className="w-3.5 h-3.5" /> AI Compatibility Score
            </span>
            <span className="font-black text-brand-600">{aiMatchScore}%</span>
          </div>
        )}

        {lastAvailableChangedAt && (
          <div
            className="flex items-center gap-1.5 text-[11px] font-semibold px-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <Clock className="w-3 h-3 shrink-0" />
            <span>Active since: {formatTime(lastAvailableChangedAt)}</span>
          </div>
        )}
      </div>

      {/* ACTIONS */}
      <div className="grid grid-cols-2 gap-2.5">
        <a
          href={finalMapLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 text-xs font-bold py-2.5 rounded-xl transition-all hover:opacity-90"
          style={{
            background: 'var(--subtle-bg)',
            border: '1px solid var(--card-border)',
            color: 'var(--text-heading)'
          }}
        >
          <Navigation className="w-3.5 h-3.5 text-sky-500" />
          <span>Google Map</span>
        </a>

        <a
          href={finalWhatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (finalWhatsappLink === '#') {
              e.preventDefault();
              alert('Phone contact details are currently private for this donor.');
            }
          }}
          className="flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 py-2.5 rounded-xl transition-all shadow-sm btn-teal-glow"
        >
          <MessageSquare className="w-3.5 h-3.5 fill-current" />
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
};

export default DonorCard;
