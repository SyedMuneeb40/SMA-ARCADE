import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Megaphone,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AdvertisementDTO } from "../types";

interface AsideAdsProps {
  ads: AdvertisementDTO[];
  loading: boolean;
}

function buildSandboxedAdDoc(snippet: string): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: transparent;
        overflow-x: hidden;
        font-family: system-ui, -apple-system, sans-serif;
      }
    </style>
  </head>
  <body>${snippet}</body>
</html>`;
}

function isSafeHttpLink(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function AsideAds({ ads, loading }: AsideAdsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedMediaIds, setFailedMediaIds] = useState<Record<string, boolean>>(
    {},
  );
  const trackedImpressions = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (ads.length === 0) return;
    if (activeIndex >= ads.length) setActiveIndex(0);
  }, [ads.length, activeIndex]);

  useEffect(() => {
    for (const ad of ads) {
      if (!trackedImpressions.current.has(ad.id)) {
        trackedImpressions.current.add(ad.id);
        void fetch(`/api/ads/${encodeURIComponent(ad.id)}/event`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "impression" }),
        }).catch(() => {});
      }
    }
  }, [ads]);

  const recordClick = (adId: string) => {
    void fetch(`/api/ads/${encodeURIComponent(adId)}/event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "click" }),
    }).catch(() => {});
  };

  if (loading) {
    return (
      <aside
        aria-label="Advertisements loading"
        className="w-full lg:w-[320px] xl:w-[340px] shrink-0 min-h-[320px]"
      >
        <div className="rounded-xl bg-[#131823] border border-white/10 p-5 min-h-[320px] animate-pulse">
          <div className="h-4 w-36 rounded bg-[#1B2232] mb-5" />
          <div className="aspect-[4/3] rounded-lg bg-[#1B2232]" />
          <div className="h-4 w-3/4 rounded bg-[#1B2232] mt-5" />
          <div className="h-3 w-1/2 rounded bg-[#1B2232] mt-3" />
        </div>
      </aside>
    );
  }

  if (ads.length === 0) {
    return (
      <aside
        aria-label="Sponsored Placements"
        className="w-full lg:w-[320px] xl:w-[340px] shrink-0"
      >
        <div className="lg:sticky lg:top-24 rounded-xl bg-[#131823] border border-white/10 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#94A3B8] mb-2">
            <Megaphone className="w-4 h-4 text-[#B8FF2C]" aria-hidden="true" />
            <span>Sponsor Showcase</span>
          </div>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            No active advertisements scheduled. Site admins can launch image
            banners, video promos, or AdSense snippets from the Admin Console.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisements"
      className="w-full lg:w-[320px] xl:w-[340px] shrink-0"
    >
      <div className="lg:sticky lg:top-24 space-y-5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-[#94A3B8]">
            Sponsored Placements
          </span>
          {ads.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous spotlight ad"
                onClick={() =>
                  setActiveIndex((i) => (i - 1 + ads.length) % ads.length)
                }
                className="p-1.5 rounded-md bg-[#131823] border border-white/10 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next spotlight ad"
                onClick={() => setActiveIndex((i) => (i + 1) % ads.length)}
                className="p-1.5 rounded-md bg-[#131823] border border-white/10 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Render active ads in clean stacked rail (ordered by priority, rotating spotlight first) */}
        {ads.map((ad, idx) => {
          const isSpotlight = idx === activeIndex;
          const safeLink = isSafeHttpLink(ad.targetUrl) ? ad.targetUrl : "";
          const mediaBroken = Boolean(failedMediaIds[ad.id]);

          return (
            <div
              key={ad.id}
              className={`rounded-xl bg-[#131823] border transition-colors overflow-hidden ${
                isSpotlight ? "border-[#B8FF2C]/40" : "border-white/10"
              }`}
            >
              {ad.format === "image" && (
                <div>
                  <div className="aspect-[4/3] w-full bg-[#1B2232] overflow-hidden">
                    {!mediaBroken && ad.mediaUrl ? (
                      <img
                        src={ad.mediaUrl}
                        alt={ad.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedMediaIds((prev) => ({
                            ...prev,
                            [ad.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#1B2232] to-[#0B0E14]">
                        <Megaphone className="w-7 h-7 text-[#B8FF2C] mb-2" />
                        <span className="text-xs font-medium text-[#94A3B8]">
                          {ad.sponsorName}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-[#94A3B8] mb-1">
                      Ad · {ad.sponsorName}
                    </div>
                    <h3 className="text-sm font-semibold text-[#F1F5F9] mb-3 leading-snug">
                      {ad.title}
                    </h3>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordClick(ad.id)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold hover:brightness-95 transition whitespace-nowrap"
                      >
                        <span>{ad.ctaLabel || "Visit Sponsor"}</span>
                        <ExternalLink
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {ad.format === "video" && (
                <div>
                  <div className="aspect-video w-full bg-black overflow-hidden">
                    {!mediaBroken && ad.mediaUrl ? (
                      <video
                        src={ad.mediaUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        controls
                        preload="none"
                        onError={() =>
                          setFailedMediaIds((prev) => ({
                            ...prev,
                            [ad.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#94A3B8]">
                        Video promo unavailable
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-[#94A3B8] mb-1">
                      Video Ad · {ad.sponsorName}
                    </div>
                    <h3 className="text-sm font-semibold text-[#F1F5F9] mb-3 leading-snug">
                      {ad.title}
                    </h3>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordClick(ad.id)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1B2232] text-[#F1F5F9] border border-white/15 text-xs font-semibold hover:border-[#B8FF2C]/50 transition whitespace-nowrap"
                      >
                        <span>{ad.ctaLabel || "Learn More"}</span>
                        <ExternalLink
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {ad.format === "html" && (
                <div className="p-3">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8] px-1 mb-2">
                    <span>Ad · {ad.sponsorName}</span>
                  </div>
                  <iframe
                    title={ad.title}
                    loading="lazy"
                    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                    srcDoc={buildSandboxedAdDoc(ad.htmlSnippet)}
                    className="w-full min-h-[210px] rounded-lg border-0 bg-transparent"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
