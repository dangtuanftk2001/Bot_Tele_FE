import { baseApi } from './baseApi';

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalCustomers: number;
  revenueToday: number;
  ordersToday: number;
}

export interface TimelinePoint {
  time: string;
  revenue: number;
  cost: number;
  profit: number;
  orderCount: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
}

export interface PaymentMethodStat {
  method: string;
  orderCount: number;
  revenue: number;
}

export interface DashboardAnalyticsResponse {
  periodRevenue: number;
  periodCost: number;
  periodProfit: number;
  periodDiscount?: number;
  periodOrders: number;
  periodPaidOrders: number;
  freeOrderCount?: number;
  freeItemQuantity?: number;
  freeOrderCost?: number;
  freeOrderOriginalValue?: number;
  growthRevenueRate: number | null;
  growthProfitRate: number | null;
  growthOrdersRate: number | null;
  profitMarginRate: number;
  ordersMissingCostCount: number;
  averageOrderValue: number;
  conversionRate: number;
  totalRevenueAllTime: number;
  totalOrdersAllTime: number;
  totalCustomersAllTime: number;
  availableAccounts: number;
  totalWalletBalance: number;
  manualPendingOrders: number;
  attentionOrders: number;
  lowStockProducts: number;
  supplierBalanceVnd: number | null;
  supplierLowBalanceThresholdVnd: number | null;
  timeline: TimelinePoint[];
  topProducts: TopProduct[];
  paymentStats: PaymentMethodStat[];
}

export interface ProductAnalyticsResponse {
  productId: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  price: number;
  costPrice: number | null;
  currentStock: number;
  totalQuantitySold: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  totalOrders: number;
  freeQuantity?: number;
  freeOrders?: number;
  freeCost?: number;
  timeline: TimelinePoint[];
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardStats: builder.query<DashboardStats, void>({
      query: () => '/admin/dashboard/stats',
      providesTags: ['Dashboard', 'Order', 'Customer'],
    }),
    getDashboardAnalytics: builder.query<DashboardAnalyticsResponse, { start?: string; end?: string } | void>({
      query: (params) => {
        if (!params || !params.start || !params.end) return '/admin/dashboard/analytics';
        return `/admin/dashboard/analytics?start=${encodeURIComponent(params.start)}&end=${encodeURIComponent(params.end)}`;
      },
      providesTags: ['Dashboard', 'Order', 'Customer', 'Wallet', 'Product', 'Account', 'Supplier'],
    }),
    getProductAnalytics: builder.query<
      ProductAnalyticsResponse,
      { productId: number; start?: string; end?: string }
    >({
      query: ({ productId, start, end }) => {
        let url = `/admin/dashboard/product-analytics?productId=${productId}`;
        if (start && end) {
          url += `&start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
        }
        return url;
      },
      providesTags: ['Dashboard', 'Order', 'Product', 'Account'],
    }),
  }),
});

export const {
  useGetDashboardStatsQuery,
  useGetDashboardAnalyticsQuery,
  useGetProductAnalyticsQuery,
} = dashboardApi;
