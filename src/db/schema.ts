import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. User profiles linked directly to Firebase Auth UID
export const profiles = pgTable(
  'profiles',
  {
    id: text('id').primaryKey(), // Firebase Auth UID
    email: text('email').notNull().unique(),
    displayName: text('display_name').notNull().default(''),
    role: text('role').notNull().default('buyer'), // 'buyer' | 'admin'
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('profiles_role_idx').on(table.role)]
);

// 2. Admin-managed marketplace categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 3. Curated prompt products
export const prompts = pgTable(
  'prompts',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull(),
    fullPrompt: text('full_prompt').notNull(),
    previewText: text('preview_text').notNull(),
    coverImageUrl: text('cover_image_url').notNull(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    supportedModel: text('supported_model').notNull(),
    difficultyLevel: text('difficulty_level').notNull().default('Intermediate'), // 'Beginner' | 'Intermediate' | 'Advanced'
    useCase: text('use_case').notNull().default(''),
    collectionName: text('collection_name'),
    accessType: text('access_type').notNull().default('pro'), // 'free' | 'pro'
    status: text('status').notNull().default('draft'), // 'draft' | 'published' | 'archived'
    isFeatured: boolean('is_featured').notNull().default(false),
    isTrending: boolean('is_trending').notNull().default(false),
    copyCount: integer('copy_count').notNull().default(0),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('prompts_category_idx').on(table.categoryId),
    index('prompts_status_idx').on(table.status),
    index('prompts_access_type_idx').on(table.accessType),
    index('prompts_supported_model_idx').on(table.supportedModel),
  ]
);

// 4. Demo videos and example output gallery items for each prompt
export const promptMedia = pgTable(
  'prompt_media',
  {
    id: serial('id').primaryKey(),
    promptId: integer('prompt_id')
      .references(() => prompts.id, { onDelete: 'cascade' })
      .notNull(),
    mediaType: text('media_type').notNull(), // 'demo_video' | 'example_image' | 'example_video'
    mediaUrl: text('media_url').notNull(),
    posterUrl: text('poster_url'),
    caption: text('caption'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('prompt_media_prompt_idx').on(table.promptId)]
);

// 5. Buyer saved favorite prompts
export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    promptId: integer('prompt_id')
      .references(() => prompts.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('favorites_user_prompt_uidx').on(table.userId, table.promptId),
    index('favorites_user_idx').on(table.userId),
  ]
);

// 6. Active & historical Pro subscriptions and 24-hour One-Day Passes
export const subscriptions = pgTable(
  'subscriptions',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    planType: text('plan_type').notNull(), // 'pro_monthly' | 'one_day_pass'
    status: text('status').notNull().default('active'), // 'active' | 'cancelled' | 'expired'
    autoRenew: boolean('auto_renew').notNull().default(false),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    paymentReference: text('payment_reference'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('subscriptions_user_idx').on(table.userId),
    index('subscriptions_expires_idx').on(table.expiresAt),
  ]
);

// 7. Purchase history records
export const purchases = pgTable(
  'purchases',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    productType: text('product_type').notNull(), // 'pro_monthly' | 'one_day_pass'
    productReference: text('product_reference').notNull(),
    amount: doublePrecision('amount').notNull(),
    currency: text('currency').notNull().default('USD'),
    status: text('status').notNull().default('pending'), // 'pending' | 'paid' | 'failed' | 'refunded'
    paymentReference: text('payment_reference'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('purchases_user_idx').on(table.userId)]
);

// 8. Razorpay payment transaction & webhook idempotency ledger
export const paymentTransactions = pgTable(
  'payment_transactions',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    provider: text('provider').notNull().default('razorpay'),
    providerOrderId: text('provider_order_id').notNull().unique(),
    providerPaymentId: text('provider_payment_id').unique(),
    providerEventId: text('provider_event_id').unique(),
    productType: text('product_type').notNull(),
    amount: doublePrecision('amount').notNull(),
    currency: text('currency').notNull().default('USD'),
    status: text('status').notNull().default('created'), // 'created' | 'verified' | 'failed'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('payment_transactions_user_idx').on(table.userId)]
);

// 9. Configurable pricing & marketplace settings
export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').notNull().unique(),
  settingValue: text('setting_value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Drizzle Relations
export const profilesRelations = relations(profiles, ({ many }) => ({
  favorites: many(favorites),
  subscriptions: many(subscriptions),
  purchases: many(purchases),
  paymentTransactions: many(paymentTransactions),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  prompts: many(prompts),
}));

export const promptsRelations = relations(prompts, ({ one, many }) => ({
  category: one(categories, {
    fields: [prompts.categoryId],
    references: [categories.id],
  }),
  media: many(promptMedia),
  favorites: many(favorites),
}));

export const promptMediaRelations = relations(promptMedia, ({ one }) => ({
  prompt: one(prompts, {
    fields: [promptMedia.promptId],
    references: [prompts.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  profile: one(profiles, {
    fields: [favorites.userId],
    references: [profiles.id],
  }),
  prompt: one(prompts, {
    fields: [favorites.promptId],
    references: [prompts.id],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  profile: one(profiles, {
    fields: [subscriptions.userId],
    references: [profiles.id],
  }),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  profile: one(profiles, {
    fields: [purchases.userId],
    references: [profiles.id],
  }),
}));

export const paymentTransactionsRelations = relations(paymentTransactions, ({ one }) => ({
  profile: one(profiles, {
    fields: [paymentTransactions.userId],
    references: [profiles.id],
  }),
}));
