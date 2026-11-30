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
  Stethoscope,
  AlertCircle,
  Bell,
  Database,
  Package,
  Edit3,
  X,
  Check,
  PlusCircle,
  ArrowRight,
  Clock,
  CheckCircle2,
  ShieldAlert,
  Phone,
  Copy,
  ChevronDown,
} from 'lucide-react';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

const Dashboard = () => {
  const { user: authUser, applicationProfile: user, toggleAvailability } = useContext(AuthContext);
  const [myRequests, setMyRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [respondingTo, setRespondingTo] = useState(null);

  // Confirmation modal state for Donor Accept / Decline
  const [confirmDialog, setConfirmDialog] = useState(null); // { notif, action: 'accept' | 'decline' }
  const [responseBanner, setResponseBanner] = useState(null); // { type: 'success'|'error', text }

  // Shared two-way contact state (in-memory only, never persisted to localStorage)
  const [sharedContactsByRequest, setSharedContactsByRequest] = useState({});
  const [loadingContactsFor, setLoadingContactsFor] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(null);

  // Blood Bank Inventory State
  const [editingInventory, setEditingInventory] = useState(false);
  const [inventoryValues, setInventoryValues] = useState({});
  const [savingInventory, setSavingInventory] = useState(false);
  const [inventorySavedMsg, setInventorySavedMsg] = useState(false);

  const fetchDashboardData = async () => {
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

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(async () => {
      try {
        const [reqRes, notifRes] = await Promise.all([
          api.get('/requests/my-requests'),
          api.get('/requests/donor-notifications'),
        ]);
        if (reqRes.data?.success) setMyRequests(reqRes.data.requests || []);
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

  const handleConfirmResponse = async () => {
    if (!confirmDialog) return;
    const { notif, action } = confirmDialog;
    setRespondingTo(notif._id);
    setResponseBanner(null);

    try {
      const res = await api.post('/requests/respond-notification', {
        requestId: notif._id,
        action,
        consentToShareContact: action === 'accept',
      });

      const nextStatus = res.data?.responseStatus || (action === 'accept' ? 'accepted' : 'declined');
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, responseStatus: nextStatus } : n))
      );
      setConfirmDialog(null);
      setResponseBanner({
        type: 'success',
        text:
          action === 'accept'
            ? 'Response recorded as ACCEPTED. Requester contact details are now available below.'
            : 'Response recorded as DECLINED. The request remains active for other donors.',
      });
      if (action === 'accept' && notif.requestId) {
        loadSharedContacts(notif.requestId);
      }
      fetchDashboardData();
      setTimeout(() => setResponseBanner(null), 5000);
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to submit response. Please try again.';
      setConfirmDialog(null);
      setResponseBanner({ type: 'error', text: msg });
    } finally {
      setRespondingTo(null);
    }
  };

  const loadSharedContacts = async (requestId) => {
    if (!requestId) return;
    setLoadingContactsFor(requestId);
    try {
      const res = await api.get(`/requests/${requestId}/shared-contacts`);
      if (res.data?.success) {
        setSharedContactsByRequest((prev) => ({
          ...prev,
          [requestId]: res.data,
        }));
      }
    } catch (err) {
      setResponseBanner({
        type: 'error',
        text: err.response?.data?.detail || 'Unable to load shared contact details.',
      });
    } finally {
      setLoadingContactsFor(null);
    }
  };

  const handleCopyPhone = async (phone) => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(phone);
      setTimeout(() => setCopiedPhone(null), 2000);
    } catch {
      /* ignore clipboard error */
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

          <div className="editorial-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-medium text-[#F5F5F5] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#E53935]" />
                  <span>Blood Unit Inventory</span>
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Updates reflect immediately on the public JeevDhara discovery map.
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

        {responseBanner && (
          <div
            className={`rounded-2xl p-4 flex items-center gap-3 text-xs font-medium border ${
              responseBanner.type === 'success'
                ? 'bg-[#00695C]/20 border-[#00695C]/50 text-[#4DB6AC]'
                : 'bg-[#781D2A]/25 border-[#E53935]/40 text-[#FCA5A5]'
            }`}
          >
            {responseBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            <span>{responseBanner.text}</span>
          </div>
        )}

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Emergency Notifications (Donor) */}
          <div className="lg:col-span-6 editorial-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2 className="font-display text-lg font-medium text-[#F5F5F5] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#E53935]" />
                <span>Emergency Notifications</span>
              </h2>
              <span className="text-xs text-[#71717A]">{notifications.length} total</span>
            </div>

            {loadingRequests ? (
              <SkeletonLoader count={2} className="h-28" />
            ) : notifications.length === 0 ? (
              <p className="text-sm text-[#71717A] py-8 text-center">
                No incoming emergency blood alerts right now.
              </p>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {notifications.map((n) => {
                  const statusLower = (n.responseStatus || 'pending').toLowerCase();
                  const isPending = statusLower === 'pending';
                  const isEmergency = n.type === 'emergency_request';
                  const canRespond = isEmergency && isPending && !n.isExpired;

                  return (
                    <div
                      key={n._id}
                      className="rounded-xl bg-[#101010] border border-white/[0.08] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E53935]">
                              {isEmergency ? 'Emergency Request' : 'Coordination Update'}
                            </span>
                            {n.urgency && <StatusBadge status={n.urgency} />}
                          </div>
                          <p className="text-sm font-semibold text-[#F5F5F5]">
                            {n.title || 'Emergency Blood Request'}
                          </p>
                        </div>
                        {n.bloodGroup && <BloodGroupBadge bloodGroup={n.bloodGroup} size="sm" />}
                      </div>

                      <div className="text-xs text-[#A1A1AA] space-y-1">
                        {n.hospitalAddress && (
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#E53935] shrink-0" />
                            <span className="truncate">{n.hospitalAddress}</span>
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#71717A]">
                          {n.unitsRequired && <span>{n.unitsRequired} unit(s) needed</span>}
                          {n.createdAt && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(n.createdAt).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            status={n.isExpired && isPending ? 'unavailable' : statusLower}
                            customLabel={n.isExpired && isPending ? 'EXPIRED' : statusLower.toUpperCase()}
                          />
                        </div>

                        {canRespond && (
                          <div className="flex gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              disabled={respondingTo === n._id}
                              onClick={() => setConfirmDialog({ notif: n, action: 'accept' })}
                              className="flex-1 sm:flex-initial rounded-full bg-[#C62828] hover:bg-[#E53935] px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-white transition-colors cursor-pointer"
                            >
                              ACCEPT REQUEST
                            </button>
                            <button
                              type="button"
                              disabled={respondingTo === n._id}
                              onClick={() => setConfirmDialog({ notif: n, action: 'decline' })}
                              className="flex-1 sm:flex-initial rounded-full border border-white/15 hover:border-white/35 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                            >
                              DECLINE
                            </button>
                          </div>
                        )}
                      </div>

                      {/* REQUESTER CONTACT DETAILS (visible only after donor ACCEPTED) */}
                      {isEmergency && statusLower === 'accepted' && n.requestId && (
                        <div className="pt-2 border-t border-white/[0.06]">
                          {sharedContactsByRequest[n.requestId]?.requesterContact ? (
                            <div className="rounded-xl bg-[#00695C]/15 border border-[#00695C]/40 p-3.5 space-y-2">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4DB6AC] block">
                                REQUESTER CONTACT DETAILS
                              </span>
                              <p className="text-sm font-semibold text-[#F5F5F5]">
                                {sharedContactsByRequest[n.requestId].requesterContact.name}
                                {sharedContactsByRequest[n.requestId].requesterContact.organization
                                  ? ` — ${sharedContactsByRequest[n.requestId].requesterContact.organization}`
                                  : ''}
                              </p>
                              <p className="text-xs text-[#A1A1AA]">
                                {sharedContactsByRequest[n.requestId].requesterContact.location}
                              </p>
                              {sharedContactsByRequest[n.requestId].requesterContact.phone ? (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <a
                                    href={`tel:${sharedContactsByRequest[n.requestId].requesterContact.phone}`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#00695C] hover:bg-[#00796B] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white"
                                  >
                                    <Phone className="w-3 h-3" />
                                    <span>Call {sharedContactsByRequest[n.requestId].requesterContact.phone}</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyPhone(sharedContactsByRequest[n.requestId].requesterContact.phone)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>
                                      {copiedPhone === sharedContactsByRequest[n.requestId].requesterContact.phone
                                        ? 'Copied'
                                        : 'Copy Number'}
                                    </span>
                                  </button>
                                </div>
                              ) : (
                                <p className="text-xs text-[#71717A]">Phone number not available.</p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={loadingContactsFor === n.requestId}
                              onClick={() => loadSharedContacts(n.requestId)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4DB6AC] hover:underline cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>
                                {loadingContactsFor === n.requestId
                                  ? 'Loading requester contact...'
                                  : 'View Requester Contact Details'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* My Blood Requests (Requester) */}
          <div className="lg:col-span-6 editorial-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2 className="font-display text-lg font-medium text-[#F5F5F5] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#E53935]" />
                <span>My Blood Requests</span>
              </h2>
              <span className="text-xs text-[#71717A]">{myRequests.length} submitted</span>
            </div>

            {loadingRequests ? (
              <SkeletonLoader count={2} className="h-28" />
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
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {myRequests.map((req) => {
                  const summary = req.responseSummary || {
                    contacted: 0,
                    accepted: 0,
                    declined: 0,
                    pending: 0,
                  };
                  return (
                    <div
                      key={req._id}
                      className="rounded-xl bg-[#101010] border border-white/[0.08] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                            {req.patientName}
                          </p>
                          <p className="text-xs text-[#A1A1AA] truncate mt-0.5">
                            {req.hospitalAddress}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[10px] text-[#71717A] mt-1">
                            <Clock className="w-3 h-3" />
                            {req.createdAt ? new Date(req.createdAt).toLocaleString() : 'Active'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <BloodGroupBadge bloodGroup={req.bloodGroup} size="sm" />
                          <StatusBadge
                            status={req.status === 'pending' ? 'pending' : 'fulfilled'}
                            customLabel={req.status}
                          />
                        </div>
                      </div>

                      {/* Requester Response Summary */}
                      <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/[0.06] text-center">
                        <div className="rounded-lg bg-[#171717] py-1.5 px-1">
                          <div className="font-display text-sm font-bold text-[#F5F5F5]">
                            {summary.contacted}
                          </div>
                          <div className="text-[9px] uppercase tracking-wider text-[#71717A]">
                            Contacted
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#00695C]/15 border border-[#00695C]/30 py-1.5 px-1">
                          <div className="font-display text-sm font-bold text-[#4DB6AC]">
                            {summary.accepted}
                          </div>
                          <div className="text-[9px] uppercase tracking-wider text-[#4DB6AC]">
                            Accepted
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#171717] py-1.5 px-1">
                          <div className="font-display text-sm font-bold text-[#A1A1AA]">
                            {summary.declined}
                          </div>
                          <div className="text-[9px] uppercase tracking-wider text-[#71717A]">
                            Declined
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#171717] py-1.5 px-1">
                          <div className="font-display text-sm font-bold text-amber-300">
                            {summary.pending}
                          </div>
                          <div className="text-[9px] uppercase tracking-wider text-[#71717A]">
                            Pending
                          </div>
                        </div>
                      </div>

                      {/* ACCEPTED DONOR CONTACT (Requester view) */}
                      {summary.accepted > 0 && (
                        <div className="pt-2 border-t border-white/[0.06] space-y-2">
                          {sharedContactsByRequest[req._id]?.acceptedDonors ? (
                            <div className="space-y-2">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4DB6AC] block">
                                ACCEPTED DONOR CONTACT ({sharedContactsByRequest[req._id].acceptedDonors.length})
                              </span>
                              {sharedContactsByRequest[req._id].acceptedDonors.map((d) => (
                                <div
                                  key={d.donorId}
                                  className="rounded-xl bg-[#171717] border border-[#00695C]/35 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                >
                                  <div className="space-y-0.5">
                                    <p className="text-xs font-semibold text-[#F5F5F5]">
                                      {d.name} {d.bloodGroup ? `(${d.bloodGroup})` : ''}
                                    </p>
                                    <p className="text-[11px] text-[#A1A1AA]">
                                      {d.approximateLocation}
                                    </p>
                                  </div>
                                  {d.phone ? (
                                    <div className="flex items-center gap-2">
                                      <a
                                        href={`tel:${d.phone}`}
                                        className="inline-flex items-center gap-1 rounded-full bg-[#00695C] hover:bg-[#00796B] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white"
                                      >
                                        <Phone className="w-3 h-3" />
                                        <span>Call</span>
                                      </a>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyPhone(d.phone)}
                                        className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5F5F5] cursor-pointer"
                                      >
                                        <Copy className="w-3 h-3" />
                                        <span>{copiedPhone === d.phone ? 'Copied' : d.phone}</span>
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-[#71717A]">No phone</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={loadingContactsFor === req._id}
                              onClick={() => loadSharedContacts(req._id)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4DB6AC] hover:underline cursor-pointer"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                              <span>
                                {loadingContactsFor === req._id
                                  ? 'Loading accepted donor contacts...'
                                  : `View Accepted Donor Contact (${summary.accepted})`}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="editorial-card rounded-2xl overflow-hidden">
          <LiveDonorMap />
        </div>
      </div>

      {/* Confirmation Dialog for Accept / Decline */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => !respondingTo && setConfirmDialog(null)}
        >
          <div
            className="w-full max-w-md editorial-card rounded-2xl p-6 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#E53935] font-semibold block">
                  {confirmDialog.action === 'accept' ? 'Confirm Willingness' : 'Confirm Decline'}
                </span>
                <h3 className="font-display text-xl font-medium text-[#F5F5F5] mt-1">
                  {confirmDialog.action === 'accept'
                    ? 'Accept Emergency Request?'
                    : 'Decline Emergency Request?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={Boolean(respondingTo)}
                onClick={() => setConfirmDialog(null)}
                className="p-1.5 rounded-full border border-white/10 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              {confirmDialog.action === 'accept'
                ? 'Accepting indicates your willingness to be contacted for coordination and consents to sharing your name and phone number with the requester. It does not confirm a completed donation—final donor eligibility is assessed by qualified healthcare professionals.'
                : 'Declining lets the coordinator know you are unavailable for this request. Your contact details remain hidden, and the original blood request stays active for other donors.'}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={Boolean(respondingTo)}
                onClick={handleConfirmResponse}
                className={`flex-1 rounded-full py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white cursor-pointer ${
                  confirmDialog.action === 'accept'
                    ? 'bg-[#C62828] hover:bg-[#E53935]'
                    : 'bg-[#27272A] hover:bg-[#3F3F46]'
                }`}
              >
                {respondingTo
                  ? 'Submitting...'
                  : confirmDialog.action === 'accept'
                  ? 'Confirm Accept'
                  : 'Confirm Decline'}
              </button>
              <button
                type="button"
                disabled={Boolean(respondingTo)}
                onClick={() => setConfirmDialog(null)}
                className="flex-1 rounded-full border border-white/15 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
