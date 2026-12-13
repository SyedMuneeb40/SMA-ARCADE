import { ArrowLeft, ExternalLink, Maximize2, Minimize2, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import DeadRoadOverdrive from '../games/DeadRoadOverdrive';
import IronCommando from '../games/IronCommando';
import NeonApexDrift from '../games/NeonApexDrift';
import OrbitalSiege from '../games/OrbitalSiege';
import type { GameDTO } from '../types';

interface GameStageProps {
  game: GameDTO;
  relatedGames: GameDTO[];
  onBack: () => void;
  onSelectGame: (slug: string) => void;
}

export default function GameStage({ game, relatedGames, onBack, onSelectGame }: GameStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [embedKey, setEmbedKey] = useState(0);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  };

  const renderPlayableSurface = () => {
    if (game.sourceType === 'builtin') {
      switch (game.builtinKey) {
        case 'dead-road-overdrive':
          return <DeadRoadOverdrive muted={muted} />;
        case 'iron-commando':
          return <IronCommando muted={muted} />;
        case 'neon-apex-drift':
          return <NeonApexDrift muted={muted} />;
        case 'orbital-siege':
          return <OrbitalSiege muted={muted} />;
        default:
          return <DeadRoadOverdrive muted={muted} />;
      }
    }

    return (
      <div className="relative w-full rounded-xl overflow-hidden bg-[#0B0E14] border border-white/10">
        <div className="aspect-[16/9] w-full bg-black">
          <iframe
            key={`${game.id}-${embedKey}`}
            src={game.embedUrl}
            title={game.title}
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms"
            allow="fullscreen; gamepad; autoplay"
            className="w-full h-full border-0"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#131823] border-t border-white/10 text-xs text-[#94A3B8]">
          <span>Embedded HTML5 Game</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEmbedKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 text-[#F1F5F9] hover:text-[#B8FF2C] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reload Game</span>
            </button>
            {game.embedUrl && (
              <a
                href={game.embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#B8FF2C] hover:underline"
              >
                <span>Open Direct Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Stage Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#131823] border border-white/10 text-xs font-semibold text-[#F1F5F9] hover:border-[#B8FF2C]/50 transition cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Catalog</span>
        </button>

        <div className="flex items-center gap-2">
          {game.sourceType === 'builtin' && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#131823] border border-white/10 text-xs font-medium text-[#F1F5F9] hover:border-white/25 transition cursor-pointer whitespace-nowrap"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-[#EF4444]" />
                  <span>Sound Off</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#B8FF2C]" />
                  <span>Sound On</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#131823] border border-white/10 text-xs font-medium text-[#F1F5F9] hover:border-white/25 transition cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                <span>Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Playable Game Container */}
      <div ref={stageRef} className="w-full">
        {renderPlayableSurface()}
      </div>

      {/* Game Details & Controls */}
      <article className="rounded-xl bg-[#131823] border border-white/10 p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8] mb-2">
          <span>{game.categoryName || 'Arcade'}</span>
          <span aria-hidden="true">·</span>
          <span>{game.sourceType === 'builtin' ? 'Built-in Engine' : 'Web Embed'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{game.playCount.toLocaleString()} plays</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F1F5F9] mb-3">
          {game.title}
        </h1>
        <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed max-w-3xl mb-5">
          {game.description}
        </p>

        {game.controlsHint && (
          <div className="pt-4 border-t border-white/10">
            <h2 className="text-xs font-semibold text-[#F1F5F9] mb-1">Controls</h2>
            <p className="text-xs sm:text-sm font-mono text-[#B8FF2C]">{game.controlsHint}</p>
          </div>
        )}
      </article>

      {/* Related Games */}
      {relatedGames.length > 0 && (
        <section aria-label="More games to play">
          <h2 className="text-lg font-display font-bold text-[#F1F5F9] mb-4">
            More Games in {game.categoryName || 'SMA Arcade'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {relatedGames.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectGame(item.slug)}
                className="group text-left rounded-xl bg-[#131823] border border-white/10 hover:border-[#B8FF2C]/45 overflow-hidden transition cursor-pointer"
              >
                <div className="aspect-[4/3] w-full bg-[#1B2232] overflow-hidden">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <div className="p-4">
                  <div className="text-xs text-[#94A3B8] mb-1">
                    {item.categoryName} · {item.playCount.toLocaleString()} plays
                  </div>
                  <div className="text-sm font-semibold text-[#F1F5F9] group-hover:text-[#B8FF2C] transition-colors">
                    {item.title}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
