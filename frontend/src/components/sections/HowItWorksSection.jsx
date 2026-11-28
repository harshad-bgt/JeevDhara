import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Droplet, HeartHandshake } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'REGISTER',
    description:
      'Create an account as a donor, requester, hospital, or authorised blood-centre representative.',
    stagger: 'lg:translate-y-0',
  },
  {
    number: '02',
    title: 'FIND SUPPORT',
    description:
      'Discover relevant blood support and participating institutions.',
    stagger: 'lg:translate-y-16',
  },
  {
    number: '03',
    title: 'CONNECT',
    description:
      'Coordinate requests with donors and authorised institutions.',
    stagger: 'lg:translate-y-0',
  },
  {
    number: '04',
    title: 'TRACK',
    description:
      'Follow request progress and receive updates.',
    stagger: 'lg:translate-y-16',
  },
];

const HowItWorksSection = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="bg-[#050505] py-28 sm:py-36 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Oversized Editorial Heading with Embedded Pill Badges (HEMO 00:25 reference) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.7 }}
          className="max-w-5xl mx-auto text-center mb-20 sm:mb-28"
        >
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-6">
            The Process
          </span>

          <h2 className="font-display uppercase font-light tracking-[-0.03em] leading-[1.05] text-[clamp(2.2rem,6.4vw,5.5rem)] text-[#F5F5F5]">
            <span className="inline-flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
              <span>HOW</span>
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-14 h-8 sm:w-28 sm:h-14 rounded-full bg-[#E5E5E5] text-[#C62828] shadow-lg"
              >
                <Droplet className="w-4 h-4 sm:w-7 sm:h-7 fill-[#C62828]" />
              </span>
            </span>
            <br />
            <span className="inline-flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-14 h-8 sm:w-28 sm:h-14 rounded-full bg-[#E5E5E5] text-[#050505] shadow-lg"
              >
                <HeartHandshake className="w-4 h-4 sm:w-7 sm:h-7 text-[#C62828]" />
              </span>
              <span className="font-semibold">JEEVDHARA</span>
            </span>
            <br />
            <span className="inline-flex items-center justify-center gap-4 flex-wrap">
              <span>WORKS.</span>
              <span className="text-xs sm:text-sm font-sans font-normal normal-case tracking-normal text-[#A1A1AA] text-left max-w-[160px] leading-snug">
                A clear, coordinated four-step lifeline.
              </span>
            </span>
          </h2>
        </motion.div>

        {/* Staggered 2-Column Editorial Card Grid (HEMO 00:28-00:34 reference) */}
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:pb-16">
          {STEPS.map((step, idx) => (
            <motion.article
              key={step.number}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: idx * 0.08 }}
              className={`group editorial-card rounded-xl p-7 sm:p-9 min-h-[220px] flex flex-col justify-between hover:border-[#E53935]/45 ${step.stagger}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-[#F5F5F5]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-sm">
                    {step.description}
                  </p>
                </div>

                <span className="font-display text-5xl sm:text-6xl font-light tracking-tighter text-[#F5F5F5]/90 group-hover:text-[#E53935] transition-colors duration-300 select-none">
                  {step.number}
                </span>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <span className="h-[1px] w-12 bg-[#E53935]/50 group-hover:w-20 transition-all duration-300" />
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#71717A]">
                  Step {step.number}
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
