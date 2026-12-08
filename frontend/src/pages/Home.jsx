import { Helmet } from 'react-helmet-async';
import HeroSection from '../components/home/HeroSection';
import HowItWorksSection from '../components/home/HowItWorksSection';
import FeaturesSection from '../components/home/FeaturesSection';
import CitizenGuidesSection from '../components/home/CitizenGuidesSection';
import EmergencyHelplinesSection from '../components/home/EmergencyHelplinesSection';
import TestimonialsSection from '../components/home/TestimonialsSection';
import HomeFaqSection from '../components/home/HomeFaqSection';
import CtaSection from '../components/home/CtaSection';

const Home = () => {
  return (
    <div>
      <Helmet>
        <title>LegalEase AI - Empowering Indian Citizens with AI-Driven Legal Assistance</title>
        <meta name="description" content="Instant multilingual legal guidance, intelligent contract analysis, and citizen welfare scheme eligibility evaluator for Indian law." />
      </Helmet>
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <CitizenGuidesSection />
      <EmergencyHelplinesSection />
      <TestimonialsSection />
      <HomeFaqSection />
      <CtaSection />
    </div>
  );
};

export default Home;
