import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'What is JeevDhara?',
    a: 'JeevDhara is a blood donation and emergency coordination platform connecting voluntary donors, patients, hospitals, and licensed blood centres through a single coordinated network.',
  },
  {
    q: 'How can I become a donor?',
    a: 'Register for a donor account, complete your blood group and general zone details, and keep your availability status updated. Final clinical eligibility is always assessed by authorised healthcare staff at the blood centre.',
  },
  {
    q: 'How do I find blood support?',
    a: 'Sign in and submit an urgent blood request with the required blood group, units, and hospital location, or browse participating blood centres in the Network section.',
  },
  {
    q: 'How can hospitals join JeevDhara?',
    a: 'Hospital representatives can select the Hospital role during registration to coordinate requests and publish verified blood availability.',
  },
  {
    q: 'How can licensed blood centres register?',
    a: 'Authorised blood-centre staff can register under the Blood Bank / Centre role to maintain live unit inventory and connect with nearby requests.',
  },
  {
    q: 'Is JeevDhara free to use?',
    a: 'Yes. JeevDhara is free for voluntary donors, patients, and participating healthcare institutions.',
  },
  {
    q: 'How is personal information protected?',
    a: 'Public maps only display privacy-masked zone coordinates for donors—exact donor addresses and private contact details are never exposed publicly.',
  },
];

const FaqSection = () => {
  const [openIndex, setOpenIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="faq"
      className="relative bg-[#050505] py-28 sm:py-40 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06] overflow-hidden"
    >
      {/* Giant Repeating FAQ Background Marquee (HEMO 00:35-00:38 reference) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden opacity-[0.07]"
      >
        <div className="animate-marquee font-display font-medium uppercase tracking-[-0.03em] text-[clamp(6rem,18vw,15rem)] text-[#F5F5F5] whitespace-nowrap">
          <span className="mx-8">FAQ</span>
          <span className="mx-8">FAQ</span>
          <span className="mx-8">FAQ</span>
          <span className="mx-8">FAQ</span>
          <span className="mx-8">FAQ</span>
          <span className="mx-8">FAQ</span>
        </div>
      </div>

      <div className="relative z-10 max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-3">
            Frequently Asked Questions
          </span>
          <h2 className="font-display uppercase text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#F5F5F5]">
            FREQUENTLY ASKED QUESTIONS.
          </h2>
        </div>

        {/* Minimal Dark Glass Accordion */}
        <div className="rounded-2xl bg-[#101010]/90 backdrop-blur-xl border border-white/[0.1] divide-y divide-white/[0.08] overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.7)]">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-6 sm:px-8 py-5 sm:py-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <span className="font-display text-base sm:text-lg font-medium text-[#F5F5F5]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#E53935]' : 'text-[#A1A1AA]'
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 sm:px-8 pb-6 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
