import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, MapPin, Clock, ArrowUpRight, RotateCcw } from 'lucide-react';
import LiveDonorMap from '../LiveDonorMap';
import StatusBadge from '../StatusBadge';

const BLOOD_FILTERS = ['ALL', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const NetworkSection = ({
  donors = [],
  institutions = [],
  loading = false,
  error = null,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [bloodFilter, setBloodFilter] = useState('ALL');
  const [selectedCentreId, setSelectedCentreId] = useState(null);

  const filteredInstitutions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return institutions.filter((inst) => {
      const name = (inst.hospitalName || inst.bloodBankName || inst.name || '').toLowerCase();
      const loc = (inst.location || '').toLowerCase();
      const matchesSearch = !q || name.includes(q) || loc.includes(q);
      const matchesBlood =
        bloodFilter === 'ALL' ||
        (inst.availableUnits && (inst.availableUnits[bloodFilter] || 0) > 0);
      return matchesSearch && matchesBlood;
    });
  }, [institutions, searchQuery, bloodFilter]);

  const filteredDonors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donors.filter((donor) => {
      const loc = (donor.location || '').toLowerCase();
      const matchesSearch = !q || loc.includes(q);
      const matchesBlood = bloodFilter === 'ALL' || donor.bloodGroup === bloodFilter;
      return matchesSearch && matchesBlood;
    });
  }, [donors, searchQuery, bloodFilter]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setBloodFilter('ALL');
    setSelectedCentreId(null);
  };

  const hasActiveFilter = searchQuery.trim() !== '' || bloodFilter !== 'ALL';

  return (
    <section
      id="network"
      className="bg-[#050505] py-24 sm:py-32 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E32636] font-semibold block mb-3">
              Our Network & Location Discovery
            </span>
            <h2 className="font-display uppercase text-4xl sm:text-6xl font-medium tracking-[-0.03em] leading-[0.95] text-[#F5F5F5]">
              FIND SUPPORT <span className="text-[#E32636]">CLOSER TO YOU.</span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-md leading-relaxed">
            Discover participating hospitals and licensed blood centres. Donor markers use privacy-masked zone coordinates—exact donor addresses are never publicly exposed.
          </p>
        </div>

        {/* Search + Blood Group Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div className="relative w-full lg:max-w-sm">
            <Search className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedCentreId(null);
              }}
              placeholder="Search hospital, blood centre, or city..."
              aria-label="Search participating centres by name or location"
              className="editorial-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm placeholder:text-[#71717A] focus:outline-none focus:border-[#E32636]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {BLOOD_FILTERS.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => {
                  setBloodFilter(bg);
                  setSelectedCentreId(null);
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                  bloodFilter === bg
                    ? 'bg-[#E32636] text-white shadow-[0_0_16px_rgba(227,38,54,0.35)]'
                    : 'bg-[#171717] text-[#A1A1AA] border border-white/[0.08] hover:text-white hover:border-white/20'
                }`}
              >
                {bg}
              </button>
            ))}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA] hover:text-[#F5F5F5] border border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Aligned Two-Column Desktop Split / Stacked Mobile Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-white/[0.08] bg-[#101010] lg:h-[560px]">
            <LiveDonorMap
              donors={filteredDonors}
              institutions={filteredInstitutions}
              loading={loading}
              error={error}
              selectedCentreId={selectedCentreId}
              onSelectCentre={setSelectedCentreId}
              onResetFilters={handleResetFilters}
            />
          </div>

          <div className="lg:col-span-5 editorial-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between max-h-[520px] lg:h-[560px] lg:max-h-[560px]">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="font-display text-lg font-medium text-[#F5F5F5]">
                  Participating Centres
                </h3>
                <p className="text-[11px] text-[#71717A] mt-0.5">
                  Select a centre to focus on the map
                </p>
              </div>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {loading ? 'Loading...' : `${filteredInstitutions.length} listed`}
              </span>
            </div>

            <div className="my-4 space-y-3 overflow-y-auto pr-1 flex-1">
              {loading ? (
                <p className="text-sm text-[#71717A] py-10 text-center">
                  Loading participating centres...
                </p>
              ) : error ? (
                <p className="text-sm text-[#FCA5A5] py-10 text-center">
                  Unable to load the live network. Please try again.
                </p>
              ) : filteredInstitutions.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-[#A1A1AA]">
                    No locations found for this filter.
                  </p>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs text-[#E32636] hover:underline font-semibold cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              ) : (
                filteredInstitutions.map((inst) => {
                  const isSelected = selectedCentreId === inst._id;
                  const instName = inst.hospitalName || inst.bloodBankName || inst.name;
                  return (
                    <div
                      key={inst._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedCentreId(inst._id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedCentreId(inst._id);
                        }
                      }}
                      className={`rounded-xl p-4 transition-all duration-200 cursor-pointer border ${
                        isSelected
                          ? 'bg-[#171717] border-[#20B8A5] shadow-[0_0_20px_rgba(32,184,165,0.16)]'
                          : 'bg-[#101010] border-white/[0.07] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F5F5F5] flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-[#20B8A5] shrink-0" />
                            <span className="truncate">{instName}</span>
                          </p>
                          <p className="text-xs text-[#A1A1AA] mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{inst.location || 'Verified location'}</span>
                          </p>
                        </div>
                        <StatusBadge
                          status="verified"
                          label={inst.role === 'bloodbank' ? 'Blood Bank' : 'Hospital'}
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
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[#F5F5F5] hover:text-[#E32636] font-medium uppercase tracking-wider"
                        >
                          <span>Coordinate</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <Link
              to="/donors"
              className="w-full text-center rounded-full border border-white/15 hover:border-[#E32636] hover:bg-[#C62828] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-all duration-300"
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
