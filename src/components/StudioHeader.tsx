import React, { useEffect, useRef } from 'react';

const NAV = [
  { label: 'Playground', href: 'playground' },
  { label: 'Under the hood', href: 'specs' },
];

/** Minimal frosted bar — scrolling content blurs behind it. */
export const StudioHeader: React.FC = () => {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / max));
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0.004, p)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="h-[2px] w-full bg-white/[0.05]">
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-[#FF6B8B] via-[#FBBF24] to-[#FF6B8B]"
          style={{ transform: 'scaleX(0.004)' }}
        />
      </div>

      <div className="w-full border-b border-white/[0.07] bg-[#070608]/72 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.9)] backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-4 sm:px-6">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 transition-colors hover:border-white/25"
          >
            <span className="relative flex h-2 w-2">
              <span className="ping-dot absolute inline-flex h-full w-full rounded-full bg-[#FF6B8B]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF6B8B]" />
            </span>
            <span className="whitespace-nowrap font-tech text-[10px] uppercase tracking-[0.18em] text-[#F5F2EF] sm:text-[11px]">
              MODULE 03
              <span className="hidden text-white/40 sm:inline"> // </span>
              <span className="hidden text-white/60 sm:inline">GRAVITY HERO</span>
            </span>
          </a>

          <nav
            aria-label="Section navigation"
            className="flex items-center gap-5 font-tech text-[11px] uppercase tracking-[0.16em] text-white/60"
          >
            {NAV.map((item) => (
              <a key={item.href} href={`#${item.href}`} className="transition-colors hover:text-white">
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.label.split(' ')[0]}</span>
              </a>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
};
