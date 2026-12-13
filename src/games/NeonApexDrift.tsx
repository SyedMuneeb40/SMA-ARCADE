import { useCallback, useEffect, useRef, useState } from 'react';
import { arcadeSfx } from './soundFx';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface TrafficCar {
  x: number;
  y: number;
  speed: number;
  color: string;
}

interface SkidMark {
  x: number;
  y: number;
  alpha: number;
}

interface Props {
  muted: boolean;
}

export default function NeonApexDrift({ muted }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [hud, setHud] = useState({ score: 0, speed: 0, combo: 1, nitro: 100 });
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const keysRef = useRef({ left: false, right: false, accel: false, drift: false });

  useEffect(() => {
    arcadeSfx.muted = muted;
  }, [muted]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const simRef = useRef({
    carX: 430,
    vx: 0,
    speed: 280,
    tilt: 0,
    nitro: 100,
    score: 0,
    combo: 1,
    roadOffset: 0,
    traffic: [] as TrafficCar[],
    skids: [] as SkidMark[],
    spawnTimer: 0,
  });

  const startRace = useCallback(() => {
    simRef.current = {
      carX: 430,
      vx: 0,
      speed: 300,
      tilt: 0,
      nitro: 100,
      score: 0,
      combo: 1,
      roadOffset: 0,
      traffic: [],
      skids: [],
      spawnTimer: 0.6,
    };
    setHud({ score: 0, speed: 120, combo: 1, nitro: 100 });
    setPhase('PLAYING');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key) && phaseRef.current === 'PLAYING') {
        e.preventDefault();
      }
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = true;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.accel = true;
      if (e.key === ' ') keysRef.current.drift = true;
      if (e.key === 'p' || e.key === 'P') {
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
        else if (phaseRef.current === 'PAUSED') setPhase('PLAYING');
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = false;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.accel = false;
      if (e.key === ' ') keysRef.current.drift = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let hudTick = 0;
    const lanes = [270, 375, 485, 590];
    const carColors = ['#EF4444', '#3B82F6', '#F59E0B', '#94A3B8'];

    const loop = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const s = simRef.current;

      if (phaseRef.current === 'PLAYING') {
        const boosting = keysRef.current.drift && s.nitro > 0;
        if (boosting) {
          s.speed = Math.min(620, s.speed + 240 * dt);
          s.nitro = Math.max(0, s.nitro - 25 * dt);
        } else {
          const targetSpd = keysRef.current.accel ? 460 : 320;
          s.speed += (targetSpd - s.speed) * 2.5 * dt;
          s.nitro = Math.min(100, s.nitro + 8 * dt);
        }

        const steerForce = boosting ? 410 : 330;
        let steer = 0;
        if (keysRef.current.left) steer -= 1;
        if (keysRef.current.right) steer += 1;

        s.vx += (steer * steerForce - s.vx) * 8 * dt;
        s.carX = Math.max(225, Math.min(635, s.carX + s.vx * dt));
        s.tilt = s.vx * 0.0008;

        if (Math.abs(s.vx) > 120) {
          s.combo = Math.min(5, +(s.combo + dt * 0.8).toFixed(1));
          s.skids.push({ x: s.carX - 12, y: 372, alpha: 0.7 });
          s.skids.push({ x: s.carX + 12, y: 372, alpha: 0.7 });
        } else {
          s.combo = Math.max(1, +(s.combo - dt * 0.6).toFixed(1));
        }

        s.roadOffset = (s.roadOffset + s.speed * dt) % 60;
        s.score += Math.round((s.speed * 0.08 * s.combo) * dt * 10);

        for (let i = s.skids.length - 1; i >= 0; i--) {
          s.skids[i].y += s.speed * dt;
          s.skids[i].alpha -= dt * 0.9;
          if (s.skids[i].alpha <= 0 || s.skids[i].y > 480) s.skids.splice(i, 1);
        }

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          s.spawnTimer = Math.max(0.45, 1.15 - s.score * 0.00008);
          const lane = lanes[Math.floor(Math.random() * lanes.length)];
          s.traffic.push({
            x: lane + (Math.random() - 0.5) * 16,
            y: -60,
            speed: 140 + Math.random() * 110,
            color: carColors[Math.floor(Math.random() * carColors.length)],
          });
        }

        for (let i = s.traffic.length - 1; i >= 0; i--) {
          const t = s.traffic[i];
          t.y += (s.speed - t.speed) * dt;
          if (Math.abs(t.x - s.carX) < 30 && Math.abs(t.y - 360) < 48) {
            arcadeSfx.playCrash();
            setPhase('GAME_OVER');
          }
          if (t.y > 520) {
            s.traffic.splice(i, 1);
          }
        }

        hudTick += dt;
        if (hudTick > 0.08) {
          hudTick = 0;
          setHud({
            score: s.score,
            speed: Math.round(s.speed * 0.48),
            combo: Math.floor(s.combo),
            nitro: Math.round(s.nitro),
          });
        }
      }

      // Render Track
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(0, 0, w, h);

      // Asphalt highway
      ctx.fillStyle = '#19202D';
      ctx.fillRect(200, 0, 460, h);
      // Curbs
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(194, 0, 6, h);
      ctx.fillRect(660, 0, 6, h);

      // Lane markers
      ctx.fillStyle = 'rgba(241, 245, 249, 0.35)';
      for (let y = -60 + s.roadOffset; y < h; y += 60) {
        ctx.fillRect(320, y, 4, 30);
        ctx.fillRect(428, y, 4, 30);
        ctx.fillRect(536, y, 4, 30);
      }

      // Skid marks
      for (const sk of s.skids) {
        ctx.fillStyle = `rgba(184, 255, 44, ${Math.max(0, sk.alpha * 0.45)})`;
        ctx.fillRect(sk.x, sk.y, 4, 10);
      }

      // Traffic cars
      for (const t of s.traffic) {
        ctx.fillStyle = t.color;
        ctx.fillRect(t.x - 16, t.y - 28, 32, 56);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(t.x - 12, t.y - 16, 24, 18);
      }

      // Player Sports Car
      ctx.save();
      ctx.translate(s.carX, 360);
      ctx.rotate(s.tilt);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-17, -30, 34, 60);
      ctx.strokeStyle = '#B8FF2C';
      ctx.lineWidth = 2;
      ctx.strokeRect(-17, -30, 34, 60);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-12, -16, 24, 14);
      ctx.fillStyle = '#B8FF2C';
      ctx.fillRect(-14, -30, 8, 4);
      ctx.fillRect(6, -30, 8, 4);
      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full bg-[#0B0E14] rounded-xl overflow-hidden border border-white/10 select-none">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-[#131823] border-b border-white/10 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4">
          <span>
            SPEED <strong className="text-[#F1F5F9]">{hud.speed} km/h</strong>
          </span>
          <span>
            NITRO <strong className="text-[#B8FF2C]">{hud.nitro}%</strong>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            DRIFT <strong className="text-[#FFB020]">{hud.combo}x</strong>
          </span>
          <span>
            SCORE <strong className="text-[#B8FF2C]">{hud.score}</strong>
          </span>
        </div>
      </div>

      <div className="relative aspect-[16/9] w-full bg-[#0B0E14]">
        <canvas ref={canvasRef} width={860} height={460} className="w-full h-full block" />

        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#0B0E14]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono uppercase tracking-widest text-[#B8FF2C] mb-2">
              Midnight Street Racing
            </p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-3">Neon Apex Drift</h3>
            <p className="text-sm text-[#94A3B8] max-w-md mb-6">
              Carve through midnight highway traffic, chain drift multipliers, and fire Nitro
              boosts for maximum points.
            </p>
            <button
              onClick={startRace}
              className="px-6 py-3 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Start Race
            </button>
          </div>
        )}

        {phase === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0B0E14]/80 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="text-2xl font-bold text-[#F1F5F9] mb-4">Race Paused</h3>
            <button
              onClick={() => setPhase('PLAYING')}
              className="px-5 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Resume
            </button>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#0B0E14]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono text-[#EF4444] mb-1">COLLISION</p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-2">Run Ended</h3>
            <p className="text-sm text-[#94A3B8] mb-5">Final Score: {hud.score}</p>
            <button
              onClick={startRace}
              className="px-6 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#131823] border-t border-white/10">
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (keysRef.current.left = true)}
            onMouseUp={() => (keysRef.current.left = false)}
            onTouchStart={() => (keysRef.current.left = true)}
            onTouchEnd={() => (keysRef.current.left = false)}
            className="px-5 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 cursor-pointer"
          >
            Steer Left (A)
          </button>
          <button
            onMouseDown={() => (keysRef.current.right = true)}
            onMouseUp={() => (keysRef.current.right = false)}
            onTouchStart={() => (keysRef.current.right = true)}
            onTouchEnd={() => (keysRef.current.right = false)}
            className="px-5 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 cursor-pointer"
          >
            Steer Right (D)
          </button>
        </div>
        <button
          onMouseDown={() => (keysRef.current.drift = true)}
          onMouseUp={() => (keysRef.current.drift = false)}
          onTouchStart={() => (keysRef.current.drift = true)}
          onTouchEnd={() => (keysRef.current.drift = false)}
          className="px-5 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold cursor-pointer"
        >
          Nitro Boost (Space)
        </button>
      </div>
    </div>
  );
}
