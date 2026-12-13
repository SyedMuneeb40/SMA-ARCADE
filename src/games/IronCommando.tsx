import { useCallback, useEffect, useRef, useState } from 'react';
import { arcadeSfx } from './soundFx';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  isGrenade?: boolean;
}

interface Enemy {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  kind: 'trooper' | 'mech';
  fireTimer: number;
  alive: boolean;
}

interface Hostage {
  x: number;
  y: number;
  rescued: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface Props {
  muted: boolean;
}

const STAGE_LENGTH = 3600;

export default function IronCommando({ muted }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [victory, setVictory] = useState(false);
  const [hud, setHud] = useState({ hp: 100, score: 0, grenades: 5, rescued: 0, progress: 0 });

  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const keysRef = useRef({ left: false, right: false, jump: false, shoot: false, grenade: false });

  useEffect(() => {
    arcadeSfx.muted = muted;
  }, [muted]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const stateRef = useRef({
    px: 120,
    py: 330,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    onGround: true,
    hp: 100,
    score: 0,
    grenades: 5,
    rescued: 0,
    shootCd: 0,
    grenadeCd: 0,
    invuln: 0,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    hostages: [] as Hostage[],
    sparks: [] as Spark[],
  });

  const startMission = useCallback(() => {
    const enemies: Enemy[] = [];
    for (let ex = 480; ex < STAGE_LENGTH - 320; ex += 220 + Math.random() * 140) {
      enemies.push({
        x: ex,
        y: 330,
        hp: 3,
        maxHp: 3,
        kind: 'trooper',
        fireTimer: 0.9 + Math.random(),
        alive: true,
      });
    }
    // Final Armored Mech Boss
    enemies.push({
      x: STAGE_LENGTH - 180,
      y: 280,
      hp: 36,
      maxHp: 36,
      kind: 'mech',
      fireTimer: 1.0,
      alive: true,
    });

    const hostages: Hostage[] = [
      { x: 920, y: 335, rescued: false },
      { x: 1860, y: 335, rescued: false },
      { x: 2740, y: 335, rescued: false },
    ];

    stateRef.current = {
      px: 120,
      py: 330,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      hp: 100,
      score: 0,
      grenades: 6,
      rescued: 0,
      shootCd: 0,
      grenadeCd: 0,
      invuln: 0,
      bullets: [],
      enemies,
      hostages,
      sparks: [],
    };
    setVictory(false);
    setHud({ hp: 100, score: 0, grenades: 6, rescued: 0, progress: 0 });
    setPhase('PLAYING');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key) && phaseRef.current === 'PLAYING') {
        e.preventDefault();
      }
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = true;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.jump = true;
      if (e.key === ' ' || e.key === 'j' || e.key === 'J' || e.key === 'z' || e.key === 'Z') {
        keysRef.current.shoot = true;
      }
      if (e.key === 'k' || e.key === 'K' || e.key === 'x' || e.key === 'X') {
        keysRef.current.grenade = true;
      }
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (phaseRef.current === 'PLAYING') setPhase('PAUSED');
        else if (phaseRef.current === 'PAUSED') setPhase('PLAYING');
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = false;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.jump = false;
      if (e.key === ' ' || e.key === 'j' || e.key === 'J' || e.key === 'z' || e.key === 'Z') {
        keysRef.current.shoot = false;
      }
      if (e.key === 'k' || e.key === 'K' || e.key === 'x' || e.key === 'X') {
        keysRef.current.grenade = false;
      }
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
    let hudTimer = 0;

    const explode = (x: number, y: number, color: string, count = 12) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 6;
        s.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2,
          life: 0.4,
          color,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      const s = stateRef.current;

      if (phaseRef.current === 'PLAYING') {
        // Movement
        const moveSpeed = 270;
        if (keysRef.current.left) {
          s.vx = -moveSpeed;
          s.facing = -1;
        } else if (keysRef.current.right) {
          s.vx = moveSpeed;
          s.facing = 1;
        } else {
          s.vx = 0;
        }

        if (keysRef.current.jump && s.onGround) {
          s.vy = -510;
          s.onGround = false;
          arcadeSfx.playJump();
        }

        s.vy += 1280 * dt;
        s.px = Math.max(40, Math.min(STAGE_LENGTH - 50, s.px + s.vx * dt));
        s.py += s.vy * dt;

        // Platforms + floor at y=360
        const floorY = 360;
        if (s.py >= floorY - 30) {
          s.py = floorY - 30;
          s.vy = 0;
          s.onGround = true;
        }

        // Cooldowns
        s.shootCd = Math.max(0, s.shootCd - dt);
        s.grenadeCd = Math.max(0, s.grenadeCd - dt);
        s.invuln = Math.max(0, s.invuln - dt);

        if (keysRef.current.shoot && s.shootCd <= 0) {
          s.shootCd = 0.14;
          s.bullets.push({
            x: s.px + s.facing * 24,
            y: s.py - 4,
            vx: s.facing * 640,
            vy: (Math.random() - 0.5) * 18,
            fromPlayer: true,
          });
          arcadeSfx.playShoot();
        }

        if (keysRef.current.grenade && s.grenadeCd <= 0 && s.grenades > 0) {
          s.grenadeCd = 0.45;
          s.grenades -= 1;
          s.bullets.push({
            x: s.px + s.facing * 16,
            y: s.py - 12,
            vx: s.facing * 360,
            vy: -340,
            fromPlayer: true,
            isGrenade: true,
          });
          arcadeSfx.playJump();
        }

        // Hostage rescue
        for (const h of s.hostages) {
          if (!h.rescued && Math.abs(s.px - h.x) < 38) {
            h.rescued = true;
            s.rescued += 1;
            s.grenades += 2;
            s.hp = Math.min(100, s.hp + 20);
            s.score += 500;
            arcadeSfx.playPickup();
            explode(h.x, h.y, '#B8FF2C', 10);
          }
        }

        // Enemy AI
        for (const e of s.enemies) {
          if (!e.alive) continue;
          const dist = e.x - s.px;
          if (Math.abs(dist) < 520) {
            if (e.kind === 'trooper' && Math.abs(dist) > 160) {
              e.x += (dist > 0 ? -1 : 1) * 65 * dt;
            }
            e.fireTimer -= dt;
            if (e.fireTimer <= 0) {
              e.fireTimer = e.kind === 'mech' ? 0.85 : 1.5;
              const dir = dist > 0 ? -1 : 1;
              s.bullets.push({
                x: e.x + dir * 20,
                y: e.kind === 'mech' ? e.y + 8 : e.y - 6,
                vx: dir * (e.kind === 'mech' ? 370 : 280),
                vy: e.kind === 'mech' ? (Math.random() - 0.5) * 50 : 0,
                fromPlayer: false,
              });
            }
          }
        }

        // Bullets update & collision
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.isGrenade) {
            b.vy += 880 * dt;
          }

          let remove = b.x < s.px - 600 || b.x > s.px + 600 || b.y > 370;

          if (b.fromPlayer) {
            for (const e of s.enemies) {
              if (!e.alive) continue;
              const hitW = e.kind === 'mech' ? 42 : 18;
              const hitH = e.kind === 'mech' ? 54 : 32;
              if (Math.abs(b.x - e.x) < hitW && Math.abs(b.y - e.y) < hitH) {
                const dmg = b.isGrenade ? 6 : 1;
                e.hp -= dmg;
                remove = true;
                explode(b.x, b.y, b.isGrenade ? '#FFB020' : '#FACC15', b.isGrenade ? 18 : 5);
                if (b.isGrenade) arcadeSfx.playExplosion();
                if (e.hp <= 0) {
                  e.alive = false;
                  s.score += e.kind === 'mech' ? 2000 : 150;
                  explode(e.x, e.y, '#EF4444', e.kind === 'mech' ? 34 : 14);
                  arcadeSfx.playExplosion();
                  if (e.kind === 'mech') {
                    setVictory(true);
                    arcadeSfx.playVictory();
                    setPhase('GAME_OVER');
                  }
                }
                break;
              }
            }
            if (b.isGrenade && b.y >= 358) {
              arcadeSfx.playExplosion();
              explode(b.x, 354, '#FFB020', 16);
              for (const e of s.enemies) {
                if (e.alive && Math.abs(e.x - b.x) < 95) {
                  e.hp -= 5;
                  if (e.hp <= 0) {
                    e.alive = false;
                    s.score += e.kind === 'mech' ? 2000 : 150;
                    if (e.kind === 'mech') {
                      setVictory(true);
                      setPhase('GAME_OVER');
                    }
                  }
                }
              }
              remove = true;
            }
          } else {
            if (s.invuln <= 0 && Math.abs(b.x - s.px) < 18 && Math.abs(b.y - s.py) < 28) {
              s.hp = Math.max(0, s.hp - 15);
              s.invuln = 0.55;
              remove = true;
              arcadeSfx.playCrash();
              explode(s.px, s.py, '#EF4444', 8);
              if (s.hp <= 0) {
                setVictory(false);
                setPhase('GAME_OVER');
              }
            }
          }

          if (remove) s.bullets.splice(i, 1);
        }

        // Sparks
        for (let i = s.sparks.length - 1; i >= 0; i--) {
          const sp = s.sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= dt;
          if (sp.life <= 0) s.sparks.splice(i, 1);
        }

        hudTimer += dt;
        if (hudTimer > 0.08) {
          hudTimer = 0;
          setHud({
            hp: s.hp,
            score: s.score,
            grenades: s.grenades,
            rescued: s.rescued,
            progress: Math.min(100, Math.round((s.px / STAGE_LENGTH) * 100)),
          });
        }
      }

      // --- Render ---
      const w = canvas.width;
      const h = canvas.height;
      const camX = Math.max(0, Math.min(STAGE_LENGTH - w, s.px - 260));

      ctx.fillStyle = '#0D111A';
      ctx.fillRect(0, 0, w, h);

      // Industrial bunker silhouettes
      for (let bx = 0; bx < STAGE_LENGTH; bx += 320) {
        const sx = bx - camX * 0.6;
        if (sx < -240 || sx > w + 240) continue;
        ctx.fillStyle = '#151C2B';
        ctx.fillRect(sx, 140, 180, 220);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(sx + 22, 175, 48, 22);
        ctx.fillRect(sx + 100, 175, 48, 22);
      }

      // Steel Floor
      ctx.fillStyle = '#1E2534';
      ctx.fillRect(0, 360, w, h - 360);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 360);
      ctx.lineTo(w, 360);
      ctx.stroke();

      // Hostages
      for (const ho of s.hostages) {
        if (ho.rescued) continue;
        const hx = ho.x - camX;
        if (hx < -40 || hx > w + 40) continue;
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(hx - 10, ho.y - 26, 20, 48);
        ctx.fillStyle = '#F1F5F9';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('RESCUE', hx - 20, ho.y - 34);
      }

      // Enemies
      for (const e of s.enemies) {
        if (!e.alive) continue;
        const ex = e.x - camX;
        if (ex < -100 || ex > w + 100) continue;
        if (e.kind === 'mech') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(ex - 40, e.y - 44, 80, 96);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(ex - 26, e.y - 26, 28, 12);
          ctx.fillStyle = '#0B0E14';
          ctx.fillRect(ex - 40, e.y - 62, 80, 7);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(ex - 40, e.y - 62, (80 * e.hp) / e.maxHp, 7);
        } else {
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(ex - 12, e.y - 24, 24, 54);
          ctx.fillStyle = '#FCA5A5';
          ctx.fillRect(ex - 8, e.y - 34, 16, 12);
        }
      }

      // Player Commando
      if (s.invuln <= 0 || Math.floor(now / 60) % 2 === 0) {
        const px = s.px - camX;
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(px - 12, s.py - 20, 24, 50);
        ctx.fillStyle = '#B8FF2C'; // Helmet visor
        ctx.fillRect(px - 10, s.py - 32, 20, 14);
        // Heavy Blaster
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(s.facing === 1 ? px + 6 : px - 28, s.py - 8, 22, 7);
      }

      // Bullets
      for (const b of s.bullets) {
        const bx = b.x - camX;
        ctx.fillStyle = b.isGrenade ? '#B8FF2C' : b.fromPlayer ? '#FFB020' : '#EF4444';
        ctx.beginPath();
        ctx.arc(bx, b.y, b.isGrenade ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life * 2);
        ctx.fillRect(sp.x - camX, sp.y, 4, 4);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full bg-[#0B0E14] rounded-xl overflow-hidden border border-white/10 select-none">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-[#131823] border-b border-white/10 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4">
          <span>
            HP{' '}
            <strong className={hud.hp <= 30 ? 'text-[#EF4444]' : 'text-[#B8FF2C]'}>
              {hud.hp}/100
            </strong>
          </span>
          <span>
            GRENADES <strong className="text-[#FFB020]">{hud.grenades}</strong>
          </span>
          <span>
            RESCUED <strong className="text-[#F1F5F9]">{hud.rescued}/3</strong>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>
            SECTOR <strong className="text-[#F1F5F9]">{hud.progress}%</strong>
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
            <p className="text-xs font-mono uppercase tracking-widest text-[#FFB020] mb-2">
              Run & Gun Tactical Arcade
            </p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-3">Iron Commando: Outpost</h3>
            <p className="text-sm text-[#94A3B8] max-w-md mb-6">
              Push through enemy bunkers, rescue allies for extra grenades, and destroy the Steel
              Mech Walker guarding the outpost.
            </p>
            <button
              onClick={startMission}
              className="px-6 py-3 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Start Mission
            </button>
          </div>
        )}

        {phase === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0B0E14]/80 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="text-2xl font-bold text-[#F1F5F9] mb-4">Mission Paused</h3>
            <div className="flex gap-3">
              <button
                onClick={() => setPhase('PLAYING')}
                className="px-5 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
              >
                Resume
              </button>
              <button
                onClick={startMission}
                className="px-5 py-2.5 rounded-lg bg-[#1B2232] text-[#F1F5F9] font-medium text-sm border border-white/10 cursor-pointer"
              >
                Restart
              </button>
            </div>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#0B0E14]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-mono text-[#B8FF2C] mb-1">
              {victory ? 'OUTPOST LIBERATED' : 'MIA · MISSION FAILED'}
            </p>
            <h3 className="text-3xl font-bold text-[#F1F5F9] mb-2">
              {victory ? 'Mech Boss Destroyed' : 'Commando Down'}
            </h3>
            <p className="text-sm text-[#94A3B8] mb-5">
              Final Score: {hud.score} · Allies Rescued: {hud.rescued}/3
            </p>
            <button
              onClick={startMission}
              className="px-6 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch & Quick Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#131823] border-t border-white/10">
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (keysRef.current.left = true)}
            onMouseUp={() => (keysRef.current.left = false)}
            onMouseLeave={() => (keysRef.current.left = false)}
            onTouchStart={() => (keysRef.current.left = true)}
            onTouchEnd={() => (keysRef.current.left = false)}
            className="px-4 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 cursor-pointer"
          >
            Left (A)
          </button>
          <button
            onMouseDown={() => (keysRef.current.right = true)}
            onMouseUp={() => (keysRef.current.right = false)}
            onMouseLeave={() => (keysRef.current.right = false)}
            onTouchStart={() => (keysRef.current.right = true)}
            onTouchEnd={() => (keysRef.current.right = false)}
            className="px-4 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 cursor-pointer"
          >
            Right (D)
          </button>
          <button
            onMouseDown={() => (keysRef.current.jump = true)}
            onMouseUp={() => (keysRef.current.jump = false)}
            onTouchStart={() => (keysRef.current.jump = true)}
            onTouchEnd={() => (keysRef.current.jump = false)}
            className="px-4 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] text-xs font-semibold border border-white/10 cursor-pointer"
          >
            Jump (W)
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (keysRef.current.grenade = true)}
            onMouseUp={() => (keysRef.current.grenade = false)}
            onTouchStart={() => (keysRef.current.grenade = true)}
            onTouchEnd={() => (keysRef.current.grenade = false)}
            className="px-4 py-2 rounded-lg bg-[#FFB020] text-[#0B0E14] text-xs font-bold cursor-pointer"
          >
            Grenade (K)
          </button>
          <button
            onMouseDown={() => (keysRef.current.shoot = true)}
            onMouseUp={() => (keysRef.current.shoot = false)}
            onMouseLeave={() => (keysRef.current.shoot = false)}
            onTouchStart={() => (keysRef.current.shoot = true)}
            onTouchEnd={() => (keysRef.current.shoot = false)}
            className="px-5 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold cursor-pointer"
          >
            Fire (Space)
          </button>
        </div>
      </div>
    </div>
  );
}
