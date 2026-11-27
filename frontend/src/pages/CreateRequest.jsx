import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import JeevDharaLoader from '../components/JeevDharaLoader';
import {
  Droplet,
  MapPin,
  Sparkles,
  PlusCircle,
  AlertCircle,
  ShieldAlert,
  Clock,
  ArrowRight,
  CheckCircle2,
  Building2,
  Users
} from 'lucide-react';

const CreateRequest = () => {
  const navigate = useNavigate();

  const [patientName, setPatientName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [componentType, setComponentType] = useState('Whole Blood');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [unitsRequired, setUnitsRequired] = useState(1);
  const [urgency, setUrgency] = useState('Urgent');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const bloodGroupsList = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.post('/requests/create', {
        patientName,
        bloodGroup,
        hospitalAddress,
        unitsRequired: Number(unitsRequired),
        urgency
      });

      if (res.data?.success) {
        navigate('/donors', {
          state: {
            matchedDonors: res.data.matchedDonors || [],
            bloodGroup,
            hospitalAddress,
            patientName,
            unitsRequired,
            urgency
          }
        });
      }
    } catch (err) {
      console.error('Request creation error:', err);
      setError(err.response?.data?.message || 'Failed to submit request. Please verify the hospital address and try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    background: 'var(--input-bg)',
    border: '1px solid var(--input-border)',
    color: 'var(--text-heading)'
  };
  const labelStyle = { color: 'var(--text-muted)' };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* CARD CONTAINER */}
      <div className="card-panel p-6 sm:p-10 space-y-8" style={{ border: '1px solid var(--card-border)' }}>
        {/* HEADER */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-brand-50/80 dark:bg-brand-900/30 text-brand-600">
            <Droplet className="w-7 h-7 fill-current" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
            Emergency Blood Request
          </h1>
          <p className="text-xs sm:text-sm font-semibold max-w-md" style={labelStyle}>
            Submit patient requirements to initiate geocoded proximity calculations and alert nearby active donors.
          </p>
        </div>

        {/* TIMELINE OVERVIEW */}
        <div
          className="p-4 rounded-2xl grid grid-cols-3 gap-2 text-center text-xs"
          style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
        >
          <div className="space-y-1">
            <span className="font-black text-brand-600 block text-xs">1. Submit</span>
            <span className="text-[10px] font-semibold" style={labelStyle}>Details geocoded</span>
          </div>
          <div className="space-y-1 border-x" style={{ borderColor: 'var(--card-border)' }}>
            <span className="font-black text-teal-600 block text-xs">2. AI Match</span>
            <span className="text-[10px] font-semibold" style={labelStyle}>Multi-factor score</span>
          </div>
          <div className="space-y-1">
            <span className="font-black text-emerald-600 block text-xs">3. Dispatch</span>
            <span className="text-[10px] font-semibold" style={labelStyle}>WhatsApp & SMS</span>
          </div>
        </div>

        {/* ERROR BOX */}
        {error && (
          <div
            className="p-4 text-brand-700 text-xs font-semibold rounded-2xl flex items-center gap-2.5"
            style={{ background: 'rgba(220, 38, 38, 0.08)', border: '1px solid rgba(220, 38, 38, 0.2)' }}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* REQUEST FORM */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Patient Name */}
          <div>
            <label className="block text-[11px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
              Patient Name / Identifier
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Ramesh Kumar or Patient ICU-4B"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
              style={inputStyle}
            />
          </div>

          {/* Blood Group & Units */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
                Target Blood Group
              </label>
              <div className="relative">
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all cursor-pointer"
                  style={inputStyle}
                >
                  {bloodGroupsList.map((gp) => (
                    <option key={gp} value={gp}>
                      {gp}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
                Units Required
              </label>
              <input
                type="number"
                required
                min="1"
                max="20"
                value={unitsRequired}
                onChange={(e) => setUnitsRequired(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Component Type & Urgency Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
                Blood Component
              </label>
              <select
                value={componentType}
                onChange={(e) => setComponentType(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all cursor-pointer"
                style={inputStyle}
              >
                <option value="Whole Blood">Whole Blood</option>
                <option value="Packed Red Blood Cells (PRBC)">Packed Red Blood Cells (PRBC)</option>
                <option value="Platelets (SDP/RDP)">Platelets (SDP/RDP)</option>
                <option value="Fresh Frozen Plasma (FFP)">Fresh Frozen Plasma (FFP)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
                Urgency Priority
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all cursor-pointer"
                style={inputStyle}
              >
                <option value="Critical">Critical (Immediate Trauma / Surgery)</option>
                <option value="Urgent">Urgent (Within 6 Hours)</option>
                <option value="Normal">Normal (Scheduled Procedure)</option>
              </select>
            </div>
          </div>

          {/* Hospital Address / Geocode input */}
          <div>
            <label className="block text-[11px] font-bold mb-1.5 uppercase tracking-wide" style={labelStyle}>
              Hospital Name & Complete Address
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="e.g. Apollo Hospital, Greams Road, Thousand Lights, Chennai"
                value={hospitalAddress}
                onChange={(e) => setHospitalAddress(e.target.value)}
                className="w-full rounded-xl pl-10 pr-4 py-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
                style={inputStyle}
              />
              <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-brand-600" />
            </div>
            <p className="mt-1.5 text-[10px] font-medium" style={labelStyle}>
              Our geocoding engine will calculate straight-line distances and route compatibility to eligible nearby donors.
            </p>
          </div>

          {/* SUBMIT BUTTON WITH LOADER */}
          <div className="pt-4">
            {loading ? (
              <div className="py-4">
                <JeevDharaLoader size="md" message="Geocoding hospital and matching compatible donors..." />
              </div>
            ) : (
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-brand-600/25 cursor-pointer btn-blood-glow text-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>Geocode & Match Nearby Donors</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRequest;
