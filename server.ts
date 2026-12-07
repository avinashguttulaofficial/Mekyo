import './src/env.ts'; // MUST be first — loads dotenv before any other module reads process.env
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  AuthRequest,
  optionalAuth,
  requireAdmin,
  requireAuth,
} from './src/middleware/auth.ts';
import {
  cancelProSubscription,
  createCategory,
  createPendingPaymentOrder,
  createPrompt,
  deleteCategory,
  deletePrompt,
  finalizeVerifiedPayment,
  getAdminOverview,
  getBuyerDashboardData,
  getPricingConfig,
  getPromptDetailBySlug,
  getUserAccessStatus,
  listCategories,
  listPublicPrompts,
  listSupportedModels,
  markPaymentFailed,
  recordPromptCopy,
  toggleFavorite,
  updateCategory,
  updateProfileDisplayName,
  updatePrompt,
  updatePromptStatus,
  updateSiteSettings,
  updateUserRole,
} from './src/db/repository.ts';
import {
  categoryUpsertSchema,
  createPaymentOrderSchema,
  profileUpdateSchema,
  promptUpsertSchema,
  siteSettingsUpdateSchema,
  slugify,
  verifyPaymentSchema,
} from './src/lib/validation.ts';

const app = express();
const PORT = 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Security headers for uploaded media
app.use('/uploads', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  next();
}, express.static(UPLOADS_DIR));

// Razorpay Webhook MUST receive raw body for HMAC SHA-256 signature verification
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(503).json({ error: 'Webhook secret not configured' });
    }

    const signature = String(req.headers['x-razorpay-signature'] || '');
    const eventId = String(req.headers['x-razorpay-event-id'] || '');
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    try {
      const payload = JSON.parse(rawBody.toString('utf8'));
      const event = payload?.event;
      const paymentEntity = payload?.payload?.payment?.entity;

      if (event === 'payment.captured' && paymentEntity?.order_id && paymentEntity?.id) {
        await finalizeVerifiedPayment({
          orderId: String(paymentEntity.order_id),
          paymentId: String(paymentEntity.id),
          eventId: eventId || undefined,
        });
      } else if (event === 'payment.failed' && paymentEntity?.order_id) {
        await markPaymentFailed(String(paymentEntity.order_id), eventId || undefined);
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      console.error('Webhook processing error:', error);
      return res.status(500).json({ error: 'Webhook processing failed' });
    }
  }
);

app.use(express.json({ limit: '2mb' }));

// Allowed MIME types for admin media uploads
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME_EXT[file.mimetype];
      if (!ext) {
        return cb(new Error('Unsupported file format'), '');
      }
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP images and MP4, WebM videos are allowed'));
    }
  },
});

// ==================== PUBLIC CATALOG ROUTES ====================

app.get('/api/pricing', async (_req, res) => {
  try {
    const pricing = await getPricingConfig();
    res.json({
      ...pricing,
      razorpayConfigured: Boolean(
        process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
      ),
    });
  } catch (error) {
    console.error('GET /api/pricing failed:', error);
    res.status(500).json({ error: 'Failed to load pricing configuration' });
  }
});

app.get('/api/categories', async (_req, res) => {
  try {
    const data = await listCategories();
    res.json({ categories: data });
  } catch (error) {
    console.error('GET /api/categories failed:', error);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

app.get('/api/models', async (_req, res) => {
  try {
    const models = await listSupportedModels();
    res.json({ models });
  } catch (error) {
    console.error('GET /api/models failed:', error);
    res.status(500).json({ error: 'Failed to load supported AI models' });
  }
});

app.get('/api/prompts', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const model = typeof req.query.model === 'string' ? req.query.model : undefined;
    const access =
      req.query.access === 'free' || req.query.access === 'pro'
        ? req.query.access
        : undefined;
    const collection =
      typeof req.query.collection === 'string' ? req.query.collection : undefined;
    const featured = req.query.featured === 'true';
    const trending = req.query.trending === 'true';
    const sort = req.query.sort === 'popular' ? 'popular' : 'newest';
    const limit = req.query.limit ? Number(req.query.limit) : 48;
    const offset = req.query.offset ? Number(req.query.offset) : 0;

    const items = await listPublicPrompts(
      {
        search,
        category,
        model,
        access,
        collection,
        featured: featured || undefined,
        trending: trending || undefined,
        sort,
        limit: Number.isFinite(limit) ? limit : 48,
        offset: Number.isFinite(offset) ? offset : 0,
      },
      req.profile?.id
    );

    res.json({ prompts: items });
  } catch (error) {
    console.error('GET /api/prompts failed:', error);
    res.status(500).json({ error: 'Failed to load prompts' });
  }
});

app.get('/api/prompts/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const slug = String(req.params.slug || '').trim();
    if (!slug) {
      return res.status(400).json({ error: 'Invalid prompt identifier' });
    }
    const detail = await getPromptDetailBySlug(slug, req.profile);
    if (!detail) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    return res.json({ prompt: detail });
  } catch (error) {
    console.error('GET /api/prompts/:slug failed:', error);
    return res.status(500).json({ error: 'Failed to load prompt details' });
  }
});

// ==================== AUTHENTICATED BUYER ROUTES ====================

app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const access = await getUserAccessStatus(profile.id, profile.role);
    res.json({ profile, access });
  } catch (error) {
    console.error('GET /api/me failed:', error);
    res.status(500).json({ error: 'Failed to load account profile' });
  }
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data' });
    }
    const updated = await updateProfileDisplayName(req.profile!.id, parsed.data.displayName);
    return res.json({ profile: updated });
  } catch (error) {
    console.error('PATCH /api/me failed:', error);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const data = await getBuyerDashboardData(req.profile!);
    res.json(data);
  } catch (error) {
    console.error('GET /api/dashboard failed:', error);
    res.status(500).json({ error: 'Failed to load dashboard data' });
  }
});

app.post('/api/prompts/:id/copy', requireAuth, async (req: AuthRequest, res) => {
  try {
    const promptId = Number(req.params.id);
    if (!Number.isInteger(promptId) || promptId <= 0) {
      return res.status(400).json({ error: 'Invalid prompt ID' });
    }
    const result = await recordPromptCopy(promptId, req.profile!);
    if (!result) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    if ('forbidden' in result) {
      return res.status(403).json({
        error: 'Active Pro subscription or 24-hour One-Day Pass required to copy this prompt',
      });
    }
    return res.json({ fullPrompt: result.fullPrompt });
  } catch (error) {
    console.error('POST /api/prompts/:id/copy failed:', error);
    return res.status(500).json({ error: 'Failed to retrieve prompt' });
  }
});

app.post('/api/favorites/:promptId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const promptId = Number(req.params.promptId);
    if (!Number.isInteger(promptId) || promptId <= 0) {
      return res.status(400).json({ error: 'Invalid prompt ID' });
    }
    const result = await toggleFavorite(req.profile!.id, promptId);
    return res.json(result);
  } catch (error) {
    console.error('POST /api/favorites/:promptId failed:', error);
    return res.status(500).json({ error: 'Failed to update favorite' });
  }
});

app.post('/api/subscriptions/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const cancelled = await cancelProSubscription(req.profile!.id);
    if (!cancelled) {
      return res.status(404).json({ error: 'No active Pro subscription found to cancel' });
    }
    return res.json({
      subscription: cancelled,
      message: 'Your Pro subscription will not renew after the current billing period.',
    });
  } catch (error) {
    console.error('POST /api/subscriptions/cancel failed:', error);
    return res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

// ==================== RAZORPAY PAYMENT ROUTES ====================

app.post('/api/payments/create-order', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = createPaymentOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid product selected' });
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      return res.status(503).json({
        code: 'RAZORPAY_NOT_CONFIGURED',
        error:
          'Razorpay credentials are not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets to process live or test payments.',
      });
    }

    const pricing = await getPricingConfig();
    const amountUsd =
      parsed.data.productType === 'pro_monthly'
        ? pricing.proMonthlyUsd
        : pricing.oneDayPassUsd;

    // Razorpay expects integer smallest currency unit (cents for USD)
    const amountMinor = Math.round(amountUsd * 100);
    const receipt = `mekyo_${parsed.data.productType}_${Date.now()}`.slice(0, 40);

    const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountMinor,
        currency: 'USD',
        receipt,
        notes: {
          userId: req.profile!.id,
          productType: parsed.data.productType,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      console.error('Razorpay order creation failed:', rzpRes.status, errText);
      return res.status(502).json({
        error: 'Unable to initiate Razorpay checkout order. Please verify Razorpay API credentials.',
      });
    }

    const order = (await rzpRes.json()) as {
      id: string;
      amount: number;
      currency: string;
    };

    await createPendingPaymentOrder({
      userId: req.profile!.id,
      productType: parsed.data.productType,
      providerOrderId: order.id,
      amount: amountUsd,
      currency: order.currency || 'USD',
    });

    return res.json({
      orderId: order.id,
      amount: order.amount,
      amountUsd,
      currency: order.currency || 'USD',
      keyId,
      productType: parsed.data.productType,
      productLabel:
        parsed.data.productType === 'pro_monthly'
          ? `Mekyo ${pricing.labels.pro} ($${pricing.proMonthlyUsd}/month)`
          : `Mekyo ${pricing.labels.oneDayPass} ($${pricing.oneDayPassUsd} / ${pricing.oneDayPassHours} hours)`,
    });
  } catch (error) {
    console.error('POST /api/payments/create-order failed:', error);
    return res.status(500).json({ error: 'Payment initialization failed' });
  }
});

app.post('/api/payments/verify', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid payment verification payload' });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return res.status(503).json({ error: 'Payment gateway not configured' });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpay_signature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      await markPaymentFailed(razorpay_order_id);
      return res.status(400).json({ error: 'Payment signature verification failed' });
    }

    const result = await finalizeVerifiedPayment({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      expectedUserId: req.profile!.id,
    });

    if (!result) {
      return res.status(404).json({ error: 'Payment order not found' });
    }
    if ('unauthorized' in result && result.unauthorized) {
      return res.status(403).json({ error: 'Order does not belong to this account' });
    }

    const access = await getUserAccessStatus(req.profile!.id, req.profile!.role);
    return res.json({
      verified: true,
      alreadyProcessed: result.alreadyProcessed,
      access,
    });
  } catch (error) {
    console.error('POST /api/payments/verify failed:', error);
    return res.status(500).json({ error: 'Payment verification failed' });
  }
});

// ==================== ADMIN ROUTES ====================

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [overview, pricing] = await Promise.all([
      getAdminOverview(),
      getPricingConfig(),
    ]);
    res.json({ ...overview, pricing });
  } catch (error) {
    console.error('GET /api/admin/overview failed:', error);
    res.status(500).json({ error: 'Failed to load admin overview' });
  }
});

app.post(
  '/api/admin/upload',
  requireAuth,
  requireAdmin,
  (req, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'File upload failed' });
      }
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      return res.json({
        url: `/uploads/${req.file.filename}`,
        mimeType: req.file.mimetype,
        size: req.file.size,
      });
    });
  }
);

app.post('/api/admin/prompts', requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = promptUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid prompt data' });
    }
    const slug = parsed.data.slug || slugify(parsed.data.title);
    const created = await createPrompt({
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      fullPrompt: parsed.data.fullPrompt,
      previewText: parsed.data.previewText,
      coverImageUrl: parsed.data.coverImageUrl,
      categoryId: parsed.data.categoryId,
      supportedModel: parsed.data.supportedModel,
      difficultyLevel: parsed.data.difficultyLevel,
      useCase: parsed.data.useCase,
      collectionName: parsed.data.collectionName || null,
      accessType: parsed.data.accessType,
      status: parsed.data.status,
      isFeatured: parsed.data.isFeatured,
      isTrending: parsed.data.isTrending,
      media: parsed.data.media,
    });
    return res.status(201).json({ prompt: created });
  } catch (error) {
    console.error('POST /api/admin/prompts failed:', error);
    return res.status(500).json({ error: 'Failed to create prompt (slug may already exist)' });
  }
});

app.put('/api/admin/prompts/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid prompt ID' });
    }
    const parsed = promptUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid prompt data' });
    }
    const slug = parsed.data.slug || slugify(parsed.data.title);
    const updated = await updatePrompt(id, {
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      fullPrompt: parsed.data.fullPrompt,
      previewText: parsed.data.previewText,
      coverImageUrl: parsed.data.coverImageUrl,
      categoryId: parsed.data.categoryId,
      supportedModel: parsed.data.supportedModel,
      difficultyLevel: parsed.data.difficultyLevel,
      useCase: parsed.data.useCase,
      collectionName: parsed.data.collectionName || null,
      accessType: parsed.data.accessType,
      status: parsed.data.status,
      isFeatured: parsed.data.isFeatured,
      isTrending: parsed.data.isTrending,
      media: parsed.data.media,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    return res.json({ prompt: updated });
  } catch (error) {
    console.error('PUT /api/admin/prompts/:id failed:', error);
    return res.status(500).json({ error: 'Failed to update prompt' });
  }
});

app.patch('/api/admin/prompts/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status;
    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !['draft', 'published', 'archived'].includes(status)
    ) {
      return res.status(400).json({ error: 'Invalid prompt ID or status' });
    }
    const updated = await updatePromptStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    return res.json({ prompt: updated });
  } catch (error) {
    console.error('PATCH /api/admin/prompts/:id/status failed:', error);
    return res.status(500).json({ error: 'Failed to update prompt status' });
  }
});

app.delete('/api/admin/prompts/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid prompt ID' });
    }
    const deleted = await deletePrompt(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    return res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/admin/prompts/:id failed:', error);
    return res.status(500).json({ error: 'Failed to delete prompt' });
  }
});

app.post('/api/admin/categories', requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = categoryUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid category' });
    }
    const created = await createCategory({
      name: parsed.data.name,
      slug: parsed.data.slug || slugify(parsed.data.name),
      description: parsed.data.description,
      sortOrder: parsed.data.sortOrder,
    });
    return res.status(201).json({ category: created });
  } catch (error) {
    console.error('POST /api/admin/categories failed:', error);
    return res.status(500).json({ error: 'Failed to create category' });
  }
});

app.put('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }
    const parsed = categoryUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid category' });
    }
    const updated = await updateCategory(id, {
      name: parsed.data.name,
      slug: parsed.data.slug || slugify(parsed.data.name),
      description: parsed.data.description,
      sortOrder: parsed.data.sortOrder,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Category not found' });
    }
    return res.json({ category: updated });
  } catch (error) {
    console.error('PUT /api/admin/categories/:id failed:', error);
    return res.status(500).json({ error: 'Failed to update category' });
  }
});

app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }
    const result = await deleteCategory(id);
    if (result.blocked) {
      return res.status(409).json({
        error: 'Cannot delete a category that still has prompts assigned to it',
      });
    }
    return res.json({ deleted: result.deleted });
  } catch (error) {
    console.error('DELETE /api/admin/categories/:id failed:', error);
    return res.status(500).json({ error: 'Failed to delete category' });
  }
});

app.put('/api/admin/settings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = siteSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid settings' });
    }
    const pricing = await updateSiteSettings({
      pricing_free_usd: Number(parsed.data.pricing_free_usd),
      pricing_pro_monthly_usd: Number(parsed.data.pricing_pro_monthly_usd),
      pricing_one_day_pass_usd: Number(parsed.data.pricing_one_day_pass_usd),
      pricing_one_day_pass_hours: Number(parsed.data.pricing_one_day_pass_hours),
      label_free: parsed.data.label_free,
      label_pro: parsed.data.label_pro,
      label_one_day_pass: parsed.data.label_one_day_pass,
    });
    return res.json({ pricing });
  } catch (error) {
    console.error('PUT /api/admin/settings failed:', error);
    return res.status(500).json({ error: 'Failed to update settings' });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = String(req.params.id || '').trim();
    const role = req.body?.role;
    if (!targetId || (role !== 'buyer' && role !== 'admin')) {
      return res.status(400).json({ error: 'Invalid user ID or role' });
    }
    if (targetId === req.profile!.id && role !== 'admin') {
      return res.status(400).json({ error: 'Cannot remove your own admin role' });
    }
    const updated = await updateUserRole(targetId, role);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: updated });
  } catch (error) {
    console.error('PATCH /api/admin/users/:id/role failed:', error);
    return res.status(500).json({ error: 'Failed to update user role' });
  }
});

// ==================== VITE / STATIC SERVING ====================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mekyo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
