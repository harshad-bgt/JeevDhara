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
    urgency = 'Urgent',
  } = state;

  if (!bloodGroup || !hospitalAddress) {
    return (
      <div className="min-h-[calc(100vh-5rem)] bg-[#050505] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full editorial-card rounded-2xl p-8 text-center space-y-5">
          <AlertCircle className="w-10 h-10 text-[#E53935] mx-auto" />
          <h1 className="font-display text-2xl font-medium text-[#F5F5F5]">
            No Active Match Session
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Submit an emergency blood request first to locate compatible donors nearby.
          </p>
          <Link
            to="/create-request"
            className="inline-flex items-center justify-center rounded-full bg-[#C62828] hover:bg-[#E53935] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors"
          >
            Create New Request &rarr;
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        {/* Request Metadata */}
        <section className="editorial-card rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#4DB6AC] bg-[#00695C]/15 border border-[#00695C]/40 px-3 py-1 rounded-full uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                <span>Proximity Match Complete</span>
              </span>
              <StatusBadge status={urgency === 'Critical' ? 'critical' : 'urgent'} customLabel={urgency} />
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#F5F5F5]">
              Matches for {patientName}
            </h1>

            <div className="flex items-start gap-2 text-xs text-[#A1A1AA]">
              <MapPin className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
              <span>{hospitalAddress}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 p-4 rounded-xl bg-[#101010] border border-white/[0.08]">
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] uppercase tracking-wider text-[#71717A]">Target</span>
              <BloodGroupBadge bloodGroup={bloodGroup} size="md" />
            </div>
            <div className="w-px h-10 bg-white/[0.08]" />
            <div className="flex flex-col items-center">
              <span className="text-[10px] uppercase tracking-wider text-[#71717A]">Units</span>
              <span className="font-display text-2xl font-bold text-[#F5F5F5]">{unitsRequired}</span>
            </div>
          </div>
        </section>

        {matchedDonors.length > 0 && (
          <div className="flex items-start gap-3 p-4 sm:p-5 rounded-2xl bg-[#00695C]/15 border border-[#00695C]/40">
            <CheckCircle2 className="w-5 h-5 text-[#4DB6AC] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-[#F5F5F5]">
              <span className="font-semibold block mb-1 text-[#4DB6AC] text-sm">
                Lifeline Notifications Dispatched
              </span>
              Compatible donors ({matchedDonors.slice(0, 3).map((d) => d.name).join(', ')}) have been notified. Direct coordination links are listed below.
            </div>
          </div>
        )}

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
              Compatible Donors ({matchedDonors.length})
            </h2>
            <span className="text-xs text-[#71717A]">Sorted by Proximity & Compatibility</span>
          </div>

          {matchedDonors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {matchedDonors.map((donor) => (
                <DonorCard key={donor._id || donor.donorId} donor={donor} />
              ))}
            </div>
          ) : (
            <div className="editorial-card rounded-2xl p-12 text-center space-y-3">
              <Droplet className="w-10 h-10 mx-auto text-[#E53935] opacity-40" />
              <h3 className="font-display text-lg font-medium text-[#F5F5F5]">
                No compatible donors found in immediate proximity
              </h3>
              <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
                Your request remains active on the network board for 24 hours. Nearby donors who become available will be notified automatically.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DonorList;
