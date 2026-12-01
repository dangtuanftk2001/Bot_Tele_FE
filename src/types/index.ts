export interface User {
  id: number;
  username: string;
  role: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder?: number;
  imageUrl?: string;
  iconCustomEmojiId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
}

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  costPrice?: number | null;
  imageUrl: string;
  iconCustomEmojiId?: string;
  isActive: boolean;
  deliveryMode: 'AUTO' | 'MANUAL' | 'EXTERNAL_API';
  stockCount: number;
  /** Số tài khoản AVAILABLE thực có trong kho. Chỉ đọc, để đối chiếu với stockCount của hàng MANUAL. */
  warehouseAvailableCount?: number;
  accountFormat: string;
  displayType: 'MULTI_LINE' | 'RAW';
  attributes?: Record<string, string>;
  supplierId?: number | null;
  externalProductId?: number | null;
  externalProductKey?: string | null;
  externalVariantKey?: string | null;
  pricingMode?: 'INHERIT_SUPPLIER' | 'FIXED' | 'MARKUP_FIXED' | 'MARKUP_PERCENT';
  markupValue?: number | null;
  minProfit?: number | null;
  supplierCostPrice?: number | null;
  supplierDiscountThreshold?: number | null;
  supplierDiscountPrice?: number | null;
  lastStockSyncedAt?: string | null;
  durationDays?: number | null;
}

/** Request shape is intentionally separate because the form preserves price as
 * a decimal string until it reaches the backend BigDecimal parser. */
export interface ProductUpsertPayload {
  categoryId: number | null;
  name: string;
  slug: string;
  description?: string;
  price: string;
  costPrice?: string | null;
  imageUrl?: string;
  iconCustomEmojiId?: string;
  isActive: boolean;
  deliveryMode: 'AUTO' | 'MANUAL' | 'EXTERNAL_API';
  stockCount?: number;
  accountFormat: string;
  displayType: 'MULTI_LINE' | 'RAW';
  attributes?: Record<string, string>;
  supplierId?: number | null;
  externalProductId?: number | null;
  externalProductKey?: string | null;
  externalVariantKey?: string | null;
  pricingMode?: 'INHERIT_SUPPLIER' | 'FIXED' | 'MARKUP_FIXED' | 'MARKUP_PERCENT';
  markupValue?: number | null;
  minProfit?: number | null;
  durationDays?: number | null;
}

export interface Account {
  id: number;
  productId: number;
  accountData: string[];
  costPrice?: number | null;
  importSource?: string;
  status: 'AVAILABLE' | 'SOLD' | 'RESERVED' | 'QUARANTINED';
  soldAt: string | null;
  orderCode?: string;
}

export interface ReservedAccountDto {
  accountId: number;
  orderItemId: number;
  fieldNames: string[];
  accountData: string[];
  status: string;
}

export interface AvailableAccountDto {
  id: number;
  fieldNames: string[];
  maskedValues: string[];
}

export interface AvailableAccountPageDto {
  accounts: AvailableAccountDto[];
  availableCount: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  deliveredAccounts: string[][];
  reservedAccounts?: ReservedAccountDto[];
}

export interface OrderDetail {
  id: number;
  orderCode: string;
  subtotalAmount?: number;
  feeAmount?: number;
  discountAmount?: number;
  voucherCode?: string;
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'DELIVERY_PENDING' | 'SUPPLIER_PENDING' | 'SUPPLIER_REVIEW_REQUIRED' | 'PAID_MANUAL_PENDING' | 'PAID_REVIEW_REQUIRED' | 'DELIVERY_FAILED' | 'DELIVERY_REVIEW_REQUIRED' | 'COMPLETED' | 'CANCELLED' | 'CANCELLED_UNDERPAID' | 'REFUNDED' | 'EXPIRED';
  deliveryMode: 'AUTO' | 'MANUAL' | 'EXTERNAL_API';
  orderType?: 'STANDARD' | 'BUFF_TOKEN' | 'QUANGTRUC_RENEW';
  buffOrdersText?: string;
  buffTotalBillions?: number;
  inviteEmails?: string | null;
  renewTargetOrderRef?: string | null;
  renewMonths?: number | null;
  expectedSupplierCost?: number;
  supplierCostTotal?: number;
  costTotal?: number;
  externalOrderRef?: string;
  paymentMethod: 'WALLET' | 'BANK_TRANSFER' | 'USDT' | 'FREE' | 'FREE_VOUCHER';
  deliverySource?: 'INVENTORY' | 'CUSTOM';
  manualDeliveryContent?: string;
  manuallyDeliveredBy?: string;
  manuallyDeliveredAt?: string;
  deliveryOutboxStatus?: 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'SENT_REVIEW_REQUIRED' | 'PARTIAL_SENT_REVIEW_REQUIRED' | 'MANUALLY_DELIVERED' | 'CANCELLED_REFUNDED';
  deliveryOutboxError?: string;
  /** Lần gửi trước không rõ kết quả: khách CÓ THỂ đang giữ tài khoản. Chặn hoàn tiền tự động. */
  deliveryUncertain?: boolean;
  deliveryUncertainAt?: string;
  deliveryUncertainReason?: 'SEND_TIMEOUT_OR_5XX' | 'LOCK_EXPIRED_WHILE_PROCESSING';
  adminNote?: string;
  createdAt: string;
  customer: {
    telegramId: number;
    username: string;
    firstName: string;
  };
  items: OrderItem[];
}

export interface OrderTable {
  id: number;
  orderCode: string;
  subtotalAmount?: number;
  feeAmount?: number;
  discountAmount?: number;
  voucherCode?: string;
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'DELIVERY_PENDING' | 'SUPPLIER_PENDING' | 'SUPPLIER_REVIEW_REQUIRED' | 'PAID_MANUAL_PENDING' | 'PAID_REVIEW_REQUIRED' | 'DELIVERY_FAILED' | 'DELIVERY_REVIEW_REQUIRED' | 'COMPLETED' | 'CANCELLED' | 'CANCELLED_UNDERPAID' | 'REFUNDED' | 'EXPIRED';
  deliveryMode: 'AUTO' | 'MANUAL' | 'EXTERNAL_API';
  orderType?: 'STANDARD' | 'BUFF_TOKEN' | 'QUANGTRUC_RENEW';
  buffOrdersText?: string;
  buffTotalBillions?: number;
  inviteEmails?: string | null;
  renewTargetOrderRef?: string | null;
  renewMonths?: number | null;
  expectedSupplierCost?: number;
  supplierCostTotal?: number;
  costTotal?: number;
  externalOrderRef?: string;
  paymentMethod: 'WALLET' | 'BANK_TRANSFER' | 'USDT' | 'FREE' | 'FREE_VOUCHER';
  createdAt: string;
  customer: {
    telegramId: number;
    username: string;
    firstName: string;
  };
}

export interface PaymentConfig {
  id: number;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  bankCode?: string;
  isActive: boolean;
  isDefault: boolean;
  webhookProvider?: string;
  isWebhookApiKeyConfigured?: boolean;
  isWebhookSecretConfigured?: boolean;
  providerBankAccId?: string;
  paymentTimeoutMinutes?: number;
  bankFeeType?: 'FIXED' | 'PERCENT';
  bankFeeAmount?: number;
  // Số đơn chờ chuyển khoản tối đa mỗi khách; 0 = không giới hạn
  maxPendingOrdersPerCustomer?: number;
  guideContent?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentConfigSaveRequest {
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  bankCode?: string;
  isActive?: boolean;
  webhookProvider?: string;
  providerBankAccId?: string;
  paymentTimeoutMinutes?: number;
  bankFeeType?: 'FIXED' | 'PERCENT';
  bankFeeAmount?: number;
  maxPendingOrdersPerCustomer?: number;
  guideContent?: string;
  webhookApiKey?: string;
  webhookSecret?: string;
  clearWebhookApiKey?: boolean;
  clearWebhookSecret?: boolean;
  adminPassword?: string;
}

export interface StepUpPasswordRequest {
  adminPassword: string;
}

export type BotMode = 'LONG_POLLING' | 'WEBHOOK';
export type BotStatus = 'DISCONNECTED' | 'STARTING' | 'RUNNING' | 'STOPPED' | 'FAILED';

export interface BotConfig {
  id?: number;
  botUsername: string;
  maskedToken: string;
  mode: BotMode;
  webhookUrl?: string;
  adminChatId?: number;
  orderActionGroupChatId?: number | null;
  supplierStockGroupChatId?: number | null;
  walletGroupChatId?: number | null;
  renewalGroupChatId?: number | null;
  contactTelegram?: string;
  contactPhone?: string;
  welcomeMessage?: string;
  categoryMenuMessage?: string;
  categoryProductsMessage?: string;
  status: BotStatus;
  isActive: boolean;
  errorMessage?: string;
  updatedAt?: string;
}

export interface SetupStatus {
  botConnected: boolean;
  productsCreated: boolean;
  paymentConfigured: boolean;
  botUsername?: string;
}

export interface ConnectBotRequest {
  botToken: string;
  mode?: BotMode;
  webhookUrl?: string;
  adminPassword: string;
}

export interface BotConfigSaveRequest {
  mode: BotMode;
  webhookUrl?: string;
  webhookSecretToken?: string;
  clearWebhookSecret?: boolean;
  adminChatId?: number;
  contactTelegram?: string;
  contactPhone?: string;
  adminPassword: string;
}

/** Lời chào /start. Đi endpoint riêng, KHÔNG kèm adminPassword. */
export interface WelcomeMessageRequest {
  welcomeMessage?: string;
}

/** Tin nhắn menu danh mục & danh sách sản phẩm thuộc danh mục. KHÔNG kèm adminPassword. */
export interface MenuMessagesRequest {
  categoryMenuMessage?: string;
  categoryProductsMessage?: string;
}

export interface DisconnectBotRequest {
  adminPassword: string;
}

export interface NotificationGroupsRequest {
  orderActionGroupChatId?: number | null;
  supplierStockGroupChatId?: number | null;
  walletGroupChatId?: number | null;
  renewalGroupChatId?: number | null;
}

export interface TestNotificationGroupRequest {
  chatId: number;
  groupName?: string;
}

export interface RenewalScanSummary {
  checkedSeats: number;
  checkedOrders: number;
  alertsSent: number;
  message: string;
}

export interface SupplierConfig {
  id: number;
  name: string;
  providerType: string;
  baseUrl: string;
  apiKeyConfigured: boolean;
  maskedApiKey?: string | null;
  isActive: boolean;
  timeoutMs: number;
  syncIntervalSeconds: number;
  restockBroadcastEnabled?: boolean;
  restockCooldownMinutes?: number;
  restockBroadcastTemplate?: string | null;
  priceIncreaseGuard: 'BLOCK_ON_ANY_INCREASE' | 'BLOCK_ON_LOSS';
  defaultPricingMode: 'MARKUP_PERCENT' | 'MARKUP_FIXED' | 'FIXED';
  defaultMarkupValue: number;
  defaultMinProfit: number;
  roundingStep: number;
  lowBalanceThresholdVnd: number;
  lastBalanceVnd?: number | null;
  lastBalanceUsdt?: number | null;
  lastUsdtVndRate?: number | null;
  lastRemoteUsername?: string | null;
  lastBalanceCheckedAt?: string | null;
  buffEnabled: boolean;
  buffCategoryId?: number | null;
  buffPriceLabel?: string | null;
  buffUnitCostVnd?: number | null;
  buffCostSyncedAt?: string | null;
  buffAutoUnitSellPriceVnd?: number | null;
  buffAutoPriceLabel?: string | null;
  buffPricingMode: 'PER_BILLION' | 'FIXED_PER_ORDER' | 'PERCENT';
  buffMarkupValue: number;
  buffMinProfit: number;
  buffRoundingStep: number;
  linkedProductCount: number;
}

export interface SupplierConfigUpdateRequest {
  name?: string;
  baseUrl?: string;
  apiKey?: string;
  clearApiKey?: boolean;
  isActive?: boolean;
  timeoutMs?: number;
  syncIntervalSeconds?: number;
  restockBroadcastEnabled?: boolean;
  restockCooldownMinutes?: number;
  restockBroadcastTemplate?: string | null;
  priceIncreaseGuard?: 'BLOCK_ON_ANY_INCREASE' | 'BLOCK_ON_LOSS';
  defaultPricingMode?: 'MARKUP_PERCENT' | 'MARKUP_FIXED' | 'FIXED';
  defaultMarkupValue?: number;
  defaultMinProfit?: number;
  roundingStep?: number;
  lowBalanceThresholdVnd?: number;
  buffEnabled?: boolean;
  buffCategoryId?: number | null;
  buffPriceLabel?: string | null;
  buffPricingMode?: 'PER_BILLION' | 'FIXED_PER_ORDER' | 'PERCENT';
  buffMarkupValue?: number;
  buffMinProfit?: number;
  buffRoundingStep?: number;
}

export interface CreateSupplierRequest {
  name?: string;
  providerType: 'TUNVNMMO' | 'ROBOTICVN' | 'QUANGTRUC' | 'CANBOSO' | 'LEHAIPREMIUM';
  baseUrl?: string;
  apiKey?: string;
  isActive?: boolean;
}

export interface QuangTrucCustomerSeat {
  customer_id?: number;
  email: string;
  order_id: string;
  status: 'active' | 'expiring' | 'expired' | string;
  expires_at?: string | null;
  started_at?: string | null;
  remaining_seconds?: number | null;
  renewable?: boolean;
}

export interface QuangTrucCustomersResponse {
  success: boolean;
  page?: number;
  limit?: number;
  total?: number;
  total_pages?: number;
  counts?: {
    active?: number;
    expiring?: number;
    expired?: number;
  };
  partial?: boolean;
  customers?: QuangTrucCustomerSeat[];
  error?: string;
}

export interface SupplierTestConnectionResponse {
  success: boolean;
  message: string;
  username?: string;
  balanceVnd?: number;
  balanceUsdt?: number;
  usdtVnd?: number;
}

export interface RemoteProductView {
  itemKey?: string | null;
  externalProductId?: number | null;
  externalProductKey?: string | null;
  externalVariantKey?: string | null;
  name: string;
  priceVnd?: number | null;
  priceUsdt?: number | null;
  discountThreshold?: number | null;
  discountPriceVnd?: number | null;
  stock: number;
  description?: string | null;
  thumbnail?: string | null;
  deliveryInstructions?: string | null;
  resellerNotes?: string | null;
  manualUpgrade?: boolean;
  purchaseType?: string | null;
  requiresCustomerEmail?: boolean;
  requiresCustomerEmails?: boolean;
  suggestedSellPriceVnd?: number | null;
  linkedProductId?: number | null;
  linkedProductName?: string | null;
  linkedSellPriceVnd?: number | null;
  linkedProductCount?: number | null;
}

export interface ImportRemoteProductsRequest {
  categoryId?: number | null;
  externalProductIds?: number[];
  externalKeys?: string[];
  pricingMode?: 'INHERIT_SUPPLIER' | 'FIXED' | 'MARKUP_FIXED' | 'MARKUP_PERCENT';
  markupValue?: number | null;
  minProfit?: number | null;
  isActive?: boolean;
  allowDuplicate?: boolean;
}

export interface ImportRemoteProductsResponse {
  importedCount: number;
  skippedCount: number;
  importedNames: string[];
}

export interface SyncNowResponse {
  syncedProducts: number;
  updatedPrices: number;
  balanceVnd?: number | null;
  error?: string | null;
}



