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
  sourceType: 'builtin' | 'embed';
  builtinKey?: 'dead-road-overdrive' | 'iron-commando' | 'neon-apex-drift' | 'orbital-siege';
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
  format: 'image' | 'video' | 'html';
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
    name: 'Action & Survival',
    slug: 'action-survival',
    description: 'High-stakes wasteland drives, zombie crushers, and vehicle upgrade challenges.',
    sortOrder: 1,
  },
  {
    name: 'Run & Gun',
    slug: 'run-and-gun',
    description: 'Classic side-scrolling commando combat, heavy artillery, and boss battles.',
    sortOrder: 2,
  },
  {
    name: 'Racing & Drift',
    slug: 'racing-drift',
    description: 'High-speed street tracks, nitro boosts, and precision corner drifting.',
    sortOrder: 3,
  },
  {
    name: 'Arcade Classics',
    slug: 'arcade-classics',
    description: 'Fast-paced retro space shooters, wave defenders, and skill challenges.',
    sortOrder: 4,
  },
  {
    name: 'Puzzle & Strategy',
    slug: 'puzzle-strategy',
    description: 'Tactical grid puzzles, logic challenges, and brain-training browser hits.',
    sortOrder: 5,
  },
];

export const SEED_GAMES: SeedGame[] = [
  {
    title: 'Dead Road Overdrive',
    slug: 'dead-road-overdrive',
    categorySlug: 'action-survival',
    description:
      'Drive an armored wasteland rig across zombie-infested highways. Smash through barricades, collect scrap cash, and upgrade your engine, armor, turbo boost, and fuel tank between runs to reach the evacuation zone.',
    sourceType: 'builtin',
    builtinKey: 'dead-road-overdrive',
    thumbnailUrl: '/src/assets/images/game_cover_dead_road_1797143665341.jpg',
    controlsHint: 'D / Right Arrow: Gas · A / Left Arrow: Brake/Tilt · Space / Shift: Turbo Boost',
    featured: true,
    isActive: true,
    playCount: 4820,
    seoKeywords: 'earn to die style game, zombie car survival, browser driving action, upgrade truck game',
  },
  {
    title: 'Iron Commando: Outpost',
    slug: 'iron-commando-outpost',
    categorySlug: 'run-and-gun',
    description:
      'Infiltrate the steel fortress in classic Metal Slug inspired side-scrolling run-and-gun action. Leap over incoming rockets, rescue trapped allies, lob grenades, and take down armored mech walkers.',
    sourceType: 'builtin',
    builtinKey: 'iron-commando',
    thumbnailUrl: '/src/assets/images/game_cover_iron_commando_1797143665276.jpg',
    controlsHint: 'A/D or Arrows: Move · W / Up: Jump · J / Z / Space: Shoot · K / X: Grenade',
    featured: true,
    isActive: true,
    playCount: 3915,
    seoKeywords: 'metal slug style browser game, run and gun shooter, commando arcade html5',
  },
  {
    title: 'Neon Apex Drift',
    slug: 'neon-apex-drift',
    categorySlug: 'racing-drift',
    description:
      'Master midnight street circuits with precision handbrake drifts, chain multipliers, and nitro surges while weaving past rival traffic under clock pressure.',
    sourceType: 'builtin',
    builtinKey: 'neon-apex-drift',
    thumbnailUrl: '/src/assets/images/game_cover_neon_drift_1797143667330.jpg',
    controlsHint: 'A/D or Left/Right: Steer · W / Up: Accelerate · Space: Drift & Nitro',
    featured: false,
    isActive: true,
    playCount: 2740,
    seoKeywords: 'arcade drift racing, top down car game, browser racing game',
  },
  {
    title: 'Orbital Siege',
    slug: 'orbital-siege',
    categorySlug: 'arcade-classics',
    description:
      'Pilot an angular interceptor through escalating geometric defense waves. Shatter energy shields, collect dual-cannon power cores, and survive relentless orbital barrages.',
    sourceType: 'builtin',
    builtinKey: 'orbital-siege',
    thumbnailUrl: '/src/assets/images/game_cover_orbital_siege_1797143665099.jpg',
    controlsHint: 'Mouse / Touch or A/D / Arrows: Move · Auto-Fire or Space: Plasma Burst',
    featured: false,
    isActive: true,
    playCount: 2180,
    seoKeywords: 'space shooter browser game, retro arcade shooter, orbital defense html5',
  },
  {
    title: 'Hextris Geometry Blitz',
    slug: 'hextris-geometry-blitz',
    categorySlug: 'puzzle-strategy',
    description:
      'Fast-paced hexagonal rotation puzzle embedded directly from the open-source HTML5 catalog. Rotate the central hex to match falling colored bars before the stack overflows.',
    sourceType: 'embed',
    embedUrl: 'https://hextris.io/',
    thumbnailUrl: '/src/assets/images/arcade_hero_banner_1797143666238.jpg',
    controlsHint: 'Left / Right Arrows or Tap Sides: Rotate Hexagon · Down Arrow: Speed Up',
    featured: false,
    isActive: true,
    playCount: 1640,
    seoKeywords: 'hextris html5, browser puzzle game, fast arcade puzzle',
  },
  {
    title: '2048 Tactical Merge',
    slug: '2048-tactical-merge',
    categorySlug: 'puzzle-strategy',
    description:
      'Classic 4x4 numeric tile-merging strategy challenge. Slide numbered tiles strategically to build the 2048 core before running out of open grid cells.',
    sourceType: 'embed',
    embedUrl: 'https://play2048.co/',
    thumbnailUrl: '/src/assets/images/sponsor_arcade_gear_1797143667449.jpg',
    controlsHint: 'Arrow Keys / WASD / Swipe: Slide All Grid Tiles',
    featured: false,
    isActive: true,
    playCount: 1490,
    seoKeywords: '2048 online game, logic puzzle browser, number merge game',
  },
];

export const SEED_ADS: SeedAd[] = [
  {
    title: 'Pro Arcade Fightstick & Audio Rig',
    sponsorName: 'SMA Gear Lab',
    format: 'image',
    mediaUrl: '/src/assets/images/sponsor_arcade_gear_1797143667449.jpg',
    htmlSnippet: '',
    targetUrl: 'https://example.com/arcade-gear',
    ctaLabel: 'Explore Hardware',
    priority: 1,
    isActive: true,
    impressions: 1240,
    clicks: 84,
  },
  {
    title: 'Advertise Your Brand on SMA Arcade',
    sponsorName: 'SMA Technology Sponsorships',
    format: 'html',
    mediaUrl: '',
    htmlSnippet: `<div style="font-family:system-ui,sans-serif;background:linear-gradient(135deg,#131823,#1B2232);color:#F1F5F9;padding:18px;border-radius:12px;border:1px solid rgba(184,255,44,0.28);text-align:left;">
  <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#B8FF2C;font-weight:700;margin-bottom:6px;">Sponsored Slot</div>
  <div style="font-size:16px;font-weight:700;line-height:1.3;margin-bottom:8px;">Reach Thousands of Daily Browser Gamers</div>
  <div style="font-size:12px;color:#94A3B8;line-height:1.5;margin-bottom:14px;">Supports Image Banners, MP4 Video Promos, and Custom AdSense / HTML Units managed live from the Admin Console.</div>
  <a href="https://example.com" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#B8FF2C;color:#0B0E14;font-weight:700;font-size:12px;padding:8px 14px;border-radius:8px;text-decoration:none;">Book Ad Placement</a>
</div>`,
    targetUrl: 'https://example.com',
    ctaLabel: 'Book Placement',
    priority: 2,
    isActive: true,
    impressions: 980,
    clicks: 42,
  },
];
