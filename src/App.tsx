import { useCallback, useEffect, useMemo, useState } from "react";
import AdminPanel from "./components/AdminPanel";
import AsideAds from "./components/AsideAds";
import Footer from "./components/Footer";
import GameStage from "./components/GameStage";
import Navbar from "./components/Navbar";
import PortalView from "./components/PortalView";
import type { AdvertisementDTO, CategoryDTO, GameDTO } from "./types";

type RouteState =
  | { view: "home"; categorySlug: string }
  | { view: "play"; gameSlug: string }
  | { view: "admin" };

function parseLocation(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/admin") return { view: "admin" };
  if (clean.startsWith("/play/")) {
    return { view: "play", gameSlug: decodeURIComponent(clean.slice(6)) };
  }
  if (clean.startsWith("/category/")) {
    return { view: "home", categorySlug: decodeURIComponent(clean.slice(10)) };
  }
  return { view: "home", categorySlug: "all" };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseLocation(window.location.pathname),
  );
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [games, setGames] = useState<GameDTO[]>([]);
  const [ads, setAds] = useState<AdvertisementDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin session token strictly kept in React JS memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/catalog");
      if (!res.ok) return;
      const data = await res.json();
      setCategories(data.categories || []);
      setGames(data.games || []);
      setAds(data.ads || []);
    } catch {
      // Retain existing state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocation(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
    setRoute(parseLocation(path));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const activeGame = useMemo(() => {
    if (route.view !== "play") return null;
    return games.find((g) => g.slug === route.gameSlug) || null;
  }, [route, games]);

  // Record play count when opening a game stage
  useEffect(() => {
    if (!activeGame) return;
    void fetch(`/api/games/${encodeURIComponent(activeGame.slug)}/play`, {
      method: "POST",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.playCount === "number") {
          setGames((prev) =>
            prev.map((item) =>
              item.id === activeGame.id
                ? { ...item, playCount: data.playCount }
                : item,
            ),
          );
        }
      })
      .catch(() => {});
  }, [activeGame?.id]);

  // Dynamic SEO Title, Meta Description & Schema.org JSON-LD per route
  useEffect(() => {
    const descMeta = document.querySelector('meta[name="description"]');
    const jsonLdEl = document.getElementById("sma-arcade-jsonld");

    if (route.view === "play" && activeGame) {
      document.title = `${activeGame.title} – Play Free Online on SMA Arcade`;
      if (descMeta)
        descMeta.setAttribute("content", activeGame.description.slice(0, 158));
      if (jsonLdEl) {
        jsonLdEl.textContent = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "VideoGame",
          name: activeGame.title,
          description: activeGame.description,
          genre: activeGame.categoryName || "Arcade",
          playMode: "SinglePlayer",
          applicationCategory: "Game",
          operatingSystem: "Web Browser",
          url: window.location.origin + window.location.pathname,
          publisher: {
            "@type": "Organization",
            name: "SMA Technology",
          },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        });
      }
      return;
    }

    if (route.view === "admin") {
      document.title = "Admin Console – SMA Arcade";
      return;
    }

    const cat =
      route.view === "home" && route.categorySlug !== "all"
        ? categories.find((c) => c.slug === route.categorySlug)
        : null;

    if (cat) {
      document.title = `${cat.name} Browser Games – SMA Arcade`;
      if (descMeta)
        descMeta.setAttribute(
          "content",
          cat.description || "Play free online browser games instantly.",
        );
    } else {
      document.title = "SMA Arcade – Free Online Browser Games & Action Portal";
      if (descMeta) {
        descMeta.setAttribute(
          "content",
          "Play free online browser action, shooter, racing, and arcade games instantly with zero login. Developed by Syed Muneeb (SMA Technology).",
        );
      }
    }

    if (jsonLdEl) {
      jsonLdEl.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "SMA Arcade",
        applicationCategory: "GameApplication",
        operatingSystem: "All",
        description:
          "Instant-play online browser gaming portal featuring action survival, side-scrolling shooters, arcade racing, and curated HTML5 web games.",
        creator: {
          "@type": "Organization",
          name: "SMA Technology",
          founder: { "@type": "Person", name: "Syed Muneeb" },
        },
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      });
    }
  }, [route, activeGame, categories]);

  const relatedGames = useMemo(() => {
    if (!activeGame) return [];
    return games.filter(
      (g) => g.id !== activeGame.id && g.categoryId === activeGame.categoryId,
    );
  }, [activeGame, games]);

  const handlePlayFeatured = () => {
    const featured = games.find((g) => g.featured) || games[0];
    if (featured) navigate(`/play/${featured.slug}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0E14] text-[#F1F5F9]">
      <Navbar
        categories={categories}
        activeCategorySlug={route.view === "home" ? route.categorySlug : ""}
        onNavigateHome={() => navigate("/")}
        onSelectCategory={(slug) =>
          navigate(slug === "all" ? "/" : `/category/${slug}`)
        }
        onPlayFeatured={handlePlayFeatured}
      />

      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-8">
        {route.view === "admin" ? (
          <main>
            <AdminPanel
              token={adminToken}
              onSetToken={setAdminToken}
              onExitAdmin={() => navigate("/")}
              onCatalogMutated={fetchCatalog}
            />
          </main>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            <main className="flex-1 min-w-0 w-full">
              {route.view === "play" ? (
                activeGame ? (
                  <GameStage
                    game={activeGame}
                    relatedGames={relatedGames}
                    onBack={() => navigate("/")}
                    onSelectGame={(slug) => navigate(`/play/${slug}`)}
                  />
                ) : (
                  <div className="rounded-xl bg-[#131823] border border-white/10 p-10 text-center">
                    <h1 className="text-xl font-display font-bold text-[#F1F5F9] mb-2">
                      {loading ? "Loading Game..." : "Game Not Found"}
                    </h1>
                    <p className="text-sm text-[#94A3B8] mb-5">
                      {loading
                        ? "Preparing arcade viewport..."
                        : "This game may have been moved or unpublished."}
                    </p>
                    {!loading && (
                      <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="px-5 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold cursor-pointer"
                      >
                        Browse All Games
                      </button>
                    )}
                  </div>
                )
              ) : (
                <PortalView
                  categories={categories}
                  games={games}
                  loading={loading}
                  activeCategorySlug={route.categorySlug}
                  onSelectCategory={(slug) =>
                    navigate(slug === "all" ? "/" : `/category/${slug}`)
                  }
                  onSelectGame={(slug) => navigate(`/play/${slug}`)}
                />
              )}
            </main>

            <AsideAds ads={ads} loading={loading} />
          </div>
        )}
      </div>

      <Footer
        onOpenAdmin={() => navigate("/admin")}
        onNavigateHome={() => navigate("/")}
      />
    </div>
  );
}
