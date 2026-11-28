import { baseApi } from './baseApi';
import { PageResponse } from '../types/pagination';

export interface Voucher {
  id: number;
  code: string;
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  scope: 'ALL' | 'PRODUCTS';
  target: 'PUBLIC' | 'SPECIFIC';
  totalQuantity?: number;
  usedCount: number;
  maxUsagePerCustomer: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  autoApply?: boolean;
  isDeleted?: boolean;
  deletedAt?: string;
  createdAt: string;
  productIds: number[];
  customerIds: number[];
}

export interface VoucherCreateRequest {
  code: string;
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount?: number;
  scope: 'ALL' | 'PRODUCTS';
  target: 'PUBLIC' | 'SPECIFIC';
  totalQuantity?: number;
  maxUsagePerCustomer?: number;
  startDate?: string;
  endDate?: string;
  autoApply?: boolean;
  productIds?: number[];
  customerIds?: number[];
}

export interface VoucherUpdateRequest {
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue?: number;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number;
  scope?: 'ALL' | 'PRODUCTS';
  target?: 'PUBLIC' | 'SPECIFIC';
  totalQuantity?: number | null;
  maxUsagePerCustomer?: number;
  startDate?: string | null;
  endDate?: string | null;
  autoApply?: boolean;
  productIds?: number[];
  customerIds?: number[];
}

export interface VoucherBroadcastRequest {
  message?: string;
  imageUrl?: string;
  productId?: number;
  buttonText?: string;
}

export interface VoucherQueryParams {
  keyword?: string;
  status?: 'ALL' | 'ACTIVE' | 'INACTIVE' | 'TRASH';
  page?: number;
  size?: number;
}

export const voucherApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getVouchers: builder.query<PageResponse<Voucher>, VoucherQueryParams | void>({
      query: (params) => {
        if (!params) return '/admin/vouchers';
        const searchParams = new URLSearchParams();
        if (params.keyword) searchParams.append('keyword', params.keyword);
        if (params.status) searchParams.append('status', params.status);
        if (params.page !== undefined) searchParams.append('page', params.page.toString());
        if (params.size !== undefined) searchParams.append('size', params.size.toString());
        return `/admin/vouchers?${searchParams.toString()}`;
      },
      providesTags: ['Voucher'],
    }),
    getVoucherById: builder.query<Voucher, number>({
      query: (id) => `/admin/vouchers/${id}`,
      providesTags: ['Voucher'],
    }),
    createVoucher: builder.mutation<Voucher, VoucherCreateRequest>({
      query: (body) => ({
        url: '/admin/vouchers',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Voucher'],
    }),
    updateVoucher: builder.mutation<Voucher, { id: number; data: VoucherUpdateRequest }>({
      query: ({ id, data }) => ({
        url: `/admin/vouchers/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Voucher'],
    }),
    toggleVoucher: builder.mutation<void, number>({
      query: (id) => ({
        url: `/admin/vouchers/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Voucher'],
    }),
    deleteVoucher: builder.mutation<void, number>({
      query: (id) => ({
        url: `/admin/vouchers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Voucher'],
    }),
    restoreVoucher: builder.mutation<Voucher, number>({
      query: (id) => ({
        url: `/admin/vouchers/${id}/restore`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Voucher'],
    }),
    hardDeleteVoucher: builder.mutation<void, number>({
      query: (id) => ({
        url: `/admin/vouchers/${id}/hard-delete`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Voucher'],
    }),
    broadcastVoucher: builder.mutation<{ message: string }, { id: number; data?: VoucherBroadcastRequest }>({
      query: ({ id, data }) => ({
        url: `/admin/vouchers/${id}/broadcast`,
        method: 'POST',
        body: data || {},
      }),
    }),
  }),
});

export const {
  useGetVouchersQuery,
  useGetVoucherByIdQuery,
  useCreateVoucherMutation,
  useUpdateVoucherMutation,
  useToggleVoucherMutation,
  useDeleteVoucherMutation,
  useRestoreVoucherMutation,
  useHardDeleteVoucherMutation,
  useBroadcastVoucherMutation,
} = voucherApi;
