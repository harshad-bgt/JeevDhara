import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const AboutSection = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="about"
      className="relative bg-[#050505] py-24 sm:py-36 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Centered Editorial Statement (HEMO 00:05 reference) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl mx-auto text-center mb-24 sm:mb-32"
        >
          <p className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-normal leading-[1.28] tracking-[-0.02em] text-[#71717A]">
            By connecting{' '}
            <span className="text-[#F5F5F5] font-semibold">voluntary donors</span> with
            patients, hospitals, and licensed blood centres, JeevDhara coordinates a{' '}
            <span className="text-[#F5F5F5] font-semibold">steady, safe blood lifeline</span>{' '}
            when every moment matters.
          </p>
        </motion.div>

        {/* Asymmetrical Editorial About Block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-8"
          >
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-4">
              About JeevDhara
            </span>
            <h2 className="font-display uppercase text-3xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.03em] leading-[1.02] text-[#F5F5F5]">
              MORE THAN BLOOD DONATION.{' '}
              <span className="text-[#A1A1AA]">A CONNECTION THAT</span>{' '}
              <span className="text-[#E53935]">SAVES LIVES.</span>
            </h2>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-4 flex flex-col items-start gap-6"
          >
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
              JeevDhara brings voluntary donors, hospitals, and licensed blood centres onto one
              transparent digital platform—helping communities discover participating centres,
              coordinate urgent requests, and track responses in real time.
            </p>
            <Link
              to="/register"
              className="group inline-flex items-center gap-3 rounded-full border border-white/15 bg-transparent hover:bg-[#C62828] hover:border-[#C62828] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-all duration-300"
            >
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              <span>Learn More</span>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
