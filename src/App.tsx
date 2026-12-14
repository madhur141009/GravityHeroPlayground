import { useCallback } from 'react';
import { StudioHeader } from './components/StudioHeader';
import { GravityHero } from './components/GravityHero';
import { SpecStrip } from './components/SpecStrip';
import { Footer } from './components/Footer';

/** Tiny automation handle (used by smoke tests; harmless in production). */
interface GravityApi {
  bodyCount: () => number;
  sampleY: () => number[];
  sampleV: () => number[];
  rain: () => void;
  reset: () => void;
  setGravity: (id: 'earth' | 'moon' | 'zero') => void;
}

declare global {
  interface Window {
    __gravity?: GravityApi;
  }
}

export function App() {
  const handleEngine = useCallback((api: GravityApi) => {
    window.__gravity = api;
  }, []);

  return (
    <div id="top" className="relative min-h-screen bg-[#070608] text-[#F5F2EF]">
      <StudioHeader />

      <main>
        <GravityHero onEngineReady={handleEngine} />
        <SpecStrip />
      </main>

      <Footer />
    </div>
  );
}

export default App;
