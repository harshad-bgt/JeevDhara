import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Clock, ShieldCheck, AlertCircle, X } from 'lucide-react';
import StatusBadge from '../StatusBadge';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const STALE_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const BloodAvailabilitySection = ({ institutions = [], donors = [], loading = false, error = null }) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedGroup, setSelectedGroup] = useState(null);

  const availabilityByGroup = useMemo(() => {
    const now = Date.now();

    return BLOOD_GROUPS.map((group) => {
      const matchingCentres = institutions.filter((inst) => {
        const units = inst.availableUnits?.[group];
        return typeof units === 'number' && units > 0;
      });

      const matchingDonors = donors.filter(
        (d) => d.bloodGroup === group && d.isAvailable !== false
      );

      const totalUnits = matchingCentres.reduce(
        (sum, inst) => sum + (inst.availableUnits?.[group] || 0),
        0
      );

      // Find most recent timestamp across matching centres
      let latestTimestamp = null;
      matchingCentres.forEach((inst) => {
        const ts = inst.updatedAt || inst.lastUpdated;
        if (ts) {
          const parsed = new Date(ts).getTime();
          if (!Number.isNaN(parsed) && (!latestTimestamp || parsed > latestTimestamp)) {
            latestTimestamp = parsed;
          }
        }
      });

      let status = 'unavailable';
      if (matchingCentres.length > 0 && totalUnits > 0) {
        if (latestTimestamp && now - latestTimestamp > STALE_THRESHOLD_MS) {
          status = 'stale';
        } else {
          status = 'verified';
        }
      } else if (matchingDonors.length > 0) {
        status = 'unverified'; // Community donor availability, not institutional inventory
      }

      return {
        group,
        centresCount: matchingCentres.length,
        donorsCount: matchingDonors.length,
        totalUnits,
        latestTimestamp,
        status,
        centres: matchingCentres,
      };
    });
  }, [institutions, donors]);

  const activeDetail = availabilityByGroup.find((g) => g.group === selectedGroup) || null;

  return (
    <section
      id="availability"
      className="bg-[#101010] py-24 sm:py-32 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-3">
              Live Inventory & Compatibility
            </span>
            <h2 className="font-display uppercase text-4xl sm:text-6xl font-medium tracking-[-0.03em] leading-[0.95] text-[#F5F5F5]">
              EVERY BLOOD GROUP <span className="text-[#E53935]">MATTERS.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-[#A1A1AA]">
            <StatusBadge status="verified" label="Verified Centre Stock" />
            <StatusBadge status="unverified" label="Donor Network Only" />
            <StatusBadge status="stale" label="Stale Update" />
            <StatusBadge status="unavailable" label="Unavailable" />
          </div>
        </div>

        {error && (
          <div className="mb-8 rounded-xl border border-[#E53935]/30 bg-[#781D2A]/15 px-5 py-4 flex items-center gap-3 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Unable to retrieve live availability from the server right now.</span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5">
          {availabilityByGroup.map((item, idx) => {
            const isVerified = item.status === 'verified';
            return (
              <motion.div
                key={item.group}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.04 }}
                className="editorial-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between min-h-[210px] hover:border-white/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F5F5]">
                    {item.group}
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full mt-2 ${
                      isVerified
                        ? 'bg-[#00695C] shadow-[0_0_10px_#00695C]'
                        : item.status === 'unverified'
                        ? 'bg-[#E53935]'
                        : item.status === 'stale'
                        ? 'bg-amber-400'
                        : 'bg-white/15'
                    }`}
                  />
                </div>

                <div className="my-4 space-y-1.5">
                  <StatusBadge status={item.status} />
                  {loading ? (
                    <p className="text-xs text-[#71717A] pt-1">Checking live records...</p>
                  ) : item.centresCount > 0 ? (
                    <p className="text-xs text-[#A1A1AA] pt-1">
                      {item.centresCount} participating {item.centresCount === 1 ? 'centre' : 'centres'} ({item.totalUnits} units reported)
                    </p>
                  ) : item.donorsCount > 0 ? (
                    <p className="text-xs text-[#A1A1AA] pt-1">
                      {item.donorsCount} available {item.donorsCount === 1 ? 'donor' : 'donors'} in network
                    </p>
                  ) : (
                    <p className="text-xs text-[#71717A] pt-1">No reported stock currently</p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-[#71717A]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {item.latestTimestamp
                      ? new Date(item.latestTimestamp).toLocaleDateString()
                      : 'No timestamp'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedGroup(item.group)}
                    className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em] text-[#F5F5F5] hover:text-[#E53935] transition-colors cursor-pointer"
                  >
                    <span>Details</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Blood Group Detail Modal */}
      <AnimatePresence>
        {activeDetail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setSelectedGroup(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#171717] border border-white/15 p-6 sm:p-8"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <span className="font-display text-3xl font-bold text-[#F5F5F5]">
                    {activeDetail.group}
                  </span>
                  <StatusBadge status={activeDetail.status} />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGroup(null)}
                  aria-label="Close details"
                  className="p-2 rounded-full border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-5 space-y-4">
                {activeDetail.centres.length > 0 ? (
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {activeDetail.centres.map((c) => (
                      <div
                        key={c._id}
                        className="rounded-xl bg-[#101010] border border-white/[0.08] p-4 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-[#4DB6AC]" />
                            {c.hospitalName || c.bloodBankName || c.name}
                          </p>
                          <p className="text-xs text-[#A1A1AA] mt-0.5">{c.location || 'Location on file'}</p>
                        </div>
                        <span className="font-display text-lg font-bold text-[#4DB6AC]">
                          {c.availableUnits?.[activeDetail.group]} units
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">
                    No participating blood centres currently report {activeDetail.group} inventory.
                    {activeDetail.donorsCount > 0
                      ? ` However, ${activeDetail.donorsCount} registered donor(s) in the network match this group.`
                      : ' Submit an emergency request to notify compatible donors nearby.'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/create-request"
                  className="flex-1 text-center rounded-full bg-[#C62828] hover:bg-[#E53935] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors"
                >
                  Request {activeDetail.group} Support
                </Link>
                <Link
                  to="/register"
                  className="flex-1 text-center rounded-full border border-white/15 hover:border-white/30 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors"
                >
                  Donate {activeDetail.group}
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default BloodAvailabilitySection;
