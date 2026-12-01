import { createApi, fetchBaseQuery, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { tokenRefreshed, logout } from '../store/authSlice';
import { Mutex } from 'async-mutex';

const mutex = new Mutex();

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as any).auth.token;
    if (token && token !== 'undefined' && token !== 'null') {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const customBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  let result = await baseQuery(args, api, extraOptions);

  // Unwrap the custom RestResponse format from backend
  if (result.data && typeof result.data === 'object' && 'statusCode' in result.data && 'data' in result.data) {
    return { data: (result.data as any).data };
  }

  const requestUrl = typeof args === 'string' ? args : args.url;
  const isAuthRequest = requestUrl.includes('/auth/');

  // ===== SILENT REFRESH QUA HTTPONLY COOKIE (Refresh Token Rotation) =====
  if (result.error && result.error.status === 401 && !isAuthRequest) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const refreshResult = await baseQuery(
          { url: '/auth/refresh', method: 'POST' },
          api,
          extraOptions
        );

        const responseBody = refreshResult.data as any;
        const inner = responseBody?.data || responseBody;
        const newToken = inner?.token;

        if (newToken) {
          api.dispatch(tokenRefreshed({ token: newToken, user: inner?.user }));
          result = await baseQuery(args, api, extraOptions);
          if (result.data && typeof result.data === 'object' && 'statusCode' in result.data && 'data' in result.data) {
            return { data: (result.data as any).data };
          }
        } else {
          api.dispatch(logout());
          api.dispatch(baseApi.util.resetApiState());
          window.location.href = '/login';
        }
      } finally {
        release();
      }
    } else {
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, extraOptions);
      if (result.data && typeof result.data === 'object' && 'statusCode' in result.data && 'data' in result.data) {
        return { data: (result.data as any).data };
      }
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: customBaseQuery,
  tagTypes: [
    'Dashboard',
    'PaymentEvent',
    'Product',
    'Account',
    'Order',
    'PaymentConfig',
    'Category',
    'Notification',
    'User',
    'Customer',
    'Wallet',
    'BotConfig',
    'SetupStatus',
    'Voucher',
    'Supplier',
  ] as const,
  endpoints: (_builder) => ({}),
});
