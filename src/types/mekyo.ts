export interface PricingConfig {
  freeUsd: number;
  proMonthlyUsd: number;
  oneDayPassUsd: number;
  oneDayPassHours: number;
  razorpayConfigured?: boolean;
  labels: {
    free: string;
    pro: string;
    oneDayPass: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: 'buyer' | 'admin';
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionItem {
  id: number;
  userId: string;
  planType: 'pro_monthly' | 'one_day_pass';
  status: 'active' | 'cancelled' | 'expired';
  autoRenew: boolean;
  startedAt: string;
  expiresAt: string;
  paymentReference: string | null;
  createdAt: string;
}

export interface AccessStatus {
  hasActiveAccess: boolean;
  activePlan: 'pro_monthly' | 'one_day_pass' | 'admin' | 'free';
  activeSubscription: SubscriptionItem | null;
  expiredOneDayPass: SubscriptionItem | null;
  serverNow: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  promptCount: number;
}

export interface PromptMediaItem {
  id?: number;
  promptId?: number;
  mediaType: 'demo_video' | 'example_image' | 'example_video';
  mediaUrl: string;
  posterUrl?: string | null;
  caption?: string | null;
  sortOrder: number;
}

export interface PromptCardItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  previewText: string;
  coverImageUrl: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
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
  hasDemoVideo: boolean;
  demoVideoUrl: string | null;
  demoPosterUrl: string;
  exampleCount: number;
  isFavorited: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromptDetailItem extends Omit<PromptCardItem, 'hasDemoVideo' | 'demoVideoUrl' | 'demoPosterUrl' | 'exampleCount'> {
  fullPrompt: string | null;
  canAccessFullPrompt: boolean;
  accessState:
    | 'unlocked_free'
    | 'unlocked_pro'
    | 'unlocked_pass'
    | 'unlocked_admin'
    | 'login_required_free'
    | 'locked_pro'
    | 'expired_pass';
  accessExpiresAt: string | null;
  expiredPassAt: string | null;
  serverNow: string;
  media: PromptMediaItem[];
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
  createdAt: string;
}

export interface BuyerDashboardPayload {
  profile: UserProfile;
  access: AccessStatus;
  favorites: Array<{
    id: number;
    title: string;
    slug: string;
    coverImageUrl: string;
    categoryName: string;
    categorySlug: string;
    supportedModel: string;
    accessType: 'free' | 'pro';
    savedAt: string;
  }>;
  unlockedPrompts: Array<{
    id: number;
    title: string;
    slug: string;
    coverImageUrl: string;
    categoryName: string;
    supportedModel: string;
    accessType: 'free' | 'pro';
    updatedAt: string;
  }>;
  subscriptions: SubscriptionItem[];
  purchases: PurchaseRecord[];
}

export interface AdminPromptRecord {
  id: number;
  title: string;
  slug: string;
  description: string;
  fullPrompt: string;
  previewText: string;
  coverImageUrl: string;
  categoryId: number;
  categoryName: string;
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
  createdAt: string;
  updatedAt: string;
  media: PromptMediaItem[];
}

export interface AdminOverviewPayload {
  stats: {
    totalPrompts: number;
    publishedPrompts: number;
    totalBuyers: number;
    activeProCount: number;
    activePassCount: number;
    totalRevenueUsd: number;
  };
  users: UserProfile[];
  subscriptions: Array<
    SubscriptionItem & {
      email: string;
      displayName: string;
    }
  >;
  transactions: Array<{
    id: number;
    userId: string;
    email: string;
    provider: string;
    providerOrderId: string;
    providerPaymentId: string | null;
    productType: string;
    amount: number;
    currency: string;
    status: string;
    createdAt: string;
  }>;
  prompts: AdminPromptRecord[];
  categories: CategoryItem[];
  pricing: PricingConfig;
}
