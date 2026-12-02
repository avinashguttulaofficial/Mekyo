import { z } from 'zod';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
];

export function isSafeMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Allow app-local generated assets and verified uploads
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(parsed.hostname))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1, 'Media URL is required')
  .max(2048, 'Media URL is too long')
  .refine(isSafeMediaUrl, 'Must be a valid http(s) URL or uploaded asset path');

export const optionalSafeMediaUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .nullable()
  .refine(
    (val) => !val || isSafeMediaUrl(val),
    'Must be a valid http(s) URL or uploaded asset path'
  );

export const promptMediaItemSchema = z.object({
  mediaType: z.enum(['demo_video', 'example_image', 'example_video']),
  mediaUrl: safeMediaUrlSchema,
  posterUrl: optionalSafeMediaUrlSchema,
  caption: z.string().trim().max(240).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const promptUpsertSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(140)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  fullPrompt: z.string().trim().min(10, 'Full prompt must be at least 10 characters').max(20000),
  previewText: z.string().trim().min(10, 'Preview text must be at least 10 characters').max(600),
  coverImageUrl: safeMediaUrlSchema,
  categoryId: z.number().int().positive(),
  supportedModel: z.string().trim().min(2).max(80),
  difficultyLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  useCase: z.string().trim().max(300).default(''),
  collectionName: z.string().trim().max(80).optional().nullable(),
  accessType: z.enum(['free', 'pro']),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  media: z.array(promptMediaItemSchema).max(20).optional(),
});

export const categoryUpsertSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  description: z.string().trim().max(300).default(''),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name is required').max(80),
});

export const siteSettingsUpdateSchema = z.object({
  pricing_free_usd: z.number().min(0).max(10000),
  pricing_pro_monthly_usd: z.number().positive().max(10000),
  pricing_one_day_pass_usd: z.number().positive().max(10000),
  pricing_one_day_pass_hours: z.number().int().min(1).max(720),
  label_free: z.string().trim().min(1).max(40),
  label_pro: z.string().trim().min(1).max(40),
  label_one_day_pass: z.string().trim().min(1).max(60),
});

export const createPaymentOrderSchema = z.object({
  productType: z.enum(['pro_monthly', 'one_day_pass']),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(3).max(120),
  razorpay_payment_id: z.string().trim().min(3).max(120),
  razorpay_signature: z.string().trim().min(10).max(256),
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}
