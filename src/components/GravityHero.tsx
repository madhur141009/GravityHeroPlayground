import React, { useCallback, useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { RotateCcw, CloudRainWind, Move3d, Hand, MousePointer2 } from 'lucide-react';
import { GRAVITY_MODES, MAX_BODIES, PILL_SPECS, type GravityModeId, type PillSpec } from '../data/pills';
import { useReducedMotion } from '../hooks/useReducedMotion';

const { Bodies, Body, Composite, Engine, Mouse, MouseConstraint, Query } = Matter;

type PillBody = Matter.Body & { plugin: { pill: PillSpec & { w: number; h: number; r: number } } };

const isPill = (b: Matter.Body): b is PillBody => (b as PillBody).plugin?.pill !== undefined;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Rounded-rect path in local body space. */
function pillPath(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = Math.min(h / 2, 18);
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
  ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
  ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
  ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
  ctx.closePath();
}

function drawPill(ctx: CanvasRenderingContext2D, body: PillBody) {
  const p = body.plugin.pill;
  const { w, h, r } = p;
  const { x, y } = body.position;
  const angle = body.angle;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // soft drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;

  if (p.kind === 'orb') {
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.28, p.color);
    g.addColorStop(1, shade(p.color, -0.55));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
    ctx.stroke();
    // specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.42, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // body fill with a vertical sheen
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, shade(p.color, 0.22));
  g.addColorStop(0.5, p.color);
  g.addColorStop(1, shade(p.color, -0.18));
  ctx.fillStyle = g;

  if (p.kind === 'badge') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = p.ink;
    ctx.font = `700 ${Math.round(r * 0.85)}px "DM Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.glyph, 0, 1);
    ctx.restore();
    return;
  }

  pillPath(ctx, w, h);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 1;
  pillPath(ctx, w, h);
  ctx.stroke();

  // inner top highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 10, -h / 2 + 2.5);
  ctx.lineTo(w / 2 - 10, -h / 2 + 2.5);
  ctx.stroke();

  // glyph + label
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelSize = Math.max(10, Math.min(14, h * 0.32));
  ctx.font = `600 ${labelSize}px "DM Sans", sans-serif`;
  const glyphW = ctx.measureText(p.glyph + ' ').width;
  const labelW = ctx.measureText(p.label).width;
  const total = glyphW + labelW;
  const x0 = -total / 2;
  ctx.font = `700 ${Math.round(labelSize * 1.15)}px "DM Sans", sans-serif`;
  ctx.fillText(p.glyph, x0 + glyphW / 2 - 2, 1);
  ctx.font = `600 ${labelSize}px "DM Sans", sans-serif`;
  ctx.fillText(p.label, x0 + glyphW + labelW / 2, 1);

  ctx.restore();
}

/** Lighten (amt>0) or darken (amt<0) a #rrggbb colour. */
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const f = (c: number) =>
    Math.max(0, Math.min(255, Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt))));
  r = f(r);
  g = f(g);
  b = f(b);
  return `rgb(${r},${g},${b})`;
}

interface GravityHeroProps {
  onEngineReady?: (api: {
    bodyCount: () => number;
    sampleY: () => number[];
    sampleV: () => number[];
    rain: () => void;
    reset: () => void;
    setGravity: (id: GravityModeId) => void;
  }) => void;
}

export const GravityHero: React.FC<GravityHeroProps> = ({ onEngineReady }) => {
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const [gravityMode, setGravityMode] = useState<GravityModeId>('earth');
  const [bodyCount, setBodyCount] = useState(0);

  const simRef = useRef<{
    engine: Matter.Engine;
    mouseConstraint: Matter.MouseConstraint;
    walls: Matter.Body[];
    headlineBody: Matter.Body | null;
    spawnIndex: number;
    rainTimer: number;
    raf: number;
    running: boolean;
    reduced: boolean;
    acc: number;
    last: number;
    dpr: number;
  } | null>(null);

  const gravityRef = useRef(gravityMode);
  gravityRef.current = gravityMode;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const spawnPill = useCallback(
    (x: number, y: number, opts: { rain?: boolean } = {}) => {
      const sim = simRef.current;
      if (!sim) return;
      const spec = PILL_SPECS[sim.spawnIndex++ % PILL_SPECS.length];
      const { w: cw } = stageBox();

      let body: Matter.Body;
      let w = 0;
      let h = 0;
      let r = 0;

      if (spec.kind === 'orb') {
        r = cw < 560 ? rand(12, 17) : rand(15, 22);
        body = Bodies.circle(x, y, r, {
          restitution: 0.72,
          friction: 0.25,
          frictionAir: 0.008,
          density: 0.0016,
        });
      } else if (spec.kind === 'badge') {
        r = cw < 560 ? rand(13, 17) : rand(16, 21);
        body = Bodies.circle(x, y, r, {
          restitution: 0.68,
          friction: 0.3,
          frictionAir: 0.01,
          density: 0.0013,
        });
      } else {
        const narrow = cw < 560;
        const scale = narrow ? 0.78 : 1;
        w = Math.min(Math.max(spec.label.length * 8.2 * scale + 40 * scale, 78 * scale), cw * 0.42);
        h = rand(34, 42) * scale;
        body = Bodies.rectangle(x, y, w, h, {
          chamfer: { radius: Math.min(h / 2, 18) },
          restitution: 0.52,
          friction: 0.38,
          frictionAir: 0.012,
          density: 0.0011,
          angle: rand(-0.5, 0.5),
        });
      }

      (body as PillBody).plugin = { pill: { ...spec, w, h, r } };
      Body.setVelocity(body, {
        x: rand(-2.5, 2.5),
        y: opts.rain ? rand(1, 5) : rand(-1, 1),
      });
      Body.setAngularVelocity(body, rand(-0.15, 0.15));
      Composite.add(sim.engine.world, body);

      // recycle the oldest pill when the cap is reached
      const pills = Composite.allBodies(sim.engine.world).filter(isPill);
      if (pills.length > MAX_BODIES) {
        Composite.remove(sim.engine.world, pills[0]);
      }
      setBodyCount(Composite.allBodies(sim.engine.world).filter(isPill).length);
    },
    []
  );

  const rain = useCallback(() => {
    const sim = simRef.current;
    if (!sim || sim.reduced) return;
    window.clearInterval(sim.rainTimer);
    // clear existing pills
    Composite.allBodies(sim.engine.world)
      .filter(isPill)
      .forEach((b) => Composite.remove(sim.engine.world, b));
    sim.spawnIndex = 0;
    const box = stageBox();
    let i = 0;
    sim.rainTimer = window.setInterval(() => {
      if (i >= PILL_SPECS.length) {
        window.clearInterval(sim.rainTimer);
        return;
      }
      const x = rand(60, Math.max(70, box.w - 60));
      const y = -30 - i * rand(16, 34);
      spawnPill(x, y, { rain: true });
      i += 1;
    }, 85);
  }, [spawnPill]);

  const reset = useCallback(() => {
    rain();
  }, [rain]);

  const setGravity = useCallback((id: GravityModeId) => {
    setGravityMode(id);
    const sim = simRef.current;
    if (!sim) return;
    const mode = GRAVITY_MODES.find((m) => m.id === id) ?? GRAVITY_MODES[0];
    sim.engine.gravity.y = mode.y;
    if (mode.y === 0) {
      // give the pile a gentle nudge so zero-G feels alive
      Composite.allBodies(sim.engine.world)
        .filter(isPill)
        .forEach((b) => {
          Body.setVelocity(b, { x: b.velocity.x + rand(-1.5, 1.5), y: b.velocity.y - rand(0, 1.2) });
        });
    }
  }, []);

  // Expose a tiny debug/automation API (used by tests; harmless in prod).
  useEffect(() => {
    onEngineReady?.({
      bodyCount: () => {
        const sim = simRef.current;
        return sim ? Composite.allBodies(sim.engine.world).filter(isPill).length : 0;
      },
      sampleY: () => {
        const sim = simRef.current;
        return sim
          ? Composite.allBodies(sim.engine.world).filter(isPill).map((b) => Math.round(b.position.y))
          : [];
      },
      sampleV: () => {
        const sim = simRef.current;
        return sim
          ? Composite.allBodies(sim.engine.world)
              .filter(isPill)
              .map((b) => Math.round(Math.hypot(b.velocity.x, b.velocity.y) * 10) / 10)
          : [];
      },
      rain,
      reset,
      setGravity,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rain, reset, setGravity]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const headline = headlineRef.current;
    if (!stage || !canvas || !headline) return;
    const stageEl: HTMLElement = stage;
    const canvasEl: HTMLCanvasElement = canvas;
    const headlineEl: HTMLDivElement = headline;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = Engine.create({ enableSleeping: false });
    engine.gravity.y = GRAVITY_MODES[0].y;

    let walls: Matter.Body[] = [];
    let headlineBody: Matter.Body | null = null;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const layout = () => {
      const rect = stageEl.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      // Matter reads data-pixel-ratio to convert screen px → world px.
      canvas.setAttribute('data-pixel-ratio', String(dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // rebuild walls for the new size
      walls.forEach((b) => Composite.remove(engine.world, b));
      walls = [
        Bodies.rectangle(w / 2, h + 30, w * 4, 120, { isStatic: true, label: 'wall' }), // floor (top at h-30)
        Bodies.rectangle(-40, h / 2, 80, h * 4, { isStatic: true, label: 'wall' }),
        Bodies.rectangle(w + 40, h / 2, 80, h * 4, { isStatic: true, label: 'wall' }),
      ];
      walls.forEach((b) => Composite.add(engine.world, b));

      // invisible static block over the headline so pills bounce off the type
      const sr = stageEl.getBoundingClientRect();
      // Collider = the headline block itself (the wrapper is full-width, so
      // measure the <h1>). Pills bounce off the type and mostly fall past it
      // to pile at the bottom; a few land on top, behind the glyphs.
      const h1 = headlineEl.querySelector('h1');
      const hr = (h1 ?? headlineEl).getBoundingClientRect();
      const hx = hr.left - sr.left + hr.width / 2;
      const hy = hr.top - sr.top + hr.height / 2;
      const hw = Math.max(40, hr.width);
      const hh = Math.max(24, hr.height);
      if (headlineBody) Composite.remove(engine.world, headlineBody);
      headlineBody = Bodies.rectangle(hx, hy, hw, hh, {
        isStatic: true,
        label: 'headline',
        chamfer: { radius: 10 },
        restitution: 0.35,
      });
      Composite.add(engine.world, headlineBody);

      // keep pills inside the new bounds
      Composite.allBodies(engine.world)
        .filter(isPill)
        .forEach((b) => {
          const nx = Math.max(30, Math.min(w - 30, b.position.x));
          const ny = Math.max(-h, Math.min(h - 30, b.position.y));
          Body.setPosition(b, { x: nx, y: ny });
        });
    };

    layout();

    const mouse = Mouse.create(canvasEl);
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.12,
        render: { visible: false },
      },
    });
    Composite.add(engine.world, mouseConstraint.constraint);

    // Click / tap on empty space spawns a new body there.
    const onPointerDown = (e: PointerEvent) => {
      if (reducedRef.current) return;
      const rect = canvasEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = Query.point(
        Composite.allBodies(engine.world).filter(isPill),
        { x, y }
      );
      if (hit.length === 0) {
        spawnPill(
          Math.max(50, Math.min(rect.width - 50, x)),
          Math.max(40, Math.min(rect.height - 80, y))
        );
      }
    };
    canvasEl.addEventListener('pointerdown', onPointerDown);

    const ro = new ResizeObserver(() => layout());
    ro.observe(stageEl);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => layout()).catch(() => {});
    }
    window.addEventListener('resize', layout);

    const sim = {
      engine,
      mouseConstraint,
      walls,
      headlineBody,
      spawnIndex: 0,
      rainTimer: 0,
      raf: 0,
      running: false,
      reduced: reducedRef.current,
      acc: 0,
      last: performance.now(),
      dpr,
    };
    simRef.current = sim;

    // ---------------- render + step loop ----------------
    const STEP = 1000 / 60;

    const render = () => {
      const rect = stageEl.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // faint floor line
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h - 20.5);
      ctx.lineTo(w, h - 20.5);
      ctx.stroke();

      const bodies = Composite.allBodies(engine.world);
      for (const b of bodies) {
        if (b.label === 'wall' || b.label === 'headline') continue;
        if (isPill(b)) drawPill(ctx, b);
      }
    };

    const loop = (now: number) => {
      if (!sim.running) return;
      sim.raf = requestAnimationFrame(loop);
      if (document.hidden) {
        sim.last = now;
        return;
      }
      sim.acc += Math.min(now - sim.last, 100);
      sim.last = now;
      let guard = 0;
      while (sim.acc >= STEP && guard < 4) {
        Engine.update(engine, STEP);
        sim.acc -= STEP;
        guard += 1;
      }
      if (sim.acc > STEP * 4) sim.acc = 0;
      render();
    };

    const start = () => {
      if (sim.running) return;
      sim.running = true;
      sim.last = performance.now();
      sim.raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      sim.running = false;
      cancelAnimationFrame(sim.raf);
    };

    const rainStatic = () => {
      // place bodies directly in a stacked arrangement (no animation)
      Composite.allBodies(engine.world)
        .filter(isPill)
        .forEach((b) => Composite.remove(engine.world, b));
      sim.spawnIndex = 0;
      const rect = stageEl.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      PILL_SPECS.forEach((_spec, i) => {
        const cols = Math.max(4, Math.floor(w / 110));
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = 60 + col * ((w - 120) / Math.max(1, cols - 1)) + rand(-8, 8);
        const y = h - 44 - row * 52;
        spawnPill(x, y, { rain: false });
        const b = Composite.allBodies(engine.world).filter(isPill).at(-1);
        if (b) {
          Body.setAngle(b, 0);
          Body.setVelocity(b, { x: 0, y: 0 });
          Body.setStatic(b, true);
        }
      });
      setBodyCount(Composite.allBodies(engine.world).filter(isPill).length);
    };

    if (reducedRef.current) {
      // Reduced motion: settle instantly into a tidy static pile, no loop.
      rainStatic();
      render();
    } else {
      // Rain the pills in on load.
      start();
      rain();
    }

    // pause when scrolled away
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) start();
        else stop();
      },
      { rootMargin: '80px 0px' }
    );
    io.observe(stageEl);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', layout);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      Composite.remove(engine.world, mouseConstraint.constraint);
      Mouse.clearSourceEvents(mouse);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      simRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply gravity changes coming from the HUD.
  useEffect(() => {
    setGravity(gravityMode);
  }, [gravityMode, setGravity]);

  const gravityLabel = GRAVITY_MODES.find((m) => m.id === gravityMode)?.label ?? 'Earth';

  return (
    <section
      id="playground"
      ref={stageRef}
      aria-label="Interactive physics playground — grab and fling the pills"
      className="relative h-[100svh] min-h-[560px] w-full overflow-hidden"
    >
      {/* atmosphere */}
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="hero-dotgrid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay"
        aria-hidden="true"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* headline — sits under the canvas so pills bounce off it visually */}
      <div
        ref={headlineRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-full flex-col items-center justify-center px-4 text-center sm:px-6"
      >
        <p
          className="rise-in font-tech text-[10px] uppercase tracking-[0.28em] text-[#FF6B8B] sm:text-[11px]"
          style={{ animationDelay: '0.1s' }}
        >
          Effect 03 — Physics hero
        </p>
        <div className="rise-in mt-4" style={{ animationDelay: '0.22s' }}>
          <h1 className="font-display text-[clamp(2.6rem,8.4vw,7.2rem)] leading-[0.96] text-[#F7F4F1] drop-shadow-[0_6px_30px_rgba(0,0,0,0.8)]">
            Grab the
            <br />
            <span className="bg-gradient-to-r from-[#FF6B8B] via-[#FBBF24] to-[#FF6B8B] bg-clip-text text-transparent">
              physics.
            </span>
          </h1>
        </div>
        <p
          className="rise-in mt-5 max-w-md text-sm leading-relaxed text-white/70 sm:text-[15px]"
          style={{ animationDelay: '0.34s' }}
        >
          {reduced
            ? 'Motion is reduced on this device, so the pills are arranged statically.'
            : 'Pills drop with real gravity, bounce off this headline and pile up below. Drag them, fling them, click empty space to spawn more.'}
        </p>
        {!reduced && (
          <p
            className="rise-in mt-4 flex items-center gap-2 font-tech text-[10px] uppercase tracking-[0.2em] text-white/50"
            style={{ animationDelay: '0.46s' }}
          >
            <Hand className="h-3.5 w-3.5 text-[#FBBF24]" />
            <span>drag a pill</span>
            <span className="text-white/25">·</span>
            <MousePointer2 className="h-3.5 w-3.5 text-[#FF6B8B]" />
            <span>click to spawn</span>
            <span className="caret" />
          </p>
        )}
      </div>

      {/* physics canvas above the copy */}
      <canvas ref={canvasRef} className="gravity-canvas z-10" aria-hidden="true" />

      {/* HUD controls */}
      <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 sm:bottom-6 sm:left-6 sm:translate-x-0">
        <button
          type="button"
          onClick={reset}
          aria-label="Reset the pile"
          title="Reset"
          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0d0b10]/80 px-3 py-2 font-tech text-[10px] uppercase tracking-[0.14em] text-white/80 backdrop-blur-xl transition-colors hover:border-[#FBBF24]/60 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#FBBF24]" />
          <span className="hidden sm:inline">Reset</span>
        </button>
        <button
          type="button"
          onClick={rain}
          aria-label="Rain the pills again"
          title="Rain"
          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0d0b10]/80 px-3 py-2 font-tech text-[10px] uppercase tracking-[0.14em] text-white/80 backdrop-blur-xl transition-colors hover:border-[#FF6B8B]/60 hover:text-white"
        >
          <CloudRainWind className="h-3.5 w-3.5 text-[#FF6B8B]" />
          <span className="hidden sm:inline">Rain</span>
        </button>
        <button
          type="button"
          onClick={() => {
            const i = GRAVITY_MODES.findIndex((m) => m.id === gravityMode);
            setGravityMode(GRAVITY_MODES[(i + 1) % GRAVITY_MODES.length].id);
          }}
          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0d0b10]/80 px-3 py-2 font-tech text-[10px] uppercase tracking-[0.14em] text-white/80 backdrop-blur-xl transition-colors hover:border-[#4FD1FF]/60 hover:text-white"
          aria-label={`Gravity: ${gravityLabel}. Activate for next mode.`}
        >
          <Move3d className="h-3.5 w-3.5 text-[#4FD1FF]" />
          <span>{gravityLabel}</span>
        </button>
      </div>

      <div className="absolute right-3 top-16 z-30 rounded-full border border-white/10 bg-[#0d0b10]/80 px-2.5 py-1.5 font-tech text-[9px] tabular-nums text-white/60 backdrop-blur-xl sm:bottom-6 sm:right-6 sm:top-auto sm:px-3 sm:py-2 sm:text-[10px]">
        {bodyCount} bodies
      </div>
    </section>
  );
};

/** Helper: current stage box, measured from the canvas element. */
function stageBox(): { w: number; h: number } {
  const canvas = document.querySelector('.gravity-canvas') as HTMLCanvasElement | null;
  if (canvas) {
    const r = canvas.getBoundingClientRect();
    return { w: r.width, h: r.height };
  }
  return { w: 800, h: 600 };
}
