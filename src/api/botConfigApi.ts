import { baseApi } from './baseApi';
import {
  BotConfig,
  ConnectBotRequest,
  BotConfigSaveRequest,
  DisconnectBotRequest,
  SetupStatus,
  WelcomeMessageRequest,
  MenuMessagesRequest,
  NotificationGroupsRequest,
  TestNotificationGroupRequest,
  RenewalScanSummary,
} from '../types';

export const botConfigApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getActiveBotConfig: builder.query<BotConfig | null, void>({
      query: () => '/admin/bot-config',
      providesTags: ['BotConfig'],
    }),
    connectBot: builder.mutation<BotConfig, ConnectBotRequest>({
      query: (body) => ({
        url: '/admin/bot-config/connect',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['BotConfig', 'SetupStatus'],
    }),
    updateBotConfig: builder.mutation<BotConfig, BotConfigSaveRequest>({
      query: (body) => ({
        url: '/admin/bot-config',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['BotConfig'],
    }),
    updateWelcomeMessage: builder.mutation<BotConfig, WelcomeMessageRequest>({
      query: (body) => ({
        url: '/admin/bot-config/messages/welcome',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['BotConfig'],
    }),
    testWelcomeMessage: builder.mutation<void, WelcomeMessageRequest>({
      query: (body) => ({
        url: '/admin/bot-config/messages/welcome/test',
        method: 'POST',
        body,
      }),
    }),
    updateMenuMessages: builder.mutation<BotConfig, MenuMessagesRequest>({
      query: (body) => ({
        url: '/admin/bot-config/messages/menu',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['BotConfig'],
    }),
    updateNotificationGroups: builder.mutation<BotConfig, NotificationGroupsRequest>({
      query: (body) => ({
        url: '/admin/bot-config/notification-groups',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['BotConfig'],
    }),
    testNotificationGroup: builder.mutation<void, TestNotificationGroupRequest>({
      query: (body) => ({
        url: '/admin/bot-config/notification-groups/test',
        method: 'POST',
        body,
      }),
    }),
    scanRenewalsNow: builder.mutation<RenewalScanSummary, void>({
      query: () => ({
        url: '/admin/bot-config/notification-groups/scan-renewals',
        method: 'POST',
      }),
    }),
    disconnectBot: builder.mutation<void, DisconnectBotRequest>({
      query: (body) => ({
        url: '/admin/bot-config/disconnect',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['BotConfig', 'SetupStatus'],
    }),
    getSetupStatus: builder.query<SetupStatus, void>({
      query: () => '/admin/bot-config/setup-status',
      providesTags: ['SetupStatus'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetActiveBotConfigQuery,
  useConnectBotMutation,
  useUpdateBotConfigMutation,
  useUpdateWelcomeMessageMutation,
  useTestWelcomeMessageMutation,
  useUpdateMenuMessagesMutation,
  useUpdateNotificationGroupsMutation,
  useTestNotificationGroupMutation,
  useScanRenewalsNowMutation,
  useDisconnectBotMutation,
  useGetSetupStatusQuery,
} = botConfigApi;
