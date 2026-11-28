import React, { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutDashboard, PlusCircle, User, Users } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const MobileBottomNav = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  if (!user) return null;

  const items = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/create-request', label: 'Request', icon: PlusCircle, highlight: true },
    { to: '/donors', label: 'Network', icon: Users },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#050505]/92 backdrop-blur-xl border-t border-white/[0.08] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center justify-around">
        {items.map(({ to, label, icon: Icon, highlight }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[10px] font-medium tracking-wider uppercase transition-colors ${
                highlight
                  ? 'text-[#E53935]'
                  : active
                  ? 'text-[#F5F5F5]'
                  : 'text-[#71717A] hover:text-[#A1A1AA]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
