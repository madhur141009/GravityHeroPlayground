import React from 'react';
import { Boxes, MousePointer2, TimerReset, Paintbrush, type LucideIcon } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface Spec {
  icon: LucideIcon;
  code: string;
  title: string;
  body: string;
}

const SPECS: Spec[] = [
  {
    icon: Boxes,
    code: 'SIM // 01',
    title: 'Real rigid bodies',
    body: 'Every pill, badge and orb is a Matter.js body with mass, restitution and friction — they bounce, spin and pile up exactly like physical objects.',
  },
  {
    icon: MousePointer2,
    code: 'SIM // 02',
    title: 'Grab & fling',
    body: 'A mouse constraint with low stiffness binds your cursor to whatever you touch. Release mid-swing and the body keeps its velocity — that is the fling.',
  },
  {
    icon: TimerReset,
    code: 'SIM // 03',
    title: 'Fixed 60Hz timestep',
    body: 'Physics steps run on an accumulator at a locked 60Hz regardless of display refresh, so motion feels identical on 60, 120 and 144Hz screens.',
  },
  {
    icon: Paintbrush,
    code: 'SIM // 04',
    title: 'Custom canvas render',
    body: 'Matter renders nothing itself here — pills are drawn each frame with gradients, chamfered corners, glyphs and live web-font labels.',
  },
];

export const SpecStrip: React.FC = () => {
  const reduced = useReducedMotion();

  return (
    <section
      id="specs"
      aria-label="How the physics playground works"
      className="mx-auto max-w-[1360px] px-4 py-20 sm:px-6 sm:py-24"
    >
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-tech text-[10px] uppercase tracking-[0.22em] text-white/50">
            02 / Under the hood
          </div>
          <h2 className="mt-2 font-editorial text-[clamp(1.6rem,3.2vw,2.5rem)] leading-[1.06] text-[#F7F4F1]">
            A physics playground, not a video
          </h2>
        </div>
        <p className="max-w-sm text-[13.5px] leading-relaxed text-white/60">
          {reduced
            ? 'Reduced motion is detected — the hero rendered a static arrangement and the loop never started.'
            : 'Everything in the hero above is simulated live. Scroll back up and throw the pile around.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SPECS.map((spec) => (
          <article
            key={spec.code}
            className="group rounded-2xl border border-white/[0.08] bg-[#0d0b10] p-5 transition-colors hover:border-[#FF6B8B]/40"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex rounded-lg border border-white/10 bg-white/[0.03] p-2 text-[#FBBF24] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                <spec.icon className="h-4.5 w-4.5" />
              </span>
              <span className="font-tech text-[9px] uppercase tracking-[0.2em] text-white/40">
                {spec.code}
              </span>
            </div>
            <h3 className="mt-4 font-editorial text-[17px] text-[#F7F4F1]">{spec.title}</h3>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">{spec.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
