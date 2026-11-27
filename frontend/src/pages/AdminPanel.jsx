import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import JeevDharaLoader from '../components/JeevDharaLoader';
import {
  Users,
  Building2,
  Activity,
  ActivitySquare,
  MapPin,
  Phone,
  Mail,
  Calendar,
  ShieldCheck,
  Search,
  ChevronRight,
  Database,
  CheckCircle2,
  AlertCircle,
  FileCheck2
} from 'lucide-react';

const AdminPanel = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('donors');
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSummary();
  }, []);

  useEffect(() => {
    fetchData(activeTab);
    setSearchQuery(''); // Reset search on tab change
  }, [activeTab]);

  const fetchSummary = async () => {
    try {
      const res = await api.get('/admin/summary');
      if (res.data?.success) {
        setSummary(res.data.summary);
      }
    } catch (err) {
      console.error('Error fetching admin summary:', err);
    }
  };

  const fetchData = async (tab) => {
    setLoading(true);
    try {
      if (tab === 'requests') {
        const res = await api.get('/admin/requests');
        if (res.data?.success) setData(res.data.data || []);
      } else {
        const roleQuery = tab === 'donors' ? 'donor' : tab;
        const res = await api.get(`/admin/entities?role=${roleQuery}`);
        if (res.data?.success) setData(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = data.filter((item) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const name = item.name || item.hospitalName || item.bloodBankName || item.patientName || '';
    const email = item.email || '';
    const loc = item.location || item.hospitalAddress || '';
    return (
      name.toLowerCase().includes(query) ||
      email.toLowerCase().includes(query) ||
      loc.toLowerCase().includes(query)
    );
  });

  const tabs = [
    { id: 'donors', label: 'Voluntary Donors', icon: Users, count: summary?.donors },
    { id: 'hospital', label: 'Registered Hospitals', icon: Building2, count: summary?.hospitals },
    { id: 'bloodbank', label: 'Blood Banks', icon: Database, count: summary?.bloodBanks },
    { id: 'requests', label: 'Emergency Requests', icon: Activity, count: summary?.activeRequests }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4" style={{ borderBottom: '1px solid var(--card-border)' }}>
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-50/80 dark:bg-brand-900/30 text-brand-600 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
                System Administration
              </h1>
              <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Enterprise oversight of all registered healthcare entities, donors, and active emergency dispatches.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status="available" customLabel="Admin Console Online" />
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              <span>Total Donors</span>
              <Users className="w-4 h-4 text-brand-600" />
            </div>
            <div className="text-3xl font-black" style={{ color: 'var(--text-heading)' }}>
              {summary.donors}
            </div>
            <span className="text-[10px] font-semibold text-emerald-600">Database Registered</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              <span>Active Emergencies</span>
              <Activity className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-3xl font-black text-rose-600">
              {summary.activeRequests}
            </div>
            <span className="text-[10px] font-semibold text-rose-500">Pending Fulfillment</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              <span>Verified Hospitals</span>
              <Building2 className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-3xl font-black" style={{ color: 'var(--text-heading)' }}>
              {summary.hospitals}
            </div>
            <span className="text-[10px] font-semibold text-indigo-500">Emergency Desks</span>
          </div>

          <div className="card-panel p-5 space-y-1" style={{ border: '1px solid var(--card-border)' }}>
            <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              <span>Licensed Blood Banks</span>
              <Database className="w-4 h-4 text-teal-600" />
            </div>
            <div className="text-3xl font-black text-teal-600">
              {summary.bloodBanks}
            </div>
            <span className="text-[10px] font-semibold text-teal-600">Inventory Reporting</span>
          </div>
        </div>
      )}

      {/* TABS NAVIGATION */}
      <div className="flex flex-wrap gap-2.5 pb-2" style={{ borderBottom: '1px solid var(--card-border)' }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25 btn-blood-glow'
                  : 'hover:opacity-80'
              }`}
              style={
                isActive
                  ? {}
                  : {
                      background: 'var(--subtle-bg)',
                      border: '1px solid var(--card-border)',
                      color: 'var(--text-muted)'
                    }
              }
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`ml-1 text-[10px] px-2 py-0.5 rounded-full font-black ${
                    isActive ? 'bg-white/20 text-white' : 'bg-brand-500/10 text-brand-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SEARCH BAR */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder={`Search ${tabs.find((t) => t.id === activeTab)?.label.toLowerCase()} by name, location, or email...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3.5 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition-all"
          style={{
            background: 'var(--input-bg)',
            border: '1px solid var(--input-border)',
            color: 'var(--text-heading)'
          }}
        />
      </div>

      {/* DATA TABLE AREA */}
      <div
        className="card-panel shadow-sm overflow-hidden"
        style={{ border: '1px solid var(--card-border)', minHeight: '400px' }}
      >
        {loading ? (
          <div className="py-16">
            <JeevDharaLoader size="md" message="Querying administrative database records..." />
          </div>
        ) : filteredData.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-sm font-bold" style={{ color: 'var(--text-heading)' }}>
              No records found.
            </p>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Try adjusting your search query or switch to another entity category.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  className="text-[9px] uppercase tracking-widest font-bold"
                  style={{
                    background: 'var(--subtle-bg)',
                    borderBottom: '1px solid var(--card-border)',
                    color: 'var(--text-muted)'
                  }}
                >
                  {activeTab === 'donors' && (
                    <>
                      <th className="py-4 px-6">Donor Details</th>
                      <th className="py-4 px-6">Contact</th>
                      <th className="py-4 px-6">Location</th>
                      <th className="py-4 px-6">Blood Group</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Registered</th>
                    </>
                  )}
                  {(activeTab === 'hospital' || activeTab === 'bloodbank') && (
                    <>
                      <th className="py-4 px-6">Institution Details</th>
                      <th className="py-4 px-6">Contact Person</th>
                      <th className="py-4 px-6">License / Dept</th>
                      <th className="py-4 px-6">Location</th>
                      <th className="py-4 px-6 text-right">Verification</th>
                    </>
                  )}
                  {activeTab === 'requests' && (
                    <>
                      <th className="py-4 px-6">Patient</th>
                      <th className="py-4 px-6">Blood Requirement</th>
                      <th className="py-4 px-6">Hospital Facility</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Timestamp</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item, idx) => (
                  <tr
                    key={item._id || idx}
                    className="hover:opacity-90 transition-colors font-semibold"
                    style={{ borderBottom: '1px solid var(--card-border)' }}
                  >
                    {activeTab === 'donors' && (
                      <>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-500/10 text-brand-600 flex items-center justify-center font-bold text-xs shrink-0">
                              {item.name ? item.name.charAt(0).toUpperCase() : 'D'}
                            </div>
                            <div>
                              <div className="font-bold text-sm" style={{ color: 'var(--text-heading)' }}>
                                {item.name}
                              </div>
                              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                ID: {String(item._id).substring(0, 8)}...
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-1.5" style={{ color: 'var(--text-heading)' }}>
                              <Mail className="w-3.5 h-3.5 text-brand-600" /> {item.email}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              <Phone className="w-3.5 h-3.5" /> +91 {item.phone || 'N/A'}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs font-semibold" style={{ color: 'var(--text-heading)' }}>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                            <span className="truncate max-w-[200px]" title={item.location}>{item.location || 'Local Region'}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <BloodGroupBadge bloodGroup={item.bloodGroup || 'O+'} size="sm" />
                        </td>
                        <td className="py-4 px-6">
                          <StatusBadge status={item.isAvailable ? 'available' : 'unavailable'} customLabel={item.isAvailable ? 'Available' : 'Busy'} size="sm" />
                        </td>
                        <td className="py-4 px-6 text-right text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Active'}
                        </td>
                      </>
                    )}

                    {(activeTab === 'hospital' || activeTab === 'bloodbank') && (
                      <>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 flex items-center justify-center font-bold text-xs shrink-0">
                              {activeTab === 'hospital' ? <Building2 className="w-4 h-4" /> : <Database className="w-4 h-4" />}
                            </div>
                            <div>
                              <div className="font-bold text-sm" style={{ color: 'var(--text-heading)' }}>
                                {activeTab === 'hospital' ? item.hospitalName : item.bloodBankName}
                              </div>
                              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                {activeTab === 'hospital' ? `Reg: ${item.registrationNumber || 'N/A'}` : `Lic: ${item.licenseNumber || 'N/A'}`}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-bold text-xs" style={{ color: 'var(--text-heading)' }}>
                            {item.emergencyContactPerson || item.name}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            +91 {item.phone || 'N/A'}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs font-semibold">
                          <span
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold"
                            style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
                          >
                            {activeTab === 'hospital' ? (item.department || 'Emergency Desk') : '24/7 Facility'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-xs font-semibold" style={{ color: 'var(--text-heading)' }}>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                            <span className="truncate max-w-[200px]" title={item.location}>{item.location || 'Local Region'}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <StatusBadge status="available" customLabel="Verified" size="sm" />
                        </td>
                      </>
                    )}

                    {activeTab === 'requests' && (
                      <>
                        <td className="py-4 px-6">
                          <div className="font-bold text-sm" style={{ color: 'var(--text-heading)' }}>
                            {item.patientName}
                          </div>
                          <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            ID: {String(item._id).substring(0, 8)}...
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <BloodGroupBadge bloodGroup={item.bloodGroup} size="sm" />
                            <div>
                              <span className="font-bold text-xs" style={{ color: 'var(--text-heading)' }}>
                                {item.unitsRequired} unit{item.unitsRequired > 1 ? 's' : ''}
                              </span>
                              <div className="text-[10px]">
                                <StatusBadge status={item.urgency === 'Critical' ? 'critical' : 'urgent'} customLabel={item.urgency || 'Urgent'} size="sm" />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs font-semibold" style={{ color: 'var(--text-heading)' }}>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                            <span className="truncate max-w-[240px]" title={item.hospitalAddress}>
                              {item.hospitalAddress}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <StatusBadge status={item.status === 'pending' ? 'urgent' : 'available'} customLabel={item.status} size="sm" />
                        </td>
                        <td className="py-4 px-6 text-right text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Active'}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
