import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Calendar, Droplet } from 'lucide-react';

const EventsSection = ({ events = [] }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="events"
      className="relative bg-[#050505] py-28 sm:py-40 px-5 sm:px-8 lg:px-12 border-t border-white/[0.06] overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto relative">
        {/* Section Eyebrow & Heading */}
        <div className="relative z-20 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#E53935] font-semibold block mb-3">
              Community & Campaigns
            </span>
            <h2 className="font-display uppercase text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.02] text-[#F5F5F5] max-w-2xl">
              EVERY CAMPAIGN CAN MAKE A <span className="text-[#E53935]">DIFFERENCE.</span>
            </h2>
          </div>
          <p className="text-sm text-[#A1A1AA] max-w-sm">
            Verified blood donation camps, awareness drives, and hospital-led campaigns appear here as they are published by participating centres.
          </p>
        </div>

        {/* Oversized EVENTS Background Typography + Foreground Poster Stage (HEMO 00:10-00:19 reference) */}
        <div className="relative flex items-center justify-center py-12 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none font-display font-medium uppercase tracking-[-0.04em] leading-none text-[clamp(5.5rem,21vw,19rem)] text-[#F5F5F5]/[0.09] whitespace-nowrap text-center"
          >
            EVENTS
          </div>

          {events.length > 0 ? (
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
              {events.map((ev, idx) => (
                <motion.article
                  key={ev._id || idx}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="editorial-card rounded-2xl p-6 flex flex-col justify-between min-h-[280px]"
                >
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#E53935]">
                      {ev.date}
                    </span>
                    <h3 className="font-display text-2xl font-semibold text-[#F5F5F5] mt-2">
                      {ev.title}
                    </h3>
                    <p className="text-sm text-[#A1A1AA] mt-2">{ev.location}</p>
                  </div>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#F5F5F5] hover:text-[#E53935]"
                  >
                    <span>View Event Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </motion.article>
              ))}
            </div>
          ) : (
            /* Editorial Stacked Poster Empty State (No Invented Events) */
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 20 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65 }}
              className="relative z-10 w-full max-w-md mx-auto"
            >
              {/* Decorative tilted poster layers behind */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-[#171717] border border-white/[0.08] -rotate-6 scale-95 opacity-60"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-2xl bg-[#141414] border border-white/[0.08] rotate-4 scale-95 opacity-80"
              />

              {/* Main Foreground Poster Card */}
              <div className="relative rounded-2xl bg-[#101010]/95 backdrop-blur-xl border border-white/15 p-8 sm:p-10 text-center shadow-[0_30px_80px_rgba(0,0,0,0.85)]">
                <div className="mx-auto w-12 h-12 rounded-full bg-[#C62828]/15 border border-[#E53935]/35 flex items-center justify-center text-[#E53935] mb-6">
                  <Calendar className="w-5 h-5" />
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-4">
                  <Droplet className="w-3 h-3 text-[#E53935]" />
                  Verified Drives
                </span>

                <h3 className="font-display text-2xl font-medium text-[#F5F5F5]">
                  No Upcoming Campaigns Listed
                </h3>
                <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
                  There are currently no active blood donation camps or awareness drives published in the database. Please check back soon or register as a voluntary donor to be notified.
                </p>

                <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C62828] hover:bg-[#E53935] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors"
                  >
                    <span>Join Donor Network</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};

export default EventsSection;
