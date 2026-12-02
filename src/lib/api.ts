export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body:
      options.body instanceof FormData
        ? options.body
        : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data?.error || 'Request failed. Please try again.',
      response.status,
      data?.code
    );
  }
  return data as T;
}

export interface RazorpayOrderPayload {
  orderId: string;
  amount: number;
  amountUsd: number;
  currency: string;
  keyId: string;
  productType: 'pro_monthly' | 'one_day_pass';
  productLabel: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

export function openRazorpayCheckout(params: {
  order: RazorpayOrderPayload;
  userEmail: string;
  userName: string;
  onSuccess: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
  onFailure: (message: string) => void;
  onDismiss?: () => void;
}) {
  if (!window.Razorpay) {
    params.onFailure(
      'Razorpay Checkout failed to load. Please refresh the page and try again.'
    );
    return;
  }

  const instance = new window.Razorpay({
    key: params.order.keyId,
    amount: params.order.amount,
    currency: params.order.currency,
    name: 'Mekyo',
    description: params.order.productLabel,
    order_id: params.order.orderId,
    prefill: {
      name: params.userName,
      email: params.userEmail,
    },
    theme: {
      color: '#C8F135',
    },
    modal: {
      ondismiss: () => {
        params.onDismiss?.();
      },
    },
    handler: (response: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      params.onSuccess(response);
    },
  });

  instance.on('payment.failed', (resp: unknown) => {
    const errObj = resp as { error?: { description?: string } };
    params.onFailure(
      errObj?.error?.description || 'Payment was declined or cancelled.'
    );
  });

  instance.open();
}

export function formatUsd(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(1)}`;
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
