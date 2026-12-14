import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import mongoose, { Schema } from "mongoose";
import type {
  AdFormat,
  AdvertisementDTO,
  BuiltinGameKey,
  CategoryDTO,
  GameDTO,
  GameSourceType,
} from "../src/types";
import { SEED_ADS, SEED_CATEGORIES, SEED_GAMES } from "./seed";

// Mongoose Schemas for MongoDB Atlas MERN Persistence
const CategorySchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, maxlength: 80 },
    description: { type: String, default: "", maxlength: 240 },
    sortOrder: { type: Number, default: 10 },
  },
  { timestamps: true },
);

const GameSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, maxlength: 100 },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    description: { type: String, required: true, maxlength: 1200 },
    sourceType: { type: String, enum: ["builtin", "embed"], required: true },
    builtinKey: { type: String, default: "" },
    embedUrl: { type: String, default: "", maxlength: 1000 },
    thumbnailUrl: { type: String, required: true, maxlength: 1000 },
    controlsHint: { type: String, default: "", maxlength: 300 },
    featured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    playCount: { type: Number, default: 0 },
    seoKeywords: { type: String, default: "", maxlength: 400 },
  },
  { timestamps: true },
);

const AdvertisementSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 100 },
    sponsorName: { type: String, default: "Sponsor", maxlength: 80 },
    format: { type: String, enum: ["image", "video", "html"], required: true },
    mediaUrl: { type: String, default: "", maxlength: 1000 },
    htmlSnippet: { type: String, default: "", maxlength: 8000 },
    targetUrl: { type: String, default: "", maxlength: 1000 },
    ctaLabel: { type: String, default: "Visit Sponsor", maxlength: 40 },
    priority: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const AdminConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    passcodeHash: { type: String, required: true },
  },
  { timestamps: true },
);

const CategoryModel =
  mongoose.models.Category || mongoose.model("Category", CategorySchema);
const GameModel = mongoose.models.Game || mongoose.model("Game", GameSchema);
const AdvertisementModel =
  mongoose.models.Advertisement ||
  mongoose.model("Advertisement", AdvertisementSchema);
const AdminConfigModel =
  mongoose.models.AdminConfig ||
  mongoose.model("AdminConfig", AdminConfigSchema);

interface LocalStoreData {
  categories: CategoryDTO[];
  games: GameDTO[];
  ads: AdvertisementDTO[];
  adminPasscodeHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const LOCAL_STORE_PATH = path.join(DATA_DIR, "sma-arcade-store.json");

let storageMode: "mongodb" | "local-fallback" = "local-fallback";
let localStore: LocalStoreData | null = null;

function createSeedLocalStore(): LocalStoreData {
  const now = new Date().toISOString();
  const categories: CategoryDTO[] = SEED_CATEGORIES.map((c) => ({
    id: crypto.randomUUID(),
    name: c.name,
    slug: c.slug,
    description: c.description,
    sortOrder: c.sortOrder,
  }));

  const slugToId = new Map(categories.map((c) => [c.slug, c.id]));

  const games: GameDTO[] = SEED_GAMES.map((g) => ({
    id: crypto.randomUUID(),
    title: g.title,
    slug: g.slug,
    categoryId: slugToId.get(g.categorySlug) || categories[0].id,
    description: g.description,
    sourceType: g.sourceType,
    builtinKey: g.builtinKey || "",
    embedUrl: g.embedUrl || "",
    thumbnailUrl: g.thumbnailUrl,
    controlsHint: g.controlsHint,
    featured: g.featured,
    isActive: g.isActive,
    playCount: g.playCount,
    seoKeywords: g.seoKeywords,
    createdAt: now,
    updatedAt: now,
  }));

  const ads: AdvertisementDTO[] = SEED_ADS.map((a) => ({
    id: crypto.randomUUID(),
    title: a.title,
    sponsorName: a.sponsorName,
    format: a.format,
    mediaUrl: a.mediaUrl,
    htmlSnippet: a.htmlSnippet,
    targetUrl: a.targetUrl,
    ctaLabel: a.ctaLabel,
    priority: a.priority,
    isActive: a.isActive,
    impressions: a.impressions,
    clicks: a.clicks,
    createdAt: now,
  }));

  return { categories, games, ads, adminPasscodeHash: null };
}

function loadLocalStore(): LocalStoreData {
  if (localStore) return localStore;
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as LocalStoreData;
      if (
        Array.isArray(parsed.categories) &&
        Array.isArray(parsed.games) &&
        Array.isArray(parsed.ads)
      ) {
        localStore = parsed;
        return localStore;
      }
    }
  } catch {
    // Recreate seed store if corrupt
  }
  localStore = createSeedLocalStore();
  saveLocalStore(localStore);
  return localStore;
}

function saveLocalStore(data: LocalStoreData): void {
  localStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn(
      "Unable to write local fallback store to disk; keeping in-memory:",
      err,
    );
  }
}

async function seedMongoIfEmpty(): Promise<void> {
  const catCount = await CategoryModel.countDocuments();
  if (catCount === 0) {
    const insertedCats = await CategoryModel.insertMany(SEED_CATEGORIES);
    const slugToId = new Map<string, string>();
    for (const c of insertedCats) {
      slugToId.set(c.slug, String(c._id));
    }
    const gameDocs = SEED_GAMES.map((g) => ({
      title: g.title,
      slug: g.slug,
      categoryId: slugToId.get(g.categorySlug) || insertedCats[0]._id,
      description: g.description,
      sourceType: g.sourceType,
      builtinKey: g.builtinKey || "",
      embedUrl: g.embedUrl || "",
      thumbnailUrl: g.thumbnailUrl,
      controlsHint: g.controlsHint,
      featured: g.featured,
      isActive: g.isActive,
      playCount: g.playCount,
      seoKeywords: g.seoKeywords,
    }));
    await GameModel.insertMany(gameDocs);
  }

  const adCount = await AdvertisementModel.countDocuments();
  if (adCount === 0) {
    await AdvertisementModel.insertMany(SEED_ADS);
  }
}

export async function initDatabase(): Promise<"mongodb" | "local-fallback"> {
  const mongoUri = process.env.MONGODB_URI?.trim();

  // Production must ALWAYS use MongoDB.
  const requireMongo =
    process.env.NODE_ENV === "production" ||
    process.env.REQUIRE_MONGODB === "true";

  if (!mongoUri) {
    if (requireMongo) {
      throw new Error(
        "MONGODB_URI is missing. Production cannot start without MongoDB.",
      );
    }

    console.warn("MONGODB_URI missing. Using local development storage.");
    storageMode = "local-fallback";
    loadLocalStore();
    return storageMode;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    // Seed only when the relevant collections are empty.
    await seedMongoIfEmpty();

    storageMode = "mongodb";

    console.log("Connected to MongoDB Atlas successfully.");
    console.log("Storage mode: MongoDB (persistent)");

    return storageMode;
  } catch (err) {
    console.error("MongoDB connection failed:", (err as Error).message);

    if (requireMongo) {
      await mongoose.disconnect().catch(() => undefined);

      throw new Error(
        "Production startup aborted: MongoDB is unavailable. No local fallback will be used.",
      );
    }

    console.warn("Using local development fallback.");

    storageMode = "local-fallback";
    loadLocalStore();

    return storageMode;
  }
}

export function getStorageMode(): "mongodb" | "local-fallback" {
  return storageMode;
}

// --- Admin Config ---

export async function getStoredAdminHash(): Promise<string | null> {
  if (storageMode === "mongodb") {
    const doc = await AdminConfigModel.findOne({ key: "primary-admin" }).lean();
    return doc
      ? String((doc as { passcodeHash?: string }).passcodeHash || "")
      : null;
  }
  return loadLocalStore().adminPasscodeHash;
}

export async function setStoredAdminHashIfEmpty(
  passcodeHash: string,
): Promise<boolean> {
  if (storageMode === "mongodb") {
    const existing = await AdminConfigModel.findOne({ key: "primary-admin" });
    if (existing) return false;
    await AdminConfigModel.create({ key: "primary-admin", passcodeHash });
    return true;
  }
  const store = loadLocalStore();
  if (store.adminPasscodeHash) return false;
  store.adminPasscodeHash = passcodeHash;
  saveLocalStore(store);
  return true;
}

// --- Categories ---

export async function listCategories(): Promise<CategoryDTO[]> {
  if (storageMode === "mongodb") {
    const [cats, games] = await Promise.all([
      CategoryModel.find().sort({ sortOrder: 1, name: 1 }).lean(),
      GameModel.find({ isActive: true }).select("categoryId").lean(),
    ]);
    const counts = new Map<string, number>();
    for (const g of games) {
      const cid = String((g as { categoryId: unknown }).categoryId);
      counts.set(cid, (counts.get(cid) || 0) + 1);
    }
    return cats.map((c) => {
      const id = String(c._id);
      return {
        id,
        name: String(c.name),
        slug: String(c.slug),
        description: String(c.description || ""),
        sortOrder: Number(c.sortOrder ?? 10),
        gameCount: counts.get(id) || 0,
      };
    });
  }

  const store = loadLocalStore();
  return [...store.categories]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((c) => ({
      ...c,
      gameCount: store.games.filter((g) => g.isActive && g.categoryId === c.id)
        .length,
    }));
}

export async function createCategory(input: {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}): Promise<CategoryDTO> {
  if (storageMode === "mongodb") {
    const created = await CategoryModel.create(input);
    return {
      id: String(created._id),
      name: String(created.name),
      slug: String(created.slug),
      description: String(created.description || ""),
      sortOrder: Number(created.sortOrder ?? 10),
      gameCount: 0,
    };
  }

  const store = loadLocalStore();
  if (store.categories.some((c) => c.slug === input.slug)) {
    throw new Error("A category with this slug already exists.");
  }
  const created: CategoryDTO = {
    id: crypto.randomUUID(),
    name: input.name,
    slug: input.slug,
    description: input.description,
    sortOrder: input.sortOrder,
    gameCount: 0,
  };
  store.categories.push(created);
  saveLocalStore(store);
  return created;
}

export async function updateCategory(
  id: string,
  patch: Partial<{
    name: string;
    slug: string;
    description: string;
    sortOrder: number;
  }>,
): Promise<CategoryDTO | null> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id)) return null;
    const updated = await CategoryModel.findByIdAndUpdate(
      id,
      { $set: patch },
      { new: true },
    ).lean();
    if (!updated) return null;
    return {
      id: String(updated._id),
      name: String(updated.name),
      slug: String(updated.slug),
      description: String(updated.description || ""),
      sortOrder: Number(updated.sortOrder ?? 10),
    };
  }

  const store = loadLocalStore();
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  store.categories[idx] = { ...store.categories[idx], ...patch };
  saveLocalStore(store);
  return store.categories[idx];
}

export async function deleteCategory(
  id: string,
): Promise<{ ok: boolean; reason?: string }> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id))
      return { ok: false, reason: "Invalid category ID." };
    const used = await GameModel.countDocuments({ categoryId: id });
    if (used > 0) {
      return {
        ok: false,
        reason: "Move or delete games in this category before removing it.",
      };
    }
    const deleted = await CategoryModel.findByIdAndDelete(id);
    return { ok: Boolean(deleted) };
  }

  const store = loadLocalStore();
  if (store.games.some((g) => g.categoryId === id)) {
    return {
      ok: false,
      reason: "Move or delete games in this category before removing it.",
    };
  }
  const before = store.categories.length;
  store.categories = store.categories.filter((c) => c.id !== id);
  if (store.categories.length === before)
    return { ok: false, reason: "Category not found." };
  saveLocalStore(store);
  return { ok: true };
}

// --- Games ---

export async function listGames(
  options: { includeInactive?: boolean } = {},
): Promise<GameDTO[]> {
  if (storageMode === "mongodb") {
    const query = options.includeInactive ? {} : { isActive: true };
    const [games, cats] = await Promise.all([
      GameModel.find(query)
        .sort({ featured: -1, playCount: -1, createdAt: -1 })
        .lean(),
      CategoryModel.find().lean(),
    ]);
    const catMap = new Map(cats.map((c) => [String(c._id), c]));
    return games.map((g) => {
      const cat = catMap.get(String(g.categoryId));
      return {
        id: String(g._id),
        title: String(g.title),
        slug: String(g.slug),
        categoryId: String(g.categoryId),
        categoryName: cat ? String(cat.name) : "Uncategorized",
        categorySlug: cat ? String(cat.slug) : "uncategorized",
        description: String(g.description),
        sourceType: g.sourceType as GameSourceType,
        builtinKey: (g.builtinKey || "") as BuiltinGameKey | "",
        embedUrl: String(g.embedUrl || ""),
        thumbnailUrl: String(g.thumbnailUrl),
        controlsHint: String(g.controlsHint || ""),
        featured: Boolean(g.featured),
        isActive: Boolean(g.isActive),
        playCount: Number(g.playCount || 0),
        seoKeywords: String(g.seoKeywords || ""),
        createdAt: new Date(g.createdAt as string | Date).toISOString(),
        updatedAt: new Date(g.updatedAt as string | Date).toISOString(),
      };
    });
  }

  const store = loadLocalStore();
  const catMap = new Map(store.categories.map((c) => [c.id, c]));
  return store.games
    .filter((g) => options.includeInactive || g.isActive)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) || b.playCount - a.playCount,
    )
    .map((g) => {
      const cat = catMap.get(g.categoryId);
      return {
        ...g,
        categoryName: cat?.name || "Uncategorized",
        categorySlug: cat?.slug || "uncategorized",
      };
    });
}

export async function createGame(input: {
  title: string;
  slug: string;
  categoryId: string;
  description: string;
  sourceType: GameSourceType;
  builtinKey?: BuiltinGameKey | "";
  embedUrl?: string;
  thumbnailUrl: string;
  controlsHint: string;
  featured: boolean;
  isActive: boolean;
  seoKeywords: string;
}): Promise<GameDTO> {
  if (storageMode === "mongodb") {
    const created = await GameModel.create({
      ...input,
      playCount: 0,
    });
    const cat = await CategoryModel.findById(created.categoryId).lean();
    return {
      id: String(created._id),
      title: String(created.title),
      slug: String(created.slug),
      categoryId: String(created.categoryId),
      categoryName: cat ? String(cat.name) : "Uncategorized",
      categorySlug: cat ? String(cat.slug) : "uncategorized",
      description: String(created.description),
      sourceType: created.sourceType as GameSourceType,
      builtinKey: (created.builtinKey || "") as BuiltinGameKey | "",
      embedUrl: String(created.embedUrl || ""),
      thumbnailUrl: String(created.thumbnailUrl),
      controlsHint: String(created.controlsHint || ""),
      featured: Boolean(created.featured),
      isActive: Boolean(created.isActive),
      playCount: Number(created.playCount || 0),
      seoKeywords: String(created.seoKeywords || ""),
      createdAt: new Date(created.createdAt).toISOString(),
      updatedAt: new Date(created.updatedAt).toISOString(),
    };
  }

  const store = loadLocalStore();
  if (store.games.some((g) => g.slug === input.slug)) {
    throw new Error("A game with this slug already exists.");
  }
  const now = new Date().toISOString();
  const cat = store.categories.find((c) => c.id === input.categoryId);
  const created: GameDTO = {
    id: crypto.randomUUID(),
    title: input.title,
    slug: input.slug,
    categoryId: input.categoryId,
    categoryName: cat?.name || "Uncategorized",
    categorySlug: cat?.slug || "uncategorized",
    description: input.description,
    sourceType: input.sourceType,
    builtinKey: input.builtinKey || "",
    embedUrl: input.embedUrl || "",
    thumbnailUrl: input.thumbnailUrl,
    controlsHint: input.controlsHint,
    featured: input.featured,
    isActive: input.isActive,
    playCount: 0,
    seoKeywords: input.seoKeywords,
    createdAt: now,
    updatedAt: now,
  };
  store.games.unshift(created);
  saveLocalStore(store);
  return created;
}

export async function updateGame(
  id: string,
  patch: Partial<{
    title: string;
    slug: string;
    categoryId: string;
    description: string;
    sourceType: GameSourceType;
    builtinKey: BuiltinGameKey | "";
    embedUrl: string;
    thumbnailUrl: string;
    controlsHint: string;
    featured: boolean;
    isActive: boolean;
    seoKeywords: string;
  }>,
): Promise<GameDTO | null> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id)) return null;
    const updated = await GameModel.findByIdAndUpdate(
      id,
      { $set: patch },
      { new: true },
    ).lean();
    if (!updated) return null;
    const cat = await CategoryModel.findById(updated.categoryId).lean();
    return {
      id: String(updated._id),
      title: String(updated.title),
      slug: String(updated.slug),
      categoryId: String(updated.categoryId),
      categoryName: cat ? String(cat.name) : "Uncategorized",
      categorySlug: cat ? String(cat.slug) : "uncategorized",
      description: String(updated.description),
      sourceType: updated.sourceType as GameSourceType,
      builtinKey: (updated.builtinKey || "") as BuiltinGameKey | "",
      embedUrl: String(updated.embedUrl || ""),
      thumbnailUrl: String(updated.thumbnailUrl),
      controlsHint: String(updated.controlsHint || ""),
      featured: Boolean(updated.featured),
      isActive: Boolean(updated.isActive),
      playCount: Number(updated.playCount || 0),
      seoKeywords: String(updated.seoKeywords || ""),
      createdAt: new Date(updated.createdAt as string | Date).toISOString(),
      updatedAt: new Date(updated.updatedAt as string | Date).toISOString(),
    };
  }

  const store = loadLocalStore();
  const idx = store.games.findIndex((g) => g.id === id);
  if (idx === -1) return null;
  const merged = {
    ...store.games[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  const cat = store.categories.find((c) => c.id === merged.categoryId);
  merged.categoryName = cat?.name || "Uncategorized";
  merged.categorySlug = cat?.slug || "uncategorized";
  store.games[idx] = merged;
  saveLocalStore(store);
  return merged;
}

export async function deleteGame(id: string): Promise<boolean> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id)) return false;
    const deleted = await GameModel.findByIdAndDelete(id);
    return Boolean(deleted);
  }
  const store = loadLocalStore();
  const before = store.games.length;
  store.games = store.games.filter((g) => g.id !== id);
  if (store.games.length === before) return false;
  saveLocalStore(store);
  return true;
}

export async function incrementGamePlayCount(
  slugOrId: string,
): Promise<number | null> {
  if (storageMode === "mongodb") {
    const query = mongoose.isValidObjectId(slugOrId)
      ? { $or: [{ _id: slugOrId }, { slug: slugOrId }] }
      : { slug: slugOrId };
    const updated = await GameModel.findOneAndUpdate(
      query,
      { $inc: { playCount: 1 } },
      { new: true },
    ).lean();
    return updated ? Number(updated.playCount || 0) : null;
  }

  const store = loadLocalStore();
  const game = store.games.find(
    (g) => g.id === slugOrId || g.slug === slugOrId,
  );
  if (!game) return null;
  game.playCount += 1;
  saveLocalStore(store);
  return game.playCount;
}

// --- Advertisements ---

export async function listAds(
  options: { includeInactive?: boolean } = {},
): Promise<AdvertisementDTO[]> {
  if (storageMode === "mongodb") {
    const query = options.includeInactive ? {} : { isActive: true };
    const docs = await AdvertisementModel.find(query)
      .sort({ priority: 1, createdAt: -1 })
      .lean();
    return docs.map((a) => ({
      id: String(a._id),
      title: String(a.title),
      sponsorName: String(a.sponsorName || "Sponsor"),
      format: a.format as AdFormat,
      mediaUrl: String(a.mediaUrl || ""),
      htmlSnippet: String(a.htmlSnippet || ""),
      targetUrl: String(a.targetUrl || ""),
      ctaLabel: String(a.ctaLabel || "Visit Sponsor"),
      priority: Number(a.priority || 1),
      isActive: Boolean(a.isActive),
      impressions: Number(a.impressions || 0),
      clicks: Number(a.clicks || 0),
      createdAt: new Date(a.createdAt as string | Date).toISOString(),
    }));
  }

  const store = loadLocalStore();
  return store.ads
    .filter((a) => options.includeInactive || a.isActive)
    .sort((a, b) => a.priority - b.priority);
}

export async function createAd(input: {
  title: string;
  sponsorName: string;
  format: AdFormat;
  mediaUrl: string;
  htmlSnippet: string;
  targetUrl: string;
  ctaLabel: string;
  priority: number;
  isActive: boolean;
}): Promise<AdvertisementDTO> {
  if (storageMode === "mongodb") {
    const created = await AdvertisementModel.create({
      ...input,
      impressions: 0,
      clicks: 0,
    });
    return {
      id: String(created._id),
      title: String(created.title),
      sponsorName: String(created.sponsorName || "Sponsor"),
      format: created.format as AdFormat,
      mediaUrl: String(created.mediaUrl || ""),
      htmlSnippet: String(created.htmlSnippet || ""),
      targetUrl: String(created.targetUrl || ""),
      ctaLabel: String(created.ctaLabel || "Visit Sponsor"),
      priority: Number(created.priority || 1),
      isActive: Boolean(created.isActive),
      impressions: 0,
      clicks: 0,
      createdAt: new Date(created.createdAt).toISOString(),
    };
  }

  const store = loadLocalStore();
  const created: AdvertisementDTO = {
    id: crypto.randomUUID(),
    ...input,
    impressions: 0,
    clicks: 0,
    createdAt: new Date().toISOString(),
  };
  store.ads.push(created);
  saveLocalStore(store);
  return created;
}

export async function updateAd(
  id: string,
  patch: Partial<{
    title: string;
    sponsorName: string;
    format: AdFormat;
    mediaUrl: string;
    htmlSnippet: string;
    targetUrl: string;
    ctaLabel: string;
    priority: number;
    isActive: boolean;
  }>,
): Promise<AdvertisementDTO | null> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id)) return null;
    const updated = await AdvertisementModel.findByIdAndUpdate(
      id,
      { $set: patch },
      { new: true },
    ).lean();
    if (!updated) return null;
    return {
      id: String(updated._id),
      title: String(updated.title),
      sponsorName: String(updated.sponsorName || "Sponsor"),
      format: updated.format as AdFormat,
      mediaUrl: String(updated.mediaUrl || ""),
      htmlSnippet: String(updated.htmlSnippet || ""),
      targetUrl: String(updated.targetUrl || ""),
      ctaLabel: String(updated.ctaLabel || "Visit Sponsor"),
      priority: Number(updated.priority || 1),
      isActive: Boolean(updated.isActive),
      impressions: Number(updated.impressions || 0),
      clicks: Number(updated.clicks || 0),
      createdAt: new Date(updated.createdAt as string | Date).toISOString(),
    };
  }

  const store = loadLocalStore();
  const idx = store.ads.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  store.ads[idx] = { ...store.ads[idx], ...patch };
  saveLocalStore(store);
  return store.ads[idx];
}

export async function deleteAd(id: string): Promise<boolean> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id)) return false;
    const deleted = await AdvertisementModel.findByIdAndDelete(id);
    return Boolean(deleted);
  }
  const store = loadLocalStore();
  const before = store.ads.length;
  store.ads = store.ads.filter((a) => a.id !== id);
  if (store.ads.length === before) return false;
  saveLocalStore(store);
  return true;
}

export async function trackAdMetric(
  id: string,
  metric: "impressions" | "clicks",
): Promise<void> {
  if (storageMode === "mongodb") {
    if (!mongoose.isValidObjectId(id)) return;
    await AdvertisementModel.findByIdAndUpdate(id, { $inc: { [metric]: 1 } });
    return;
  }
  const store = loadLocalStore();
  const ad = store.ads.find((a) => a.id === id);
  if (ad) {
    ad[metric] += 1;
    saveLocalStore(store);
  }
}
