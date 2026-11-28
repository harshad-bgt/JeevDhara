import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer id="contact" className="bg-[#050505] border-t border-white/[0.08] pt-16 pb-6 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-16">
          {/* Left Identity */}
          <div className="md:col-span-5 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-baseline gap-1 font-display text-lg font-bold text-[#F5F5F5]">
                <span>JEEVDHARA</span>
                <sup className="text-[10px] text-[#E53935]">©</sup>
              </div>
              <p className="mt-3 text-sm text-[#A1A1AA] max-w-sm leading-relaxed">
                Every Drop Carries Life. Coordinating voluntary donors, hospitals, and licensed blood centres when every moment matters.
              </p>
            </div>
            <div className="text-xs text-[#71717A]">
              Clinical donor eligibility and transfusion decisions remain strictly with authorised healthcare professionals.
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#71717A] mb-4">
                Platform
              </h4>
              <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <a href="/#about" className="hover:text-[#F5F5F5] transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a href="/#availability" className="hover:text-[#F5F5F5] transition-colors">
                    Blood Availability
                  </a>
                </li>
                <li>
                  <a href="/#how-it-works" className="hover:text-[#F5F5F5] transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#events" className="hover:text-[#F5F5F5] transition-colors">
                    Events
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#71717A] mb-4">
                Participate
              </h4>
              <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link to="/register" className="hover:text-[#F5F5F5] transition-colors">
                    Become a Donor
                  </Link>
                </li>
                <li>
                  <Link to="/create-request" className="hover:text-[#F5F5F5] transition-colors">
                    Find Blood Support
                  </Link>
                </li>
                <li>
                  <Link to="/register?role=hospital" className="hover:text-[#F5F5F5] transition-colors">
                    Hospital Registration
                  </Link>
                </li>
                <li>
                  <Link to="/register?role=bloodbank" className="hover:text-[#F5F5F5] transition-colors">
                    Blood Centre Registration
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#71717A] mb-4">
                Governance
              </h4>
              <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <a href="/#faq" className="hover:text-[#F5F5F5] transition-colors">
                    Privacy & Safety FAQ
                  </a>
                </li>
                <li>
                  <a href="/#network" className="hover:text-[#F5F5F5] transition-colors">
                    Verified Centres
                  </a>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#F5F5F5] transition-colors">
                    Member Login
                  </Link>
                </li>
                <li className="text-xs text-[#71717A] pt-1">
                  © {new Date().getFullYear()} JeevDhara
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Oversized Editorial Wordmark */}
        <div className="border-t border-white/[0.06] pt-6 select-none overflow-hidden">
          <div className="font-display font-bold uppercase tracking-[-0.04em] leading-[0.82] text-[clamp(3.4rem,14.5vw,13.5rem)] text-[#F5F5F5] whitespace-nowrap flex items-start">
            <span>JEEVDHARA</span>
            <sup className="text-[0.18em] font-normal text-[#E53935] ml-2 mt-4">©</sup>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
