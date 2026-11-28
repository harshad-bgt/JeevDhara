import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Droplet } from 'lucide-react';

const FinalCtaSection = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative bg-[#050505] py-28 sm:py-36 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06] overflow-hidden">
      {/* Subtle crimson radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full opacity-20 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #C62828 0%, transparent 70%)' }}
      />

      <div className="relative z-10 max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-10">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65 }}
          className="max-w-3xl"
        >
          <div className="inline-flex items-center gap-2.5 mb-5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#C62828]/20 border border-[#E53935]/40 text-[#E53935] animate-heartbeat">
              <Droplet className="w-4 h-4 fill-[#E53935]" />
            </span>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold">
              Every Drop Carries Life
            </span>
          </div>

          <h2 className="font-display text-4xl sm:text-6xl lg:text-7xl font-light tracking-[-0.03em] leading-[0.98] text-[#F5F5F5]">
            ONE DONATION CAN{' '}
            <span className="font-semibold">MAKE A DIFFERENCE.</span>
          </h2>
          <p className="mt-5 text-base sm:text-lg text-[#A1A1AA] max-w-xl">
            Be part of a community that believes every drop carries life.
          </p>
        </motion.div>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/register"
            className="group inline-flex items-center gap-3 rounded-full bg-[#C62828] hover:bg-[#E53935] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-all duration-300 shadow-[0_0_35px_rgba(198,40,40,0.4)]"
          >
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            <span>BECOME A DONOR</span>
          </Link>

          <Link
            to="/create-request"
            className="inline-flex items-center gap-3 rounded-full border border-white/20 hover:border-[#F5F5F5] px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors"
          >
            <span>FIND BLOOD SUPPORT</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FinalCtaSection;
