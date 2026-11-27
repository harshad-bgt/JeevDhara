import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import RequestCard from '../components/RequestCard';
import DonorCard from '../components/DonorCard';
import LiveDonorMap from '../components/LiveDonorMap';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import JeevDharaLoader from '../components/JeevDharaLoader';
import { CardSkeleton, KpiCardSkeleton } from '../components/SkeletonLoader';
import {
  Droplet,
  Search,
  MapPin,
  Sparkles,
  Activity,
  ShieldCheck,
  HeartHandshake,
  UserPlus,
  ArrowRight,
  Clock,
  Building2,
  Database,
  CheckCircle2,
  Users,
  Compass,
  FileCheck2,
  PhoneCall
} from 'lucide-react';

const Home = () => {
  const { user: authUser, applicationProfile: user } = useContext(AuthContext);

  // Data states
  const [activeRequests, setActiveRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [impactStats, setImpactStats] = useState(null);
  const [loadingImpact, setLoadingImpact] = useState(true);
  const [verifiedInstitutions, setVerifiedInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(true);

  // Quick lookup state
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [locationInput, setLocationInput] = useState('');
  const [matchedDonors, setMatchedDonors] = useState([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // Fetch real database-backed impact stats, active requests, and participating centres
  useEffect(() => {
    const fetchData = async () => {
      // 1. Fetch Real Database Impact Stats
      try {
        const statsRes = await api.get('/donors/impact-stats');
        if (statsRes.data?.success) {
          setImpactStats(statsRes.data.impact);
        }
      } catch (err) {
        console.error('Impact stats fetch error:', err);
      } finally {
        setLoadingImpact(false);
      }

      // 2. Fetch Active Requests
      try {
        const reqRes = await api.get('/requests/active');
        if (reqRes.data?.success) {
          setActiveRequests(reqRes.data.requests || []);
        }
      } catch (err) {
        console.error('Active requests fetch error:', err);
      } finally {
        setLoadingRequests(false);
      }

      // 3. Fetch Live Participating Centres (Blood Banks & Hospitals) with component availability
      try {
        const liveRes = await api.get('/donors/live');
        if (liveRes.data?.success && Array.isArray(liveRes.data.institutions)) {
          // Take verified blood banks with inventory data
          const banks = liveRes.data.institutions.filter(
            (inst) => inst.role === 'bloodbank' && inst.availableUnits
          );
          setVerifiedInstitutions(banks.slice(0, 4));
        }
      } catch (err) {
        console.error('Institutions fetch error:', err);
      } finally {
        setLoadingInstitutions(false);
      }
    };

    fetchData();
  }, []);

  const handleQuickLookup = async (e) => {
    e.preventDefault();
    if (!locationInput.trim()) return;

    setLookupLoading(true);
    setSearched(true);
    try {
      const res = await api.post('/requests/match', {
        bloodGroup,
        hospitalAddress: locationInput
      });
      if (res.data?.success) {
        setMatchedDonors(res.data.matchedDonors || []);
      }
    } catch (err) {
      console.error('Lookup matching failed:', err);
    } finally {
      setLookupLoading(false);
    }
  };

  const bloodGroupsList = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-16 md:space-y-24">
      {/* ──────────────── 1. HERO SECTION ──────────────── */}
      <section className="relative pt-4 md:pt-10 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero Left: Narrative & CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase text-teal-800 dark:text-teal-300"
              style={{
                background: 'rgba(0, 150, 136, 0.1)',
                border: '1px solid rgba(0, 150, 136, 0.25)'
              }}
            >
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping" />
              <span>Emergency Blood Coordination Network</span>
            </div>

            <div className="space-y-3">
              <h1
                className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]"
                style={{ color: 'var(--text-heading)' }}
              >
                Every Drop <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-rose-600 to-teal-600">
                  Carries Life.
                </span>
              </h1>
              <p
                className="text-base sm:text-lg max-w-xl font-medium leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                JeevDhara coordinates critical blood logistics between patients,
                active voluntary donors, hospitals, and licensed blood centres.
                Driven by intelligent proximity matching and verified medical eligibility.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/create-request"
                className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 px-7 rounded-2xl transition-all shadow-lg shadow-brand-600/25 flex items-center gap-2 btn-blood-glow text-sm"
              >
                <Droplet className="w-4 h-4 fill-current" />
                <span>Find Blood Support</span>
              </Link>

              <Link
                to={user ? '/dashboard' : '/register'}
                className="font-bold py-3.5 px-6 rounded-2xl transition-all flex items-center gap-2 text-sm hover:opacity-90"
                style={{
                  background: 'var(--card-bg)',
                  border: '1px solid var(--card-border)',
                  color: 'var(--text-heading)',
                  boxShadow: 'var(--shadow-val)'
                }}
              >
                <UserPlus className="w-4 h-4 text-teal-600" />
                <span>{user ? 'View Dashboard' : 'Become a Donor'}</span>
              </Link>
            </div>

            {/* Micro trust indicators */}
            <div className="flex items-center gap-6 pt-4 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Zero Commercial Charges</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Privacy-Preserving Geocoding</span>
              </div>
            </div>
          </div>

          {/* Hero Right: Healthcare Visual & Live Network Showcase */}
          <div className="lg:col-span-5 relative">
            <div
              className="card-panel p-6 sm:p-8 space-y-6 relative overflow-hidden"
              style={{
                border: '1px solid var(--card-border)',
                background: 'linear-gradient(135deg, var(--card-bg) 0%, var(--subtle-bg) 100%)'
              }}
            >
              {/* Corner ambient glow */}
              <div className="absolute -top-16 -right-16 w-36 h-36 bg-brand-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-brand-50/80 dark:bg-brand-900/30 p-2 flex items-center justify-center">
                    <img src="/logo-icon.svg" alt="JeevDhara" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm" style={{ color: 'var(--text-heading)' }}>
                      JeevDhara Dispatch
                    </h3>
                    <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
                      Real-Time Lifeline
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </div>
              </div>

              {/* Blood group quick compatibility matrix */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Universal & Critical Groups
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {['O-', 'O+', 'AB-', 'A+'].map((grp) => (
                    <div
                      key={grp}
                      className="p-2.5 rounded-xl text-center space-y-1 transition-transform hover:scale-105"
                      style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}
                    >
                      <BloodGroupBadge bloodGroup={grp} size="sm" className="mx-auto" />
                      <span className="text-[9px] font-bold block" style={{ color: 'var(--text-muted)' }}>
                        {grp === 'O-' ? 'Universal' : grp === 'AB-' ? 'Rare' : 'High Need'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Simulation status pill */}
              <div
                className="p-3.5 rounded-xl flex items-center justify-between text-xs"
                style={{ background: 'rgba(229, 57, 53, 0.06)', border: '1px solid rgba(229, 57, 53, 0.15)' }}
              >
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-600 animate-pulse" />
                  <span className="font-semibold text-brand-700 dark:text-brand-300">
                    Auto-Expiry Index Active
                  </span>
                </div>
                <span className="font-bold text-[10px] uppercase text-brand-600">24h TTL</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────── 2. HOW JEEVDHARA WORKS ──────────────── */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-widest">
            Simplified Life-Saving Coordination
          </span>
          <h2 className="text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
            How JeevDhara Works
          </h2>
          <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            Transparent, rapid coordination in four streamlined stages.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Register & Geocode',
              desc: 'Donors and healthcare centres register with medical eligibility details. Locations are safely geocoded.',
              icon: UserPlus,
              color: 'text-brand-600',
              bg: 'rgba(229, 57, 53, 0.08)'
            },
            {
              step: '02',
              title: 'Emergency Request',
              desc: 'Requesters or hospitals submit urgent needs specifying blood type, units, and hospital address.',
              icon: Droplet,
              color: 'text-rose-600',
              bg: 'rgba(244, 63, 94, 0.08)'
            },
            {
              step: '03',
              title: 'AI Proximity Match',
              desc: 'The matching algorithm scores nearby eligible donors based on distance, compatibility, and health state.',
              icon: Sparkles,
              color: 'text-teal-600',
              bg: 'rgba(0, 150, 136, 0.08)'
            },
            {
              step: '04',
              title: 'Track & Fulfill',
              desc: 'Direct communication via WhatsApp and SMS alerts with real-time status tracking until fulfillment.',
              icon: CheckCircle2,
              color: 'text-emerald-600',
              bg: 'rgba(16, 185, 129, 0.08)'
            }
          ].map((item) => (
            <div
              key={item.step}
              className="card-panel p-6 space-y-4 relative group hover:-translate-y-1 transition-all duration-300"
              style={{ border: '1px solid var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: item.bg }}
                >
                  <item.icon className={`w-6 h-6 ${item.color}`} />
                </div>
                <span className="text-2xl font-black opacity-20 select-none" style={{ color: 'var(--text-heading)' }}>
                  {item.step}
                </span>
              </div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-heading)' }}>
                {item.title}
              </h3>
              <p className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ──────────────── 3. OUR IMPACT (DATABASE FIGURES) ──────────────── */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-brand-600 uppercase tracking-widest">
              Live Verified Metrics
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1" style={{ color: 'var(--text-heading)' }}>
              Our Platform Impact
            </h2>
            <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Real-time figures queried directly from the JeevDhara production database.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-400">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            <span>Database Connected</span>
          </div>
        </div>

        {loadingImpact ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
            <KpiCardSkeleton />
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Registered Donors',
                value: impactStats?.registeredDonors ?? 0,
                icon: Users,
                color: 'text-brand-600',
                note: 'Verified in database'
              },
              {
                label: 'Participating Centres',
                value: impactStats?.participatingCentres ?? 0,
                icon: Building2,
                color: 'text-teal-600',
                note: 'Hospitals & Blood Banks'
              },
              {
                label: 'Active Emergencies',
                value: impactStats?.activeRequests ?? 0,
                icon: Activity,
                color: 'text-rose-600',
                note: 'Live in 24h window'
              },
              {
                label: 'Fulfilled Requests',
                value: impactStats?.fulfilledRequests ?? 0,
                icon: HeartHandshake,
                color: 'text-emerald-600',
                note: 'Successfully coordinated'
              }
            ].map((stat, i) => (
              <div
                key={i}
                className="card-panel p-5 space-y-2 hover:-translate-y-0.5 transition-all"
                style={{ border: '1px solid var(--card-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                    {stat.label}
                  </span>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
                <div className="text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
                  {stat.value.toLocaleString()}
                </div>
                <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                  {stat.note}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ──────────────── 4. VERIFIED BLOOD CENTRE AVAILABILITY ──────────────── */}
      {verifiedInstitutions.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-widest">
                Participating Centres
              </span>
              <h2 className="text-2xl font-black tracking-tight mt-1" style={{ color: 'var(--text-heading)' }}>
                Live Blood Centre Availability
              </h2>
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                Real-time component inventories reported by participating blood banks.
              </p>
            </div>
            <Link
              to="/create-request"
              className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors uppercase tracking-wider"
            >
              Request From Bank &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {verifiedInstitutions.map((bank) => (
              <div
                key={bank._id}
                className="card-panel p-5 space-y-4"
                style={{ border: '1px solid var(--card-border)' }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Database className="w-4 h-4 text-brand-600" />
                      <h3 className="font-bold text-sm" style={{ color: 'var(--text-heading)' }}>
                        {bank.bloodBankName || bank.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs mt-1 font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{bank.location || 'Verified Location'}</span>
                    </div>
                  </div>
                  <StatusBadge status="available" customLabel="Active Inventory" size="sm" />
                </div>

                {/* Units Matrix */}
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-2">
                  {bloodGroupsList.map((bg) => {
                    const units = bank.availableUnits?.[bg] ?? 0;
                    const isLow = units > 0 && units < 5;
                    const isOut = units === 0;

                    return (
                      <div
                        key={bg}
                        className="p-2 rounded-xl text-center space-y-0.5"
                        style={{
                          background: isOut
                            ? 'rgba(239, 68, 68, 0.05)'
                            : isLow
                            ? 'rgba(245, 158, 11, 0.08)'
                            : 'var(--subtle-bg)',
                          border: '1px solid var(--card-border)'
                        }}
                      >
                        <span className="font-black text-xs text-brand-600 block">{bg}</span>
                        <span
                          className={`text-sm font-black block ${
                            isOut ? 'text-red-500' : isLow ? 'text-amber-500' : ''
                          }`}
                          style={isOut || isLow ? {} : { color: 'var(--text-heading)' }}
                        >
                          {units}
                        </span>
                        <span className="text-[8px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                          {isOut ? 'Empty' : 'Units'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ──────────────── 5. LIVE DONOR MAP ──────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-brand-600 uppercase tracking-widest">
              Geospatial Network
            </span>
            <h2 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
              Interactive Live Network Map
            </h2>
          </div>
        </div>
        <LiveDonorMap />
      </section>

      {/* ──────────────── 6. QUICK PROXIMITY MATCHER WIDGET ──────────────── */}
      <section
        className="p-6 sm:p-8 card-panel shadow-md space-y-6"
        style={{ border: '1px solid var(--card-border)' }}
      >
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              AI Matching Algorithm
            </div>
            <h2 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
              Quick Proximity Matcher
            </h2>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Simulate JeevDhara's multi-factor matching engine: select target blood group and enter any locality or city.
            </p>
          </div>

          <form onSubmit={handleQuickLookup} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                className="block text-[10px] font-bold mb-1.5 uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                Target Blood Group
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all cursor-pointer"
                style={{
                  background: 'var(--input-bg)',
                  border: '1px solid var(--input-border)',
                  color: 'var(--text-heading)'
                }}
              >
                {bloodGroupsList.map((gp) => (
                  <option key={gp} value={gp}>
                    {gp} (Show compatible donors)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                className="block text-[10px] font-bold mb-1.5 uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                Hospital Address or City
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. T Nagar Chennai, Indiranagar Bangalore, or Bandra Mumbai"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  className="w-full rounded-xl pl-4 pr-12 py-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
                  style={{
                    background: 'var(--input-bg)',
                    border: '1px solid var(--input-border)',
                    color: 'var(--text-heading)'
                  }}
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="absolute right-1.5 top-1.5 bg-brand-600 hover:bg-brand-700 p-2.5 rounded-lg text-white transition-all cursor-pointer disabled:opacity-50"
                  aria-label="Search matching donors"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>

          {/* Matches Output */}
          {searched && (
            <div className="pt-6 space-y-4" style={{ borderTop: '1px solid var(--card-border)' }}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  Matches Found: {matchedDonors.length} compatible donor{matchedDonors.length === 1 ? '' : 's'}
                </h3>
                {matchedDonors.length > 0 && (
                  <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400">
                    Ranked by AI Compatibility Score
                  </span>
                )}
              </div>

              {lookupLoading ? (
                <div className="py-8">
                  <JeevDharaLoader size="sm" message="Running proximity calculations..." />
                </div>
              ) : matchedDonors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {matchedDonors.slice(0, 4).map((donor) => (
                    <DonorCard key={donor._id} donor={donor} />
                  ))}
                </div>
              ) : (
                <div
                  className="text-center py-8 text-xs font-semibold card-panel p-6"
                  style={{ border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                >
                  No active/available compatible donors found near "{locationInput}".
                  Try specifying another major Indian city or district.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ──────────────── 7. ACTIVE EMERGENCY REQUESTS ──────────────── */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 uppercase tracking-widest">
              <span className="w-2 h-2 rounded-full bg-brand-600 animate-ping" />
              Live Emergency Board
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1" style={{ color: 'var(--text-heading)' }}>
              Active Patient Requests
            </h2>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Urgent blood requirements currently active. Direct WhatsApp coordination available.
            </p>
          </div>
          <Link
            to="/create-request"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors uppercase tracking-wider"
          >
            Create New Request &rarr;
          </Link>
        </div>

        {loadingRequests ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : activeRequests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeRequests.map((request) => (
              <RequestCard key={request._id} request={request} />
            ))}
          </div>
        ) : (
          <div
            className="p-12 card-panel text-center space-y-3"
            style={{ border: '1px solid var(--card-border)' }}
          >
            <div className="w-14 h-14 rounded-full bg-brand-50 dark:bg-brand-900/20 text-brand-600 flex items-center justify-center mx-auto">
              <Droplet className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold" style={{ color: 'var(--text-heading)' }}>
              No active emergency requests right now.
            </h3>
            <p className="text-xs font-semibold max-w-sm mx-auto" style={{ color: 'var(--text-muted)' }}>
              All recent emergency cases have been answered. Register as a donor to be alerted for future requirements in your city.
            </p>
          </div>
        )}
      </section>

      {/* ──────────────── 8. WHY JEEVDHARA? ──────────────── */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-widest">
            Healthcare Technology Advantage
          </span>
          <h2 className="text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
            Why JeevDhara?
          </h2>
          <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            Engineered to solve the critical friction points in emergency blood delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: 'Sub-Minute AI Matching',
              desc: 'Calculates multi-factor compatibility scores based on blood group, eligibility, and precise distance.',
              icon: Sparkles
            },
            {
              title: 'Geocoded Privacy',
              desc: 'Donor locations are protected with anonymized coordinate jittering. Exact street addresses are never publicly exposed.',
              icon: ShieldCheck
            },
            {
              title: '24-Hour TTL Auto-Cleanup',
              desc: 'Emergency blood requests automatically expire after 24 hours, ensuring only genuinely active needs remain visible.',
              icon: Clock
            },
            {
              title: 'Institutional Alignment',
              desc: 'Direct interoperability for hospitals and licensed blood banks to monitor unit inventory and coordinate transfers.',
              icon: Building2
            }
          ].map((item, i) => (
            <div
              key={i}
              className="card-panel p-6 space-y-3"
              style={{ border: '1px solid var(--card-border)' }}
            >
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm" style={{ color: 'var(--text-heading)' }}>
                {item.title}
              </h3>
              <p className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ──────────────── 9. CALL TO ACTION BANNER ──────────────── */}
      <section
        className="rounded-3xl p-8 sm:p-12 relative overflow-hidden text-white shadow-xl"
        style={{
          background: 'linear-gradient(135deg, #C62828 0%, #E53935 55%, #00695C 100%)'
        }}
      >
        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="text-xs font-black uppercase tracking-widest text-white/80">
            Join the Lifeline Network
          </span>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            Ready to save lives or register your institution?
          </h2>
          <p className="text-sm font-medium text-white/90 leading-relaxed">
            Whether you are an individual donor, a registered hospital, or a blood centre,
            JeevDhara provides the technology and coordination infrastructure to ensure no patient waits.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              to="/register"
              className="px-6 py-3.5 rounded-2xl bg-white text-brand-700 hover:bg-slate-100 font-bold text-xs uppercase tracking-wider transition-all shadow-lg"
            >
              Join as a Donor
            </Link>
            <Link
              to="/register"
              className="px-6 py-3.5 rounded-2xl bg-teal-900/40 hover:bg-teal-900/60 text-white font-bold text-xs uppercase tracking-wider transition-all border border-white/30 backdrop-blur-sm"
            >
              Register Healthcare Institution
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
