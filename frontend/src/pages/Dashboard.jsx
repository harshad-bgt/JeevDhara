import React, { useContext, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import LiveDonorMap from '../components/LiveDonorMap';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import JeevDharaLoader from '../components/JeevDharaLoader';
import SkeletonLoader from '../components/SkeletonLoader';
import {
  Activity,
  MapPin,
  CheckCircle2,
  Stethoscope,
  AlertCircle,
  Bell,
  Building2,
  Database,
  Package,
  Edit3,
  X,
  Check,
  PlusCircle,
  ArrowRight,
  Clock,
} from 'lucide-react';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const Dashboard = () => {
  const { user: authUser, applicationProfile: user, toggleAvailability } = useContext(AuthContext);
  const [myRequests, setMyRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [respondingTo, setRespondingTo] = useState(null);

  // Blood Bank Inventory State
  const [editingInventory, setEditingInventory] = useState(false);
  const [inventoryValues, setInventoryValues] = useState({});
  const [savingInventory, setSavingInventory] = useState(false);
  const [inventorySavedMsg, setInventorySavedMsg] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [reqRes, notifRes] = await Promise.all([
          api.get('/requests/my-requests'),
          api.get('/requests/donor-notifications'),
        ]);
        if (reqRes.data?.success) setMyRequests(reqRes.data.requests || []);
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
        const notifRes = await api.get('/requests/donor-notifications');
        if (notifRes.data?.success) setNotifications(notifRes.data.notifications || []);
      } catch {
        /* silent periodic sync */
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user?.availableUnits) {
      setInventoryValues(user.availableUnits);
    }
  }, [user]);

  const handleRespondNotification = async (requestId, action) => {
    setRespondingTo(requestId);
    try {
      await api.post('/requests/respond-notification', { requestId, action });
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === requestId
            ? { ...n, responseStatus: action === 'accept' ? 'accepted' : 'declined' }
            : n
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
    return Math.floor((Date.now() - new Date(user.lastHealthCheckupDate).getTime()) / (1000 * 60 * 60 * 24));
  };

  const isCheckupDue = calculateDaysSinceCheckup() >= 15;

  if (!authUser) {
    return (
      <div className="min-h-[70vh] flex justify-center items-center bg-[#050505]">
        <JeevDharaLoader size="md" message="Authenticating session..." />
      </div>
    );
  }

  if (authUser && !user) {
    return (
      <div className="min-h-[80vh] bg-[#050505] pt-28 px-4 flex items-center justify-center">
        <div className="max-w-md w-full editorial-card rounded-2xl p-8 text-center space-y-5">
          <AlertCircle className="w-10 h-10 text-[#E53935] mx-auto" />
          <h1 className="font-display text-2xl font-medium text-[#F5F5F5]">Profile Incomplete</h1>
          <p className="text-sm text-[#A1A1AA]">
            Your account is authenticated, but we need your blood group and location to activate your JeevDhara profile.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-full bg-[#C62828] hover:bg-[#E53935] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors"
          >
            Complete Profile &rarr;
          </Link>
        </div>
      </div>
    );
  }

  const role = user.role || 'donor';

  // ── BLOOD BANK DASHBOARD ──
  if (role === 'bloodbank') {
    const totalUnits = Object.values(inventoryValues).reduce((acc, curr) => acc + (Number(curr) || 0), 0);
    const lowStockCount = BLOOD_GROUPS.filter((bg) => (inventoryValues[bg] || 0) < 5).length;

    return (
      <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1440px] mx-auto space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-2">
                Licensed Blood Centre
              </span>
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F5F5F5] flex items-center gap-3">
                <Database className="w-7 h-7 text-[#E53935]" />
                <span>Blood Centre Operations</span>
              </h1>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-2">
                {user.bloodBankName || user.name} &bull; License: {user.licenseNumber || 'Verified'} &bull; {user.operatingHours || '24/7'}
              </p>
            </div>
            <StatusBadge status="verified" customLabel="Licensed Centre Active" />
          </header>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="bg-[#101010] p-6">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA]">Total Units</span>
              <div className="font-display text-4xl font-light text-[#F5F5F5] mt-2">{totalUnits}</div>
            </div>
            <div className="bg-[#101010] p-6">
              <span className="text-[11px] uppercase tracking-[0.18em] text-amber-300">Low Stock Groups</span>
              <div className="font-display text-4xl font-light text-amber-300 mt-2">{lowStockCount}</div>
            </div>
            <div className="bg-[#101010] p-6">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#4DB6AC]">Dispatches</span>
              <div className="font-display text-4xl font-light text-[#4DB6AC] mt-2">{myRequests.length}</div>
            </div>
            <div className="bg-[#101010] p-6">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA]">Location</span>
              <div className="font-display text-lg font-medium text-[#F5F5F5] mt-3 truncate">{user.location || 'Verified'}</div>
            </div>
          </div>

          {/* Inventory Matrix */}
          <div className="editorial-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F5F5F5] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#E53935]" />
                  <span>Blood Unit Inventory</span>
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Updates reflect immediately on the public JeevDhara availability grid.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {inventorySavedMsg && (
                  <span className="text-xs font-semibold text-[#4DB6AC] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}
                {editingInventory ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSaveInventory}
                      disabled={savingInventory}
                      className="rounded-full bg-[#00695C] hover:bg-[#00796B] text-white text-xs font-semibold uppercase tracking-wider px-4 py-2 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savingInventory ? 'Saving...' : 'Save'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingInventory(false)}
                      className="rounded-full border border-white/15 text-[#A1A1AA] hover:text-white text-xs font-semibold uppercase tracking-wider px-4 py-2 flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingInventory(true)}
                    className="rounded-full bg-[#C62828] hover:bg-[#E53935] text-white text-xs font-semibold uppercase tracking-wider px-5 py-2.5 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Update Inventory</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {BLOOD_GROUPS.map((bg) => {
                const units = inventoryValues[bg] ?? 0;
                const isLow = units > 0 && units < 5;
                const isOut = units === 0;
                return (
                  <div
                    key={bg}
                    className="rounded-xl bg-[#101010] border border-white/[0.08] p-4 text-center space-y-2"
                  >
                    <BloodGroupBadge bloodGroup={bg} size="sm" />
                    {editingInventory ? (
                      <input
                        type="number"
                        min="0"
                        max="999"
                        value={inventoryValues[bg] ?? 0}
                        onChange={(e) =>
                          setInventoryValues({ ...inventoryValues, [bg]: Number(e.target.value) })
                        }
                        className="editorial-input w-full text-center text-lg font-bold rounded-lg py-1"
                      />
                    ) : (
                      <div className={`font-display text-2xl font-bold ${isOut ? 'text-[#E53935]' : isLow ? 'text-amber-300' : 'text-[#F5F5F5]'}`}>
                        {units}
                      </div>
                    )}
                    <span className="text-[10px] uppercase tracking-wider text-[#71717A] block">
                      {isOut ? 'Depleted' : isLow ? 'Low' : 'Units'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="editorial-card rounded-2xl overflow-hidden">
            <LiveDonorMap />
          </div>
        </div>
      </div>
    );
  }

  // ── DONOR / REQUESTER / HOSPITAL DASHBOARD ──
  return (
    <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1440px] mx-auto space-y-8">
        {/* Top Identity & Actions */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.08] pb-6">
          <div className="space-y-2">
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block">
              {role === 'hospital' ? 'Hospital Coordination Desk' : 'Member Workspace'}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F5F5F5]">
              Welcome, {user.hospitalName || user.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E53935]" />
                {user.location || 'Location on file'}
              </span>
              {role === 'donor' && user.bloodGroup && (
                <BloodGroupBadge bloodGroup={user.bloodGroup} size="sm" />
              )}
              {user.preliminaryStatus && <StatusBadge status={user.preliminaryStatus} />}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {role === 'donor' && (
              <button
                type="button"
                onClick={toggleAvailability}
                className={`rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                  user.isAvailable
                    ? 'bg-[#00695C]/20 border-[#00695C]/50 text-[#4DB6AC]'
                    : 'bg-[#171717] border-white/15 text-[#A1A1AA] hover:text-white'
                }`}
              >
                {user.isAvailable ? 'Available to Donate' : 'Currently Unavailable'}
              </button>
            )}

            <Link
              to="/create-request"
              className="inline-flex items-center gap-2 rounded-full bg-[#C62828] hover:bg-[#E53935] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Find Blood Support</span>
            </Link>
          </div>
        </header>

        {/* Health Checkup Reminder for Donors */}
        {role === 'donor' && isCheckupDue && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Stethoscope className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-[#F5F5F5]">
                  Health Checkup Update Recommended
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Keep your preliminary donor readiness current in your profile.
                </p>
              </div>
            </div>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-amber-300 hover:bg-amber-500/10 shrink-0"
            >
              <span>Update Checkup</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Two-Column Operational Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Incoming Emergency Alerts (Donors) */}
          <div className="lg:col-span-6 editorial-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2 className="font-display text-lg font-medium text-[#F5F5F5] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#E53935]" />
                <span>Emergency Notifications</span>
              </h2>
              <span className="text-xs text-[#71717A]">{notifications.length} total</span>
            </div>

            {loadingRequests ? (
              <SkeletonLoader count={2} className="h-24" />
            ) : notifications.length === 0 ? (
              <p className="text-sm text-[#71717A] py-8 text-center">
                No incoming emergency blood alerts right now.
              </p>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div
                    key={n._id}
                    className="rounded-xl bg-[#101010] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#F5F5F5]">{n.title || 'Emergency Request'}</p>
                        <p className="text-xs text-[#A1A1AA] mt-1">{n.message}</p>
                      </div>
                      {n.bloodGroup && <BloodGroupBadge bloodGroup={n.bloodGroup} size="sm" />}
                    </div>

                    {n.responseStatus ? (
                      <StatusBadge status={n.responseStatus} />
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={respondingTo === n._id}
                          onClick={() => handleRespondNotification(n._id, 'accept')}
                          className="flex-1 rounded-full bg-[#00695C] hover:bg-[#00796B] py-2 text-[11px] font-semibold uppercase tracking-wider text-white cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={respondingTo === n._id}
                          onClick={() => handleRespondNotification(n._id, 'decline')}
                          className="flex-1 rounded-full border border-white/15 hover:border-white/30 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* My Submitted Requests */}
          <div className="lg:col-span-6 editorial-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2 className="font-display text-lg font-medium text-[#F5F5F5] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#E53935]" />
                <span>My Blood Requests</span>
              </h2>
              <span className="text-xs text-[#71717A]">{myRequests.length} submitted</span>
            </div>

            {loadingRequests ? (
              <SkeletonLoader count={2} className="h-24" />
            ) : myRequests.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#71717A]">You have not submitted any blood requests yet.</p>
                <Link
                  to="/create-request"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E53935] hover:underline"
                >
                  <span>Create a request</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {myRequests.map((req) => (
                  <div
                    key={req._id}
                    className="rounded-xl bg-[#101010] border border-white/[0.08] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F5F5F5] truncate">{req.patientName}</p>
                      <p className="text-xs text-[#A1A1AA] truncate mt-0.5">{req.hospitalAddress}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#71717A] mt-1">
                        <Clock className="w-3 h-3" />
                        {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : 'Active'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <BloodGroupBadge bloodGroup={req.bloodGroup} size="sm" />
                      <StatusBadge status={req.status === 'pending' ? 'pending' : 'fulfilled'} customLabel={req.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Map */}
        <div className="editorial-card rounded-2xl overflow-hidden">
          <LiveDonorMap />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
