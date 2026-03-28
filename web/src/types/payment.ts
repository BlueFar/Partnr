export interface PaymentProvider {
  name: 'stripe' | 'paypal' | 'square';
  enabled: boolean;
  testMode: boolean;
  publicKey?: string;
  webhookSecret?: string;
}

export interface PaymentMethod {
  id: string;
  userId: string;
  type: 'card' | 'bank_account' | 'digital_wallet';
  last4?: string;
  expiryMonth?: number;
  expiryYear?: number;
  brand?: string;
  country?: string;
  isDefault: boolean;
  providerId: string;
  providerPaymentMethodId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentIntent {
  id: string;
  userId: string;
  subscriptionId?: string;
  planId: string;
  amount: number;
  currency: string;
  status: 'requires_payment_method' | 'requires_confirmation' | 'requires_action' | 'processing' | 'succeeded' | 'canceled';
  paymentMethodId?: string;
  providerPaymentIntentId: string;
  clientSecret?: string;
  metadata?: {
    billingCycle: 'monthly' | 'annual';
    isUpgrade?: boolean;
    previousPlanId?: string;
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Invoice {
  id: string;
  userId: string;
  subscriptionId: string;
  planId: string;
  amount: number;
  currency: string;
  status: 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
  billingPeriodStart: Date;
  billingPeriodEnd: Date;
  dueDate: Date;
  paidAt?: Date;
  paymentIntentId?: string;
  providerInvoiceId: string;
  hostedInvoiceUrl?: string;
  invoicePdf?: string;
  lineItems: InvoiceLineItem[];
  taxes: InvoiceTax[];
  discounts: InvoiceDiscount[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
  planId?: string;
  periodStart: Date;
  periodEnd: Date;
}

export interface InvoiceTax {
  name: string;
  rate: number;
  amount: number;
  jurisdiction?: string;
}

export interface InvoiceDiscount {
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  amount: number;
  couponId?: string;
}

export interface PaymentTransaction {
  id: string;
  userId: string;
  subscriptionId?: string;
  invoiceId?: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'refunded' | 'partially_refunded';
  paymentMethodId: string;
  providerTransactionId: string;
  processingFee?: number;
  refundAmount?: number;
  refundReason?: string;
  failureCode?: string;
  failureMessage?: string;
  receiptUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed' | 'free_trial_extension';
  value: number;
  currency?: string;
  maxRedemptions?: number;
  currentRedemptions: number;
  validFrom: Date;
  validUntil?: Date;
  applicablePlans?: string[];
  firstTimeCustomersOnly: boolean;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerPortal {
  userId: string;
  providerCustomerId: string;
  portalSessionUrl?: string;
  portalSessionExpiresAt?: Date;
  billingAddress?: BillingAddress;
  taxIds?: TaxId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface BillingAddress {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface TaxId {
  type: 'eu_vat' | 'us_ein' | 'gb_vat' | 'ca_gst_hst' | 'au_abn';
  value: string;
  verified: boolean;
}

// Payment Gateway Interface (for future implementations)
export interface PaymentGateway {
  createCustomer(userId: string, email: string, metadata?: any): Promise<string>;
  createPaymentMethod(customerId: string, paymentData: any): Promise<PaymentMethod>;
  createPaymentIntent(amount: number, currency: string, customerId: string, metadata?: any): Promise<PaymentIntent>;
  confirmPaymentIntent(paymentIntentId: string, paymentMethodId: string): Promise<PaymentIntent>;
  createSubscription(customerId: string, priceId: string, metadata?: any): Promise<{ subscriptionId: string; paymentIntentId?: string }>;
  updateSubscription(subscriptionId: string, updates: any): Promise<void>;
  cancelSubscription(subscriptionId: string, immediately: boolean): Promise<void>;
  retrieveInvoice(invoiceId: string): Promise<Invoice>;
  createCustomerPortalSession(customerId: string, returnUrl: string): Promise<{ url: string; expiresAt: Date }>;
  webhookHandler(payload: string, signature: string): Promise<void>;
}

// Webhook Event Types
export interface WebhookEvent {
  id: string;
  type: 'payment_intent.succeeded' | 'payment_intent.payment_failed' | 'invoice.paid' | 'invoice.payment_failed' | 'customer.subscription.updated' | 'customer.subscription.deleted';
  data: {
    object: any;
  };
  provider: string;
  processed: boolean;
  createdAt: Date;
}

// For future Stripe integration
export interface StripeConfig {
  publicKey: string;
  secretKey: string;
  webhookSecret: string;
  testMode: boolean;
}

// Payment processing errors
export interface PaymentError {
  code: string;
  message: string;
  type: 'card_error' | 'invalid_request_error' | 'api_error' | 'authentication_error' | 'rate_limit_error';
  declineCode?: string;
  paymentMethodId?: string;
}