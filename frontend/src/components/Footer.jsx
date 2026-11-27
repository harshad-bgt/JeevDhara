import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Droplet, ShieldCheck, PhoneCall, AlertTriangle } from 'lucide-react';

const Footer = () => {
  return (
    <footer
      className="w-full mt-auto border-t backdrop-blur-sm transition-all duration-300 pt-12 pb-8"
      style={{
        borderColor: 'var(--card-border)',
        background: 'var(--card-bg)'
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* TOP ROW: BRAND & NAVIGATION */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="md:col-span-1 space-y-3">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-brand-50/50 dark:bg-white/5 p-1 flex items-center justify-center">
                <img src="/logo-icon.svg" alt="JeevDhara" className="w-full h-full object-contain" />
              </div>
              <span className="text-lg font-black tracking-tight" style={{ color: 'var(--text-heading)' }}>
                Jeev<span className="text-brand-600">Dhara</span>
              </span>
            </Link>
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              Every Drop Carries Life.
            </p>
            <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              A technology platform streamlining blood donation, hospital coordination, and emergency logistics across India.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-heading)' }}>
              Platform
            </h4>
            <ul className="space-y-2 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <li>
                <Link to="/" className="hover:text-brand-600 transition-colors">Home & Live Map</Link>
              </li>
              <li>
                <Link to="/create-request" className="hover:text-brand-600 transition-colors">Request Blood Emergency</Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-600 transition-colors">Become a Donor</Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-brand-600 transition-colors">Institutional Login</Link>
              </li>
            </ul>
          </div>

          {/* Institutional Coordination */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-heading)' }}>
              Healthcare Network
            </h4>
            <ul className="space-y-2 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Verified Blood Centres</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Hospital Emergency Desks</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Voluntary Donor Registry</span>
              </li>
            </ul>
          </div>

          {/* Emergency Helplines */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider" style={{ color: 'var(--text-heading)' }}>
              National Emergency
            </h4>
            <div
              className="p-3 rounded-xl space-y-1.5 text-xs font-semibold"
              style={{ background: 'var(--subtle-bg)', border: '1px solid var(--card-border)' }}
            >
              <div className="flex items-center gap-1.5 text-brand-600 font-bold">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>National Emergency: 112 / 108</span>
              </div>
              <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                For immediate critical medical trauma, dispatch national ambulance services.
              </p>
            </div>
          </div>
        </div>

        {/* EMERGENCY MEDICAL DISCLAIMER */}
        <div
          className="p-4 rounded-2xl flex items-start gap-3 text-xs"
          style={{
            background: 'rgba(245, 158, 11, 0.06)',
            border: '1px solid rgba(245, 158, 11, 0.2)',
            color: 'var(--text-muted)'
          }}
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 font-medium leading-relaxed">
            <span className="font-bold text-amber-700 dark:text-amber-400 block">
              Emergency & Regulatory Disclaimer
            </span>
            <p>
              JeevDhara is a software platform facilitating coordination between voluntary blood donors, patients, and licensed medical institutions. JeevDhara is not a blood bank and does not purchase, store, or sell blood products. In accordance with the National Blood Transfusion Council (NBTC) and Drugs & Cosmetics Act, all donations must occur at certified blood centres or registered camps.
            </p>
          </div>
        </div>

        {/* BOTTOM COPYRIGHT */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 text-xs font-semibold"
          style={{ borderTop: '1px solid var(--card-border)', color: 'var(--text-muted)' }}
        >
          <div className="flex items-center gap-2">
            <span>&copy; {new Date().getFullYear()} JeevDhara.</span>
            <span>All rights reserved.</span>
          </div>

          <div className="flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-brand-500 fill-brand-500 mx-0.5" />
            <span>for humanitarian healthcare</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
