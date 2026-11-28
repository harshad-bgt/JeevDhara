import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import JeevDharaLoader from '../components/JeevDharaLoader';
import { MapPin, Sparkles, ShieldAlert } from 'lucide-react';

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
        urgency,
      });

      if (res.data?.success) {
        navigate('/donors', {
          state: {
            matchedDonors: res.data.matchedDonors || [],
            bloodGroup,
            hospitalAddress,
            patientName,
            unitsRequired,
            urgency,
          },
        });
      }
    } catch (err) {
      console.error('Request creation error:', err);
      setError(
        err.response?.data?.message ||
          'Failed to submit request. Please verify the hospital address and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    'editorial-input w-full rounded-xl px-4 py-3 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#E53935]';
  const labelCls = 'block text-[11px] font-semibold mb-1.5 uppercase tracking-[0.14em] text-[#A1A1AA]';

  return (
    <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto editorial-card rounded-2xl p-6 sm:p-10 space-y-8">
        <div className="space-y-2 border-b border-white/[0.08] pb-6">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block">
            Emergency Coordination
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5]">
            Find Blood Support
          </h1>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Submit patient requirements to calculate proximity and notify compatible donors nearby.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-px bg-white/[0.08] border border-white/[0.08] rounded-xl overflow-hidden text-center">
          <div className="bg-[#101010] p-3.5">
            <span className="font-display text-xs font-semibold text-[#E53935] block">01. Submit</span>
            <span className="text-[11px] text-[#71717A]">Hospital geocoded</span>
          </div>
          <div className="bg-[#101010] p-3.5">
            <span className="font-display text-xs font-semibold text-[#F5F5F5] block">02. Match</span>
            <span className="text-[11px] text-[#71717A]">Compatibility score</span>
          </div>
          <div className="bg-[#101010] p-3.5">
            <span className="font-display text-xs font-semibold text-[#4DB6AC] block">03. Coordinate</span>
            <span className="text-[11px] text-[#71717A]">Direct alerts</span>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#781D2A]/25 border border-[#E53935]/40 text-xs text-[#FCA5A5] flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#E53935]" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="patient-name" className={labelCls}>
              Patient Name / Identifier
            </label>
            <input
              id="patient-name"
              type="text"
              required
              placeholder="e.g. Ramesh Kumar or Patient ICU-4B"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="blood-group" className={labelCls}>
                Target Blood Group
              </label>
              <select
                id="blood-group"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className={`${inputCls} cursor-pointer`}
              >
                {bloodGroupsList.map((gp) => (
                  <option key={gp} value={gp}>
                    {gp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="units-req" className={labelCls}>
                Units Required
              </label>
              <input
                id="units-req"
                type="number"
                required
                min="1"
                max="20"
                value={unitsRequired}
                onChange={(e) => setUnitsRequired(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="component-type" className={labelCls}>
                Blood Component
              </label>
              <select
                id="component-type"
                value={componentType}
                onChange={(e) => setComponentType(e.target.value)}
                className={`${inputCls} cursor-pointer`}
              >
                <option value="Whole Blood">Whole Blood</option>
                <option value="Packed Red Blood Cells (PRBC)">Packed Red Blood Cells (PRBC)</option>
                <option value="Platelets (SDP/RDP)">Platelets (SDP/RDP)</option>
                <option value="Fresh Frozen Plasma (FFP)">Fresh Frozen Plasma (FFP)</option>
              </select>
            </div>

            <div>
              <label htmlFor="urgency-level" className={labelCls}>
                Urgency Priority
              </label>
              <select
                id="urgency-level"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className={`${inputCls} cursor-pointer`}
              >
                <option value="Critical">Critical (Immediate Trauma / Surgery)</option>
                <option value="Urgent">Urgent (Within 6 Hours)</option>
                <option value="Normal">Normal (Scheduled Procedure)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="hospital-address" className={labelCls}>
              Hospital Name & Complete Address
            </label>
            <div className="relative">
              <input
                id="hospital-address"
                type="text"
                required
                placeholder="e.g. Apollo Hospital, Greams Road, Chennai"
                value={hospitalAddress}
                onChange={(e) => setHospitalAddress(e.target.value)}
                className={`${inputCls} pl-10`}
              />
              <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-[#E53935]" />
            </div>
            <p className="mt-1.5 text-[11px] text-[#71717A]">
              Geocoded coordinates are used to rank compatible nearby donors.
            </p>
          </div>

          <div className="pt-3">
            {loading ? (
              <div className="py-6 flex justify-center">
                <JeevDharaLoader size="md" message="Finding blood support..." />
              </div>
            ) : (
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#C62828] hover:bg-[#E53935] text-white font-semibold py-4 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer"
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
