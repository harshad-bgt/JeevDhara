import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, LogOut, Menu, X } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const SECTION_LINKS = [
  { label: 'Home', href: '/#hero' },
  { label: 'About', href: '/#about' },
  { label: 'Blood Availability', href: '/#availability' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Events', href: '/#events' },
  { label: 'Contact', href: '/#contact' },
];

const Navbar = () => {
  const { user, applicationProfile, logout } = useContext(AuthContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isLanding = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleAnchorNav = (e, href) => {
    const [, hash] = href.split('#');
    if (location.pathname === '/' && hash) {
      e.preventDefault();
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
      setMenuOpen(false);
    } else if (hash) {
      e.preventDefault();
      navigate('/');
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      setMenuOpen(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled || !isLanding
            ? 'bg-[#050505]/85 backdrop-blur-xl border-b border-white/[0.08]'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-16 sm:h-20 flex items-center justify-between">
          {/* Minimal Editorial Wordmark */}
          <Link
            to="/"
            className="group inline-flex items-baseline gap-1 font-display text-lg sm:text-xl font-bold tracking-tight text-[#F5F5F5]"
          >
            <span>JEEVDHARA</span>
            <sup className="text-[10px] font-normal text-[#E53935]">©</sup>
          </Link>

          {/* Desktop Minimal Links */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs font-medium tracking-[0.12em] uppercase text-[#A1A1AA]">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleAnchorNav(e, item.href)}
                className="hover:text-[#F5F5F5] transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Actions + Drawer Trigger */}
          <div className="flex items-center gap-3 sm:gap-4">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#F5F5F5] hover:text-[#E53935] transition-colors"
                >
                  Dashboard
                </Link>
                {applicationProfile?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="hidden md:inline-flex items-center text-xs font-medium uppercase tracking-[0.14em] text-[#4DB6AC] hover:text-white transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/create-request"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#C62828] hover:bg-[#E53935] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors"
                >
                  Request Blood
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex text-xs font-medium uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/20 hover:border-[#E53935] hover:bg-[#C62828] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-all duration-300"
                >
                  Get Started
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/15 bg-[#101010]/80 text-[#F5F5F5] hover:border-[#E53935] transition-colors cursor-pointer"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Editorial Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 bg-[#050505]/98 backdrop-blur-2xl flex flex-col justify-between p-6 sm:p-12 overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="font-display text-xl font-bold tracking-tight text-[#F5F5F5]"
              >
                JEEVDHARA<sup className="text-[10px] text-[#E53935]">©</sup>
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/20 text-[#F5F5F5] hover:border-[#E53935] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 my-10 items-end">
              <div className="lg:col-span-7 flex flex-col gap-3">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] mb-2">
                  Navigation
                </span>
                {SECTION_LINKS.map((item, index) => (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    onClick={(e) => handleAnchorNav(e, item.href)}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="group flex items-center justify-between border-b border-white/[0.08] py-3 font-display text-2xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] hover:text-[#E53935] transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="w-5 h-5 text-[#A1A1AA] group-hover:text-[#E53935] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </motion.a>
                ))}
              </div>

              <div className="lg:col-span-5 flex flex-col gap-6 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-8 lg:pt-0 lg:pl-10">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.22em] text-[#A1A1AA]">
                    Platform Access
                  </span>
                  <div className="mt-4 flex flex-col gap-3">
                    {user ? (
                      <>
                        <Link
                          to="/dashboard"
                          className="inline-flex items-center justify-between rounded-xl bg-[#171717] border border-white/10 px-5 py-3.5 text-sm font-semibold text-[#F5F5F5] hover:border-[#E53935]"
                        >
                          <span>Operational Dashboard</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        <Link
                          to="/create-request"
                          className="inline-flex items-center justify-between rounded-xl bg-[#C62828] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#E53935]"
                        >
                          <span>Find Blood Support</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        <Link
                          to="/donors"
                          className="inline-flex items-center justify-between rounded-xl bg-[#171717] border border-white/10 px-5 py-3.5 text-sm font-semibold text-[#F5F5F5] hover:border-white/25"
                        >
                          <span>Network Directory</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        <Link
                          to="/profile"
                          className="inline-flex items-center justify-between rounded-xl bg-[#171717] border border-white/10 px-5 py-3.5 text-sm font-semibold text-[#F5F5F5] hover:border-white/25"
                        >
                          <span>My Profile & Eligibility</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        {applicationProfile?.role === 'admin' && (
                          <Link
                            to="/admin"
                            className="inline-flex items-center justify-between rounded-xl bg-[#00695C]/20 border border-[#00695C]/40 px-5 py-3.5 text-sm font-semibold text-[#4DB6AC]"
                          >
                            <span>Admin Console</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="mt-2 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#A1A1AA] hover:text-[#E53935] cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/register"
                          className="inline-flex items-center justify-between rounded-xl bg-[#C62828] px-5 py-4 text-sm font-semibold uppercase tracking-[0.12em] text-white hover:bg-[#E53935]"
                        >
                          <span>Get Started — Become a Donor</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                        <Link
                          to="/login"
                          className="inline-flex items-center justify-between rounded-xl bg-[#171717] border border-white/12 px-5 py-4 text-sm font-semibold uppercase tracking-[0.12em] text-[#F5F5F5] hover:border-white/30"
                        >
                          <span>Sign In to Account</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#A1A1AA]">
                  Every Drop Carries Life. Voluntary donor, hospital, and licensed blood-centre coordination.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#A1A1AA]">
              <span>© {new Date().getFullYear()} JeevDhara</span>
              <span>Emergency Blood Coordination Platform</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
