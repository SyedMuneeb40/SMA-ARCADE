import { useCallback, useEffect, useRef, useState } from 'react';
import { arcadeSfx } from './soundFx';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface Laser {
  x: number;
  y: number;
  vx: number;
  vy: number;
  enemy?: boolean;
}

interface Drone {
  x: number;
  y: number;
  hp: number;
  vx: number;
  fireCd: number;
}

interface Props {
  muted: boolean;
}

export default function OrbitalSiege({ muted }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [hud, setHud] = useState({ wave: 1, shield: 100, score: 0 });
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const keysRef = useRef({ left: false, right: false, fire: false });

  useEffect(() => {
    arcadeSfx.muted = muted;
  }, [muted]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const simRef = useRef({
    px: 430,
    shield: 100,
    wave: 1,
    score: 0,
    fireCd: 0,
    lasers: [] as Laser[],
    drones: [] as Drone[],
    stars: Array.from({ length: 65 }, () => ({
      x: Math.random() * 860,
      y: Math.random() * 460,
      s: 1 + Math.random() * 2,
    })),
  });

  const spawnWave = (waveNum: number): Drone[] => {
    const list: Drone[] = [];
    const rows = Math.min(4, 2 + Math.floor(waveNum / 2));
    const cols = 8;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({
          x: 130 + c * 85,
          y: 65 + r * 48,
          hp: 1 + Math.floor(waveNum / 2),
          vx: (60 + waveNum * 12) * (r % 2 === 0 ? 1 : -1),
          fireCd: 1 + Math.random() * 3,
        });
      }
    }
    return list;
  };

  const startGame = useCallback(() => {
    simRef.current = {
      ...simRef.current,
      px: 430,
      shield: 100,
      wave: 1,
      score: 0,
      fireCd: 0,
      lasers: [],
      drones: spawnWave(1),
    };
    setHud({ wave: 1, shield: 100, score: 0 });
    setPhase('PLAYING');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key) && phaseRef.current === 'PLAYING') {
        e.preventDefault();
      }
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = true;
      if (e.key === ' ') keysRef.current.fire = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = false;
      if (e.key === ' ') keysRef.current.fire = false;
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

    const loop = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const s = simRef.current;

      for (const st of s.stars) {
        st.y = (st.y + 30 * st.s * dt) % 460;
      }

      if (phaseRef.current === 'PLAYING') {
        if (keysRef.current.left) s.px -= 380 * dt;
        if (keysRef.current.right) s.px += 380 * dt;
        s.px = Math.max(36, Math.min(824, s.px));

        s.fireCd -= dt;
        if (s.fireCd <= 0) {
          s.fireCd = keysRef.current.fire ? 0.14 : 0.24;
          s.lasers.push({ x: s.px - 10, y: 392, vx: 0, vy: -580 });
          s.lasers.push({ x: s.px + 10, y: 392, vx: 0, vy: -580 });
          arcadeSfx.playShoot();
        }

        for (const d of s.drones) {
          d.x += d.vx * dt;
          if (d.x < 40 || d.x > 820) {
            d.vx *= -1;
            d.y += 14;
          }
          d.fireCd -= dt;
          if (d.fireCd <= 0) {
            d.fireCd = Math.max(1.2, 3.2 - s.wave * 0.25) + Math.random() * 2;
            s.lasers.push({ x: d.x, y: d.y + 12, vx: 0, vy: 260, enemy: true });
          }
          if (d.y > 380) {
            s.shield = 0;
            setPhase('GAME_OVER');
          }
        }

        for (let i = s.lasers.length - 1; i >= 0; i--) {
          const l = s.lasers[i];
          l.x += l.vx * dt;
          l.y += l.vy * dt;
          let remove = l.y < -20 || l.y > 480;

          if (!l.enemy) {
            for (let j = s.drones.length - 1; j >= 0; j--) {
              const d = s.drones[j];
              if (Math.abs(l.x - d.x) < 20 && Math.abs(l.y - d.y) < 16) {
                d.hp -= 1;
                remove = true;
                if (d.hp <= 0) {
                  s.drones.splice(j, 1);
                  s.score += 100 * s.wave;
                  arcadeSfx.playExplosion();
                }
                break;
              }
            }
          } else {
            if (Math.abs(l.x - s.px) < 20 && Math.abs(l.y - 405) < 18) {
              s.shield = Math.max(0, s.shield - 20);
              remove = true;
              arcadeSfx.playCrash();
              if (s.shield <= 0) {
                setPhase('GAME_OVER');
              }
            }
          }
          if (remove) s.lasers.splice(i, 1);
        }

        if (s.drones.length === 0) {
          s.wave += 1;
          s.shield = Math.min(100, s.shield + 20);
          s.drones = spawnWave(s.wave);
          arcadeSfx.playVictory();
        }

        hudTick += dt;
        if (hudTick > 0.08) {
          hudTick = 0;
          setHud({ wave: s.wave, shield: s.shield, score: s.score });
        }
      }

      // Render
      ctx.fillStyle = '#070A10';
      ctx.fillRect(0, 0, 860, 460);

      ctx.fillStyle = '#64748B';
      for (const st of s.stars) {
        ctx.fillRect(st.x, st.y, st.s, st.s);
      }

      for (const d of s.drones) {
        ctx.fillStyle = d.hp > 1 ? '#FFB020' : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - 12);
        ctx.lineTo(d.x + 18, d.y);
        ctx.lineTo(d.x, d.y + 12);
        ctx.lineTo(d.x - 18, d.y);
        ctx.closePath();
        ctx.fill();
      }

      for (const l of s.lasers) {
        ctx.fillStyle = l.enemy ? '#EF4444' : '#B8FF2C';
        ctx.fillRect(l.x - 2, l.y - 8, 4, 16);
      }

      // Starfighter
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(s.px, 384);
      ctx.lineTo(s.px + 22, 420);
      ctx.lineTo(s.px, 412);
      ctx.lineTo(s.px - 22, 420);
      ctx.closePath();
      ctx.fill();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full bg-[#0B0E14] rounded-xl overflow-hidden border border-white/10 select-none">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#131823] border-b border-white/10 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4">
          <span>
            WAVE <strong className="text-[#F1F5F9]">{hud.wave}</strong>
          </span>
          <span>
            SHIELD{' '}
            <strong className={hud.shield <= 25 ? 'text-[#EF4444]' : 'text-[#B8FF2C]'}>
              {hud.shield}%
            </strong>
          </span>
        </div>
        <span>
          SCORE <strong className="text-[#B8FF2C]">{hud.score}</strong>
        </span>
      </div>

      <div className="relative aspect-[16/9] w-full bg-[#0B0E14]">
        <canvas
          ref={canvasRef}
          width={860}
          height={460}
          onMouseMove={(e) => {
            if (phaseRef.current !== 'PLAYING') return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * 860;
            simRef.current.px = Math.max(36, Math.min(824, relX));
          }}
          className="w-full h-full block"
        />

        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#0B0E14]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono uppercase tracking-widest text-[#38BDF8] mb-2">
              Retro Space Arcade
            </p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-3">Orbital Siege</h3>
            <p className="text-sm text-[#94A3B8] max-w-md mb-6">
              Pilot your dual-cannon starfighter with your mouse or arrow keys and shatter geometric
              defense waves.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-3 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Launch Starfighter
            </button>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#0B0E14]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono text-[#EF4444] mb-1">SHIELDS DEPLETED</p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-2">Game Over</h3>
            <p className="text-sm text-[#94A3B8] mb-5">
              Wave Reached: {hud.wave} · Final Score: {hud.score}
            </p>
            <button
              onClick={startGame}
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
            Left (A)
          </button>
          <button
            onMouseDown={() => (keysRef.current.right = true)}
            onMouseUp={() => (keysRef.current.right = false)}
            onTouchStart={() => (keysRef.current.right = true)}
            onTouchEnd={() => (keysRef.current.right = false)}
            className="px-5 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 cursor-pointer"
          >
            Right (D)
          </button>
        </div>
        <button
          onMouseDown={() => (keysRef.current.fire = true)}
          onMouseUp={() => (keysRef.current.fire = false)}
          onTouchStart={() => (keysRef.current.fire = true)}
          onTouchEnd={() => (keysRef.current.fire = false)}
          className="px-5 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold cursor-pointer"
        >
          Overdrive Fire (Space)
        </button>
      </div>
    </div>
  );
}
