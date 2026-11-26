import { baseApi } from './baseApi';
import {
  SupplierConfig,
  SupplierConfigUpdateRequest,
  SupplierTestConnectionResponse,
  RemoteProductView,
  ImportRemoteProductsRequest,
  ImportRemoteProductsResponse,
  SyncNowResponse,
} from '../types';

export const supplierApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
      { baseUrl?: string; apiKey?: string } | void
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
  useGetDefaultSupplierQuery,
  useUpdateDefaultSupplierMutation,
  useTestSupplierConnectionMutation,
  useGetRemoteProductsQuery,
  useLazyGetRemoteProductsQuery,
  useImportRemoteProductsMutation,
  useSyncSupplierNowMutation,
} = supplierApi;
