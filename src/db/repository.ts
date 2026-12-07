import fs from 'fs';
import path from 'path';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';

const firebaseConfig = {
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID || process.env.FIREBASE_APP_ID,
  apiKey: process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || process.env.FIREBASE_AUTH_DOMAIN,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || process.env.FIREBASE_MESSAGING_SENDER_ID,
  measurementId:
    process.env.VITE_FIREBASE_MEASUREMENT_ID || process.env.FIREBASE_MEASUREMENT_ID || undefined,
};

// Initialize Firebase Client App for Firestore SDK operations
const firebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

export const firestoreDb = getFirestore(firebaseApp);

export interface ProfileRecord {
  id: string;
  email: string;
  displayName: string;
  role: 'buyer' | 'admin';
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryRecord {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  createdAt: Date;
}

export interface PromptMediaItem {
  id?: number;
  promptId?: number;
  mediaType: string;
  mediaUrl: string;
  posterUrl?: string | null;
  caption?: string | null;
  sortOrder: number;
}

export interface PromptRecord {
  id: number;
  title: string;
  slug: string;
  description: string;
  fullPrompt: string;
  previewText: string;
  coverImageUrl: string;
  categoryId: number;
  categoryName?: string;
  categorySlug?: string;
  supportedModel: string;
  difficultyLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  useCase: string;
  collectionName: string | null;
  accessType: 'free' | 'pro';
  status: 'draft' | 'published' | 'archived';
  isFeatured: boolean;
  isTrending: boolean;
  copyCount: number;
  viewCount: number;
  media: PromptMediaItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionRecord {
  id: number;
  userId: string;
  planType: 'pro_monthly' | 'one_day_pass';
  status: 'active' | 'cancelled' | 'expired';
  autoRenew: boolean;
  startedAt: Date;
  expiresAt: Date;
  paymentReference: string | null;
  createdAt: Date;
}

export interface PurchaseRecord {
  id: number;
  userId: string;
  productType: 'pro_monthly' | 'one_day_pass';
  productReference: string;
  amount: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentReference: string | null;
  createdAt: Date;
}

export interface PaymentTransactionRecord {
  id: number;
  userId: string;
  productType: 'pro_monthly' | 'one_day_pass';
  amount: number;
  currency: string;
  provider: string;
  providerOrderId: string;
  providerPaymentId: string | null;
  providerEventId?: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PricingConfig {
  freeUsd: number;
  proMonthlyUsd: number;
  oneDayPassUsd: number;
  oneDayPassHours: number;
  labels: {
    free: string;
    pro: string;
    oneDayPass: string;
  };
}

export interface AccessStatusSummary {
  hasActiveAccess: boolean;
  activePlan: 'pro_monthly' | 'one_day_pass' | 'admin' | 'free';
  activeSubscription: SubscriptionRecord | null;
  expiredOneDayPass: SubscriptionRecord | null;
  serverNow: string;
}

// ===============================================================
// Local Seed Data & In-Memory / File Storage with Firestore Sync
// ===============================================================

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'firestore-cache.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

const INITIAL_CATEGORIES: CategoryRecord[] = [
  {
    id: 1,
    name: 'Cinema Architecture',
    slug: 'cinema-architecture',
    description: 'Anamorphic architectural films and atmospheric coastal landscapes.',
    sortOrder: 1,
    createdAt: new Date('2026-01-01'),
  },
  {
    id: 2,
    name: 'Commercial Studio',
    slug: 'commercial-studio',
    description: 'Tabletop fragrance macros, hardware industrial renders, and gallery branding.',
    sortOrder: 2,
    createdAt: new Date('2026-01-01'),
  },
  {
    id: 3,
    name: 'Editorial Light',
    slug: 'editorial-light',
    description: 'Medium-format fashion lookbooks and chiaroscuro botanical fine art.',
    sortOrder: 3,
    createdAt: new Date('2026-01-01'),
  },
  {
    id: 4,
    name: 'Industrial Hardware',
    slug: 'industrial-hardware',
    description: 'Precision milled prototypes, aerodynamic wind-tunnels, and aerospace components.',
    sortOrder: 4,
    createdAt: new Date('2026-01-01'),
  },
  {
    id: 5,
    name: 'Sculptural Branding',
    slug: 'sculptural-branding',
    description: 'Brutalist monolith typography, textured basalt seals, and minimalist identities.',
    sortOrder: 5,
    createdAt: new Date('2026-01-01'),
  },
];

const INITIAL_PROMPTS: PromptRecord[] = [
  {
    id: 1,
    title: 'Nordic Monolith Anamorphic Film',
    slug: 'nordic-monolith-anamorphic',
    description: 'Cinematic 35mm anamorphic wide shot of a brutalist granite monolith emerging from icy Nordic fjord waters.',
    fullPrompt: 'Cinematic 35mm anamorphic wide shot, brutalist weathered granite monolith emerging from icy Nordic fjord waters, early morning sub-zero fog, diffuse cold blue overcast light, low tide mirror reflections, Hasselblad H6D-100c aesthetic, subtle lens flare, film grain, atmospheric depth, cinematic realism, 8k resolution.',
    previewText: 'Cinematic 35mm anamorphic wide shot, brutalist weathered granite monolith emerging from icy Nordic fjord...',
    coverImageUrl: '/src/assets/images/hero_nordic_monolith_1795598789085.jpg',
    categoryId: 1,
    supportedModel: 'Sora 2',
    difficultyLevel: 'Intermediate',
    useCase: 'Cinematic Concept Art & Film Establishing Shots',
    collectionName: 'Cinema Architecture',
    accessType: 'pro',
    status: 'published',
    isFeatured: true,
    isTrending: true,
    copyCount: 142,
    viewCount: 1850,
    media: [
      {
        id: 1,
        promptId: 1,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/hero_nordic_monolith_1795598789085.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-02'),
    updatedAt: new Date('2026-01-02'),
  },
  {
    id: 2,
    title: 'Obsidian Fragrance Studio Macro',
    slug: 'obsidian-fragrance-macro',
    description: 'Luxury high-end commercial fragrance bottle carved from fluted raw volcanic obsidian on black quartz sand.',
    fullPrompt: 'Tabletop macro commercial photography, luxury bespoke perfume bottle crafted from fluted obsidian and brushed titanium, resting on wet volcanic sand, fine water droplets misting the glass surface, dramatic directional side rim lighting, deep black shadows, soft champagne highlights, phase one camera quality, f/4 macro sharpness.',
    previewText: 'Tabletop macro commercial photography, luxury bespoke perfume bottle crafted from fluted obsidian...',
    coverImageUrl: '/src/assets/images/prompt_obsidian_fragrance_1795598792098.jpg',
    categoryId: 2,
    supportedModel: 'Runway Gen-3',
    difficultyLevel: 'Advanced',
    useCase: 'Luxury Product Advertising & Commercial CG',
    collectionName: 'Commercial Studio',
    accessType: 'pro',
    status: 'published',
    isFeatured: true,
    isTrending: true,
    copyCount: 98,
    viewCount: 1240,
    media: [
      {
        id: 2,
        promptId: 2,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_obsidian_fragrance_1795598792098.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-03'),
    updatedAt: new Date('2026-01-03'),
  },
  {
    id: 3,
    title: 'High Couture Chiaroscuro Portrait',
    slug: 'couture-chiaroscuro-portrait',
    description: 'Dramatic medium-format editorial fashion portrait featuring avant-garde pleated silk drape sculpture.',
    fullPrompt: 'Editorial fashion portrait, medium format 80mm lens, model wearing architectural sculptural pleated raw silk hood, extreme chiaroscuro Rembrandt lighting, rich deep velour shadow falloff, subtle skin texture, natural pores, caught in a suspended breeze, muted earth tones, haute couture high fashion aesthetic.',
    previewText: 'Editorial fashion portrait, medium format 80mm lens, model wearing architectural sculptural pleated raw silk...',
    coverImageUrl: '/src/assets/images/prompt_couture_portrait_1795598794788.jpg',
    categoryId: 3,
    supportedModel: 'Midjourney v6.1',
    difficultyLevel: 'Beginner',
    useCase: 'Fashion Lookbooks & Creative Art Direction',
    collectionName: 'Editorial Light',
    accessType: 'free',
    status: 'published',
    isFeatured: false,
    isTrending: true,
    copyCount: 310,
    viewCount: 2950,
    media: [
      {
        id: 3,
        promptId: 3,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_couture_portrait_1795598794788.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-04'),
    updatedAt: new Date('2026-01-04'),
  },
  {
    id: 4,
    title: 'Basalt Pavilion on Dune Coast',
    slug: 'dune-basalt-architectural',
    description: 'Minimalist cantilevered concrete and basalt tea pavilion nestled among desert wind-carved sand dunes.',
    fullPrompt: 'Architectural photography of a low-profile cantilevered black basalt and raw board-formed concrete pavilion perched on crest of golden wind-swept sand dunes, warm low evening golden hour light, long razor shadows, glass reflections of desert horizon, architectural digest editorial cover quality.',
    previewText: 'Architectural photography of a low-profile cantilevered black basalt and raw board-formed concrete pavilion...',
    coverImageUrl: '/src/assets/images/prompt_dune_basalt_1795598796664.jpg',
    categoryId: 1,
    supportedModel: 'Flux 1.1 Pro',
    difficultyLevel: 'Intermediate',
    useCase: 'Modern Architecture & Landscape Visualization',
    collectionName: 'Cinema Architecture',
    accessType: 'pro',
    status: 'published',
    isFeatured: true,
    isTrending: false,
    copyCount: 76,
    viewCount: 910,
    media: [
      {
        id: 4,
        promptId: 4,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_dune_basalt_1795598796664.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-05'),
    updatedAt: new Date('2026-01-05'),
  },
  {
    id: 5,
    title: 'Matte Aluminum Tactile Hardware',
    slug: 'tactile-hardware-industrial',
    description: 'Precision milled audio synthesizer interface with tactile knurled dials and illuminated LED ring meters.',
    fullPrompt: 'Industrial design studio rendering, precision CNC anodized space grey aluminum modular audio control unit, knurled knurling on rotary knobs, tactile orange mechanical switches, micro-perforated cooling grilles, shallow depth of field, softbox diffuse studio lighting, Dieter Rams design ethos.',
    previewText: 'Industrial design studio rendering, precision CNC anodized space grey aluminum modular audio control...',
    coverImageUrl: '/src/assets/images/prompt_tactile_hardware_1795598795980.jpg',
    categoryId: 4,
    supportedModel: 'Kling 1.5',
    difficultyLevel: 'Intermediate',
    useCase: 'Hardware Industrial Design & CMF Presentations',
    collectionName: null,
    accessType: 'free',
    status: 'published',
    isFeatured: false,
    isTrending: false,
    copyCount: 64,
    viewCount: 780,
    media: [
      {
        id: 5,
        promptId: 5,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_tactile_hardware_1795598795980.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-06'),
    updatedAt: new Date('2026-01-06'),
  },
  {
    id: 6,
    title: 'Brutalist Sculptural Identity Monogram',
    slug: 'sculptural-brand-identity',
    description: 'Cast bronze architectural emblem embossed into heavy cotton rag paper in an art gallery catalogue spread.',
    fullPrompt: 'Editorial graphic design mockup, debossed geometric sculptural brand monogram on 600gsm raw off-white cotton cardstock, cast bronze metal medallion, tactile paper grain texture, overhead soft museum light, minimal layout, elegant typography accents, Pentagram studio branding presentation.',
    previewText: 'Editorial graphic design mockup, debossed geometric sculptural brand monogram on 600gsm raw off-white cotton...',
    coverImageUrl: '/src/assets/images/prompt_sculptural_brand_1795598791720.jpg',
    categoryId: 5,
    supportedModel: 'Midjourney v6.1',
    difficultyLevel: 'Beginner',
    useCase: 'Brand Identity & Luxury Print Design',
    collectionName: 'Commercial Studio',
    accessType: 'pro',
    status: 'published',
    isFeatured: false,
    isTrending: true,
    copyCount: 112,
    viewCount: 1430,
    media: [
      {
        id: 6,
        promptId: 6,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_sculptural_brand_1795598791720.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-07'),
    updatedAt: new Date('2026-01-07'),
  },
  {
    id: 7,
    title: 'Aerodynamic Wind Tunnel Supercar',
    slug: 'wind-tunnel-prototype',
    description: 'Next-generation electric hypercar aerodynamic validation test in a dark aerospace wind tunnel with smoke streams.',
    fullPrompt: 'Aerospace wind tunnel test, full-scale sculpted carbon fibre electric hypercar prototype, glowing neon laminar green and cyan smoke flow lines tracing aerodynamic contour curves, high-speed shutter frozen particle detail, dramatic backlighting, wet reflective floor, technical telemetry monitors, cinematic realism.',
    previewText: 'Aerospace wind tunnel test, full-scale sculpted carbon fibre electric hypercar prototype, glowing neon laminar...',
    coverImageUrl: '/src/assets/images/prompt_wind_tunnel_car_1795598793316.jpg',
    categoryId: 4,
    supportedModel: 'Sora 2',
    difficultyLevel: 'Advanced',
    useCase: 'Automotive Concept Design & Aerodynamics',
    collectionName: null,
    accessType: 'pro',
    status: 'published',
    isFeatured: true,
    isTrending: true,
    copyCount: 189,
    viewCount: 2410,
    media: [
      {
        id: 7,
        promptId: 7,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_wind_tunnel_car_1795598793316.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-08'),
    updatedAt: new Date('2026-01-08'),
  },
  {
    id: 8,
    title: 'Dark Field Botanical Bloom',
    slug: 'chiaroscuro-botanical-fine-art',
    description: 'Fine art chiaroscuro macro photograph of rare iridescent night-blooming orchid petals unfolding.',
    fullPrompt: 'Fine art botanical photography, single night-blooming black and indigo orchid, delicate velvet petal edges, microscopic pollen grains, subtle internal bioluminescence, velvety pitch-black backdrop, soft directional fiber-optic spotlight, Nick Knight botanical style, sublime stillness, 8k resolution.',
    previewText: 'Fine art botanical photography, single night-blooming black and indigo orchid, delicate velvet petal edges...',
    coverImageUrl: '/src/assets/images/prompt_chiaroscuro_flora_1795598794919.jpg',
    categoryId: 3,
    supportedModel: 'Flux 1.1 Pro',
    difficultyLevel: 'Beginner',
    useCase: 'Fine Art Wall Murals & Exhibition Prints',
    collectionName: 'Editorial Light',
    accessType: 'free',
    status: 'published',
    isFeatured: false,
    isTrending: false,
    copyCount: 220,
    viewCount: 1980,
    media: [
      {
        id: 8,
        promptId: 8,
        mediaType: 'example_image',
        mediaUrl: '/src/assets/images/prompt_chiaroscuro_flora_1795598794919.jpg',
        sortOrder: 0,
      },
    ],
    createdAt: new Date('2026-01-09'),
    updatedAt: new Date('2026-01-09'),
  },
];

interface LocalDatabaseState {
  profiles: Record<string, ProfileRecord>;
  categories: CategoryRecord[];
  prompts: PromptRecord[];
  favorites: Array<{ id: number; userId: string; promptId: number; createdAt: Date }>;
  purchases: PurchaseRecord[];
  subscriptions: SubscriptionRecord[];
  transactions: PaymentTransactionRecord[];
  settings: PricingConfig;
}

function loadState(): LocalDatabaseState {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      const rawProfiles: Record<string, ProfileRecord> = {};
      if (raw.profiles && typeof raw.profiles === 'object') {
        for (const [uid, p] of Object.entries<any>(raw.profiles)) {
          rawProfiles[uid] = {
            ...p,
            createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
            updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          };
        }
      }
      return {
        profiles: rawProfiles,
        categories: (raw.categories || INITIAL_CATEGORIES).map((c: any) => ({
          ...c,
          createdAt: new Date(c.createdAt),
        })),
        prompts: (raw.prompts || INITIAL_PROMPTS).map((p: any) => ({
          ...p,
          createdAt: new Date(p.createdAt),
          updatedAt: new Date(p.updatedAt),
        })),
        favorites: (raw.favorites || []).map((f: any) => ({
          ...f,
          createdAt: new Date(f.createdAt),
        })),
        purchases: (raw.purchases || []).map((p: any) => ({
          ...p,
          createdAt: new Date(p.createdAt),
        })),
        subscriptions: (raw.subscriptions || []).map((s: any) => ({
          ...s,
          startedAt: new Date(s.startedAt),
          expiresAt: new Date(s.expiresAt),
          createdAt: new Date(s.createdAt),
        })),
        transactions: (raw.transactions || []).map((t: any) => ({
          ...t,
          createdAt: new Date(t.createdAt),
          updatedAt: new Date(t.updatedAt),
        })),
        settings: raw.settings || {
          freeUsd: 0,
          proMonthlyUsd: 49,
          oneDayPassUsd: 9.9,
          oneDayPassHours: 24,
          labels: {
            free: 'Free',
            pro: 'Pro',
            oneDayPass: 'One-Day Pro Pass',
          },
        },
      };
    } catch {
      // fallback
    }
  }

  return {
    profiles: {},
    categories: INITIAL_CATEGORIES,
    prompts: INITIAL_PROMPTS,
    favorites: [],
    purchases: [],
    subscriptions: [],
    transactions: [],
    settings: {
      freeUsd: 0,
      proMonthlyUsd: 49,
      oneDayPassUsd: 9.9,
      oneDayPassHours: 24,
      labels: {
        free: 'Free',
        pro: 'Pro',
        oneDayPass: 'One-Day Pro Pass',
      },
    },
  };
}

const state = loadState();

function persistState() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('Failed to persist local cache:', err);
  }
}

// ===============================================================
// Asynchronous Firestore Sync Helpers (Non-blocking)
// ===============================================================

async function syncDocToFirestore(collectionName: string, docId: string, data: any) {
  try {
    const docRef = doc(firestoreDb, collectionName, docId);
    await setDoc(docRef, JSON.parse(JSON.stringify(data)), { merge: true });
  } catch {
    // Graceful offline/non-blocking when Firestore is provisioning
  }
}

// ===============================================================
// User Profiles & Authentication
// ===============================================================

export async function getOrCreateProfile(input: {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  forceAdmin: boolean;
}): Promise<ProfileRecord> {
  const existing = state.profiles[input.id];
  const now = new Date();
  const nextRole = input.forceAdmin ? 'admin' : existing?.role || 'buyer';

  if (existing) {
    if (
      existing.email !== input.email ||
      existing.displayName !== input.displayName ||
      existing.avatarUrl !== input.avatarUrl ||
      existing.role !== nextRole
    ) {
      existing.email = input.email;
      existing.displayName = input.displayName;
      existing.avatarUrl = input.avatarUrl ?? existing.avatarUrl;
      existing.role = nextRole;
      existing.updatedAt = now;
      persistState();
      syncDocToFirestore('profiles', input.id, existing);
    }
    return existing;
  }

  const profile: ProfileRecord = {
    id: input.id,
    email: input.email,
    displayName: input.displayName,
    role: nextRole,
    avatarUrl: input.avatarUrl,
    createdAt: now,
    updatedAt: now,
  };

  state.profiles[input.id] = profile;
  persistState();
  syncDocToFirestore('profiles', input.id, profile);
  return profile;
}

export async function updateProfileDisplayName(
  id: string,
  displayName: string
): Promise<ProfileRecord | null> {
  const profile = state.profiles[id];
  if (!profile) return null;
  profile.displayName = displayName;
  profile.updatedAt = new Date();
  persistState();
  syncDocToFirestore('profiles', id, profile);
  return profile;
}

export async function updateUserRole(
  targetUserId: string,
  role: 'buyer' | 'admin'
): Promise<ProfileRecord | null> {
  const profile = state.profiles[targetUserId];
  if (!profile) return null;
  profile.role = role;
  profile.updatedAt = new Date();
  persistState();
  syncDocToFirestore('profiles', targetUserId, profile);
  return profile;
}

// ===============================================================
// Subscriptions & Access Rights
// ===============================================================

export async function getUserAccessStatus(
  userOrId: string | ProfileRecord,
  roleOverride?: string
): Promise<AccessStatusSummary> {
  const userId = typeof userOrId === 'string' ? userOrId : userOrId?.id;
  const profile =
    typeof userOrId === 'object' && userOrId !== null
      ? userOrId
      : state.profiles[userId];
  const role = roleOverride || profile?.role;
  const now = new Date();

  if (role === 'admin') {
    return {
      hasActiveAccess: true,
      activePlan: 'admin',
      activeSubscription: null,
      expiredOneDayPass: null,
      serverNow: now.toISOString(),
    };
  }

  const userSubs = state.subscriptions.filter((s) => s.userId === userId);
  const activeMonthly = userSubs.find(
    (s) =>
      s.planType === 'pro_monthly' &&
      (s.status === 'active' || s.status === 'cancelled') &&
      new Date(s.expiresAt) > now
  );

  if (activeMonthly) {
    return {
      hasActiveAccess: true,
      activePlan: 'pro_monthly',
      activeSubscription: activeMonthly,
      expiredOneDayPass: null,
      serverNow: now.toISOString(),
    };
  }

  const activePass = userSubs.find(
    (s) =>
      s.planType === 'one_day_pass' &&
      s.status === 'active' &&
      new Date(s.expiresAt) > now
  );

  if (activePass) {
    return {
      hasActiveAccess: true,
      activePlan: 'one_day_pass',
      activeSubscription: activePass,
      expiredOneDayPass: null,
      serverNow: now.toISOString(),
    };
  }

  const expiredPass = userSubs.find(
    (s) => s.planType === 'one_day_pass' && new Date(s.expiresAt) <= now
  );

  return {
    hasActiveAccess: false,
    activePlan: 'free',
    activeSubscription: null,
    expiredOneDayPass: expiredPass || null,
    serverNow: now.toISOString(),
  };
}

export async function getPricingConfig(): Promise<PricingConfig> {
  return state.settings;
}

export async function updateSiteSettings(input: {
  pricing_free_usd: number;
  pricing_pro_monthly_usd: number;
  pricing_one_day_pass_usd: number;
  pricing_one_day_pass_hours: number;
  label_free: string;
  label_pro: string;
  label_one_day_pass: string;
}): Promise<PricingConfig> {
  state.settings = {
    freeUsd: input.pricing_free_usd,
    proMonthlyUsd: input.pricing_pro_monthly_usd,
    oneDayPassUsd: input.pricing_one_day_pass_usd,
    oneDayPassHours: input.pricing_one_day_pass_hours,
    labels: {
      free: input.label_free,
      pro: input.label_pro,
      oneDayPass: input.label_one_day_pass,
    },
  };
  persistState();
  syncDocToFirestore('siteSettings', 'global', state.settings);
  return state.settings;
}

// ===============================================================
// Categories & Prompts
// ===============================================================

export async function listCategories(): Promise<
  Array<{
    id: number;
    name: string;
    slug: string;
    description: string;
    sortOrder: number;
    promptCount: number;
  }>
> {
  return state.categories
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      sortOrder: c.sortOrder,
      promptCount: state.prompts.filter(
        (p) => p.categoryId === c.id && p.status === 'published'
      ).length,
    }));
}

export async function createCategory(input: {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}): Promise<CategoryRecord> {
  const newId = (state.categories.length > 0 ? Math.max(...state.categories.map((c) => c.id)) : 0) + 1;
  const category: CategoryRecord = {
    id: newId,
    name: input.name,
    slug: input.slug,
    description: input.description || '',
    sortOrder: input.sortOrder || 0,
    createdAt: new Date(),
  };
  state.categories.push(category);
  persistState();
  syncDocToFirestore('categories', String(newId), category);
  return category;
}

export async function updateCategory(
  id: number,
  input: {
    name: string;
    slug: string;
    description: string;
    sortOrder: number;
  }
): Promise<CategoryRecord | null> {
  const cat = state.categories.find((c) => c.id === id);
  if (!cat) return null;
  Object.assign(cat, input);
  persistState();
  syncDocToFirestore('categories', String(id), cat);
  return cat;
}

export async function deleteCategory(id: number): Promise<{ blocked: boolean; deleted?: boolean }> {
  const linked = state.prompts.some((p) => p.categoryId === id);
  if (linked) return { blocked: true };
  const idx = state.categories.findIndex((c) => c.id === id);
  if (idx === -1) return { blocked: false, deleted: false };
  state.categories.splice(idx, 1);
  persistState();
  return { blocked: false, deleted: true };
}

export async function listPublicPrompts(options: {
  categorySlug?: string;
  category?: string;
  model?: string;
  search?: string;
  sort?: 'trending' | 'new' | 'popular' | 'newest';
  accessType?: 'free' | 'pro';
  access?: 'free' | 'pro';
  limit?: number;
  offset?: number;
  featured?: boolean;
  trending?: boolean;
  collection?: string;
}, userId?: string) {
  let filtered = state.prompts.filter((p) => p.status === 'published');

  // Support both categorySlug and category
  const catFilter = options.categorySlug || options.category;
  if (catFilter) {
    const cat = state.categories.find((c) => c.slug === catFilter);
    if (cat) {
      filtered = filtered.filter((p) => p.categoryId === cat.id);
    }
  }

  if (options.model) {
    filtered = filtered.filter(
      (p) => p.supportedModel.toLowerCase() === options.model?.toLowerCase()
    );
  }

  // Support both accessType and access
  const accessFilter = options.accessType || options.access;
  if (accessFilter) {
    filtered = filtered.filter((p) => p.accessType === accessFilter);
  }

  if (options.featured) {
    filtered = filtered.filter((p) => p.isFeatured);
  }

  if (options.trending) {
    filtered = filtered.filter((p) => p.isTrending);
  }

  if (options.collection) {
    filtered = filtered.filter((p) => p.collectionName === options.collection);
  }

  if (options.search) {
    const q = options.search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.supportedModel.toLowerCase().includes(q)
    );
  }

  const sort = options.sort || 'trending';
  if (sort === 'new' || sort === 'newest') {
    filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } else if (sort === 'popular') {
    filtered.sort((a, b) => b.copyCount - a.copyCount);
  } else {
    // Trending — isTrending first, then by copyCount
    filtered.sort((a, b) => {
      if (b.isTrending !== a.isTrending) return (b.isTrending ? 1 : 0) - (a.isTrending ? 1 : 0);
      return b.copyCount - a.copyCount;
    });
  }

  const offset = options.offset || 0;
  if (offset > 0) {
    filtered = filtered.slice(offset);
  }

  if (options.limit && options.limit > 0) {
    filtered = filtered.slice(0, options.limit);
  }

  return filtered.map((p) => {
    const cat = state.categories.find((c) => c.id === p.categoryId);
    const demoVideo = p.media?.find((m) => m.mediaType === 'demo_video');
    const exampleImages = p.media?.filter(
      (m) => m.mediaType === 'example_image' || m.mediaType === 'example_video'
    ) || [];
    const isFavorited = userId
      ? state.favorites.some((f) => f.userId === userId && f.promptId === p.id)
      : false;
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      previewText: p.previewText,
      coverImageUrl: p.coverImageUrl,
      categoryId: p.categoryId,
      categoryName: cat?.name || 'Curated',
      categorySlug: cat?.slug || 'curated',
      supportedModel: p.supportedModel,
      difficultyLevel: p.difficultyLevel,
      useCase: p.useCase,
      collectionName: p.collectionName,
      accessType: p.accessType,
      status: p.status,
      isFeatured: p.isFeatured,
      isTrending: p.isTrending,
      copyCount: p.copyCount,
      viewCount: p.viewCount,
      isFavorited,
      hasDemoVideo: Boolean(demoVideo),
      demoVideoUrl: demoVideo?.mediaUrl || null,
      demoPosterUrl: demoVideo?.posterUrl || p.coverImageUrl,
      exampleCount: exampleImages.length,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    };
  });
}

export async function listSupportedModels(): Promise<string[]> {
  const models = new Set<string>();
  for (const p of state.prompts) {
    if (p.supportedModel) models.add(p.supportedModel);
  }
  return Array.from(models);
}

export async function getPromptDetailBySlug(
  slug: string,
  userOrProfile?: string | ProfileRecord | null
) {
  const prompt = state.prompts.find((p) => p.slug === slug);
  if (!prompt) return null;

  prompt.viewCount += 1;
  persistState();

  const currentUserId =
    typeof userOrProfile === 'string' ? userOrProfile : userOrProfile?.id;
  const userProfile =
    typeof userOrProfile === 'object' && userOrProfile !== null
      ? userOrProfile
      : currentUserId ? state.profiles[currentUserId] : null;

  const category = state.categories.find((c) => c.id === prompt.categoryId);
  const isFavorited = currentUserId
    ? state.favorites.some(
      (f) => f.userId === currentUserId && f.promptId === prompt.id
    )
    : false;

  const now = new Date();
  let canAccessFullPrompt = false;
  let accessState: string;
  let accessExpiresAt: string | null = null;
  let expiredPassAt: string | null = null;

  if (prompt.accessType === 'free') {
    if (!currentUserId) {
      // Not logged in — free prompt needs sign-in
      accessState = 'login_required_free';
      canAccessFullPrompt = false;
    } else {
      // Logged in — free prompt is always accessible
      accessState = 'unlocked_free';
      canAccessFullPrompt = true;
    }
  } else {
    // Pro prompt
    if (!currentUserId) {
      accessState = 'locked_pro';
      canAccessFullPrompt = false;
    } else {
      const role = userProfile?.role;
      if (role === 'admin') {
        accessState = 'unlocked_admin';
        canAccessFullPrompt = true;
      } else {
        const access = await getUserAccessStatus(currentUserId);
        if (access.hasActiveAccess) {
          if (access.activePlan === 'admin') {
            accessState = 'unlocked_admin';
          } else if (access.activePlan === 'one_day_pass') {
            accessState = 'unlocked_pass';
            accessExpiresAt = access.activeSubscription
              ? new Date((access.activeSubscription as any).expiresAt).toISOString()
              : null;
          } else {
            accessState = 'unlocked_pro';
          }
          canAccessFullPrompt = true;
        } else if (access.expiredOneDayPass) {
          accessState = 'expired_pass';
          expiredPassAt = new Date((access.expiredOneDayPass as any).expiresAt).toISOString();
          canAccessFullPrompt = false;
        } else {
          accessState = 'locked_pro';
          canAccessFullPrompt = false;
        }
      }
    }
  }

  return {
    id: prompt.id,
    title: prompt.title,
    slug: prompt.slug,
    description: prompt.description,
    previewText: prompt.previewText,
    coverImageUrl: prompt.coverImageUrl,
    categoryId: prompt.categoryId,
    categoryName: category?.name || 'Curated',
    categorySlug: category?.slug || 'curated',
    supportedModel: prompt.supportedModel,
    difficultyLevel: prompt.difficultyLevel,
    useCase: prompt.useCase,
    collectionName: prompt.collectionName,
    accessType: prompt.accessType,
    status: prompt.status,
    isFeatured: prompt.isFeatured,
    isTrending: prompt.isTrending,
    copyCount: prompt.copyCount,
    viewCount: prompt.viewCount,
    isFavorited,
    // Access control fields (match PromptDetailItem in src/types/mekyo.ts)
    // Keep fullPrompt null in GET /api/prompts/:slug to prevent on-screen inspection,
    // users copy via POST /api/prompts/:id/copy
    fullPrompt: null,
    canAccessFullPrompt,
    accessState,
    accessExpiresAt,
    expiredPassAt,
    serverNow: now.toISOString(),
    media: prompt.media || [],
    createdAt: prompt.createdAt.toISOString(),
    updatedAt: prompt.updatedAt.toISOString(),
  };
}

export async function recordPromptCopy(
  promptId: number,
  userOrProfile?: string | ProfileRecord
): Promise<{ fullPrompt: string } | { forbidden: true } | null> {
  const prompt = state.prompts.find((p) => p.id === promptId);
  if (!prompt) return null;

  // Check access for pro prompts
  if (prompt.accessType === 'pro' && userOrProfile) {
    const access = await getUserAccessStatus(userOrProfile);
    if (!access.hasActiveAccess) {
      return { forbidden: true };
    }
  } else if (prompt.accessType === 'pro' && !userOrProfile) {
    return { forbidden: true };
  }

  prompt.copyCount += 1;
  persistState();
  syncDocToFirestore('prompts', String(promptId), prompt);
  return { fullPrompt: prompt.fullPrompt };
}

export async function toggleFavorite(
  userId: string,
  promptId: number
): Promise<{ isFavorited: boolean }> {
  const existingIdx = state.favorites.findIndex(
    (f) => f.userId === userId && f.promptId === promptId
  );
  if (existingIdx !== -1) {
    state.favorites.splice(existingIdx, 1);
    persistState();
    return { isFavorited: false };
  } else {
    state.favorites.push({
      id: state.favorites.length + 1,
      userId,
      promptId,
      createdAt: new Date(),
    });
    persistState();
    return { isFavorited: true };
  }
}

export async function createPrompt(input: any) {
  const newId = (state.prompts.length > 0 ? Math.max(...state.prompts.map((p) => p.id)) : 0) + 1;
  const now = new Date();
  const prompt: PromptRecord = {
    id: newId,
    title: input.title,
    slug: input.slug,
    description: input.description,
    fullPrompt: input.fullPrompt,
    previewText: input.previewText,
    coverImageUrl: input.coverImageUrl,
    categoryId: input.categoryId,
    supportedModel: input.supportedModel,
    difficultyLevel: input.difficultyLevel || 'Intermediate',
    useCase: input.useCase || '',
    collectionName: input.collectionName || null,
    accessType: input.accessType || 'pro',
    status: input.status || 'draft',
    isFeatured: Boolean(input.isFeatured),
    isTrending: Boolean(input.isTrending),
    copyCount: 0,
    viewCount: 0,
    media: (input.media || []).map((m: any, idx: number) => ({
      id: idx + 1,
      promptId: newId,
      mediaType: m.mediaType,
      mediaUrl: m.mediaUrl,
      posterUrl: m.posterUrl || null,
      caption: m.caption || null,
      sortOrder: m.sortOrder ?? idx,
    })),
    createdAt: now,
    updatedAt: now,
  };

  state.prompts.push(prompt);
  persistState();
  syncDocToFirestore('prompts', String(newId), prompt);
  return prompt;
}

export async function updatePrompt(id: number, input: any) {
  const prompt = state.prompts.find((p) => p.id === id);
  if (!prompt) return null;

  Object.assign(prompt, {
    ...input,
    updatedAt: new Date(),
  });

  if (input.media) {
    prompt.media = input.media.map((m: any, idx: number) => ({
      id: idx + 1,
      promptId: id,
      mediaType: m.mediaType,
      mediaUrl: m.mediaUrl,
      posterUrl: m.posterUrl || null,
      caption: m.caption || null,
      sortOrder: m.sortOrder ?? idx,
    }));
  }

  persistState();
  syncDocToFirestore('prompts', String(id), prompt);
  return prompt;
}

export async function updatePromptStatus(
  id: number,
  status: 'draft' | 'published' | 'archived'
) {
  const prompt = state.prompts.find((p) => p.id === id);
  if (!prompt) return null;
  prompt.status = status;
  prompt.updatedAt = new Date();
  persistState();
  syncDocToFirestore('prompts', String(id), prompt);
  return prompt;
}

export async function deletePrompt(id: number) {
  const idx = state.prompts.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  state.prompts.splice(idx, 1);
  persistState();
  return true;
}

export async function listAdminPrompts() {
  return state.prompts.map((p) => {
    const cat = state.categories.find((c) => c.id === p.categoryId);
    return {
      ...p,
      categoryName: cat?.name || 'Curated',
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    };
  });
}

// ===============================================================
// Buyer Dashboard & Payment Processing
// ===============================================================

export async function getBuyerDashboardData(userOrProfile: string | ProfileRecord) {
  const userId = typeof userOrProfile === 'string' ? userOrProfile : userOrProfile?.id;
  const profile =
    typeof userOrProfile === 'object' && userOrProfile !== null
      ? userOrProfile
      : state.profiles[userId] || null;

  if (profile && !state.profiles[profile.id]) {
    state.profiles[profile.id] = profile;
    persistState();
  }

  const access = await getUserAccessStatus(profile || userId);
  const userSubs = state.subscriptions.filter((s) => s.userId === userId);
  const userPurchases = state.purchases.filter((p) => p.userId === userId);

  const favPromptIds = state.favorites
    .filter((f) => f.userId === userId)
    .map((f) => f.promptId);

  const favorites = state.prompts
    .filter((p) => favPromptIds.includes(p.id))
    .map((p) => {
      const cat = state.categories.find((c) => c.id === p.categoryId);
      const fav = state.favorites.find((f) => f.userId === userId && f.promptId === p.id);
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        coverImageUrl: p.coverImageUrl,
        categoryName: cat?.name || 'Curated',
        categorySlug: cat?.slug || 'curated',
        supportedModel: p.supportedModel,
        accessType: p.accessType,
        savedAt: fav?.createdAt ? new Date(fav.createdAt).toISOString() : new Date().toISOString(),
      };
    });

  const unlockedPrompts = access.hasActiveAccess
    ? state.prompts
      .filter((p) => p.status === 'published')
      .map((p) => {
        const cat = state.categories.find((c) => c.id === p.categoryId);
        return {
          id: p.id,
          title: p.title,
          slug: p.slug,
          coverImageUrl: p.coverImageUrl,
          categoryName: cat?.name || 'Curated',
          supportedModel: p.supportedModel,
          accessType: p.accessType,
          updatedAt: p.updatedAt.toISOString(),
        };
      })
    : [];

  // Serialize dates on subscriptions and purchases for JSON transport
  const serializedSubs = userSubs.map((s) => ({
    ...s,
    startedAt: s.startedAt instanceof Date ? s.startedAt.toISOString() : s.startedAt,
    expiresAt: s.expiresAt instanceof Date ? s.expiresAt.toISOString() : s.expiresAt,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
  }));
  const serializedPurchases = userPurchases.map((p) => ({
    ...p,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
  }));

  return {
    profile: profile
      ? {
        ...profile,
        createdAt: profile.createdAt instanceof Date ? profile.createdAt.toISOString() : profile.createdAt,
        updatedAt: profile.updatedAt instanceof Date ? profile.updatedAt.toISOString() : profile.updatedAt,
      }
      : null,
    access,
    favorites,
    unlockedPrompts,
    subscriptions: serializedSubs,
    purchases: serializedPurchases,
  };
}

export async function createPendingPaymentOrder(input: {
  userId: string;
  productType: 'pro_monthly' | 'one_day_pass';
  amount: number;
  currency: string;
  providerOrderId: string;
}) {
  const now = new Date();
  const tx: PaymentTransactionRecord = {
    id: state.transactions.length + 1,
    userId: input.userId,
    productType: input.productType,
    amount: input.amount,
    currency: input.currency,
    provider: 'razorpay',
    providerOrderId: input.providerOrderId,
    providerPaymentId: null,
    status: 'created',
    createdAt: now,
    updatedAt: now,
  };
  state.transactions.push(tx);

  const purchase: PurchaseRecord = {
    id: state.purchases.length + 1,
    userId: input.userId,
    productType: input.productType,
    productReference: input.providerOrderId,
    amount: input.amount,
    currency: input.currency,
    status: 'pending',
    paymentReference: null,
    createdAt: now,
  };
  state.purchases.push(purchase);
  persistState();

  return { transaction: tx, purchase };
}

export async function finalizeVerifiedPayment(input: {
  orderId: string;
  paymentId: string;
  eventId?: string;
  expectedUserId?: string;
}) {
  const tx = state.transactions.find((t) => t.providerOrderId === input.orderId);
  if (!tx) return null;

  if (input.expectedUserId && tx.userId !== input.expectedUserId) {
    return { unauthorized: true as const };
  }

  if (tx.status === 'verified') {
    return { alreadyProcessed: true, transaction: tx };
  }

  const now = new Date();
  const pricing = await getPricingConfig();
  const expiresAt =
    tx.productType === 'one_day_pass'
      ? new Date(now.getTime() + pricing.oneDayPassHours * 60 * 60 * 1000)
      : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  tx.providerPaymentId = input.paymentId;
  tx.status = 'verified';
  tx.updatedAt = now;

  const purchase = state.purchases.find(
    (p) => p.productReference === input.orderId
  );
  if (purchase) {
    purchase.status = 'paid';
    purchase.paymentReference = input.paymentId;
  }

  const sub: SubscriptionRecord = {
    id: state.subscriptions.length + 1,
    userId: tx.userId,
    planType: tx.productType,
    status: 'active',
    autoRenew: tx.productType === 'pro_monthly',
    startedAt: now,
    expiresAt,
    paymentReference: input.paymentId,
    createdAt: now,
  };
  state.subscriptions.push(sub);
  persistState();

  syncDocToFirestore('subscriptions', String(sub.id), sub);
  syncDocToFirestore('purchases', String(purchase?.id || tx.id), purchase);

  return {
    alreadyProcessed: false,
    transaction: tx,
    subscription: sub,
  };
}

export async function markPaymentFailed(orderId: string, eventId?: string) {
  const tx = state.transactions.find((t) => t.providerOrderId === orderId);
  if (tx) {
    tx.status = 'failed';
    tx.updatedAt = new Date();
  }
  const purchase = state.purchases.find((p) => p.productReference === orderId);
  if (purchase) {
    purchase.status = 'failed';
  }
  persistState();
}

export async function cancelProSubscription(userId: string) {
  const sub = state.subscriptions.find(
    (s) => s.userId === userId && s.planType === 'pro_monthly' && s.status === 'active'
  );
  if (!sub) return null;
  sub.status = 'cancelled';
  sub.autoRenew = false;
  persistState();
  syncDocToFirestore('subscriptions', String(sub.id), sub);
  return sub;
}

export async function getAdminOverview() {
  const allUsers = Object.values(state.profiles)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((u) => ({
      ...u,
      createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
      updatedAt: u.updatedAt instanceof Date ? u.updatedAt.toISOString() : String(u.updatedAt),
    }));

  const allSubs = state.subscriptions.map((s) => {
    const prof = state.profiles[s.userId];
    return {
      ...s,
      startedAt: s.startedAt instanceof Date ? s.startedAt.toISOString() : String(s.startedAt),
      expiresAt: s.expiresAt instanceof Date ? s.expiresAt.toISOString() : String(s.expiresAt),
      createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
      email: prof?.email || '',
      displayName: prof?.displayName || 'Creator',
    };
  });

  const allTransactions = state.transactions.map((t) => {
    const prof = state.profiles[t.userId];
    return {
      ...t,
      email: prof?.email || '',
      createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : String(t.createdAt),
      updatedAt: t.updatedAt instanceof Date ? t.updatedAt.toISOString() : String(t.updatedAt),
    };
  });

  const now = new Date();
  const activeProCount = allSubs.filter(
    (s) =>
      s.planType === 'pro_monthly' &&
      (s.status === 'active' || s.status === 'cancelled') &&
      new Date(s.expiresAt) > now
  ).length;

  const activePassCount = allSubs.filter(
    (s) =>
      s.planType === 'one_day_pass' &&
      s.status === 'active' &&
      new Date(s.expiresAt) > now
  ).length;

  const totalRevenueUsd = state.transactions
    .filter((t) => t.status === 'verified')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return {
    stats: {
      totalPrompts: state.prompts.length,
      publishedPrompts: state.prompts.filter((p) => p.status === 'published').length,
      totalBuyers: allUsers.length,
      activeProCount,
      activePassCount,
      totalRevenueUsd,
    },
    users: allUsers,
    subscriptions: allSubs,
    transactions: allTransactions,
    prompts: await listAdminPrompts(),
    categories: await listCategories(),
    pricing: state.settings,
  };
}
