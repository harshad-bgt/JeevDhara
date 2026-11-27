import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import DonorCard from '../components/DonorCard';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import {
  Droplet,
  ArrowLeft,
  Sparkles,
  AlertCircle,
  MapPin,
  CheckCircle2,
  PhoneCall,
  ShieldCheck,
  Clock
} from 'lucide-react';

const DonorList = () => {
  const location = useLocation();
  const state = location.state || {};
  const {
    matchedDonors = [],
    bloodGroup = '',
    hospitalAddress = '',
    patientName = '',
    unitsRequired = 1,
    urgency = 'Urgent'
  } = state;

  if (!bloodGroup || !hospitalAddress) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-6">
        <div className="card-panel p-8 space-y-4" style={{ border: '1px solid var(--card-border)' }}>
          <AlertCircle className="w-12 h-12 text-brand-500 mx-auto" />
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-heading)' }}>
            No Active Match Session Loaded
          </h2>
          <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            Please submit an emergency blood request from the Request Blood page first to locate compatible donors.
          </p>
          <Link
            to="/create-request"
            className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 px-6 rounded-2xl transition-all shadow-md text-xs"
          >
            Create New Request &rarr;
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back Button */}
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-bold transition-all uppercase tracking-wider text-brand-600 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </Link>

      {/* REQUEST METADATA PROFILE */}
      <section
        className="p-6 sm:p-8 card-panel shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-center"
        style={{ border: '1px solid var(--card-border)' }}
      >
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className="inline-flex items-center gap-1.5 text-[10px] font-bold text-teal-800 dark:text-teal-300 px-3 py-1 rounded-full uppercase tracking-wider"
              style={{ background: 'rgba(0, 150, 136, 0.1)', border: '1px solid rgba(0, 150, 136, 0.25)' }}
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>AI Proximity Match Complete</span>
            </div>
            <StatusBadge status={urgency === 'Critical' ? 'critical' : 'urgent'} customLabel={urgency} size="sm" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
            Matches for Patient {patientName}
          </h1>

          <div className="flex items-start gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            <MapPin className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
            <span className="leading-relaxed">Hospital Location: {hospitalAddress}</span>
          </div>
        </div>

        {/* Blood Group & Units Badge */}
        <div
          className="flex items-center gap-6 p-4 rounded-2xl justify-center"
          style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
        >
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Target
            </span>
            <BloodGroupBadge bloodGroup={bloodGroup} size="md" />
          </div>
          <div className="w-px h-10" style={{ background: 'var(--card-border)' }} />
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Quantity
            </span>
            <span className="text-2xl font-black" style={{ color: 'var(--text-heading)' }}>
              {unitsRequired}
            </span>
            <span className="text-[9px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
              {unitsRequired === 1 ? 'Unit' : 'Units'}
            </span>
          </div>
        </div>
      </section>

      {/* AUTOMATED ALERTS BROADCAST CONFIRMATION */}
      {matchedDonors.length > 0 && (
        <div
          className="flex items-start gap-3 p-4 sm:p-5 rounded-2xl"
          style={{
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.25)'
          }}
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-heading)' }}>
            <span className="font-bold block mb-1 text-emerald-600 text-sm">
              Automated Lifeline Notifications Dispatched
            </span>
            JeevDhara's notification gateway has dispatched immediate notifications to the highest-compatibility available donors ({matchedDonors.slice(0, 3).map((d) => d.name).join(', ')}).
            Direct coordination links via WhatsApp are provided below for immediate communication.
          </div>
        </div>
      )}

      {/* DONORS RESULTS LIST */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-widest" style={{ color: 'var(--text-heading)' }}>
            Compatible Donors ({matchedDonors.length} identified)
          </h2>
          <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            Sorted by Proximity & Eligibility
          </span>
        </div>

        {matchedDonors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {matchedDonors.map((donor) => (
              <DonorCard key={donor._id} donor={donor} />
            ))}
          </div>
        ) : (
          <div className="p-12 card-panel text-center space-y-3" style={{ border: '1px solid var(--card-border)' }}>
            <Droplet className="w-12 h-12 mx-auto text-brand-500 opacity-30" />
            <h3 className="text-base font-bold" style={{ color: 'var(--text-heading)' }}>
              No available compatible donors found in immediate proximity.
            </h3>
            <p className="text-xs font-semibold max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
              Your request remains live on the emergency board for 24 hours. Nearby donors who toggle their availability will be alerted automatically.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default DonorList;
