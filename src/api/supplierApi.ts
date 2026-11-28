import { baseApi } from './baseApi';
import {
  SupplierConfig,
  CreateSupplierRequest,
  SupplierConfigUpdateRequest,
  SupplierTestConnectionResponse,
  RemoteProductView,
  ImportRemoteProductsRequest,
  ImportRemoteProductsResponse,
  SyncNowResponse,
  QuangTrucCustomersResponse,
} from '../types';

export const supplierApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSuppliers: builder.query<SupplierConfig[], void>({
      query: () => '/admin/suppliers',
      providesTags: ['Supplier'],
    }),
    createSupplier: builder.mutation<SupplierConfig, CreateSupplierRequest>({
      query: (body) => ({
        url: '/admin/suppliers',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Supplier'],
    }),
    updateSupplier: builder.mutation<SupplierConfig, { id: number; data: SupplierConfigUpdateRequest }>({
      query: ({ id, data }) => ({
        url: `/admin/suppliers/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Supplier', 'Product'],
    }),
    deleteSupplier: builder.mutation<{ message: string }, number>({
      query: (id) => ({
        url: `/admin/suppliers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Supplier'],
    }),
    testSupplierConnectionById: builder.mutation<
      SupplierTestConnectionResponse,
      { id: number; data?: { baseUrl?: string; apiKey?: string; providerType?: string } }
    >({
      query: ({ id, data }) => ({
        url: `/admin/suppliers/${id}/test-connection`,
        method: 'POST',
        body: data || {},
      }),
      invalidatesTags: ['Supplier'],
    }),
    getRemoteProductsBySupplier: builder.query<RemoteProductView[], { id: number; refresh?: boolean }>({
      query: ({ id, refresh }) =>
        `/admin/suppliers/${id}/remote-products${refresh ? '?refresh=true' : ''}`,
      providesTags: ['Supplier', 'Product'],
    }),
    importRemoteProductsBySupplier: builder.mutation<
      ImportRemoteProductsResponse,
      { id: number; data: ImportRemoteProductsRequest }
    >({
      query: ({ id, data }) => ({
        url: `/admin/suppliers/${id}/import-products`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Supplier', 'Product'],
    }),
    syncSupplierNowById: builder.mutation<SyncNowResponse, number>({
      query: (id) => ({
        url: `/admin/suppliers/${id}/sync-now`,
        method: 'POST',
      }),
      invalidatesTags: ['Supplier', 'Product'],
    }),
    getQuangTrucCustomers: builder.query<
      QuangTrucCustomersResponse,
      { id: number; status?: string; page?: number; limit?: number }
    >({
      query: ({ id, status, page = 1, limit = 100 }) => {
        const params = new URLSearchParams();
        if (status) params.set('status', status);
        params.set('page', String(page));
        params.set('limit', String(limit));
        return `/admin/suppliers/${id}/customers?${params.toString()}`;
      },
      providesTags: ['Supplier'],
    }),

    // Legacy single-supplier endpoints (kept for compatibility)
    getDefaultSupplier: builder.query<SupplierConfig, void>({
      query: () => '/admin/suppliers/default',
      providesTags: ['Supplier'],
    }),
    updateDefaultSupplier: builder.mutation<SupplierConfig, SupplierConfigUpdateRequest>({
      query: (body) => ({
        url: '/admin/suppliers/default',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Supplier', 'Product'],
    }),
    testSupplierConnection: builder.mutation<
      SupplierTestConnectionResponse,
      { baseUrl?: string; apiKey?: string; providerType?: string } | void
    >({
      query: (body) => ({
        url: '/admin/suppliers/test-connection',
        method: 'POST',
        body: body || {},
      }),
      invalidatesTags: ['Supplier'],
    }),
    getRemoteProducts: builder.query<RemoteProductView[], void>({
      query: () => '/admin/suppliers/remote-products',
      providesTags: ['Supplier', 'Product'],
    }),
    importRemoteProducts: builder.mutation<ImportRemoteProductsResponse, ImportRemoteProductsRequest>({
      query: (body) => ({
        url: '/admin/suppliers/import-products',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Supplier', 'Product'],
    }),
    syncSupplierNow: builder.mutation<SyncNowResponse, void>({
      query: () => ({
        url: '/admin/suppliers/sync-now',
        method: 'POST',
      }),
      invalidatesTags: ['Supplier', 'Product'],
    }),
  }),
});

export const {
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useTestSupplierConnectionByIdMutation,
  useGetRemoteProductsBySupplierQuery,
  useImportRemoteProductsBySupplierMutation,
  useSyncSupplierNowByIdMutation,
  useGetQuangTrucCustomersQuery,
  useGetDefaultSupplierQuery,
  useUpdateDefaultSupplierMutation,
  useTestSupplierConnectionMutation,
  useGetRemoteProductsQuery,
  useLazyGetRemoteProductsQuery,
  useImportRemoteProductsMutation,
  useSyncSupplierNowMutation,
} = supplierApi;
