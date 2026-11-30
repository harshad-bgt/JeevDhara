import React, { useEffect, useState } from 'react';
import api from '../services/api';
import HeroSection from '../components/sections/HeroSection';
import AboutSection from '../components/sections/AboutSection';
import VisualGallerySection from '../components/sections/VisualGallerySection';
import BloodAvailabilitySection from '../components/sections/BloodAvailabilitySection';
import HowItWorksSection from '../components/sections/HowItWorksSection';
import EventsSection from '../components/sections/EventsSection';
import ImpactSection from '../components/sections/ImpactSection';
import NetworkSection from '../components/sections/NetworkSection';
import FaqSection from '../components/sections/FaqSection';
import FinalCtaSection from '../components/sections/FinalCtaSection';

const Home = () => {
  const [liveData, setLiveData] = useState({ donors: [], institutions: [] });
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const loadPublicData = async () => {
      try {
        const [liveRes, impactRes] = await Promise.all([
          api.get('/donors/live'),
          api.get('/donors/impact-stats'),
        ]);

        if (!mounted) return;
        if (liveRes.data?.success) {
          setLiveData({
            donors: liveRes.data.donors || [],
            institutions: liveRes.data.institutions || [],
          });
        }
        if (impactRes.data?.success) {
          setImpact(impactRes.data.impact || null);
        }
      } catch (err) {
        if (!mounted) return;
        setError(err.message || 'Unable to load live network data');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadPublicData();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="bg-[#050505] text-[#F5F5F5]">
      <HeroSection />
      <AboutSection />
      <VisualGallerySection />
      <BloodAvailabilitySection
        institutions={liveData.institutions}
        donors={liveData.donors}
        loading={loading}
        error={error}
      />
      <HowItWorksSection />
      <EventsSection events={[]} />
      <ImpactSection impact={impact} loading={loading} error={error} />
      <NetworkSection
        donors={liveData.donors}
        institutions={liveData.institutions}
        loading={loading}
        error={error}
      />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
};

export default Home;
