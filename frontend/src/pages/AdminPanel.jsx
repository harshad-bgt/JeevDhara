import React, { useState, useEffect } from 'react';
import api from '../services/api';
import BloodGroupBadge from '../components/BloodGroupBadge';
import StatusBadge from '../components/StatusBadge';
import JeevDharaLoader from '../components/JeevDharaLoader';
import {
  Users, Building2, Activity, MapPin, Phone, Mail, Search, Database
} from 'lucide-react';

const AdminPanel = () => {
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
    setSearchQuery('');
  }, [activeTab]);

  const fetchSummary = async () => {
    try {
      const res = await api.get('/admin/summary');
      if (res.data?.success) setSummary(res.data.summary);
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
    { id: 'hospital', label: 'Hospitals', icon: Building2, count: summary?.hospitals },
    { id: 'bloodbank', label: 'Blood Centres', icon: Database, count: summary?.bloodBanks },
    { id: 'requests', label: 'Requests', icon: Activity, count: summary?.activeRequests },
  ];

  return (
    <div className="min-h-screen bg-[#050505] pt-28 pb-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1440px] mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-2">
              System Administration
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F5F5F5]">
              Enterprise Oversight
            </h1>
          </div>
          <StatusBadge status="verified" customLabel="Admin Console Online" />
        </div>

        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="bg-[#101010] p-6 space-y-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA]">Total Donors</span>
              <div className="font-display text-4xl font-light text-[#F5F5F5]">{summary.donors}</div>
            </div>
            <div className="bg-[#101010] p-6 space-y-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#E53935]">Active Emergencies</span>
              <div className="font-display text-4xl font-light text-[#E53935]">{summary.activeRequests}</div>
            </div>
            <div className="bg-[#101010] p-6 space-y-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#A1A1AA]">Hospitals</span>
              <div className="font-display text-4xl font-light text-[#F5F5F5]">{summary.hospitals}</div>
            </div>
            <div className="bg-[#101010] p-6 space-y-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#4DB6AC]">Blood Centres</span>
              <div className="font-display text-4xl font-light text-[#4DB6AC]">{summary.bloodBanks}</div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#C62828] text-white'
                    : 'bg-[#171717] text-[#A1A1AA] border border-white/[0.08] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="px-2 py-0.5 rounded-full bg-black/30 text-[10px]">{tab.count}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={`Search ${tabs.find((t) => t.id === activeTab)?.label.toLowerCase()}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="editorial-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm placeholder:text-[#52525B] focus:outline-none focus:border-[#E53935]"
          />
        </div>

        <div className="editorial-card rounded-2xl overflow-hidden min-h-[380px]">
          {loading ? (
            <div className="py-20 flex justify-center">
              <JeevDharaLoader size="md" message="Querying database records..." />
            </div>
          ) : filteredData.length === 0 ? (
            <div className="py-20 text-center text-sm text-[#A1A1AA]">
              No records match the current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#101010] border-b border-white/[0.08] text-[10px] uppercase tracking-[0.18em] text-[#71717A]">
                    {activeTab === 'donors' && (
                      <>
                        <th className="py-4 px-6">Donor</th>
                        <th className="py-4 px-6">Contact</th>
                        <th className="py-4 px-6">Location</th>
                        <th className="py-4 px-6">Blood Group</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Registered</th>
                      </>
                    )}
                    {(activeTab === 'hospital' || activeTab === 'bloodbank') && (
                      <>
                        <th className="py-4 px-6">Institution</th>
                        <th className="py-4 px-6">Contact</th>
                        <th className="py-4 px-6">License / Dept</th>
                        <th className="py-4 px-6">Location</th>
                        <th className="py-4 px-6 text-right">Verification</th>
                      </>
                    )}
                    {activeTab === 'requests' && (
                      <>
                        <th className="py-4 px-6">Patient</th>
                        <th className="py-4 px-6">Requirement</th>
                        <th className="py-4 px-6">Hospital</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Date</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredData.map((item, idx) => (
                    <tr key={item._id || idx} className="hover:bg-white/[0.02] transition-colors">
                      {activeTab === 'donors' && (
                        <>
                          <td className="py-4 px-6">
                            <div className="font-semibold text-[#F5F5F5] text-sm">{item.name}</div>
                            <div className="text-[10px] text-[#71717A]">ID: {String(item._id).slice(0, 8)}</div>
                          </td>
                          <td className="py-4 px-6 space-y-1 text-[#A1A1AA]">
                            <div className="flex items-center gap-1.5"><Mail className="w-3 h-3 text-[#E53935]" /> {item.email}</div>
                            <div className="flex items-center gap-1.5"><Phone className="w-3 h-3" /> +91 {item.phone || 'N/A'}</div>
                          </td>
                          <td className="py-4 px-6 text-[#A1A1AA]">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3 h-3 text-[#E53935]" />
                              {item.location || 'On file'}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <BloodGroupBadge bloodGroup={item.bloodGroup || 'O+'} size="sm" />
                          </td>
                          <td className="py-4 px-6">
                            <StatusBadge status={item.isAvailable ? 'available' : 'unavailable'} customLabel={item.isAvailable ? 'Available' : 'Busy'} />
                          </td>
                          <td className="py-4 px-6 text-right text-[#71717A]">
                            {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Active'}
                          </td>
                        </>
                      )}

                      {(activeTab === 'hospital' || activeTab === 'bloodbank') && (
                        <>
                          <td className="py-4 px-6">
                            <div className="font-semibold text-[#F5F5F5] text-sm">
                              {activeTab === 'hospital' ? item.hospitalName : item.bloodBankName}
                            </div>
                            <div className="text-[10px] text-[#71717A]">
                              {activeTab === 'hospital' ? `Reg: ${item.registrationNumber || 'N/A'}` : `Lic: ${item.licenseNumber || 'N/A'}`}
                            </div>
                          </td>
                          <td className="py-4 px-6 text-[#A1A1AA]">
                            <div className="text-[#F5F5F5]">{item.emergencyContactPerson || item.name}</div>
                            <div>+91 {item.phone || 'N/A'}</div>
                          </td>
                          <td className="py-4 px-6 text-[#A1A1AA]">
                            {activeTab === 'hospital' ? (item.department || 'Emergency Desk') : (item.operatingHours || '24/7 Facility')}
                          </td>
                          <td className="py-4 px-6 text-[#A1A1AA]">{item.location || 'Verified'}</td>
                          <td className="py-4 px-6 text-right">
                            <StatusBadge status="verified" customLabel="Verified" />
                          </td>
                        </>
                      )}

                      {activeTab === 'requests' && (
                        <>
                          <td className="py-4 px-6">
                            <div className="font-semibold text-[#F5F5F5] text-sm">{item.patientName}</div>
                            <div className="text-[10px] text-[#71717A]">ID: {String(item._id).slice(0, 8)}</div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2.5">
                              <BloodGroupBadge bloodGroup={item.bloodGroup} size="sm" />
                              <div>
                                <div className="text-[#F5F5F5] font-semibold">{item.unitsRequired} unit(s)</div>
                                <StatusBadge status={item.urgency === 'Critical' ? 'critical' : 'urgent'} customLabel={item.urgency || 'Urgent'} />
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-[#A1A1AA] max-w-[240px] truncate">{item.hospitalAddress}</td>
                          <td className="py-4 px-6">
                            <StatusBadge status={item.status === 'pending' ? 'pending' : 'fulfilled'} customLabel={item.status} />
                          </td>
                          <td className="py-4 px-6 text-right text-[#71717A]">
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
    </div>
  );
};

export default AdminPanel;
