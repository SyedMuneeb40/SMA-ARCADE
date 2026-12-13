import {
  ArrowLeft,
  Database,
  FolderKanban,
  Gamepad2,
  Lock,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import type {
  AdFormat,
  AdvertisementDTO,
  AuthStatusDTO,
  CategoryDTO,
  GameDTO,
} from '../types';

interface AdminPanelProps {
  token: string | null;
  onSetToken: (token: string | null) => void;
  onExitAdmin: () => void;
  onCatalogMutated: () => void;
}

type AdminTab = 'games' | 'categories' | 'ads';

const ARTWORK_PRESETS = [
  { label: 'Hero Desert Truck', url: '/src/assets/images/arcade_hero_banner_1797143666238.jpg' },
  { label: 'Dead Road Muscle Car', url: '/src/assets/images/game_cover_dead_road_1797143665341.jpg' },
  { label: 'Iron Commando Action', url: '/src/assets/images/game_cover_iron_commando_1797143665276.jpg' },
  { label: 'Neon Drift Racer', url: '/src/assets/images/game_cover_neon_drift_1797143667330.jpg' },
  { label: 'Orbital Siege Space', url: '/src/assets/images/game_cover_orbital_siege_1797143665099.jpg' },
];

export default function AdminPanel({
  token,
  onSetToken,
  onExitAdmin,
  onCatalogMutated,
}: AdminPanelProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatusDTO | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('games');
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [games, setGames] = useState<GameDTO[]>([]);
  const [ads, setAds] = useState<AdvertisementDTO[]>([]);
  const [storageMode, setStorageMode] = useState<'mongodb' | 'local-fallback'>('local-fallback');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Game form state
  const [editingGameId, setEditingGameId] = useState<string | null>(null);
  const [gameForm, setGameForm] = useState({
    title: '',
    categoryId: '',
    description: '',
    embedUrl: '',
    thumbnailUrl: ARTWORK_PRESETS[0].url,
    controlsHint: '',
    seoKeywords: '',
    featured: false,
    isActive: true,
  });

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', sortOrder: 10 });

  // Ad form state
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [adForm, setAdForm] = useState<{
    title: string;
    sponsorName: string;
    format: AdFormat;
    mediaUrl: string;
    htmlSnippet: string;
    targetUrl: string;
    ctaLabel: string;
    priority: number;
    isActive: boolean;
  }>({
    title: '',
    sponsorName: '',
    format: 'image',
    mediaUrl: '/src/assets/images/sponsor_arcade_gear_1797143667449.jpg',
    htmlSnippet: '',
    targetUrl: 'https://',
    ctaLabel: 'Visit Sponsor',
    priority: 1,
    isActive: true,
  });

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = (await res.json()) as AuthStatusDTO;
      setAuthStatus(data);
      setStorageMode(data.storageMode);
    } catch {
      setAuthError('Unable to reach server authentication status.');
    }
  }, []);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onSetToken(null);
        return;
      }
      const data = await res.json();
      setCategories(data.categories || []);
      setGames(data.games || []);
      setAds(data.ads || []);
      if (data.storageMode) setStorageMode(data.storageMode);
      if (!gameForm.categoryId && data.categories?.length > 0) {
        setGameForm((prev) => ({ ...prev, categoryId: data.categories[0].id }));
      }
    } catch {
      setFeedback({ type: 'err', text: 'Failed to load admin inventory.' });
    }
  }, [token, onSetToken, gameForm.categoryId]);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  useEffect(() => {
    if (token) {
      void loadOverview();
    }
  }, [token, loadOverview]);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcode.length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      onSetToken(data.token);
      setPasscode('');
      setConfirmPasscode('');
      await loadAuthStatus();
    } catch {
      setAuthError('Network error while saving admin passcode.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Invalid passcode.');
        return;
      }
      onSetToken(data.token);
      setPasscode('');
    } catch {
      setAuthError('Network error during sign-in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token || ''}`,
  });

  // --- Games Actions ---
  const saveGame = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const url = editingGameId ? `/api/admin/games/${editingGameId}` : '/api/admin/games';
    const method = editingGameId ? 'PATCH' : 'POST';

    const payload = editingGameId
      ? {
          title: gameForm.title,
          categoryId: gameForm.categoryId,
          description: gameForm.description,
          embedUrl: gameForm.embedUrl,
          thumbnailUrl: gameForm.thumbnailUrl,
          controlsHint: gameForm.controlsHint,
          seoKeywords: gameForm.seoKeywords,
          featured: gameForm.featured,
          isActive: gameForm.isActive,
        }
      : {
          ...gameForm,
          sourceType: 'embed',
        };

    try {
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Failed to save game.' });
        return;
      }
      setFeedback({ type: 'ok', text: editingGameId ? 'Game updated.' : 'New game embedded.' });
      setEditingGameId(null);
      setGameForm({
        title: '',
        categoryId: categories[0]?.id || '',
        description: '',
        embedUrl: '',
        thumbnailUrl: ARTWORK_PRESETS[0].url,
        controlsHint: '',
        seoKeywords: '',
        featured: false,
        isActive: true,
      });
      await loadOverview();
      onCatalogMutated();
    } catch {
      setFeedback({ type: 'err', text: 'Network error saving game.' });
    }
  };

  const toggleGameField = async (g: GameDTO, field: 'isActive' | 'featured') => {
    const res = await fetch(`/api/admin/games/${g.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ [field]: !g[field] }),
    });
    if (res.ok) {
      await loadOverview();
      onCatalogMutated();
    }
  };

  const removeGame = async (id: string) => {
    const res = await fetch(`/api/admin/games/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Game deleted.' });
      await loadOverview();
      onCatalogMutated();
    }
  };

  // --- Categories Actions ---
  const saveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const url = editingCatId ? `/api/admin/categories/${editingCatId}` : '/api/admin/categories';
    const method = editingCatId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(catForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Unable to save category.' });
      return;
    }
    setFeedback({ type: 'ok', text: editingCatId ? 'Category updated.' : 'Category created.' });
    setEditingCatId(null);
    setCatForm({ name: '', description: '', sortOrder: 10 });
    await loadOverview();
    onCatalogMutated();
  };

  const removeCategory = async (id: string) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Cannot delete category.' });
      return;
    }
    setFeedback({ type: 'ok', text: 'Category removed.' });
    await loadOverview();
    onCatalogMutated();
  };

  // --- Ads Actions ---
  const saveAd = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const url = editingAdId ? `/api/admin/ads/${editingAdId}` : '/api/admin/ads';
    const method = editingAdId ? 'PATCH' : 'POST';
    const cleanTarget = adForm.targetUrl === 'https://' ? '' : adForm.targetUrl;

    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify({ ...adForm, targetUrl: cleanTarget }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Unable to save advertisement.' });
      return;
    }
    setFeedback({ type: 'ok', text: editingAdId ? 'Advertisement updated.' : 'Advertisement launched.' });
    setEditingAdId(null);
    setAdForm({
      title: '',
      sponsorName: '',
      format: 'image',
      mediaUrl: '/src/assets/images/sponsor_arcade_gear_1797143667449.jpg',
      htmlSnippet: '',
      targetUrl: 'https://',
      ctaLabel: 'Visit Sponsor',
      priority: 1,
      isActive: true,
    });
    await loadOverview();
    onCatalogMutated();
  };

  const toggleAdActive = async (ad: AdvertisementDTO) => {
    const res = await fetch(`/api/admin/ads/${ad.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ isActive: !ad.isActive }),
    });
    if (res.ok) {
      await loadOverview();
      onCatalogMutated();
    }
  };

  const removeAd = async (id: string) => {
    const res = await fetch(`/api/admin/ads/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setFeedback({ type: 'ok', text: 'Advertisement deleted.' });
      await loadOverview();
      onCatalogMutated();
    }
  };

  // Unauthenticated Gate
  if (!token) {
    return (
      <div className="max-w-md mx-auto py-12">
        <button
          type="button"
          onClick={onExitAdmin}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to SMA Arcade</span>
        </button>

        <div className="rounded-2xl bg-[#131823] border border-white/10 p-6 sm:p-8">
          <div className="w-10 h-10 rounded-lg bg-[#B8FF2C]/15 border border-[#B8FF2C]/30 flex items-center justify-center mb-4">
            <Lock className="w-5 h-5 text-[#B8FF2C]" />
          </div>

          {authStatus?.needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-display font-bold text-[#F1F5F9]">
                  Claim Admin Console
                </h1>
                <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                  Create your private admin passcode to lock game embeds, categories, and
                  advertisements. You can also set ADMIN_PASSCODE in Secrets anytime.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  New Admin Passcode (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Confirm Passcode
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>

              {authError && (
                <p className="text-xs text-[#EF4444]" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-sm font-bold hover:brightness-95 transition cursor-pointer disabled:opacity-60"
              >
                {authBusy ? 'Locking Console...' : 'Set Passcode & Enter Admin'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <h1 className="text-xl font-display font-bold text-[#F1F5F9]">
                  Admin Console Sign-In
                </h1>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Restricted to site owner Syed Muneeb. Guests can play all games without logging
                  in.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Admin Passcode
                </label>
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter your admin passcode"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#B8FF2C]"
                />
              </div>

              {authError && (
                <p className="text-xs text-[#EF4444]" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-sm font-bold hover:brightness-95 transition cursor-pointer disabled:opacity-60"
              >
                {authBusy ? 'Verifying...' : 'Unlock Admin Panel'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-3 text-xs text-[#94A3B8] mb-1">
            <span>SMA Arcade Admin Console</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#B8FF2C]" />
              {storageMode === 'mongodb'
                ? 'MongoDB Atlas Connected'
                : 'Local Store (Add MONGODB_URI in Secrets for Atlas)'}
            </span>
          </div>
          <h1 className="text-2xl font-display font-bold text-[#F1F5F9]">
            Content, Embeds & Advertisements
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-4 py-2 rounded-lg bg-[#131823] border border-white/10 text-xs font-semibold text-[#F1F5F9] hover:border-white/25 cursor-pointer"
          >
            View Live Site
          </button>
          <button
            type="button"
            onClick={() => onSetToken(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2232] border border-white/10 text-xs font-semibold text-[#EF4444] hover:border-[#EF4444]/40 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Session</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('games')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'games'
              ? 'bg-[#B8FF2C] text-[#0B0E14]'
              : 'bg-[#131823] text-[#94A3B8] border border-white/10 hover:text-[#F1F5F9]'
          }`}
        >
          <Gamepad2 className="w-4 h-4" />
          <span>Games & Embeds ({games.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('categories')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'categories'
              ? 'bg-[#B8FF2C] text-[#0B0E14]'
              : 'bg-[#131823] text-[#94A3B8] border border-white/10 hover:text-[#F1F5F9]'
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Categories ({categories.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('ads')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'ads'
              ? 'bg-[#B8FF2C] text-[#0B0E14]'
              : 'bg-[#131823] text-[#94A3B8] border border-white/10 hover:text-[#F1F5F9]'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Aside Advertisements ({ads.length})</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-[#B8FF2C]/10 border-[#B8FF2C]/30 text-[#B8FF2C]'
              : 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: GAMES & EMBEDS */}
      {tab === 'games' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={saveGame}
            className="lg:col-span-5 rounded-xl bg-[#131823] border border-white/10 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-[#F1F5F9]">
                {editingGameId ? 'Edit Game' : 'Embed New Browser Game'}
              </h2>
              {editingGameId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingGameId(null);
                    setGameForm({
                      title: '',
                      categoryId: categories[0]?.id || '',
                      description: '',
                      embedUrl: '',
                      thumbnailUrl: ARTWORK_PRESETS[0].url,
                      controlsHint: '',
                      seoKeywords: '',
                      featured: false,
                      isActive: true,
                    });
                  }}
                  className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Game Title</label>
              <input
                type="text"
                required
                value={gameForm.title}
                onChange={(e) => setGameForm({ ...gameForm, title: e.target.value })}
                placeholder="e.g. Metal Slug X Tribute"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Category</label>
              <select
                required
                value={gameForm.categoryId}
                onChange={(e) => setGameForm({ ...gameForm, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">
                Embed Game URL or &lt;iframe&gt; Code
              </label>
              <input
                type="text"
                value={gameForm.embedUrl}
                onChange={(e) => setGameForm({ ...gameForm, embedUrl: e.target.value })}
                placeholder="https://... or paste <iframe src='...'>"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Cover Artwork URL</label>
              <input
                type="text"
                required
                value={gameForm.thumbnailUrl}
                onChange={(e) => setGameForm({ ...gameForm, thumbnailUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9] mb-2"
              />
              <div className="flex flex-wrap gap-1.5">
                {ARTWORK_PRESETS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setGameForm({ ...gameForm, thumbnailUrl: p.url })}
                    className="px-2 py-1 rounded bg-[#1B2232] text-[11px] text-[#94A3B8] hover:text-[#F1F5F9] border border-white/10 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={gameForm.description}
                onChange={(e) => setGameForm({ ...gameForm, description: e.target.value })}
                placeholder="Describe gameplay, objectives, and upgrades..."
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Controls Guide</label>
                <input
                  type="text"
                  value={gameForm.controlsHint}
                  onChange={(e) => setGameForm({ ...gameForm, controlsHint: e.target.value })}
                  placeholder="WASD + Space"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">SEO Keywords</label>
                <input
                  type="text"
                  value={gameForm.seoKeywords}
                  onChange={(e) => setGameForm({ ...gameForm, seoKeywords: e.target.value })}
                  placeholder="action game, html5 shooter"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-1 text-xs text-[#CBD5E1]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gameForm.featured}
                  onChange={(e) => setGameForm({ ...gameForm, featured: e.target.checked })}
                />
                <span>Featured in Hero</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gameForm.isActive}
                  onChange={(e) => setGameForm({ ...gameForm, isActive: e.target.checked })}
                />
                <span>Published Live</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-sm font-bold hover:brightness-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingGameId ? 'Save Changes' : 'Publish Embedded Game'}</span>
            </button>
          </form>

          {/* Games Inventory Table */}
          <div className="lg:col-span-7 rounded-xl bg-[#131823] border border-white/10 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-[#F1F5F9]">Game Catalog</h2>
              <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                {games.length} total
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {games.map((g) => (
                <div
                  key={g.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={g.thumbnailUrl}
                      alt={g.title}
                      className="w-16 h-12 rounded-md object-cover bg-[#1B2232] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                        {g.title}
                      </div>
                      <div className="text-xs text-[#94A3B8] flex items-center gap-1.5">
                        <span>{g.categoryName}</span>
                        <span>·</span>
                        <span>{g.sourceType === 'builtin' ? 'Built-in' : 'Embed'}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">{g.playCount} plays</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleGameField(g, 'featured')}
                      className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                        g.featured
                          ? 'bg-[#FFB020]/15 border-[#FFB020]/40 text-[#FFB020]'
                          : 'bg-[#0B0E14] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {g.featured ? 'Featured' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleGameField(g, 'isActive')}
                      className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                        g.isActive
                          ? 'bg-[#B8FF2C]/15 border-[#B8FF2C]/40 text-[#B8FF2C]'
                          : 'bg-[#0B0E14] border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      {g.isActive ? 'Live' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${g.title}`}
                      onClick={() => {
                        setEditingGameId(g.id);
                        setGameForm({
                          title: g.title,
                          categoryId: g.categoryId,
                          description: g.description,
                          embedUrl: g.embedUrl || '',
                          thumbnailUrl: g.thumbnailUrl,
                          controlsHint: g.controlsHint,
                          seoKeywords: g.seoKeywords,
                          featured: g.featured,
                          isActive: g.isActive,
                        });
                      }}
                      className="p-2 rounded bg-[#1B2232] text-[#CBD5E1] hover:text-[#F1F5F9] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${g.title}`}
                      onClick={() => removeGame(g.id)}
                      className="p-2 rounded bg-[#1B2232] text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={saveCategory}
            className="lg:col-span-5 rounded-xl bg-[#131823] border border-white/10 p-5 space-y-4"
          >
            <h2 className="text-base font-display font-bold text-[#F1F5F9]">
              {editingCatId ? 'Edit Category' : 'Add Game Category'}
            </h2>
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Category Name</label>
              <input
                type="text"
                required
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="e.g. Zombie Survival"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Description</label>
              <textarea
                rows={2}
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Sort Order</label>
              <input
                type="number"
                value={catForm.sortOrder}
                onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-sm font-bold cursor-pointer"
              >
                {editingCatId ? 'Update Category' : 'Create Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatForm({ name: '', description: '', sortOrder: 10 });
                  }}
                  className="px-4 py-2.5 rounded-lg bg-[#1B2232] text-xs text-[#F1F5F9] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-[#131823] border border-white/10 divide-y divide-white/10">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#F1F5F9]">{c.name}</div>
                  <div className="text-xs text-[#94A3B8]">
                    /{c.slug} · Order {c.sortOrder} · {c.gameCount || 0} games
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(c.id);
                      setCatForm({
                        name: c.name,
                        description: c.description,
                        sortOrder: c.sortOrder,
                      });
                    }}
                    className="p-2 rounded bg-[#1B2232] text-[#CBD5E1] hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCategory(c.id)}
                    className="p-2 rounded bg-[#1B2232] text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ASIDE ADVERTISEMENTS */}
      {tab === 'ads' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={saveAd}
            className="lg:col-span-5 rounded-xl bg-[#131823] border border-white/10 p-5 space-y-4"
          >
            <h2 className="text-base font-display font-bold text-[#F1F5F9]">
              {editingAdId ? 'Edit Aside Advertisement' : 'Create Aside Advertisement'}
            </h2>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">Ad Format</label>
              <select
                value={adForm.format}
                onChange={(e) => setAdForm({ ...adForm, format: e.target.value as AdFormat })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
              >
                <option value="image">Image Banner + Sponsor Link</option>
                <option value="video">Video Ad (MP4 / WebM)</option>
                <option value="html">Custom HTML / AdSense Snippet</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Ad Headline</label>
                <input
                  type="text"
                  required
                  value={adForm.title}
                  onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                  placeholder="Pro Gaming Headset"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Sponsor Name</label>
                <input
                  type="text"
                  value={adForm.sponsorName}
                  onChange={(e) => setAdForm({ ...adForm, sponsorName: e.target.value })}
                  placeholder="SMA Partner"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
            </div>

            {adForm.format !== 'html' ? (
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">
                  {adForm.format === 'video' ? 'Video URL (.mp4 / .webm)' : 'Banner Image URL'}
                </label>
                <input
                  type="text"
                  required
                  value={adForm.mediaUrl}
                  onChange={(e) => setAdForm({ ...adForm, mediaUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">
                  Custom HTML / AdSense Script
                </label>
                <textarea
                  rows={5}
                  required
                  value={adForm.htmlSnippet}
                  onChange={(e) => setAdForm({ ...adForm, htmlSnippet: e.target.value })}
                  placeholder="<div style='...'>...</div>"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-xs font-mono text-[#F1F5F9]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Destination URL</label>
                <input
                  type="text"
                  value={adForm.targetUrl}
                  onChange={(e) => setAdForm({ ...adForm, targetUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">Button Label</label>
                <input
                  type="text"
                  value={adForm.ctaLabel}
                  onChange={(e) => setAdForm({ ...adForm, ctaLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="w-28">
                <label className="block text-xs text-[#CBD5E1] mb-1">Priority</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={adForm.priority}
                  onChange={(e) => setAdForm({ ...adForm, priority: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-[#F1F5F9]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adForm.isActive}
                  onChange={(e) => setAdForm({ ...adForm, isActive: e.target.checked })}
                />
                <span>Play in Aside Panel</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-sm font-bold cursor-pointer"
            >
              {editingAdId ? 'Save Advertisement' : 'Publish to Aside Rail'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-[#131823] border border-white/10 divide-y divide-white/10">
            {ads.map((a) => (
              <div
                key={a.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-semibold text-[#F1F5F9]">{a.title}</div>
                  <div className="text-xs text-[#94A3B8] font-mono tabular-nums mt-0.5">
                    {a.format.toUpperCase()} · Priority #{a.priority} · {a.impressions} views ·{' '}
                    {a.clicks} clicks
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleAdActive(a)}
                    className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                      a.isActive
                        ? 'bg-[#B8FF2C]/15 border-[#B8FF2C]/40 text-[#B8FF2C]'
                        : 'bg-[#0B0E14] border-white/10 text-[#94A3B8]'
                    }`}
                  >
                    {a.isActive ? 'Playing' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAdId(a.id);
                      setAdForm({
                        title: a.title,
                        sponsorName: a.sponsorName,
                        format: a.format,
                        mediaUrl: a.mediaUrl,
                        htmlSnippet: a.htmlSnippet,
                        targetUrl: a.targetUrl || 'https://',
                        ctaLabel: a.ctaLabel,
                        priority: a.priority,
                        isActive: a.isActive,
                      });
                    }}
                    className="p-2 rounded bg-[#1B2232] text-[#CBD5E1] hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAd(a.id)}
                    className="p-2 rounded bg-[#1B2232] text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
