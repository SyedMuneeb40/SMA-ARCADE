export interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface SeedGame {
  title: string;
  slug: string;
  categorySlug: string;
  description: string;
  sourceType: "builtin" | "embed";
  builtinKey?:
    | "dead-road-overdrive"
    | "iron-commando"
    | "neon-apex-drift"
    | "orbital-siege";
  embedUrl?: string;
  thumbnailUrl: string;
  controlsHint: string;
  featured: boolean;
  isActive: boolean;
  playCount: number;
  seoKeywords: string;
}

export interface SeedAd {
  title: string;
  sponsorName: string;
  format: "image" | "video" | "html";
  mediaUrl: string;
  htmlSnippet: string;
  targetUrl: string;
  ctaLabel: string;
  priority: number;
  isActive: boolean;
  impressions: number;
  clicks: number;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: "Action & Survival",
    slug: "action-survival",
    description:
      "High-stakes wasteland drives, zombie crushers, and vehicle upgrade challenges.",
    sortOrder: 1,
  },
  {
    name: "Run & Gun",
    slug: "run-and-gun",
    description:
      "Classic side-scrolling commando combat, heavy artillery, and boss battles.",
    sortOrder: 2,
  },
  {
    name: "Racing & Drift",
    slug: "racing-drift",
    description:
      "High-speed street tracks, nitro boosts, and precision corner drifting.",
    sortOrder: 3,
  },
  {
    name: "Arcade Classics",
    slug: "arcade-classics",
    description:
      "Fast-paced retro space shooters, wave defenders, and skill challenges.",
    sortOrder: 4,
  },
  {
    name: "Puzzle & Strategy",
    slug: "puzzle-strategy",
    description:
      "Tactical grid puzzles, logic challenges, and brain-training browser hits.",
    sortOrder: 5,
  },
];

export const SEED_ADS: SeedAd[] = [
  {
    title: "Pro Arcade Fightstick & Audio Rig",
    sponsorName: "SMA Gear Lab",
    format: "image",
    mediaUrl: "/src/assets/images/sponsor_arcade_gear_1797143667449.jpg",
    htmlSnippet: "",
    targetUrl: "https://example.com/arcade-gear",
    ctaLabel: "Explore Hardware",
    priority: 1,
    isActive: true,
    impressions: 1240,
    clicks: 84,
  },
  {
    title: "Advertise Your Brand on SMA Arcade",
    sponsorName: "SMA Technology Sponsorships",
    format: "html",
    mediaUrl: "",
    htmlSnippet: `<div style="font-family:system-ui,sans-serif;background:linear-gradient(135deg,#131823,#1B2232);color:#F1F5F9;padding:18px;border-radius:12px;border:1px solid rgba(184,255,44,0.28);text-align:left;">
  <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#B8FF2C;font-weight:700;margin-bottom:6px;">Sponsored Slot</div>
  <div style="font-size:16px;font-weight:700;line-height:1.3;margin-bottom:8px;">Reach Thousands of Daily Browser Gamers</div>
  <div style="font-size:12px;color:#94A3B8;line-height:1.5;margin-bottom:14px;">Supports Image Banners, MP4 Video Promos, and Custom AdSense / HTML Units managed live from the Admin Console.</div>
  <a href="https://example.com" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#B8FF2C;color:#0B0E14;font-weight:700;font-size:12px;padding:8px 14px;border-radius:8px;text-decoration:none;">Book Ad Placement</a>
</div>`,
    targetUrl: "https://example.com",
    ctaLabel: "Book Placement",
    priority: 2,
    isActive: true,
    impressions: 980,
    clicks: 42,
  },
];
