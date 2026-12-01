import { baseApi } from './baseApi';

export interface UsdtConfigDto {
  id: number | null;
  isEnabled: boolean;
  exchangeRateVnd: number;
  paymentTimeoutMinutes: number;
  minDepositUsdt: number;

  bep20Enabled: boolean;
  bep20WalletAddress: string | null;
  bep20RpcUrl: string | null;

  trc20Enabled: boolean;
  trc20WalletAddress: string | null;
  hasTrongridApiKey: boolean;
  trongridApiKeyMasked: string | null;

  binanceEnabled: boolean;
  binancePayId: string | null;
  hasBinanceApiKey: boolean;
  binanceApiKeyMasked: string | null;
  hasBinanceApiSecret: boolean;

  updatedAt: string | null;
}

export interface UsdtConfigSaveRequest {
  isEnabled?: boolean;
  exchangeRateVnd?: number;
  paymentTimeoutMinutes?: number;
  minDepositUsdt?: number;

  bep20Enabled?: boolean;
  bep20WalletAddress?: string;
  bep20RpcUrl?: string;

  trc20Enabled?: boolean;
  trc20WalletAddress?: string;
  trongridApiKey?: string;
  clearTrongridApiKey?: boolean;

  binanceEnabled?: boolean;
  binancePayId?: string;
  binanceApiKey?: string;
  binanceApiSecret?: string;
  clearBinanceCredentials?: boolean;
  adminPassword?: string;
}

export interface TestUsdtConnectionRequest {
  network: 'BEP20' | 'TRC20' | 'BINANCE';
  walletAddress?: string;
  rpcUrl?: string;
  trongridApiKey?: string;
  binancePayId?: string;
  binanceApiKey?: string;
  binanceApiSecret?: string;
}

export interface TestUsdtConnectionResponse {
  success: boolean;
  network: string;
  message: string;
}

export const usdtConfigApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsdtConfig: builder.query<UsdtConfigDto, void>({
      query: () => '/admin/usdt-config',
      providesTags: ['PaymentConfig'],
    }),
    saveUsdtConfig: builder.mutation<UsdtConfigDto, UsdtConfigSaveRequest>({
      query: (body) => ({
        url: '/admin/usdt-config',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['PaymentConfig'],
    }),
    testUsdtConnection: builder.mutation<TestUsdtConnectionResponse, TestUsdtConnectionRequest>({
      query: (body) => ({
        url: '/admin/usdt-config/test-connection',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetUsdtConfigQuery,
  useSaveUsdtConfigMutation,
  useTestUsdtConnectionMutation,
} = usdtConfigApi;
