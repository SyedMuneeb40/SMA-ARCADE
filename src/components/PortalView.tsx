import fallbackBanner from "../assets/images/game_cover_gta_Simulator.jpg";
import { Gamepad2, Play, Search } from "lucide-react";
import type { CategoryDTO, GameDTO } from "../types";
import { useMemo, useState } from "react";

interface PortalViewProps {
  categories: CategoryDTO[];
  games: GameDTO[];
  loading: boolean;
  activeCategorySlug: string;
  onSelectCategory: (slug: string) => void;
  onSelectGame: (slug: string) => void;
}

export default function PortalView({
  categories,
  games,
  loading,
  activeCategorySlug,
  onSelectCategory,
  onSelectGame,
}: PortalViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const featuredGame = useMemo(
    () => games.find((g) => g.featured) || games[0] || null,
    [games],
  );

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return games.filter((g) => {
      const matchesCat =
        activeCategorySlug === "all" || g.categorySlug === activeCategorySlug;

      const matchesSearch =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        (g.categoryName || "").toLowerCase().includes(q) ||
        (g.seoKeywords || "").toLowerCase().includes(q);

      return matchesCat && matchesSearch;
    });
  }, [games, activeCategorySlug, searchQuery]);

  const activeCategoryObj = categories.find(
    (c) => c.slug === activeCategorySlug,
  );

  return (
    <div className="space-y-10">
      {/* Hero Spotlight */}
      {featuredGame && activeCategorySlug === "all" && !searchQuery.trim() && (
        <section
          aria-label="Featured Browser Game"
          className="relative rounded-2xl overflow-hidden bg-[#131823] border border-white/10"
        >
          <div className="relative min-h-[320px] sm:min-h-[380px] flex items-end">
            <img
              src={featuredGame.thumbnailUrl || fallbackBanner}
              alt={`${featuredGame.title} featured game`}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain sm:object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/65 to-[#0B0E14]/20"
              aria-hidden="true"
            />

            <div className="relative z-10 w-full p-6 sm:p-10 max-w-2xl">
              <p className="text-xs font-mono text-[#B8FF2C] mb-2">
                Featured · {featuredGame.categoryName || "Action"} · Zero Login
              </p>
              <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-[#F1F5F9] [text-wrap:balance] mb-3">
                {featuredGame.title}
              </h1>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed mb-6 line-clamp-2">
                {featuredGame.description}
              </p>
              <button
                type="button"
                onClick={() => onSelectGame(featuredGame.slug)}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#B8FF2C] text-[#0B0E14] font-bold text-sm hover:brightness-95 transition cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Now</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Search & Category Filter Toolbar */}
      <section aria-label="Game Library Controls" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F1F5F9]">
              {activeCategoryObj ? activeCategoryObj.name : "All Browser Games"}
            </h2>
            <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
              {activeCategoryObj
                ? activeCategoryObj.description
                : "Click any game to launch instantly in your browser—no account needed."}
            </p>
          </div>

          <div className="relative w-full sm:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search games or genres..."
              aria-label="Search browser games"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#131823] border border-white/10 text-sm text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#B8FF2C]/60"
            />
          </div>
        </div>

        {/* Interactive Category Tabs */}
        <div
          role="tablist"
          aria-label="Game categories"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategorySlug === "all"}
            onClick={() => onSelectCategory("all")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeCategorySlug === "all"
                ? "bg-[#B8FF2C] text-[#0B0E14]"
                : "bg-[#131823] text-[#94A3B8] border border-white/10 hover:text-[#F1F5F9]"
            }`}
          >
            All Games ({games.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategorySlug === cat.slug}
              onClick={() => onSelectCategory(cat.slug)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeCategorySlug === cat.slug
                  ? "bg-[#B8FF2C] text-[#0B0E14]"
                  : "bg-[#131823] text-[#94A3B8] border border-white/10 hover:text-[#F1F5F9]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* Games Grid */}
      <section aria-label="Playable Games Grid">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#131823] border border-white/10 overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#1B2232]" />
                <div className="p-4 space-y-2">
                  <div className="h-3 w-1/2 bg-[#1B2232] rounded" />
                  <div className="h-5 w-3/4 bg-[#1B2232] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredGames.length === 0 ? (
          <div className="rounded-xl bg-[#131823] border border-white/10 p-10 text-center">
            <Gamepad2 className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" />
            <h3 className="text-lg font-display font-bold text-[#F1F5F9] mb-1">
              No matching games found
            </h3>
            <p className="text-sm text-[#94A3B8] mb-5">
              Try a different search keyword or switch back to all game
              categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                onSelectCategory("all");
              }}
              className="px-4 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold cursor-pointer"
            >
              Show All Games
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredGames.map((game) => {
              const broken = Boolean(brokenImages[game.id]);
              return (
                <article
                  key={game.id}
                  className="group rounded-xl bg-[#131823] border border-white/10 hover:border-[#B8FF2C]/50 overflow-hidden transition-colors flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onSelectGame(game.slug)}
                    className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8FF2C]"
                  >
                    <div className="relative aspect-[4/3] w-full bg-[#1B2232] overflow-hidden">
                      {!broken && game.thumbnailUrl ? (
                        <img
                          src={game.thumbnailUrl}
                          alt={game.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [game.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#1B2232] to-[#0B0E14]">
                          <Gamepad2 className="w-9 h-9 text-[#B8FF2C] mb-2" />
                          <span className="text-xs font-medium text-[#94A3B8]">
                            {game.title}
                          </span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-[#0B0E14]/0 group-hover:bg-[#0B0E14]/35 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold shadow-lg">
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play</span>
                        </span>
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Zero-pill clean unboxed metadata */}
                        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] mb-1.5">
                          <span>{game.categoryName || "Arcade"}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {game.sourceType === "builtin"
                              ? "Built-in"
                              : "Web Embed"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {game.playCount.toLocaleString()} plays
                          </span>
                        </div>
                        <h3 className="text-base font-display font-bold text-[#F1F5F9] group-hover:text-[#B8FF2C] transition-colors mb-1.5">
                          {game.title}
                        </h3>
                        <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">
                          {game.description}
                        </p>
                      </div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
