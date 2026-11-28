import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import JeevDharaLoader from '../components/JeevDharaLoader';
import {
  UserPlus, ShieldAlert, Heart, Activity, Stethoscope, AlertCircle, FileText,
  Building2, Database
} from 'lucide-react';

const Register = () => {
  const { register, error, setError, user, applicationProfile } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get('role');
  const [role, setRole] = useState(
    ['donor', 'hospital', 'bloodbank'].includes(initialRole) ? initialRole : 'donor'
  );

  // Basic Account Details
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [location, setLocation] = useState('');

  // Hospital fields
  const [hospitalName, setHospitalName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [emergencyContactPerson, setEmergencyContactPerson] = useState('');
  const [department, setDepartment] = useState('');

  // Blood Bank fields
  const [bloodBankName, setBloodBankName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [operatingHours, setOperatingHours] = useState('24/7 Emergency');

  // Donor Eligibility Fields
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [weight, setWeight] = useState('65');
  const [hemoglobin, setHemoglobin] = useState('');
  const [currentHealthCondition, setCurrentHealthCondition] = useState('Healthy');
  const [selectedConditions, setSelectedConditions] = useState(['None']);
  const [currentMedications, setCurrentMedications] = useState('None');
  const [recentIllnessOrSurgery, setRecentIllnessOrSurgery] = useState(false);
  const [recentTattooOrPiercing, setRecentTattooOrPiercing] = useState(false);
  const [pregnancyStatus, setPregnancyStatus] = useState('Not Applicable');
  const [donationType, setDonationType] = useState('First-Time Donor');
  const [lastDonationDate, setLastDonationDate] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && applicationProfile) navigate('/dashboard');
  }, [user, applicationProfile, navigate]);

  useEffect(() => {
    return () => setError(null);
  }, [setError]);

  const handleConditionToggle = (cond) => {
    if (cond === 'None') {
      setSelectedConditions(['None']);
      return;
    }
    let updated = selectedConditions.filter((c) => c !== 'None');
    if (updated.includes(cond)) {
      updated = updated.filter((c) => c !== cond);
      if (updated.length === 0) updated = ['None'];
    } else {
      updated.push(cond);
    }
    setSelectedConditions(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      setError('Please enter a valid 10-digit Indian phone number');
      return;
    }

    if (role === 'donor' && !dob) {
      setError('Please enter your Date of Birth to verify donor eligibility');
      return;
    }
    if (role === 'donor' && (Number(weight) < 30 || Number(weight) > 200)) {
      setError('Please enter a valid body weight (30-200 kg)');
      return;
    }

    const finalEmail = user ? user.email || email : email;

    const data = {
      name: role === 'hospital' ? hospitalName : role === 'bloodbank' ? bloodBankName : name,
      email: finalEmail,
      phone,
      role,
      hospitalName,
      registrationNumber,
      emergencyContactPerson,
      department,
      bloodBankName,
      licenseNumber,
      operatingHours,
      bloodGroup,
      location,
      dob,
      gender,
      weight: Number(weight),
      hemoglobin: hemoglobin ? Number(hemoglobin) : null,
      currentHealthCondition,
      majorMedicalConditions: selectedConditions,
      currentMedications,
      recentIllnessOrSurgery,
      recentTattooOrPiercing,
      pregnancyStatus,
      donationType,
      lastDonationDate: lastDonationDate || null,
    };

    setLoading(true);
    const res = await register(finalEmail, password, data);
    setLoading(false);
    if (res.success) navigate('/dashboard');
  };

  const medicalConditionOptions = [
    'None', 'Diabetes', 'Hypertension', 'Heart Disease', 'Hepatitis', 'Asthma', 'Thyroid Disorder', 'Other',
  ];

  const roles = [
    { id: 'donor', label: 'Individual / Donor', icon: <UserPlus className="w-4 h-4" /> },
    { id: 'hospital', label: 'Hospital', icon: <Building2 className="w-4 h-4" /> },
    { id: 'bloodbank', label: 'Blood Centre', icon: <Database className="w-4 h-4" /> },
  ];

  const inputCls =
    'editorial-input w-full rounded-xl px-4 py-2.5 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#E53935]';
  const labelCls = 'block text-[11px] font-semibold mb-1.5 uppercase tracking-[0.14em] text-[#A1A1AA]';

  return (
    <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto editorial-card rounded-2xl p-6 sm:p-10 space-y-7">
        <div className="space-y-2 border-b border-white/[0.08] pb-6">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block">
            Join JeevDhara
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5]">
            {user ? 'Complete Your Profile' : 'Create Your Account'}
          </h1>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Register as a voluntary donor, hospital, or licensed blood-centre representative.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                role === r.id
                  ? 'bg-[#C62828] text-white border border-[#E53935]'
                  : 'bg-[#101010] text-[#A1A1AA] border border-white/[0.08] hover:text-white'
              }`}
            >
              {r.icon}
              <span>{r.label}</span>
            </button>
          ))}
        </div>

        {role === 'donor' && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <p className="leading-relaxed">
              <strong>Clinical Screening Notice:</strong> Health details generate a preliminary status only. Final clinical donor eligibility is always determined by authorised blood-centre staff.
            </p>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#781D2A]/25 border border-[#E53935]/40 text-xs text-[#FCA5A5]">
            <ShieldAlert className="w-4 h-4 shrink-0 text-[#E53935]" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7">
          {/* Section 1: Account & Contact */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
              <UserPlus className="w-4 h-4 text-[#E53935]" />
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                {role === 'hospital' ? 'Hospital Details' : role === 'bloodbank' ? 'Blood Centre Details' : 'Account & Contact'}
              </h2>
            </div>

            {role === 'hospital' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Hospital Name</label>
                  <input type="text" required value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} placeholder="Hospital Name" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Registration Number</label>
                  <input type="text" required value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} placeholder="Registration Number" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Emergency Contact Person</label>
                  <input type="text" value={emergencyContactPerson} onChange={(e) => setEmergencyContactPerson(e.target.value)} placeholder="Contact Person" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Department</label>
                  <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" className={inputCls} />
                </div>
              </div>
            )}

            {role === 'bloodbank' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Blood Centre Name</label>
                  <input type="text" required value={bloodBankName} onChange={(e) => setBloodBankName(e.target.value)} placeholder="Blood Centre Name" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>License Number</label>
                  <input type="text" required value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="License Number" className={inputCls} />
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>Operating Hours</label>
                  <input type="text" value={operatingHours} onChange={(e) => setOperatingHours(e.target.value)} className={inputCls} />
                </div>
              </div>
            )}

            {role === 'donor' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input type="text" required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Blood Group</label>
                  <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputCls}>
                    {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((gp) => (
                      <option key={gp} value={gp}>{gp}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={user ? user.email || email : email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!!user}
                  className={`${inputCls} disabled:opacity-50`}
                />
              </div>
              {!user && (
                <div>
                  <label className={labelCls}>Password (min 6 chars)</label>
                  <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Phone (10-digit Indian)</label>
                <input type="tel" required placeholder="9876543210" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>City / Locality</label>
                <input type="text" required placeholder="City or Locality" value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>

          {/* Section 2: Donor Physical Profile */}
          {role === 'donor' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                <Activity className="w-4 h-4 text-[#E53935]" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                  Donor Physical Profile
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Date of Birth</label>
                  <input type="date" required value={dob} onChange={(e) => setDob(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => {
                      setGender(e.target.value);
                      if (e.target.value === 'Male') setPregnancyStatus('Not Applicable');
                    }}
                    className={inputCls}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Weight (kg)</label>
                  <input type="number" required min="30" max="200" value={weight} onChange={(e) => setWeight(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Hemoglobin (g/dL, Optional)</label>
                <input type="number" step="0.1" min="5" max="20" placeholder="e.g. 13.5" value={hemoglobin} onChange={(e) => setHemoglobin(e.target.value)} className={inputCls} />
              </div>
            </div>
          )}

          {/* Section 3: Medical Screening */}
          {role === 'donor' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                <Stethoscope className="w-4 h-4 text-[#E53935]" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                  Health Screening
                </h2>
              </div>

              <div>
                <label className={labelCls}>Current Health Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Healthy & Well', value: 'Healthy', active: 'border-[#00695C] bg-[#00695C]/20 text-[#4DB6AC]' },
                    { label: 'Mild Unwellness', value: 'Mild Unwellness', active: 'border-amber-500 bg-amber-500/15 text-amber-300' },
                    { label: 'Unwell / Sick', value: 'Unwell', active: 'border-[#E53935] bg-[#C62828]/20 text-[#FF8A80]' },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCurrentHealthCondition(item.value)}
                      className={`p-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        currentHealthCondition === item.value
                          ? item.active
                          : 'bg-[#101010] border-white/[0.08] text-[#A1A1AA]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Major Medical Conditions</label>
                <div className="flex flex-wrap gap-2">
                  {medicalConditionOptions.map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => handleConditionToggle(cond)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        selectedConditions.includes(cond)
                          ? 'bg-[#C62828] text-white'
                          : 'bg-[#101010] border border-white/[0.08] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {cond}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Current Medications</label>
                  <input type="text" value={currentMedications} onChange={(e) => setCurrentMedications(e.target.value)} className={inputCls} />
                </div>
                {gender !== 'Male' && (
                  <div>
                    <label className={labelCls}>Pregnancy Status</label>
                    <select value={pregnancyStatus} onChange={(e) => setPregnancyStatus(e.target.value)} className={inputCls}>
                      <option value="No">No</option>
                      <option value="Currently Pregnant / Breastfeeding">Currently Pregnant / Breastfeeding</option>
                      <option value="Not Applicable">Not Applicable</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#101010] border border-white/[0.08] cursor-pointer text-xs text-[#F5F5F5]">
                  <input type="checkbox" checked={recentIllnessOrSurgery} onChange={(e) => setRecentIllnessOrSurgery(e.target.checked)} className="w-4 h-4 accent-[#C62828]" />
                  <span>Major illness/surgery in last 6 months</span>
                </label>
                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#101010] border border-white/[0.08] cursor-pointer text-xs text-[#F5F5F5]">
                  <input type="checkbox" checked={recentTattooOrPiercing} onChange={(e) => setRecentTattooOrPiercing(e.target.checked)} className="w-4 h-4 accent-[#C62828]" />
                  <span>Tattoo/piercing in last 6 months</span>
                </label>
              </div>
            </div>
          )}

          {/* Section 4: Donation History */}
          {role === 'donor' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-white/[0.08]">
                <FileText className="w-4 h-4 text-[#E53935]" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                  Donation History
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Donation Type</label>
                  <select value={donationType} onChange={(e) => setDonationType(e.target.value)} className={inputCls}>
                    <option value="First-Time Donor">First-Time Donor</option>
                    <option value="Whole Blood">Whole Blood</option>
                    <option value="Platelets">Platelets (SDP)</option>
                    <option value="Plasma">Plasma</option>
                  </select>
                </div>
                {donationType !== 'First-Time Donor' && (
                  <div>
                    <label className={labelCls}>Last Donation Date</label>
                    <input type="date" value={lastDonationDate} onChange={(e) => setLastDonationDate(e.target.value)} className={inputCls} />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="pt-2">
            {loading ? (
              <div className="py-6 flex justify-center">
                <JeevDharaLoader size="sm" message="Creating profile and verifying..." />
              </div>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#C62828] hover:bg-[#E53935] text-white font-semibold py-3.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>Register & Continue</span>
              </button>
            )}
          </div>
        </form>

        <div className="text-center text-xs text-[#A1A1AA] border-t border-white/[0.08] pt-5">
          Already registered?{' '}
          <Link to="/login" className="text-[#E53935] hover:underline font-semibold">
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
