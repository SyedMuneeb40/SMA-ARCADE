import { useCallback, useEffect, useRef, useState } from 'react';
import { arcadeSfx } from './soundFx';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

interface Upgrades {
  engine: number;
  fuel: number;
  boost: number;
  armor: number;
}

interface Zombie {
  x: number;
  alive: boolean;
  kind: 'walker' | 'brute' | 'crate';
  bobOffset: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface Props {
  muted: boolean;
}

const TARGET_DISTANCE = 1400; // meters to evacuation zone

export default function DeadRoadOverdrive({ muted }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [cash, setCash] = useState(120);
  const [runNumber, setRunNumber] = useState(1);
  const [bestDist, setBestDist] = useState(0);
  const [lastEarned, setLastEarned] = useState(0);
  const [lastDist, setLastDist] = useState(0);
  const [hud, setHud] = useState({ fuel: 100, maxFuel: 100, boost: 100, dist: 0, speed: 0, kills: 0 });
  const [upgrades, setUpgrades] = useState<Upgrades>({
    engine: 1,
    fuel: 1,
    boost: 1,
    armor: 1,
  });

  const keysRef = useRef({ gas: false, brake: false, boost: false });
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const upgradesRef = useRef<Upgrades>(upgrades);
  const cashRef = useRef(cash);

  useEffect(() => {
    arcadeSfx.muted = muted;
  }, [muted]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    upgradesRef.current = upgrades;
  }, [upgrades]);

  useEffect(() => {
    cashRef.current = cash;
  }, [cash]);

  const terrainY = (worldX: number) => {
    return (
      320 +
      Math.sin(worldX * 0.0045) * 32 +
      Math.sin(worldX * 0.013) * 14 +
      Math.cos(worldX * 0.002) * 20
    );
  };

  const simRef = useRef({
    x: 0,
    vx: 0,
    y: 300,
    vy: 0,
    angle: 0,
    fuel: 100,
    maxFuel: 100,
    boost: 100,
    maxBoost: 100,
    kills: 0,
    earned: 0,
    zombies: [] as Zombie[],
    particles: [] as Particle[],
    onGround: true,
    idleTimer: 0,
  });

  const initRun = useCallback(() => {
    const up = upgradesRef.current;
    const maxFuel = 80 + up.fuel * 35;
    const maxBoost = 60 + up.boost * 35;
    const zombies: Zombie[] = [];
    for (let zx = 380; zx < TARGET_DISTANCE * 10 - 150; zx += 140 + Math.random() * 190) {
      const r = Math.random();
      zombies.push({
        x: zx,
        alive: true,
        kind: r < 0.22 ? 'crate' : r < 0.4 ? 'brute' : 'walker',
        bobOffset: Math.random() * Math.PI * 2,
      });
    }

    simRef.current = {
      x: 0,
      vx: 0,
      y: terrainY(0) - 24,
      vy: 0,
      angle: 0,
      fuel: maxFuel,
      maxFuel,
      boost: maxBoost,
      maxBoost,
      kills: 0,
      earned: 0,
      zombies,
      particles: [],
      onGround: true,
      idleTimer: 0,
    };
    setHud({ fuel: maxFuel, maxFuel, boost: maxBoost, dist: 0, speed: 0, kills: 0 });
    setPhase('PLAYING');
  }, []);

  const resetCampaign = () => {
    setCash(120);
    setRunNumber(1);
    setBestDist(0);
    const fresh = { engine: 1, fuel: 1, boost: 1, armor: 1 };
    setUpgrades(fresh);
    upgradesRef.current = fresh;
    initRun();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        if (phaseRef.current === 'PLAYING') e.preventDefault();
      }
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.gas = true;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.brake = true;
      if (e.key === ' ' || e.key === 'Shift') keysRef.current.boost = true;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
        else if (phaseRef.current === 'PAUSED') setPhase('PLAYING');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.gas = false;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.brake = false;
      if (e.key === ' ' || e.key === 'Shift') keysRef.current.boost = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const s = simRef.current;
      const up = upgradesRef.current;

      if (phaseRef.current === 'PLAYING') {
        const accelPower = 11 + up.engine * 3.4;
        const maxSpeed = 16 + up.engine * 3.2;
        const boostPower = 18 + up.boost * 4;
        const armorFactor = Math.max(0.2, 0.85 - up.armor * 0.14);

        const slope = (terrainY(s.x + 12) - terrainY(s.x - 12)) / 24;
        const targetAngle = Math.atan(slope);

        if (keysRef.current.gas && s.fuel > 0) {
          if (s.onGround) {
            s.vx += accelPower * dt;
          }
          s.fuel = Math.max(0, s.fuel - dt * 7.5);
        }

        if (keysRef.current.brake && s.onGround) {
          s.vx -= 14 * dt;
        }

        let boosting = false;
        if (keysRef.current.boost && s.boost > 0) {
          boosting = true;
          s.vx += boostPower * dt;
          s.boost = Math.max(0, s.boost - dt * 26);
          if (Math.random() < 0.45) {
            s.particles.push({
              x: s.x - 32,
              y: s.y - 6,
              vx: -6 - Math.random() * 5,
              vy: (Math.random() - 0.5) * 2,
              life: 0.35,
              color: '#B8FF2C',
              size: 4 + Math.random() * 4,
            });
          }
          if (Math.random() < 0.12) arcadeSfx.playBoost();
        }

        // Gravity & slope
        s.vx -= slope * 9.5 * dt;
        const currentCap = boosting ? maxSpeed * 1.45 : maxSpeed;
        s.vx = Math.max(-4, Math.min(currentCap, s.vx));
        s.vx *= s.onGround ? 0.992 : 0.997;

        s.x += s.vx * 60 * dt;
        if (s.x < 0) {
          s.x = 0;
          s.vx = 0;
        }

        const groundY = terrainY(s.x);
        s.vy += 26 * dt;
        s.y += s.vy * 60 * dt * 0.25;
        if (s.y >= groundY - 22) {
          s.y = groundY - 22;
          s.vy = 0;
          s.onGround = true;
          s.angle += (targetAngle - s.angle) * 0.25;
        } else {
          s.onGround = false;
          s.angle *= 0.98;
        }

        // Zombie & crate collisions
        for (const z of s.zombies) {
          if (!z.alive) continue;
          const distToCar = Math.abs(z.x - s.x);
          if (distToCar < 36 && Math.abs(s.y - (terrainY(z.x) - 22)) < 48) {
            z.alive = false;
            s.kills += 1;
            const bonus = z.kind === 'crate' ? 35 : z.kind === 'brute' ? 25 : 14;
            s.earned += bonus;
            if (z.kind === 'crate') {
              s.fuel = Math.min(s.maxFuel, s.fuel + 15);
              arcadeSfx.playPickup();
            } else {
              arcadeSfx.playCrash();
            }
            const slow = z.kind === 'brute' ? 0.35 * armorFactor : 0.18 * armorFactor;
            s.vx *= 1 - slow;
            for (let i = 0; i < 8; i++) {
              s.particles.push({
                x: z.x,
                y: terrainY(z.x) - 20,
                vx: (Math.random() - 0.3) * 8,
                vy: -Math.random() * 6,
                life: 0.45,
                color: z.kind === 'crate' ? '#FFB020' : '#EF4444',
                size: 3 + Math.random() * 3,
              });
            }
          }
        }

        // Particles update
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.25;
          p.life -= dt;
          if (p.life <= 0) s.particles.splice(i, 1);
        }

        const meters = Math.floor(s.x / 10);

        // Victory check
        if (meters >= TARGET_DISTANCE) {
          const finishBonus = 250;
          const totalEarned = s.earned + Math.floor(meters * 0.2) + finishBonus;
          setLastEarned(totalEarned);
          setLastDist(TARGET_DISTANCE);
          setBestDist(TARGET_DISTANCE);
          setCash((c) => c + totalEarned);
          arcadeSfx.playVictory();
          setPhase('GAME_OVER');
        }

        // Out of fuel & stopped check
        if (s.fuel <= 0 && s.boost <= 0 && Math.abs(s.vx) < 0.35) {
          s.idleTimer += dt;
          if (s.idleTimer > 1.0) {
            const distBonus = Math.floor(meters * 0.15);
            const totalEarned = s.earned + distBonus;
            setLastEarned(totalEarned);
            setLastDist(meters);
            setBestDist((b) => Math.max(b, meters));
            setCash((c) => c + totalEarned);
            setPhase('ROUND_SUMMARY');
          }
        } else {
          s.idleTimer = 0;
        }

        hudTick += dt;
        if (hudTick > 0.08) {
          hudTick = 0;
          setHud({
            fuel: Math.round(s.fuel),
            maxFuel: s.maxFuel,
            boost: Math.round((s.boost / s.maxBoost) * 100),
            dist: meters,
            speed: Math.round(Math.max(0, s.vx * 8)),
            kills: s.kills,
          });
        }
      }

      // --- Render ---
      const w = canvas.width;
      const h = canvas.height;
      const camX = s.x - 220;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#0B0E14');
      skyGrad.addColorStop(0.65, '#191D2A');
      skyGrad.addColorStop(1, '#2D211B');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Distant moon & wasteland mesas
      ctx.fillStyle = '#F5E6CA';
      ctx.beginPath();
      ctx.arc(680, 78, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#151923';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let sx = 0; sx <= w; sx += 40) {
        const ridge = 215 + Math.sin((sx + camX * 0.15) * 0.008) * 30;
        ctx.lineTo(sx, ridge);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Evacuation banner marker
      const evacScreenX = TARGET_DISTANCE * 10 - camX;
      if (evacScreenX > -60 && evacScreenX < w + 60) {
        const ey = terrainY(TARGET_DISTANCE * 10);
        ctx.fillStyle = '#B8FF2C';
        ctx.fillRect(evacScreenX, ey - 110, 6, 110);
        ctx.fillStyle = '#B8FF2C';
        ctx.fillRect(evacScreenX + 6, ey - 110, 74, 28);
        ctx.fillStyle = '#0B0E14';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('EVAC ZONE', evacScreenX + 12, ey - 92);
      }

      // Road & Ground
      ctx.fillStyle = '#251E1B';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let sx = 0; sx <= w; sx += 12) {
        ctx.lineTo(sx, terrainY(sx + camX));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FFB020';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let sx = 0; sx <= w; sx += 12) {
        const gy = terrainY(sx + camX);
        if (sx === 0) ctx.moveTo(sx, gy);
        else ctx.lineTo(sx, gy);
      }
      ctx.stroke();

      // Zombies & Crates
      for (const z of s.zombies) {
        if (!z.alive) continue;
        const zx = z.x - camX;
        if (zx < -40 || zx > w + 40) continue;
        const zy = terrainY(z.x);
        if (z.kind === 'crate') {
          ctx.fillStyle = '#B45309';
          ctx.fillRect(zx - 13, zy - 26, 26, 26);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.strokeRect(zx - 13, zy - 26, 26, 26);
        } else {
          const hScale = z.kind === 'brute' ? 1.35 : 1;
          const bob = Math.sin(now * 0.008 + z.bobOffset) * 2;
          ctx.fillStyle = z.kind === 'brute' ? '#15803D' : '#22C55E';
          ctx.fillRect(zx - 8 * hScale, zy - 30 * hScale + bob, 16 * hScale, 24 * hScale);
          ctx.fillStyle = '#86EFAC';
          ctx.beginPath();
          ctx.arc(zx, zy - 34 * hScale + bob, 7 * hScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particles
      for (const p of s.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillRect(p.x - camX, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Armored Truck
      const carScreenX = s.x - camX;
      ctx.save();
      ctx.translate(carScreenX, s.y);
      ctx.rotate(s.angle);

      // Headlight beam
      const beam = ctx.createLinearGradient(28, 0, 180, 0);
      beam.addColorStop(0, 'rgba(184, 255, 44, 0.28)');
      beam.addColorStop(1, 'rgba(184, 255, 44, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(28, -8);
      ctx.lineTo(180, -34);
      ctx.lineTo(180, 20);
      ctx.closePath();
      ctx.fill();

      // Chassis
      ctx.fillStyle = '#334155';
      ctx.fillRect(-34, -18, 68, 22);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-16, -32, 34, 16);
      // Armored bumper spikes
      ctx.fillStyle = '#B8FF2C';
      ctx.beginPath();
      ctx.moveTo(34, -16);
      ctx.lineTo(46, -6);
      ctx.lineTo(34, 4);
      ctx.closePath();
      ctx.fill();

      // Windshield
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(4, -29, 11, 10);

      // Wheels
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-20, 8, 11, 0, Math.PI * 2);
      ctx.arc(20, 8, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B8FF2C';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-20, 8, 6, 0, Math.PI * 2);
      ctx.arc(20, 8, 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const buyUpgrade = (key: keyof Upgrades) => {
    const level = upgrades[key];
    if (level >= 5) return;
    const cost = level * 90;
    if (cash < cost) return;
    arcadeSfx.playPickup();
    setCash((c) => c - cost);
    setUpgrades((prev) => ({ ...prev, [key]: prev[key] + 1 }));
  };

  return (
    <div className="relative w-full bg-[#0B0E14] rounded-xl overflow-hidden border border-white/10 select-none">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-[#131823] border-b border-white/10 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4">
          <span>
            RUN <strong className="text-[#F1F5F9]">#{runNumber}</strong>
          </span>
          <span>
            FUEL{' '}
            <strong className={hud.fuel < 25 ? 'text-[#EF4444]' : 'text-[#FFB020]'}>
              {hud.fuel}/{hud.maxFuel}
            </strong>
          </span>
          <span>
            BOOST <strong className="text-[#B8FF2C]">{hud.boost}%</strong>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            DIST{' '}
            <strong className="text-[#F1F5F9]">
              {hud.dist}m / {TARGET_DISTANCE}m
            </strong>
          </span>
          <span>
            SPEED <strong className="text-[#F1F5F9]">{hud.speed} km/h</strong>
          </span>
          <span>
            CASH <strong className="text-[#B8FF2C]">${cash}</strong>
          </span>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative aspect-[16/9] w-full bg-[#0B0E14]">
        <canvas ref={canvasRef} width={860} height={460} className="w-full h-full block" />

        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#0B0E14]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono uppercase tracking-widest text-[#B8FF2C] mb-2">
              Survival Highway Drive
            </p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-3">Dead Road Overdrive</h3>
            <p className="text-sm text-[#94A3B8] max-w-md mb-6">
              Smash through wasteland barricades, earn scrap cash, upgrade your armored rig, and
              reach the 1,400m Evacuation Zone.
            </p>
            <button
              onClick={initRun}
              className="px-6 py-3 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm hover:brightness-95 transition cursor-pointer whitespace-nowrap"
            >
              Start Run
            </button>
          </div>
        )}

        {phase === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0B0E14]/80 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="text-2xl font-bold text-[#F1F5F9] mb-4">Game Paused</h3>
            <div className="flex gap-3">
              <button
                onClick={() => setPhase('PLAYING')}
                className="px-5 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
              >
                Resume
              </button>
              <button
                onClick={() => {
                  setRunNumber((r) => r + 1);
                  initRun();
                }}
                className="px-5 py-2.5 rounded-lg bg-[#1B2232] text-[#F1F5F9] font-medium text-sm border border-white/10 cursor-pointer"
              >
                Restart Run
              </button>
            </div>
          </div>
        )}

        {phase === 'ROUND_SUMMARY' && (
          <div className="absolute inset-0 bg-[#0B0E14]/92 backdrop-blur-sm flex flex-col items-center justify-center p-5 overflow-y-auto">
            <div className="w-full max-w-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-mono text-[#FFB020]">OUT OF FUEL · GARAGE PIT STOP</p>
                  <h3 className="text-xl font-bold text-[#F1F5F9]">
                    Reached {lastDist}m · Earned +${lastEarned}
                  </h3>
                </div>
                <div className="text-right font-mono">
                  <div className="text-xs text-[#94A3B8]">BALANCE</div>
                  <div className="text-lg font-bold text-[#B8FF2C]">${cash}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                {(
                  [
                    { key: 'engine', label: 'Engine' },
                    { key: 'fuel', label: 'Fuel Tank' },
                    { key: 'boost', label: 'Turbo Boost' },
                    { key: 'armor', label: 'Ram Armor' },
                  ] as const
                ).map((item) => {
                  const lvl = upgrades[item.key];
                  const cost = lvl * 90;
                  const maxed = lvl >= 5;
                  return (
                    <button
                      key={item.key}
                      onClick={() => buyUpgrade(item.key)}
                      disabled={maxed || cash < cost}
                      className="p-3 rounded-lg bg-[#131823] border border-white/10 text-left hover:border-[#B8FF2C]/50 disabled:opacity-50 transition cursor-pointer"
                    >
                      <div className="text-xs text-[#94A3B8]">{item.label}</div>
                      <div className="text-sm font-bold text-[#F1F5F9] my-1">
                        Lv {lvl}/5
                      </div>
                      <div className="text-xs font-mono text-[#B8FF2C]">
                        {maxed ? 'MAXED' : `Upgrade $${cost}`}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <button
                  onClick={() => {
                    setRunNumber((r) => r + 1);
                    initRun();
                  }}
                  className="px-6 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
                >
                  Launch Run #{runNumber + 1}
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#0B0E14]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono text-[#B8FF2C] mb-1">MISSION COMPLETE</p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-2">Evacuation Zone Reached</h3>
            <p className="text-sm text-[#94A3B8] mb-5">
              Cleared {TARGET_DISTANCE}m in {runNumber} runs · Best Distance {bestDist}m
            </p>
            <button
              onClick={resetCampaign}
              className="px-6 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch & Quick Action Controls Bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#131823] border-t border-white/10">
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (keysRef.current.brake = true)}
            onMouseUp={() => (keysRef.current.brake = false)}
            onMouseLeave={() => (keysRef.current.brake = false)}
            onTouchStart={() => (keysRef.current.brake = true)}
            onTouchEnd={() => (keysRef.current.brake = false)}
            className="px-4 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 active:bg-white/10 cursor-pointer"
          >
            Brake (A)
          </button>
          <button
            onMouseDown={() => (keysRef.current.gas = true)}
            onMouseUp={() => (keysRef.current.gas = false)}
            onMouseLeave={() => (keysRef.current.gas = false)}
            onTouchStart={() => (keysRef.current.gas = true)}
            onTouchEnd={() => (keysRef.current.gas = false)}
            className="px-5 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 active:bg-white/10 cursor-pointer"
          >
            Gas (D)
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (keysRef.current.boost = true)}
            onMouseUp={() => (keysRef.current.boost = false)}
            onMouseLeave={() => (keysRef.current.boost = false)}
            onTouchStart={() => (keysRef.current.boost = true)}
            onTouchEnd={() => (keysRef.current.boost = false)}
            className="px-5 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold active:brightness-90 cursor-pointer"
          >
            Turbo Boost (Space)
          </button>
        </div>
      </div>
    </div>
  );
}
