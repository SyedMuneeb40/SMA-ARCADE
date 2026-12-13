export type GameSourceType = 'builtin' | 'embed';

export type BuiltinGameKey =
  | 'dead-road-overdrive'
  | 'iron-commando'
  | 'neon-apex-drift'
  | 'orbital-siege';

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  gameCount?: number;
}

export interface GameDTO {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  description: string;
  sourceType: GameSourceType;
  builtinKey?: BuiltinGameKey | '';
  embedUrl?: string;
  thumbnailUrl: string;
  controlsHint: string;
  featured: boolean;
  isActive: boolean;
  playCount: number;
  seoKeywords: string;
  createdAt: string;
  updatedAt: string;
}

export type AdFormat = 'image' | 'video' | 'html';

export interface AdvertisementDTO {
  id: string;
  title: string;
  sponsorName: string;
  format: AdFormat;
  mediaUrl: string;
  htmlSnippet: string;
  targetUrl: string;
  ctaLabel: string;
  priority: number;
  isActive: boolean;
  impressions: number;
  clicks: number;
  createdAt: string;
}

export interface AuthStatusDTO {
  needsSetup: boolean;
  usingEnvPasscode: boolean;
  storageMode: 'mongodb' | 'local-fallback';
}
