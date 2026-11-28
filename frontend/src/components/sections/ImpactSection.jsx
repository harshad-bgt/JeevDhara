import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

const AnimatedMetric = ({ value, loading }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  const isValidNumber = typeof value === 'number' && !Number.isNaN(value);

  useEffect(() => {
    if (!inView || !isValidNumber) return;
    if (prefersReducedMotion || value === 0) {
      setDisplay(value);
      return;
    }

    let start = 0;
    const duration = 900;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, isValidNumber, prefersReducedMotion]);

  return (
    <span ref={ref} className="font-display text-5xl sm:text-7xl font-light tracking-tight text-[#F5F5F5] tabular-nums">
      {loading ? '…' : isValidNumber ? display.toLocaleString() : '—'}
    </span>
  );
};

const ImpactSection = ({ impact, loading = false, error = null }) => {
  const prefersReducedMotion = useReducedMotion();

  const metrics = [
    {
      label: 'Registered Donors',
      value: impact?.registeredDonors,
      note: 'Voluntary community members',
    },
    {
      label: 'Participating Centres',
      value: impact?.participatingCentres,
      note: 'Hospitals & licensed blood banks',
    },
    {
      label: 'Active Requests',
      value: impact?.activeRequests,
      note: 'Currently awaiting coordination',
    },
    {
      label: 'Requests Fulfilled',
      value: impact?.fulfilledRequests,
      note: 'Completed or accepted matches',
    },
  ];

  return (
    <section
      id="impact"
      className="bg-[#101010] py-24 sm:py-32 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-3">
              Live Platform Metrics
            </span>
            <h2 className="font-display uppercase text-4xl sm:text-6xl font-medium tracking-[-0.03em] leading-[0.95] text-[#F5F5F5]">
              SMALL ACTIONS. <span className="text-[#E53935]">MEANINGFUL IMPACT.</span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-xs">
            {error
              ? 'Live metrics are temporarily unavailable from the backend.'
              : 'All figures are queried directly from the live JeevDhara database.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/[0.08] border border-white/[0.08] rounded-2xl overflow-hidden">
          {metrics.map((metric, idx) => (
            <motion.div
              key={metric.label}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.06 }}
              className="bg-[#050505] p-8 sm:p-10 flex flex-col justify-between min-h-[210px]"
            >
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#E53935] font-semibold">
                {metric.label}
              </span>

              <div className="my-5">
                <AnimatedMetric value={metric.value} loading={loading} />
              </div>

              <span className="text-xs text-[#71717A]">{metric.note}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ImpactSection;
