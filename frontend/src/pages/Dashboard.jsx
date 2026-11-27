import React, { useContext, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import LiveDonorMap from '../components/LiveDonorMap';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import JeevDharaLoader from '../components/JeevDharaLoader';
import { CardSkeleton, KpiCardSkeleton, TableRowSkeleton } from '../components/SkeletonLoader';
import {
  Droplet,
  Activity,
  MapPin,
  Phone,
  Mail,
  Terminal,
  Send,
  CheckCircle2,
  History,
  ChevronRight,
  ChevronDown,
  Stethoscope,
  Clock,
  AlertTriangle,
  AlertCircle,
  Bell,
  Building2,
  Database,
  Package,
  Edit3,
  X,
  Check,
  Sparkles,
  ShieldCheck,
  PlusCircle,
  FileCheck2,
  ArrowRight
} from 'lucide-react';

const Dashboard = () => {
  const { user: authUser, applicationProfile: user, toggleAvailability } = useContext(AuthContext);
  const [myRequests, setMyRequests] = useState([]);
  const [smsLogs, setSmsLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [showSMSLogs, setShowSMSLogs] = useState(false);
  const [respondingTo, setRespondingTo] = useState(null);

  // Blood Bank Inventory State
  const [editingInventory, setEditingInventory] = useState(false);
  const [inventoryValues, setInventoryValues] = useState({});
  const [savingInventory, setSavingInventory] = useState(false);
  const [inventorySavedMsg, setInventorySavedMsg] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const reqRes = await api.get('/requests/my-requests');
        if (reqRes.data?.success) setMyRequests(reqRes.data.requests || []);

        const smsRes = await api.get('/requests/sms-simulation');
        if (smsRes.data?.success) setSmsLogs(smsRes.data.logs || []);

        // Get donor notifications
        const notifRes = await api.get('/requests/donor-notifications');
        if (notifRes.data?.success) setNotifications(notifRes.data.notifications || []);
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
      } finally {
        setLoadingRequests(false);
      }
    };
    fetchData();

    const interval = setInterval(async () => {
      try {
        const smsRes = await api.get('/requests/sms-simulation');
        if (smsRes.data?.success) setSmsLogs(smsRes.data.logs || []);
        const notifRes = await api.get('/requests/donor-notifications');
        if (notifRes.data?.success) setNotifications(notifRes.data.notifications || []);
      } catch (err) {
        /* silent periodic sync */
      }
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user?.availableUnits) {
      setInventoryValues(user.availableUnits);
    }
  }, [user]);

  const handleRefreshSMS = async (e) => {
    e.stopPropagation();
    try {
      const smsRes = await api.get('/requests/sms-simulation');
      if (smsRes.data?.success) setSmsLogs(smsRes.data.logs || []);
    } catch (err) {
      console.error('Refresh SMS logs failed:', err);
    }
  };

  const handleRespondNotification = async (requestId, action) => {
    setRespondingTo(requestId);
    try {
      await api.post('/requests/respond-notification', { requestId, action });
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === requestId ? { ...n, responseStatus: action === 'accept' ? 'accepted' : 'declined' } : n
        )
      );
    } catch (err) {
      console.error('Respond to notification failed:', err);
    } finally {
      setRespondingTo(null);
    }
  };

  const handleSaveInventory = async () => {
    setSavingInventory(true);
    try {
      await api.put('/users/bloodbank-inventory', { availableUnits: inventoryValues });
      setEditingInventory(false);
      setInventorySavedMsg(true);
      setTimeout(() => setInventorySavedMsg(false), 3000);
    } catch (err) {
      console.error('Save inventory failed:', err);
    } finally {
      setSavingInventory(false);
    }
  };

  const calculateDaysSinceCheckup = () => {
    if (!user || !user.lastHealthCheckupDate) return 999;
    const lastDate = new Date(user.lastHealthCheckupDate);
    return Math.floor((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
  };

  const daysSinceCheckup = calculateDaysSinceCheckup();
  const isCheckupDue = daysSinceCheckup >= 15;

  if (!authUser) {
    return (
      <div className="flex justify-center items-center h-[65vh]">
        <JeevDharaLoader size="md" message="Authenticating session credentials..." />
      </div>
    );
  }

  // User is authenticated in Firebase but has no MongoDB profile (e.g. first time Google Login)
  if (authUser && !user) {
    return (
      <div
        className="max-w-md mx-auto px-6 py-12 mt-12 text-center card-panel space-y-4"
        style={{ border: '1px solid var(--card-border)' }}
      >
        <div className="w-16 h-16 bg-brand-600/10 text-brand-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
          Profile Incomplete
        </h2>
        <p className="text-xs font-semibold leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          You have successfully authenticated, but we need a few details to complete your JeevDhara profile (like Blood Group and location).
        </p>
        <Link
          to="/register"
          className="inline-block mt-4 bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-lg shadow-brand-600/20 text-xs"
        >
          Complete Profile &rarr;
        </Link>
      </div>
    );
  }

  const role = user.role || 'donor';
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  // ─────────────────────────────────────────────────────────────
  // ──── BLOOD BANK DASHBOARD ────
  // ─────────────────────────────────────────────────────────────
  if (role === 'bloodbank') {
    const totalUnits = Object.values(inventoryValues).reduce((acc, curr) => acc + (Number(curr) || 0), 0);
    const lowStockCount = bloodGroups.filter((bg) => (inventoryValues[bg] || 0) < 5).length;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* HEADER */}
        <header className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderBottom: '1px solid var(--card-border)' }}>
          <div>
            <div className="flex items-center gap-2">
              <Database className="w-6 h-6 text-brand-600" />
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
                Blood Centre Operations
              </h1>
            </div>
            <p className="text-xs font-semibold mt-1" style={{ color: 'var(--text-muted)' }}>
              {user.bloodBankName || user.name} &bull; License: {user.licenseNumber || 'Verified Medical Centre'} &bull; Operating Hours: {user.operatingHours || '24/7 Emergency'}
            </p>
          </div>
          <StatusBadge status="available" customLabel="Licensed Centre Active" />
        </header>

        {/* INVENTORY KPIS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Total Units Available</span>
            <div className="text-3xl font-black text-brand-600">{totalUnits}</div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Across all 8 blood groups</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Low Stock Alert Groups</span>
            <div className="text-3xl font-black text-amber-500">{lowStockCount}</div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Groups below 5 units</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Dispatched Requests</span>
            <div className="text-3xl font-black text-teal-600">{myRequests.length}</div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Total hospital dispatches</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Location Verified</span>
            <div className="text-lg font-black truncate" style={{ color: 'var(--text-heading)' }}>
              {user.location || 'Local Region'}
            </div>
            <span className="text-[10px] font-semibold text-emerald-600">Geocoded for discovery</span>
          </div>
        </div>

        {/* INVENTORY MATRIX */}
        <div className="card-panel p-6 space-y-5" style={{ border: '1px solid var(--card-border)' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide flex items-center gap-2" style={{ color: 'var(--text-heading)' }}>
                <Package className="w-4 h-4 text-brand-600" />
                Component & Blood Unit Inventory
              </h3>
              <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Update component units regularly to reflect on the public JeevDhara discovery map.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {inventorySavedMsg && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Inventory Saved!
                </span>
              )}
              {editingInventory ? (
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveInventory}
                    disabled={savingInventory}
                    className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{savingInventory ? 'Saving...' : 'Save Stock'}</span>
                  </button>
                  <button
                    onClick={() => setEditingInventory(false)}
                    className="text-xs font-bold py-1.5 px-3 rounded-xl flex items-center gap-1 cursor-pointer"
                    style={{ background: 'var(--subtle-bg)', color: 'var(--text-muted)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingInventory(true)}
                  className="text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 py-1.5 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-md btn-blood-glow"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Update Inventory</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
            {bloodGroups.map((bg) => {
              const units = inventoryValues[bg] ?? 0;
              const isLow = units > 0 && units < 5;
              const isOut = units === 0;

              return (
                <div
                  key={bg}
                  className="text-center p-3.5 rounded-2xl transition-all"
                  style={{
                    background: isOut
                      ? 'rgba(239, 68, 68, 0.05)'
                      : isLow
                      ? 'rgba(245, 158, 11, 0.06)'
                      : 'var(--subtle-bg)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  <BloodGroupBadge bloodGroup={bg} size="sm" className="mx-auto mb-2" />
                  {editingInventory ? (
                    <input
                      type="number"
                      min="0"
                      max="999"
                      value={inventoryValues[bg] ?? 0}
                      onChange={(e) =>
                        setInventoryValues({ ...inventoryValues, [bg]: Number(e.target.value) })
                      }
                      className="w-full text-center text-lg font-black rounded-lg py-1 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                      style={{
                        background: 'var(--input-bg)',
                        border: '1px solid var(--input-border)',
                        color: 'var(--text-heading)'
                      }}
                    />
                  ) : (
                    <div
                      className={`text-2xl font-black ${
                        isOut ? 'text-red-500' : isLow ? 'text-amber-500' : ''
                      }`}
                      style={isOut || isLow ? {} : { color: 'var(--text-heading)' }}
                    >
                      {units}
                    </div>
                  )}
                  <span
                    className="text-[9px] font-bold uppercase tracking-wider block mt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {isOut ? 'Depleted' : isLow ? 'Low Stock' : 'Units'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ACTIVE REQUESTS DISPATCH FEED */}
        <div className="card-panel p-6 space-y-4" style={{ border: '1px solid var(--card-border)' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wide flex items-center gap-2" style={{ color: 'var(--text-heading)' }}>
              <Bell className="w-4 h-4 text-brand-600" />
              Emergency Request Queue
            </h3>
            <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400">
              Live Inter-facility Dispatch
            </span>
          </div>

          {myRequests.length > 0 ? (
            <div className="space-y-2.5">
              {myRequests.map((req) => (
                <div
                  key={req._id}
                  className="p-3.5 rounded-xl flex items-center justify-between transition-all"
                  style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
                >
                  <div className="flex items-center gap-3">
                    <BloodGroupBadge bloodGroup={req.bloodGroup} size="sm" />
                    <div>
                      <span className="font-bold text-xs" style={{ color: 'var(--text-heading)' }}>
                        {req.patientName}
                      </span>
                      <div className="flex items-center gap-2 text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        <span>{req.unitsRequired} units required</span>
                        <span>&bull;</span>
                        <span>{new Date(req.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={req.status === 'pending' ? 'urgent' : 'available'} customLabel={req.status} size="sm" />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              No active emergency dispatch requests queued for this centre.
            </div>
          )}
        </div>

        {/* MAP */}
        <section className="pt-2">
          <LiveDonorMap />
        </section>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // ──── HOSPITAL DASHBOARD ────
  // ─────────────────────────────────────────────────────────────
  if (role === 'hospital') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* HEADER */}
        <header className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderBottom: '1px solid var(--card-border)' }}>
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6 text-brand-600" />
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
                Hospital Emergency Portal
              </h1>
            </div>
            <p className="text-xs font-semibold mt-1" style={{ color: 'var(--text-muted)' }}>
              {user.hospitalName || user.name} &bull; Reg: {user.registrationNumber || 'Verified Hospital'} &bull; Emergency Desk: {user.emergencyContactPerson || user.phone || 'Available'}
            </p>
          </div>
          <Link
            to="/create-request"
            className="bg-brand-600 hover:bg-brand-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs flex items-center gap-2 shadow-md btn-blood-glow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Patient Request</span>
          </Link>
        </header>

        {/* HOSPITAL METRICS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Total Requests Posted</span>
            <div className="text-3xl font-black text-brand-600">{myRequests.length}</div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Patient cases created</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>Active Emergencies</span>
            <div className="text-3xl font-black text-rose-600">
              {myRequests.filter((r) => r.status === 'pending').length}
            </div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Awaiting fulfillment</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>AI Auto-Matching</span>
            <div className="text-3xl font-black text-teal-600">Active</div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Proximity algorithms engaged</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>SMS Fallback Trigger</span>
            <div className="text-3xl font-black text-indigo-600">{smsLogs.length}</div>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Dispatched alerts</span>
          </div>
        </div>

        {/* PATIENT REQUEST HISTORY */}
        <div className="card-panel p-6 space-y-4" style={{ border: '1px solid var(--card-border)' }}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs uppercase tracking-wide flex items-center gap-2" style={{ color: 'var(--text-heading)' }}>
              <History className="w-4 h-4 text-brand-500" />
              Patient Request History
            </h3>
            <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400">
              Direct Coordination Log
            </span>
          </div>

          {loadingRequests ? (
            <div className="py-8">
              <JeevDharaLoader size="sm" message="Loading patient records..." />
            </div>
          ) : myRequests.length > 0 ? (
            <div className="space-y-3">
              {myRequests.map((req) => (
                <div
                  key={req._id}
                  className="p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
                >
                  <div className="flex items-center gap-3.5">
                    <BloodGroupBadge bloodGroup={req.bloodGroup} size="sm" />
                    <div>
                      <h4 className="font-bold text-sm" style={{ color: 'var(--text-heading)' }}>
                        {req.patientName}
                      </h4>
                      <div className="flex items-center gap-3 text-xs font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        <span>{req.unitsRequired} unit{req.unitsRequired > 1 ? 's' : ''}</span>
                        <span>&bull;</span>
                        <span>{req.urgency || 'Urgent'}</span>
                        <span>&bull;</span>
                        <span>{new Date(req.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <StatusBadge status={req.status === 'pending' ? 'urgent' : 'available'} customLabel={req.status} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 space-y-3">
              <Droplet className="w-8 h-8 text-brand-600 mx-auto opacity-50" />
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                No blood requests initiated by this hospital desk yet.
              </p>
              <Link
                to="/create-request"
                className="inline-block text-xs font-bold text-brand-600 hover:text-brand-700"
              >
                Create your first patient emergency request &rarr;
              </Link>
            </div>
          )}
        </div>

        {/* MAP */}
        <section className="pt-2">
          <LiveDonorMap />
        </section>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // ──── DONOR DASHBOARD (DEFAULT) ────
  // ─────────────────────────────────────────────────────────────
  const pendingNotifs = notifications.filter((n) => n.responseStatus === 'pending');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* HEADER */}
      <header className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderBottom: '1px solid var(--card-border)' }}>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
              Donor Lifeline Hub
            </h1>
            <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/20">
              Verified Donor
            </span>
          </div>
          <p className="text-xs font-semibold mt-1" style={{ color: 'var(--text-muted)' }}>
            Manage availability, review health screening status, and respond to incoming AI-matched emergency requests.
          </p>
        </div>

        {/* Availability Toggle Quick Pill */}
        <div
          className="flex items-center gap-3 px-4 py-2 rounded-2xl"
          style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
        >
          <span className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>Availability:</span>
          <button
            onClick={toggleAvailability}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none cursor-pointer ${
              user.isAvailable ? 'bg-emerald-500' : 'bg-gray-400'
            }`}
            title="Toggle active status"
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-300 ${
                user.isAvailable ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span
            className={`text-xs font-bold uppercase tracking-wider ${
              user.isAvailable ? 'text-emerald-500' : 'text-gray-400'
            }`}
          >
            {user.isAvailable ? 'Available' : 'Unavailable'}
          </span>
        </div>
      </header>

      {/* HEALTH CHECKUP ALERT */}
      {isCheckupDue && (
        <div
          className="rounded-2xl p-4 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            background: 'linear-gradient(135deg, #C62828 0%, #E53935 100%)'
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-sm block">Periodic Health Checkup Reminder</span>
              <p className="text-xs text-white/90 font-medium leading-relaxed">
                {daysSinceCheckup >= 999
                  ? 'Complete your initial donor eligibility checkup to optimize your AI match score.'
                  : `Your last health screening was recorded ${daysSinceCheckup} days ago. Medical standards recommend updates every 15 days.`}
              </p>
            </div>
          </div>
          <Link
            to="/profile"
            className="px-5 py-2.5 bg-white text-brand-700 hover:bg-slate-100 font-bold text-xs rounded-xl shrink-0 transition-all text-center"
          >
            Update Screening &rarr;
          </Link>
        </div>
      )}

      {/* INCOMING AI-MATCHED EMERGENCY NOTIFICATIONS */}
      {pendingNotifs.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-brand-600 animate-bounce" />
              <h2 className="font-bold text-sm uppercase tracking-wider" style={{ color: 'var(--text-heading)' }}>
                Incoming Emergency Requests ({pendingNotifs.length})
              </h2>
            </div>
            <span className="text-[10px] font-bold text-rose-600">
              Immediate Patient Response Requested
            </span>
          </div>

          {pendingNotifs.map((notif) => (
            <div
              key={notif._id}
              className="card-panel p-5 urgent-pulse relative overflow-hidden"
              style={{ border: '1px solid rgba(220, 38, 38, 0.25)' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <BloodGroupBadge bloodGroup={notif.bloodGroup} size="sm" />
                    <span className="text-sm font-bold truncate" style={{ color: 'var(--text-heading)' }}>
                      Patient: {notif.patientName}
                    </span>
                    <StatusBadge status="critical" customLabel={notif.urgency || 'Urgent'} size="sm" />
                  </div>

                  <div className="flex items-center gap-4 flex-wrap text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      {notif.hospitalAddress}
                    </span>
                    <span>&bull;</span>
                    <span>{typeof notif.distanceKm === 'number' ? `${notif.distanceKm.toFixed(1)} km away` : 'Nearby'}</span>
                    <span>&bull;</span>
                    <span>{notif.unitsRequired} unit{notif.unitsRequired > 1 ? 's' : ''} required</span>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                      style={{ background: 'rgba(220, 38, 38, 0.08)', color: '#dc2626' }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Compatibility: {notif.aiMatchScore}%</span>
                    </div>
                    <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      Received {new Date(notif.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 shrink-0">
                  <button
                    onClick={() => handleRespondNotification(notif._id, 'accept')}
                    disabled={respondingTo === notif._id}
                    className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm btn-teal-glow"
                  >
                    <Check className="w-4 h-4" />
                    <span>{respondingTo === notif._id ? 'Updating...' : 'Accept'}</span>
                  </button>
                  <button
                    onClick={() => handleRespondNotification(notif._id, 'decline')}
                    disabled={respondingTo === notif._id}
                    className="flex-1 sm:flex-initial font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                  >
                    <X className="w-4 h-4" />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DASHBOARD TWO-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Profile & Status Cards */}
        <div className="lg:col-span-4 space-y-6">
          {/* Identity Card */}
          <div className="card-panel p-6 space-y-5" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex items-center gap-4">
              <BloodGroupBadge bloodGroup={user.bloodGroup || 'O+'} size="lg" />
              <div className="space-y-0.5 min-w-0 flex-1">
                <h2 className="text-lg font-black truncate" style={{ color: 'var(--text-heading)' }}>
                  {user.name}
                </h2>
                <span className="text-xs font-semibold text-brand-600 block">
                  {user.bloodGroup} Voluntary Donor
                </span>
              </div>
            </div>

            <div className="h-px" style={{ background: 'var(--card-border)' }} />

            <div className="space-y-3 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0 text-brand-600" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0 text-brand-600" />
                <span>+91 {user.phone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 text-brand-600" />
                <span className="truncate" title={user.location}>{user.location || 'Location verified'}</span>
              </div>
            </div>
          </div>

          {/* Eligibility Card */}
          <div className="card-panel p-6 space-y-4" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-xs uppercase tracking-wide" style={{ color: 'var(--text-heading)' }}>
                Medical Screening
              </h3>
              <StatusBadge status={user.preliminaryStatus || 'eligible'} size="sm" />
            </div>

            <div className="text-xs font-medium space-y-1.5" style={{ color: 'var(--text-muted)' }}>
              {user.preliminaryReasons && user.preliminaryReasons.length > 0 ? (
                user.preliminaryReasons.slice(0, 2).map((r, idx) => (
                  <p key={idx} className="flex items-start gap-1.5 text-[11px]">
                    <span className="text-brand-500 font-bold">•</span>
                    <span>{r}</span>
                  </p>
                ))
              ) : (
                <p className="text-[11px]">Healthy & eligible for standard voluntary donation.</p>
              )}
            </div>

            <div
              className="p-3 rounded-xl text-[10px] font-semibold leading-relaxed flex items-start gap-2"
              style={{
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.2)',
                color: '#b45309'
              }}
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
              <span>Preliminary assessment only. Final physical screening is conducted at the certified donation facility.</span>
            </div>

            <Link
              to="/profile"
              className="w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
              style={{
                background: 'var(--subtle-bg)',
                border: '1px solid var(--card-border)',
                color: 'var(--text-heading)'
              }}
            >
              <Stethoscope className="w-4 h-4 text-brand-600" />
              <span>Update Screening Records</span>
            </Link>
          </div>
        </div>

        {/* RIGHT COLUMN: SMS Simulation Console & History Table */}
        <div className="lg:col-span-8 space-y-6">
          {/* SMS ALERT FALLBACK DRAWER */}
          <div
            className="card-panel overflow-hidden flex flex-col shadow-sm"
            style={{ border: '1px solid var(--card-border)' }}
          >
            <div
              onClick={() => setShowSMSLogs(!showSMSLogs)}
              className="px-5 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors"
              style={{ background: 'var(--subtle-bg)', borderBottom: '1px solid var(--card-border)' }}
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-brand-600" />
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-heading)' }}>
                  Automated Emergency SMS Alerts ({smsLogs.length})
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRefreshSMS}
                  className="text-[10px] text-brand-600 hover:text-brand-700 font-bold uppercase cursor-pointer"
                >
                  Refresh
                </button>
                {showSMSLogs ? (
                  <ChevronDown className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                ) : (
                  <ChevronRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                )}
              </div>
            </div>

            {showSMSLogs && (
              <div
                className="p-4 font-mono text-[11px] h-48 overflow-y-auto space-y-3"
                style={{ background: '#0b0f19', color: '#94a3b8' }}
              >
                {smsLogs.length > 0 ? (
                  smsLogs.map((log) => (
                    <div key={log.id} className="pb-2.5 last:border-b-0" style={{ borderBottom: '1px solid #1e293b' }}>
                      <div className="flex items-center justify-between text-[10px] mb-1" style={{ color: '#64748b' }}>
                        <span>DISPATCH: sms_queue &rarr; 91{log.to}</span>
                        <span className="text-emerald-400 font-bold">[{log.status}]</span>
                      </div>
                      <div className="text-slate-200 font-medium">{log.body}</div>
                      <div className="text-[9px] mt-1 text-slate-500">
                        Dispatched: {new Date(log.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex items-center justify-center text-center py-8 text-slate-500">
                    CONSOLE READY: No emergency SMS alerts dispatched yet.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* BLOOD REQUEST HISTORY */}
          <div className="card-panel p-6 space-y-5" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-brand-600" />
                <h3 className="font-bold text-base" style={{ color: 'var(--text-heading)' }}>
                  Your Emergency Requests
                </h3>
              </div>
              <Link
                to="/create-request"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors uppercase tracking-wider"
              >
                + New Request
              </Link>
            </div>

            {loadingRequests ? (
              <div className="py-8">
                <JeevDharaLoader size="sm" message="Loading your request history..." />
              </div>
            ) : myRequests.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr
                      className="text-[9px] uppercase tracking-widest font-bold"
                      style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                    >
                      <th className="py-3 px-3">Patient</th>
                      <th className="py-3 px-3">Blood Group</th>
                      <th className="py-3 px-3">Units</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myRequests.map((req) => (
                      <tr
                        key={req._id}
                        className="transition-all font-semibold"
                        style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
                      >
                        <td className="py-3.5 px-3 font-bold" style={{ color: 'var(--text-heading)' }}>
                          {req.patientName}
                        </td>
                        <td className="py-3.5 px-3">
                          <BloodGroupBadge bloodGroup={req.bloodGroup} size="sm" />
                        </td>
                        <td className="py-3.5 px-3 font-bold" style={{ color: 'var(--text-heading)' }}>
                          {req.unitsRequired}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge status={req.status === 'pending' ? 'urgent' : 'available'} customLabel={req.status} size="sm" />
                        </td>
                        <td className="py-3.5 px-3" style={{ color: 'var(--text-muted)' }}>
                          {new Date(req.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10 space-y-2" style={{ color: 'var(--text-muted)' }}>
                <p className="text-xs font-semibold">You haven't posted any emergency requests yet.</p>
                <Link
                  to="/create-request"
                  className="inline-block text-xs font-bold text-brand-600 hover:text-brand-700"
                >
                  Create an emergency blood request &rarr;
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LIVE DONOR MAP */}
      <section className="pt-2">
        <LiveDonorMap />
      </section>
    </div>
  );
};

export default Dashboard;
