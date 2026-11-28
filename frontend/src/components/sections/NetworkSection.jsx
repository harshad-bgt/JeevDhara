import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, MapPin, Clock, ArrowUpRight } from 'lucide-react';
import LiveDonorMap from '../LiveDonorMap';
import StatusBadge from '../StatusBadge';

const BLOOD_FILTERS = ['ALL', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const NetworkSection = ({ institutions = [], loading = false }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [bloodFilter, setBloodFilter] = useState('ALL');

  const filteredInstitutions = useMemo(() => {
    return institutions.filter((inst) => {
      const name = (inst.hospitalName || inst.bloodBankName || inst.name || '').toLowerCase();
      const loc = (inst.location || '').toLowerCase();
      const q = searchQuery.trim().toLowerCase();

      const matchesSearch = !q || name.includes(q) || loc.includes(q);
      const matchesBlood =
        bloodFilter === 'ALL' ||
        (inst.availableUnits && (inst.availableUnits[bloodFilter] || 0) > 0);

      return matchesSearch && matchesBlood;
    });
  }, [institutions, searchQuery, bloodFilter]);

  return (
    <section
      id="network"
      className="bg-[#050505] py-24 sm:py-32 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-3">
              Our Network & Location Discovery
            </span>
            <h2 className="font-display uppercase text-4xl sm:text-6xl font-medium tracking-[-0.03em] leading-[0.95] text-[#F5F5F5]">
              FIND SUPPORT <span className="text-[#E53935]">CLOSER TO YOU.</span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-md leading-relaxed">
            Discover participating hospitals and licensed blood centres. Donor markers use privacy-masked zone coordinates—exact donor addresses are never publicly exposed.
          </p>
        </div>

        {/* Search + Blood Group Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="relative w-full md:max-w-sm">
            <Search className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hospital, blood centre, or city..."
              aria-label="Search participating centres by name or location"
              className="editorial-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm placeholder:text-[#71717A] focus:outline-none focus:border-[#E53935]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {BLOOD_FILTERS.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setBloodFilter(bg)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  bloodFilter === bg
                    ? 'bg-[#C62828] text-white'
                    : 'bg-[#171717] text-[#A1A1AA] border border-white/[0.08] hover:text-white'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* Map + Participating Institutions Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-white/[0.08] bg-[#101010] min-h-[420px]">
            <LiveDonorMap />
          </div>

          <div className="lg:col-span-5 editorial-card rounded-2xl p-6 flex flex-col justify-between max-h-[520px]">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <h3 className="font-display text-lg font-medium text-[#F5F5F5]">
                Participating Centres
              </h3>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {loading ? 'Loading...' : `${filteredInstitutions.length} listed`}
              </span>
            </div>

            <div className="my-4 space-y-3 overflow-y-auto pr-1 flex-1">
              {loading ? (
                <p className="text-sm text-[#71717A] py-8 text-center">
                  Loading participating centres...
                </p>
              ) : filteredInstitutions.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-[#A1A1AA]">
                    No participating centres match the current filter.
                  </p>
                  <p className="text-xs text-[#71717A]">
                    Try clearing your search or selecting ALL blood groups.
                  </p>
                </div>
              ) : (
                filteredInstitutions.slice(0, 12).map((inst) => (
                  <div
                    key={inst._id}
                    className="rounded-xl bg-[#101010] border border-white/[0.07] p-4 hover:border-white/20 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#4DB6AC] shrink-0" />
                          <span>{inst.hospitalName || inst.bloodBankName || inst.name}</span>
                        </p>
                        <p className="text-xs text-[#A1A1AA] mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{inst.location || 'Location verified'}</span>
                        </p>
                      </div>
                      <StatusBadge
                        status="verified"
                        label={inst.role === 'bloodbank' ? 'Blood Centre' : 'Hospital'}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-[#71717A]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {inst.updatedAt
                          ? `Updated ${new Date(inst.updatedAt).toLocaleDateString()}`
                          : 'Active centre'}
                      </span>
                      <Link
                        to="/create-request"
                        className="inline-flex items-center gap-1 text-[#F5F5F5] hover:text-[#E53935] font-medium uppercase tracking-wider"
                      >
                        <span>Coordinate</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Link
              to="/donors"
              className="w-full text-center rounded-full border border-white/15 hover:border-[#E53935] hover:bg-[#C62828] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-all duration-300"
            >
              Open Full Network Directory
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NetworkSection;
