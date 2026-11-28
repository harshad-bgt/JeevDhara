import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import JeevDharaLoader from '../components/JeevDharaLoader';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import {
  User, CheckCircle2, ShieldAlert, Stethoscope, X, History
} from 'lucide-react';

const Profile = () => {
  const {
    user: authUser,
    applicationProfile: user,
    updateProfile,
    submitHealthCheckup,
    error,
    setError,
  } = useContext(AuthContext);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [location, setLocation] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [weight, setWeight] = useState('65');
  const [hemoglobin, setHemoglobin] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Health Checkup Modal State
  const [showCheckupModal, setShowCheckupModal] = useState(false);
  const [checkupWeight, setCheckupWeight] = useState('65');
  const [checkupHb, setCheckupHb] = useState('');
  const [checkupHealth, setCheckupHealth] = useState('Healthy');
  const [checkupConditions, setCheckupConditions] = useState(['None']);
  const [checkupMeds, setCheckupMeds] = useState('None');
  const [checkupIllness, setCheckupIllness] = useState(false);
  const [checkupTattoo, setCheckupTattoo] = useState(false);
  const [checkupPregnancy, setCheckupPregnancy] = useState('Not Applicable');
  const [checkupDonationType, setCheckupDonationType] = useState('First-Time Donor');
  const [checkupLastDonationDate, setCheckupLastDonationDate] = useState('');
  const [checkupLoading, setCheckupLoading] = useState(false);
  const [checkupSuccessMsg, setCheckupSuccessMsg] = useState(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setBloodGroup(user.bloodGroup || 'O+');
      setLocation(user.location || '');
      setGender(user.gender || 'Male');
      setWeight(user.weight ? String(user.weight) : '65');
      setHemoglobin(user.hemoglobin ? String(user.hemoglobin) : '');

      if (user.dob) {
        setDob(new Date(user.dob).toISOString().split('T')[0]);
      }

      setCheckupWeight(user.weight ? String(user.weight) : '65');
      setCheckupHb(user.hemoglobin ? String(user.hemoglobin) : '');
      setCheckupHealth(user.currentHealthCondition || 'Healthy');
      setCheckupConditions(user.majorMedicalConditions || ['None']);
      setCheckupMeds(user.currentMedications || 'None');
      setCheckupIllness(Boolean(user.recentIllnessOrSurgery));
      setCheckupTattoo(Boolean(user.recentTattooOrPiercing));
      setCheckupPregnancy(user.pregnancyStatus || 'Not Applicable');
      setCheckupDonationType(user.donationType || 'First-Time Donor');
      if (user.lastDonationDate) {
        setCheckupLastDonationDate(new Date(user.lastDonationDate).toISOString().split('T')[0]);
      }
    }
  }, [user]);

  useEffect(() => {
    return () => setError(null);
  }, [setError]);

  const handleConditionToggle = (cond) => {
    if (cond === 'None') {
      setCheckupConditions(['None']);
      return;
    }
    let updated = checkupConditions.filter((c) => c !== 'None');
    if (updated.includes(cond)) {
      updated = updated.filter((c) => c !== cond);
      if (updated.length === 0) updated = ['None'];
    } else {
      updated.push(cond);
    }
    setCheckupConditions(updated);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      setError('Please enter a valid 10-digit Indian phone number (starting with 6, 7, 8, or 9)');
      return;
    }

    setLoading(true);
    const res = await updateProfile({
      name,
      phone,
      bloodGroup,
      location,
      dob,
      gender,
      weight: Number(weight),
      hemoglobin: hemoglobin ? Number(hemoglobin) : null,
    });
    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }
  };

  const handleHealthCheckupSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCheckupLoading(true);

    const res = await submitHealthCheckup({
      weight: Number(checkupWeight),
      hemoglobin: checkupHb ? Number(checkupHb) : null,
      currentHealthCondition: checkupHealth,
      majorMedicalConditions: checkupConditions,
      currentMedications: checkupMeds,
      recentIllnessOrSurgery: checkupIllness,
      recentTattooOrPiercing: checkupTattoo,
      pregnancyStatus: checkupPregnancy,
      lastDonationDate: checkupLastDonationDate || null,
      donationType: checkupDonationType,
    });
    setCheckupLoading(false);

    if (res.success) {
      setCheckupSuccessMsg('Health checkup logged successfully!');
      setTimeout(() => {
        setCheckupSuccessMsg(null);
        setShowCheckupModal(false);
      }, 1500);
    }
  };

  if (!authUser || !user) {
    return (
      <div className="min-h-[70vh] flex justify-center items-center bg-[#050505]">
        <JeevDharaLoader size="md" message="Loading profile..." />
      </div>
    );
  }

  const inputCls =
    'editorial-input w-full rounded-xl px-4 py-2.5 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#E53935]';
  const labelCls = 'block text-[11px] font-semibold mb-1.5 uppercase tracking-[0.14em] text-[#A1A1AA]';

  return (
    <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div className="flex items-center gap-4">
            <BloodGroupBadge bloodGroup={user.bloodGroup || 'O+'} size="lg" />
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block">
                Member Profile
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-medium text-[#F5F5F5]">
                {user.name}
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={user.preliminaryStatus || 'unverified'} />
              </div>
            </div>
          </div>

          {user.role === 'donor' && (
            <button
              type="button"
              onClick={() => setShowCheckupModal(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#C62828] hover:bg-[#E53935] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Log Health Checkup</span>
            </button>
          )}
        </header>

        {error && (
          <div className="p-4 rounded-xl bg-[#781D2A]/25 border border-[#E53935]/40 text-xs text-[#FCA5A5] flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#E53935]" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 rounded-xl bg-[#00695C]/20 border border-[#00695C]/45 text-xs text-[#4DB6AC] flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Profile updated successfully.</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="editorial-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
            <User className="w-4 h-4 text-[#E53935]" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
              Personal & Location Details
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone Number</label>
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Blood Group</label>
              <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputCls}>
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((gp) => (
                  <option key={gp} value={gp}>{gp}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>City / Locality</label>
              <input type="text" required value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Date of Birth</label>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Weight (kg)</label>
              <input type="number" min="30" max="200" value={weight} onChange={(e) => setWeight(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-[#C62828] hover:bg-[#E53935] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors cursor-pointer"
            >
              {loading ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>

        {/* Health Checkup History */}
        {user.healthCheckupHistory?.length > 0 && (
          <div className="editorial-card rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
              <History className="w-4 h-4 text-[#E53935]" />
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                Recent Health Checkup Logs
              </h2>
            </div>
            <div className="space-y-3">
              {user.healthCheckupHistory.slice(0, 5).map((item, idx) => (
                <div key={idx} className="rounded-xl bg-[#101010] border border-white/[0.06] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#F5F5F5]">{item.currentHealthCondition}</p>
                    <p className="text-xs text-[#71717A]">
                      {item.checkupDate ? new Date(item.checkupDate).toLocaleDateString() : 'Recorded'} &bull; {item.weight} kg
                    </p>
                  </div>
                  <StatusBadge status={item.computedStatus || 'unverified'} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Health Checkup Modal */}
      {showCheckupModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg editorial-card rounded-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="font-display text-xl font-medium text-[#F5F5F5]">
                Update Health Checkup
              </h3>
              <button
                type="button"
                onClick={() => setShowCheckupModal(false)}
                className="p-2 rounded-full border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {checkupSuccessMsg && (
              <div className="p-3 rounded-xl bg-[#00695C]/20 border border-[#00695C]/40 text-xs text-[#4DB6AC]">
                {checkupSuccessMsg}
              </div>
            )}

            <form onSubmit={handleHealthCheckupSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Weight (kg)</label>
                  <input type="number" required value={checkupWeight} onChange={(e) => setCheckupWeight(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Hemoglobin (g/dL)</label>
                  <input type="number" step="0.1" value={checkupHb} onChange={(e) => setCheckupHb(e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Current Health Condition</label>
                <select value={checkupHealth} onChange={(e) => setCheckupHealth(e.target.value)} className={inputCls}>
                  <option value="Healthy">Healthy & Well</option>
                  <option value="Mild Unwellness">Mild Unwellness</option>
                  <option value="Unwell">Unwell / Sick</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>Medical Conditions</label>
                <div className="flex flex-wrap gap-1.5">
                  {['None', 'Diabetes', 'Hypertension', 'Asthma', 'Other'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleConditionToggle(c)}
                      className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                        checkupConditions.includes(c)
                          ? 'bg-[#C62828] text-white'
                          : 'bg-[#101010] border border-white/[0.08] text-[#A1A1AA]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2.5 text-xs text-[#F5F5F5] cursor-pointer">
                  <input type="checkbox" checked={checkupIllness} onChange={(e) => setCheckupIllness(e.target.checked)} className="accent-[#C62828]" />
                  <span>Major illness/surgery in last 6 months</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-[#F5F5F5] cursor-pointer">
                  <input type="checkbox" checked={checkupTattoo} onChange={(e) => setCheckupTattoo(e.target.checked)} className="accent-[#C62828]" />
                  <span>Tattoo/piercing in last 6 months</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={checkupLoading}
                className="w-full rounded-full bg-[#C62828] hover:bg-[#E53935] py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white cursor-pointer"
              >
                {checkupLoading ? 'Submitting...' : 'Save Health Checkup'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
