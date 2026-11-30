import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import bagImg from '../../assets/gallery/gallery-bag.jpg';
import vialImg from '../../assets/gallery/gallery-vial.jpg';
import coolerImg from '../../assets/gallery/gallery-cooler.jpg';
import dropImg from '../../assets/gallery/gallery-drop.jpg';

const GALLERY_ITEMS = [
  {
    src: bagImg,
    alt: 'Sterile medical blood collection bag in studio lighting',
    title: 'Voluntary Collection',
    subtitle: 'Safe & Sterile Process',
    span: 'lg:col-span-3',
  },
  {
    src: vialImg,
    alt: 'Healthcare professional holding a blood sample vial',
    title: 'Clinical Screening',
    subtitle: 'Authorised Testing',
    span: 'lg:col-span-3',
  },
  {
    src: coolerImg,
    alt: 'Crimson emergency blood transport cooler box',
    title: 'Blood Request',
    subtitle: 'Emergency Support',
    span: 'lg:col-span-3',
  },
  {
    src: dropImg,
    alt: 'Hand holding a glossy deep-red blood drop glass form',
    title: 'Every Drop Counts',
    subtitle: 'Humanitarian Lifeline',
    span: 'lg:col-span-3',
  },
];

const VisualGallerySection = () => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="bg-[#050505] py-10 sm:py-20 px-5 sm:px-8 lg:px-12">
      <div className="max-w-[1440px] mx-auto">
        <div className="flex items-center justify-between mb-6 text-[11px] uppercase tracking-[0.22em] text-[#71717A]">
          <span>Visual Showcase</span>
          <span>04 Stages of Care</span>
        </div>

        {/* Horizontal scroll on mobile, 4-panel editorial showcase on desktop */}
        <div className="flex lg:grid lg:grid-cols-12 gap-4 sm:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-4 lg:pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {GALLERY_ITEMS.map((item, idx) => (
            <motion.article
              key={item.title}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: idx * 0.08 }}
              className={`group relative shrink-0 w-[78vw] sm:w-[46vw] lg:w-auto ${item.span} snap-center overflow-hidden rounded-xl bg-[#E8E8EA] aspect-[3/4]`}
            >
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* Subtle bottom dark glass caption */}
              <div className="absolute inset-x-3 bottom-3 rounded-lg bg-[#050505]/75 backdrop-blur-md border border-white/10 px-4 py-3 translate-y-2 opacity-90 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                <h3 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F5]">
                  {item.title}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#A1A1AA] mt-0.5">
                  {item.subtitle}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default VisualGallerySection;
