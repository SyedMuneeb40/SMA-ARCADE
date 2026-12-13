import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  checkAuthRateLimit,
  createAdminToken,
  extractEmbedUrl,
  getClientIp,
  hashPasswordScrypt,
  isSafeMediaOrEmbedUrl,
  requireAdmin,
  sanitizeString,
  slugify,
  verifyPasswordScrypt,
  verifyPlainPasscodeTimingSafe,
} from './server/auth';
import {
  createAd,
  createCategory,
  createGame,
  deleteAd,
  deleteCategory,
  deleteGame,
  getStorageMode,
  getStoredAdminHash,
  incrementGamePlayCount,
  initDatabase,
  listAds,
  listCategories,
  listGames,
  setStoredAdminHashIfEmpty,
  trackAdMetric,
  updateAd,
  updateCategory,
  updateGame,
} from './server/db';
import type { AdFormat, BuiltinGameKey, GameSourceType } from './src/types';

function resolveBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
  return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const VALID_BUILTIN_KEYS = new Set<string>([
  'dead-road-overdrive',
  'iron-commando',
  'neon-apex-drift',
  'orbital-siege',
]);

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      storageMode: getStorageMode(),
      timestamp: new Date().toISOString(),
    });
  });

  // Public Catalog (zero login required for guests)
  app.get('/api/catalog', async (_req: Request, res: Response) => {
    try {
      const [categories, games, ads] = await Promise.all([
        listCategories(),
        listGames({ includeInactive: false }),
        listAds({ includeInactive: false }),
      ]);
      res.json({ categories, games, ads });
    } catch (err) {
      console.error('Failed to load catalog:', err);
      res.status(500).json({ error: 'Unable to load arcade catalog.' });
    }
  });

  // Public Game Play Counter
  app.post('/api/games/:slugOrId/play', async (req: Request, res: Response) => {
    try {
      const key = sanitizeString(req.params.slugOrId, 120);
      if (!key) {
        res.status(400).json({ error: 'Invalid game identifier.' });
        return;
      }
      const playCount = await incrementGamePlayCount(key);
      if (playCount === null) {
        res.status(404).json({ error: 'Game not found.' });
        return;
      }
      res.json({ playCount });
    } catch {
      res.status(500).json({ error: 'Unable to record play.' });
    }
  });

  // Public Ad Impression / Click Tracker
  app.post('/api/ads/:id/event', async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 120);
      const event = req.body?.event;
      if (!id || (event !== 'impression' && event !== 'click')) {
        res.status(400).json({ error: 'Invalid ad event.' });
        return;
      }
      await trackAdMetric(id, event === 'click' ? 'clicks' : 'impressions');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to track ad metric.' });
    }
  });

  // --- Admin Auth ---
  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      res.json({
        needsSetup: false,
        usingEnvPasscode: true,
        storageMode: getStorageMode(),
      });
      return;
    }
    const storedHash = await getStoredAdminHash();
    res.json({
      needsSetup: !storedHash,
      usingEnvPasscode: false,
      storageMode: getStorageMode(),
    });
  });

  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(403).json({ error: 'Admin passcode is managed by environment secrets.' });
      return;
    }
    const passcode = sanitizeString(req.body?.passcode, 128);
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Admin passcode must be at least 6 characters.' });
      return;
    }
    const hashed = hashPasswordScrypt(passcode);
    const claimed = await setStoredAdminHashIfEmpty(hashed);
    if (!claimed) {
      res.status(403).json({ error: 'Admin passcode has already been claimed.' });
      return;
    }
    const session = createAdminToken();
    res.status(201).json(session);
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Try again later.' });
      return;
    }
    const passcode = sanitizeString(req.body?.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      if (!verifyPlainPasscodeTimingSafe(passcode, envPass)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      res.json(createAdminToken());
      return;
    }

    const storedHash = await getStoredAdminHash();
    if (!storedHash) {
      res.status(400).json({ error: 'Admin setup has not been completed yet.' });
      return;
    }
    if (!verifyPasswordScrypt(passcode, storedHash)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    res.json(createAdminToken());
  });

  app.get('/api/auth/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ valid: true });
  });

  // --- Protected Admin Overview & CRUD ---
  app.get('/api/admin/overview', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const [categories, games, ads] = await Promise.all([
        listCategories(),
        listGames({ includeInactive: true }),
        listAds({ includeInactive: true }),
      ]);
      res.json({ categories, games, ads, storageMode: getStorageMode() });
    } catch (err) {
      console.error('Admin overview failed:', err);
      res.status(500).json({ error: 'Unable to fetch admin overview.' });
    }
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, async (req: Request, res: Response) => {
    try {
      const name = sanitizeString(req.body?.name, 60);
      const description = sanitizeString(req.body?.description, 240);
      const sortOrder = Number.isFinite(Number(req.body?.sortOrder))
        ? Math.max(0, Math.min(999, Number(req.body.sortOrder)))
        : 10;
      const slug = slugify(sanitizeString(req.body?.slug, 80) || name);

      if (!name || !slug) {
        res.status(400).json({ error: 'Category name is required.' });
        return;
      }
      const created = await createCategory({ name, slug, description, sortOrder });
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Unable to create category.' });
    }
  });

  app.patch('/api/admin/categories/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const patch: Partial<{ name: string; slug: string; description: string; sortOrder: number }> = {};
      if (req.body?.name !== undefined) {
        const name = sanitizeString(req.body.name, 60);
        if (!name) {
          res.status(400).json({ error: 'Category name cannot be empty.' });
          return;
        }
        patch.name = name;
      }
      if (req.body?.slug !== undefined) {
        const slug = slugify(sanitizeString(req.body.slug, 80));
        if (slug) patch.slug = slug;
      }
      if (req.body?.description !== undefined) {
        patch.description = sanitizeString(req.body.description, 240);
      }
      if (req.body?.sortOrder !== undefined && Number.isFinite(Number(req.body.sortOrder))) {
        patch.sortOrder = Math.max(0, Math.min(999, Number(req.body.sortOrder)));
      }
      const updated = await updateCategory(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Unable to update category.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const result = await deleteCategory(id);
      if (!result.ok) {
        res.status(400).json({ error: result.reason || 'Unable to delete category.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete category.' });
    }
  });

  // Games CRUD
  app.post('/api/admin/games', requireAdmin, async (req: Request, res: Response) => {
    try {
      const title = sanitizeString(req.body?.title, 100);
      const slug = slugify(sanitizeString(req.body?.slug, 100) || title);
      const categoryId = sanitizeString(req.body?.categoryId, 80);
      const description = sanitizeString(req.body?.description, 1200);
      const sourceType: GameSourceType = req.body?.sourceType === 'builtin' ? 'builtin' : 'embed';
      const rawBuiltinKey = sanitizeString(req.body?.builtinKey, 60);
      const builtinKey = VALID_BUILTIN_KEYS.has(rawBuiltinKey)
        ? (rawBuiltinKey as BuiltinGameKey)
        : '';
      const rawEmbedInput = sanitizeString(req.body?.embedUrl, 1000);
      const embedUrl = sourceType === 'embed' ? extractEmbedUrl(rawEmbedInput) : '';
      const thumbnailUrl =
        sanitizeString(req.body?.thumbnailUrl, 1000) ||
        '/src/assets/images/arcade_hero_banner_1797143666238.jpg';
      const controlsHint = sanitizeString(req.body?.controlsHint, 300);
      const seoKeywords = sanitizeString(req.body?.seoKeywords, 400);
      const featured = Boolean(req.body?.featured);
      const isActive = req.body?.isActive === undefined ? true : Boolean(req.body.isActive);

      if (!title || !slug || !categoryId || !description) {
        res.status(400).json({ error: 'Title, category, and description are required.' });
        return;
      }
      if (sourceType === 'embed' && !isSafeMediaOrEmbedUrl(embedUrl, false)) {
        res.status(400).json({ error: 'A valid http:// or https:// game embed URL is required.' });
        return;
      }
      if (!isSafeMediaOrEmbedUrl(thumbnailUrl, true)) {
        res.status(400).json({ error: 'Thumbnail must be a valid http/https image URL.' });
        return;
      }

      const created = await createGame({
        title,
        slug,
        categoryId,
        description,
        sourceType,
        builtinKey,
        embedUrl,
        thumbnailUrl,
        controlsHint,
        featured,
        isActive,
        seoKeywords,
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Unable to create game.' });
    }
  });

  app.patch('/api/admin/games/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const patch: Record<string, unknown> = {};

      if (req.body?.title !== undefined) {
        const title = sanitizeString(req.body.title, 100);
        if (!title) {
          res.status(400).json({ error: 'Game title cannot be empty.' });
          return;
        }
        patch.title = title;
      }
      if (req.body?.slug !== undefined) {
        const slug = slugify(sanitizeString(req.body.slug, 100));
        if (slug) patch.slug = slug;
      }
      if (req.body?.categoryId !== undefined) {
        const categoryId = sanitizeString(req.body.categoryId, 80);
        if (categoryId) patch.categoryId = categoryId;
      }
      if (req.body?.description !== undefined) {
        const description = sanitizeString(req.body.description, 1200);
        if (!description) {
          res.status(400).json({ error: 'Description cannot be empty.' });
          return;
        }
        patch.description = description;
      }
      if (req.body?.sourceType !== undefined) {
        patch.sourceType = req.body.sourceType === 'builtin' ? 'builtin' : 'embed';
      }
      if (req.body?.embedUrl !== undefined) {
        const extracted = extractEmbedUrl(sanitizeString(req.body.embedUrl, 1000));
        if (extracted && !isSafeMediaOrEmbedUrl(extracted, false)) {
          res.status(400).json({ error: 'Embed URL must start with http:// or https://.' });
          return;
        }
        patch.embedUrl = extracted;
      }
      if (req.body?.thumbnailUrl !== undefined) {
        const thumb = sanitizeString(req.body.thumbnailUrl, 1000);
        if (!isSafeMediaOrEmbedUrl(thumb, true)) {
          res.status(400).json({ error: 'Thumbnail URL must be http:// or https://.' });
          return;
        }
        patch.thumbnailUrl = thumb;
      }
      if (req.body?.controlsHint !== undefined) {
        patch.controlsHint = sanitizeString(req.body.controlsHint, 300);
      }
      if (req.body?.seoKeywords !== undefined) {
        patch.seoKeywords = sanitizeString(req.body.seoKeywords, 400);
      }
      if (req.body?.featured !== undefined) patch.featured = Boolean(req.body.featured);
      if (req.body?.isActive !== undefined) patch.isActive = Boolean(req.body.isActive);

      const updated = await updateGame(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Game not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Unable to update game.' });
    }
  });

  app.delete('/api/admin/games/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const ok = await deleteGame(id);
      if (!ok) {
        res.status(404).json({ error: 'Game not found.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete game.' });
    }
  });

  // Advertisements CRUD
  app.post('/api/admin/ads', requireAdmin, async (req: Request, res: Response) => {
    try {
      const title = sanitizeString(req.body?.title, 100);
      const sponsorName = sanitizeString(req.body?.sponsorName, 80) || 'Sponsor';
      const format: AdFormat =
        req.body?.format === 'video' ? 'video' : req.body?.format === 'html' ? 'html' : 'image';
      const mediaUrl = sanitizeString(req.body?.mediaUrl, 1000);
      const htmlSnippet = sanitizeString(req.body?.htmlSnippet, 8000);
      const targetUrl = sanitizeString(req.body?.targetUrl, 1000);
      const ctaLabel = sanitizeString(req.body?.ctaLabel, 40) || 'Visit Sponsor';
      const priority = Number.isFinite(Number(req.body?.priority))
        ? Math.max(1, Math.min(99, Number(req.body.priority)))
        : 1;
      const isActive = req.body?.isActive === undefined ? true : Boolean(req.body.isActive);

      if (!title) {
        res.status(400).json({ error: 'Advertisement title is required.' });
        return;
      }
      if ((format === 'image' || format === 'video') && !isSafeMediaOrEmbedUrl(mediaUrl, true)) {
        res.status(400).json({ error: 'Valid http/https media URL is required for image or video ads.' });
        return;
      }
      if (format === 'html' && !htmlSnippet) {
        res.status(400).json({ error: 'HTML or AdSense snippet is required for custom HTML ads.' });
        return;
      }
      if (targetUrl && !isSafeMediaOrEmbedUrl(targetUrl, false)) {
        res.status(400).json({ error: 'Destination link must use http:// or https://.' });
        return;
      }

      const created = await createAd({
        title,
        sponsorName,
        format,
        mediaUrl,
        htmlSnippet,
        targetUrl,
        ctaLabel,
        priority,
        isActive,
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Unable to create advertisement.' });
    }
  });

  app.patch('/api/admin/ads/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const patch: Record<string, unknown> = {};
      if (req.body?.title !== undefined) patch.title = sanitizeString(req.body.title, 100);
      if (req.body?.sponsorName !== undefined) patch.sponsorName = sanitizeString(req.body.sponsorName, 80);
      if (req.body?.format !== undefined) {
        patch.format =
          req.body.format === 'video' ? 'video' : req.body.format === 'html' ? 'html' : 'image';
      }
      if (req.body?.mediaUrl !== undefined) {
        const mediaUrl = sanitizeString(req.body.mediaUrl, 1000);
        if (mediaUrl && !isSafeMediaOrEmbedUrl(mediaUrl, true)) {
          res.status(400).json({ error: 'Media URL must use http:// or https://.' });
          return;
        }
        patch.mediaUrl = mediaUrl;
      }
      if (req.body?.htmlSnippet !== undefined) {
        patch.htmlSnippet = sanitizeString(req.body.htmlSnippet, 8000);
      }
      if (req.body?.targetUrl !== undefined) {
        const targetUrl = sanitizeString(req.body.targetUrl, 1000);
        if (targetUrl && !isSafeMediaOrEmbedUrl(targetUrl, false)) {
          res.status(400).json({ error: 'Destination link must use http:// or https://.' });
          return;
        }
        patch.targetUrl = targetUrl;
      }
      if (req.body?.ctaLabel !== undefined) patch.ctaLabel = sanitizeString(req.body.ctaLabel, 40);
      if (req.body?.priority !== undefined && Number.isFinite(Number(req.body.priority))) {
        patch.priority = Math.max(1, Math.min(99, Number(req.body.priority)));
      }
      if (req.body?.isActive !== undefined) patch.isActive = Boolean(req.body.isActive);

      const updated = await updateAd(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Advertisement not found.' });
        return;
      }
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message || 'Unable to update advertisement.' });
    }
  });

  app.delete('/api/admin/ads/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = sanitizeString(req.params.id, 80);
      const ok = await deleteAd(id);
      if (!ok) {
        res.status(404).json({ error: 'Advertisement not found.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete advertisement.' });
    }
  });

  // --- SEO & AI Crawler Endpoints ---
  app.get('/robots.txt', (req: Request, res: Response) => {
    const base = resolveBaseUrl(req);
    const body = [
      '# SMA Arcade Robots Policy — Optimized for Search & AI Discovery',
      'User-agent: *',
      'Allow: /',
      'Allow: /play/',
      'Allow: /category/',
      'Disallow: /api/',
      'Disallow: /admin',
      '',
      'User-agent: Googlebot',
      'Allow: /',
      '',
      'User-agent: Bingbot',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      `Sitemap: ${base}/sitemap.xml`,
    ].join('\n');
    res.type('text/plain').send(body);
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    try {
      const base = resolveBaseUrl(req);
      const [categories, games] = await Promise.all([
        listCategories(),
        listGames({ includeInactive: false }),
      ]);
      const today = new Date().toISOString().split('T')[0];

      const urls: string[] = [
        `<url><loc>${escapeXml(base)}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      ];

      for (const cat of categories) {
        urls.push(
          `<url><loc>${escapeXml(`${base}/category/${cat.slug}`)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
        );
      }

      for (const game of games) {
        const mod = (game.updatedAt || today).split('T')[0];
        urls.push(
          `<url><loc>${escapeXml(`${base}/play/${game.slug}`)}</loc><lastmod>${mod}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`
        );
      }

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch {
      res.status(500).send('Unable to generate sitemap');
    }
  });

  app.get('/llms.txt', async (req: Request, res: Response) => {
    try {
      const base = resolveBaseUrl(req);
      const [categories, games] = await Promise.all([
        listCategories(),
        listGames({ includeInactive: false }),
      ]);

      const lines: string[] = [
        '# SMA Arcade',
        '> Free instant-play online browser gaming portal featuring original HTML5 action games and curated web embeds with zero login required. Developed by Syed Muneeb (SMA Technology).',
        '',
        '## Categories',
        ...categories.map((c) => `- [${c.name}](${base}/category/${c.slug}): ${c.description}`),
        '',
        '## Playable Games',
        ...games.map(
          (g) =>
            `- [${g.title}](${base}/play/${g.slug}) (${g.categoryName || 'Arcade'}): ${g.description} Controls: ${g.controlsHint || 'Keyboard & Mouse'}`
        ),
        '',
        `Sitemap: ${base}/sitemap.xml`,
      ];

      res.type('text/plain').send(lines.join('\n'));
    } catch {
      res.status(500).type('text/plain').send('# SMA Arcade');
    }
  });

  // --- Vite Dev Middleware / Production Static Assets ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SMA Arcade server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
