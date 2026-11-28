import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BloodCell3D from '../hero/BloodCell3D';

const HeroSection = () => {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const cellY = useTransform(scrollY, [0, 700], [0, -90]);
  const textOpacity = useTransform(scrollY, [0, 500], [1, 0.25]);

  return (
    <section
      id="hero"
      className="relative min-h-[100dvh] w-full bg-[#050505] flex flex-col justify-between pt-20 sm:pt-24 pb-8 sm:pb-14 px-5 sm:px-8 lg:px-12 overflow-hidden"
    >
      {/* Subtle radial crimson ambience behind 3D cell */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] sm:w-[760px] sm:h-[760px] rounded-full opacity-25 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #C62828 0%, #781D2A 40%, transparent 72%)' }}
      />

      {/* Top micro-label */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-[#A1A1AA]">
        <span>JEEVDHARA© — EMERGENCY BLOOD COORDINATION</span>
        <span className="hidden sm:inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E53935] animate-pulse" />
          LIVE NETWORK
        </span>
      </div>

      {/* Centerpiece: Oversized Editorial Typography + 3D Red Blood Cell */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto my-auto py-8 lg:py-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
        <motion.div
          style={prefersReducedMotion ? undefined : { opacity: textOpacity }}
          className="lg:col-span-8 relative z-20"
        >
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-xs sm:text-sm uppercase tracking-[0.26em] text-[#E53935] font-semibold mb-4"
          >
            Every Drop Carries Life.
          </motion.p>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="font-display font-light uppercase tracking-[-0.035em] leading-[0.9] text-[clamp(3.1rem,8.4vw,7.8rem)] text-[#F5F5F5]"
          >
            EVERY DROP
            <br />
            <span className="font-semibold">CARRIES</span>{' '}
            <span className="text-[#E53935] font-semibold">LIFE.</span>
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.15 }}
            className="mt-6 max-w-xl text-base sm:text-lg text-[#A1A1AA] leading-relaxed font-normal"
          >
            Connecting people, hospitals and blood centres when every moment matters.
          </motion.p>
        </motion.div>

        {/* 3D Blood Cell Visual */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: cellY }}
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-4 relative flex items-center justify-center h-[240px] sm:h-[380px] lg:h-[520px] lg:-ml-20 z-10"
        >
          <BloodCell3D className="w-full h-full" />
        </motion.div>
      </div>

      {/* Bottom Action Bar (mirrors HEMO reference bottom-left CTA + bottom-right editorial caption) */}
      <div className="relative z-20 max-w-[1440px] w-full mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-5 sm:gap-6 border-t border-white/[0.08] pt-5 sm:pt-6">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
          <Link
            to="/create-request"
            className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#C62828] hover:bg-[#E53935] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-all duration-300 shadow-[0_0_30px_rgba(198,40,40,0.35)]"
          >
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            <span>FIND BLOOD SUPPORT</span>
          </Link>

          <Link
            to="/register"
            className="group inline-flex items-center justify-center gap-3 rounded-full border border-white/20 hover:border-[#F5F5F5] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-all duration-300"
          >
            <span>BECOME A DONOR</span>
            <ArrowRight className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#F5F5F5] transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-xs sm:text-right leading-relaxed">
          Making every donation count toward a coordinated, reliable blood lifeline.
        </p>
      </div>
    </section>
  );
};

export default HeroSection;
