import { useState, useEffect, useRef } from 'react';
import { 
  useGetPaymentConfigsQuery, 
  useGetWebhookInfoQuery, 
  useCreatePaymentConfigMutation, 
  useUpdatePaymentConfigMutation 
} from '../api/paymentApi';
import {
  useGetActiveBotConfigQuery,
  useUpdateBotConfigMutation,
  useUpdateWelcomeMessageMutation,
  useTestWelcomeMessageMutation,
  useUpdateMenuMessagesMutation,
  useUpdateNotificationGroupsMutation,
  useTestNotificationGroupMutation,
  useScanRenewalsNowMutation,
  useDisconnectBotMutation,
} from '../api/botConfigApi';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { 
  Save, 
  CreditCard, 
  Loader2, 
  ChevronDown, 
  ChevronUp, 
  Search, 
  Clock, 
  Sliders, 
  Zap, 
  Copy, 
  Check, 
  BookOpen, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Lock, 
  X, 
  AlertTriangle,
  Bot,
  Radio,
  Globe,
  Power,
  Phone,
  MessageSquare,
  UserCheck,
  Info,
  Send,
  RotateCcw,
  HelpCircle,
  Plus,
  Sparkles,
  Bell,
  Package,
  Wallet,
  RefreshCw,
  Coins
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PaymentConfigSaveRequest, BotMode, BotConfigSaveRequest } from '../types';
import { ConnectBotModal } from '../components/bot/ConnectBotModal';
import { UsdtSettingsTab } from '../components/settings/UsdtSettingsTab';
import { BankOption, fetchVietQrBanks } from '../integrations/vietqr/bankCatalog';

export const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState<'BOT' | 'PAYMENT' | 'USDT'>('BOT');

  // ==================== BOT CONFIG STATE ====================
  const { data: botConfig, isLoading: isBotLoading } = useGetActiveBotConfigQuery();
  const [updateBotConfig, { isLoading: isUpdatingBot }] = useUpdateBotConfigMutation();
  const [disconnectBot, { isLoading: isDisconnectingBot }] = useDisconnectBotMutation();
  const [isConnectBotModalOpen, setIsConnectBotModalOpen] = useState(false);

  const [botFormData, setBotFormData] = useState<{
    mode: BotMode;
    webhookUrl: string;
    webhookSecretToken: string;
    clearWebhookSecret: boolean;
    adminChatId: string;
    contactTelegram: string;
    contactPhone: string;
  }>({
    mode: 'LONG_POLLING',
    webhookUrl: '',
    webhookSecretToken: '',
    clearWebhookSecret: false,
    adminChatId: '',
    contactTelegram: '',
    contactPhone: '',
  });

  const [isBotPasswordModalOpen, setIsBotPasswordModalOpen] = useState(false);
  const [botAdminPassword, setBotAdminPassword] = useState('');
  const [showBotAdminPassword, setShowBotAdminPassword] = useState(false);
  const [botActionType, setBotActionType] = useState<'SAVE' | 'DISCONNECT'>('SAVE');

  // ==================== LỜI CHÀO /start ====================
  // Tách hoàn toàn khỏi botFormData: đi endpoint riêng, không cần mật khẩu Admin.
  interface WelcomeVariable {
    key: string;
    label: string;
    example: string;
    desc: string;
    fallback: string;
    color: string;
  }

  const WELCOME_VARIABLES: WelcomeVariable[] = [
    {
      key: '{firstName}',
      label: 'Tên khách',
      example: 'Mạnh',
      desc: 'Tên gọi của khách hàng trên Telegram',
      fallback: 'Để trống nếu không có (không in chữ null)',
      color: 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border-blue-500/30',
    },
    {
      key: '{lastName}',
      label: 'Họ của khách',
      example: 'Phạm',
      desc: 'Họ hoặc tên đệm của khách hàng',
      fallback: 'Tự động bỏ qua nếu khách không cài đặt Họ',
      color: 'bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30',
    },
    {
      key: '{fullName}',
      label: 'Họ và tên đầy đủ',
      example: 'Phạm Mạnh',
      desc: 'Ghép Họ + Tên. Khuyên dùng để xưng hô lịch sự và tự nhiên',
      fallback: 'Nếu khách không có họ sẽ tự động lấy duy nhất Tên',
      color: 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30',
    },
    {
      key: '{username}',
      label: '@username Telegram',
      example: '@manh_demo',
      desc: 'Tên tài khoản Telegram có dấu @',
      fallback: 'Nếu chưa đặt username sẽ tự động thay bằng Họ và tên',
      color: 'bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border-purple-500/30',
    },
    {
      key: '{supportTelegram}',
      label: 'Tele Admin hỗ trợ',
      example: '@admin_shop',
      desc: 'Tự động lấy username Telegram Admin đã cấu hình (Hồ sơ Admin / Cài đặt Bot)',
      fallback: 'Nếu chưa điền sẽ hiển thị "Admin"',
      color: 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30',
    },
  ];

  const [showVariableGuide, setShowVariableGuide] = useState(true);

  // Bản sao hiển thị của MenuBotHandler.DEFAULT_WELCOME_TEMPLATE (backend là nguồn sự thật).
  const DEFAULT_WELCOME_TEMPLATE =
    '[e:6075364830854783181] *DTPREMIUM - THẾ GIỚI AI SIÊU TIẾT KIỆM*\n\n' +
    '[e:5864125355551364392] *Xin chào {firstName}!* Chào mừng bạn đến với hệ thống cung cấp tài khoản AI & dịch vụ tự động 24/7.\n\n' +
    '[e:6089047892285200811] *Hướng dẫn mua hàng nhanh:*\n' +
    '[e:6257799936188877029] Bấm nút *Danh mục* để xem sản phẩm & giá bán.\n' +
    '[e:6258074483383340020] Chọn sản phẩm cần mua → bấm *Mua ngay* và nhập số lượng.\n' +
    '[e:6258104307636242778] Thanh toán bằng *Chuyển khoản QR* hoặc *Ví* _(nạp tự động 24/7)_.\n' +
    '[e:6258156585978170743] Hệ thống tự động giao tài khoản ngay sau khi thanh toán thành công!\n\n' +
    '[e:5312361253610475399] *Danh mục* • [e:6088990159334808217] *Ví* • [e:5409048419211682843] *Nạp tiền* • [e:5197269100878907942] *Lịch sử*\n' +
    '[e:6257917132961483195] *Hỗ trợ / Bảo hành:* {supportTelegram}\n\n' +
    '👇 *Hãy chọn một chức năng bên dưới:*';

  const [welcomeDraft, setWelcomeDraft] = useState('');
  const welcomeRef = useRef<HTMLTextAreaElement>(null);
  const [updateWelcome, { isLoading: isSavingWelcome }] = useUpdateWelcomeMessageMutation();
  const [testWelcome, { isLoading: isTestingWelcome }] = useTestWelcomeMessageMutation();

  // ==================== TIN NHẮN MENU DANH MỤC & SẢN PHẨM ====================
  const DEFAULT_CATEGORY_MENU_TEXT =
    '[e:6075364830854783181] *DTPREMIUM - THẾ GIỚI AI SIÊU TIẾT KIỆM* {supportTelegram}\n\n' +
    'Chào mừng bạn đến với *DTPREMIUM* — Tận hưởng công nghệ AI đỉnh cao với giá cực hời!\n\n' +
    '[e:5463392464314315076] _Chọn danh mục bên dưới để bắt đầu trải nghiệm ngay!_';

  const DEFAULT_CATEGORY_PRODUCTS_TEXT =
    '{categoryEmoji} *{categoryName}*\n' +
    '[e:5864125355551364392] *CHÍNH SÁCH BẢO HÀNH & ĐỊNH DẠNG*\n' +
    '──────────────────────\n' +
    '{categoryDescription}\n' +
    '[e:5296265790654264117] *Hệ thống phân loại gói cước:*\n\n' +
    '[e:4956337889593000947] *NW: No Warranty*\n' +
    '• _Giá siêu rẻ - Không bảo hành._\n' +
    '• Phù hợp để test hoặc sử dụng ngắn hạn.\n\n' +
    '[e:5348236797606379943] *W(Số): Warranty Days*\n' +
    '• _Bảo hành theo số ngày cụ thể._\n' +
    '• Ví dụ: W30 (30 ngày), W365 (1 năm).\n\n' +
    '[e:5197288647275071607] *FW: Full Warranty*\n' +
    '• *BẢO HÀNH TRỌN VÒNG ĐỜI GÓI*\n' +
    '• Yên tâm sử dụng đến giây cuối cùng!\n\n' +
    '[e:6257917132961483195] *Support:* {supportTelegram}\n\n' +
    '──────────────────────\n' +
    '[e:5463392464314315076] _Chọn sản phẩm bên dưới để xem giá & mua ngay:_';

  const [categoryMenuDraft, setCategoryMenuDraft] = useState('');
  const [categoryProductsDraft, setCategoryProductsDraft] = useState('');
  const categoryProductsRef = useRef<HTMLTextAreaElement>(null);
  const [updateMenuMessages, { isLoading: isSavingMenuMessages }] = useUpdateMenuMessagesMutation();

  // ==================== 4 GROUP THÔNG BÁO TELEGRAM ====================
  const [notifGroups, setNotifGroups] = useState({
    orderActionGroupChatId: '',
    supplierStockGroupChatId: '',
    walletGroupChatId: '',
    renewalGroupChatId: '',
  });
  const [testingGroupKey, setTestingGroupKey] = useState<string | null>(null);
  const [updateNotificationGroups, { isLoading: isSavingNotifGroups }] = useUpdateNotificationGroupsMutation();
  const [testNotificationGroup] = useTestNotificationGroupMutation();
  const [scanRenewalsNow, { isLoading: isScanningRenewals }] = useScanRenewalsNowMutation();

  const sanitizeTelegramChatId = (raw: string) => {
    const trimmed = raw.trim();
    const negative = trimmed.startsWith('-');
    const digits = trimmed.replace(/\D/g, '');
    return negative ? `-${digits}` : digits;
  };

  const parseTelegramChatId = (raw: string): number | null => {
    const clean = raw.trim();
    if (!clean) return null;
    if (clean === '-') return NaN;
    const num = Number(clean);
    return Number.isSafeInteger(num) ? num : NaN;
  };

  useEffect(() => {
    if (botConfig) {
      setBotFormData({
        mode: botConfig.mode || 'LONG_POLLING',
        webhookUrl: botConfig.webhookUrl || '',
        webhookSecretToken: '',
        clearWebhookSecret: false,
        adminChatId: botConfig.adminChatId ? String(botConfig.adminChatId) : '',
        contactTelegram: botConfig.contactTelegram || '',
        contactPhone: botConfig.contactPhone || '',
      });
      setNotifGroups({
        orderActionGroupChatId: botConfig.orderActionGroupChatId != null ? String(botConfig.orderActionGroupChatId) : '',
        supplierStockGroupChatId: botConfig.supplierStockGroupChatId != null ? String(botConfig.supplierStockGroupChatId) : '',
        walletGroupChatId: botConfig.walletGroupChatId != null ? String(botConfig.walletGroupChatId) : '',
        renewalGroupChatId: botConfig.renewalGroupChatId != null ? String(botConfig.renewalGroupChatId) : '',
      });
      setWelcomeDraft(botConfig.welcomeMessage || '');
      setCategoryMenuDraft(botConfig.categoryMenuMessage || '');
      setCategoryProductsDraft(botConfig.categoryProductsMessage || '');
    }
  }, [botConfig]);

  const handleBotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (botFormData.mode === 'WEBHOOK') {
      const trimmedUrl = botFormData.webhookUrl.trim();
      if (!trimmedUrl) {
        toast.error('Vui lòng nhập Webhook URL (https://.../api/v1/telegram/webhook)');
        return;
      }
      if (!trimmedUrl.toLowerCase().startsWith('https://')) {
        toast.error('Webhook URL bắt buộc phải dùng giao thức HTTPS (https://...)');
        return;
      }
      const secret = botFormData.webhookSecretToken.trim();
      if (secret && !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
        toast.error('Secret Token chỉ được chứa chữ cái, số, dấu gạch ngang (-) và gạch dưới (_)');
        return;
      }
    }
    setBotActionType('SAVE');
    setBotAdminPassword('');
    setIsBotPasswordModalOpen(true);
  };

  const handleDisconnectClick = () => {
    setBotActionType('DISCONNECT');
    setBotAdminPassword('');
    setIsBotPasswordModalOpen(true);
  };

  const insertWelcomeVar = (token: string) => {
    const el = welcomeRef.current;
    if (!el) return;
    const start = el.selectionStart ?? welcomeDraft.length;
    const end = el.selectionEnd ?? start;
    const next = welcomeDraft.slice(0, start) + token + welcomeDraft.slice(end);
    setWelcomeDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const handleSaveWelcome = async () => {
    try {
      await updateWelcome({ welcomeMessage: welcomeDraft.trim() || undefined }).unwrap();
      toast.success(welcomeDraft.trim() ? 'Đã lưu lời chào mới!' : 'Đã khôi phục lời chào mặc định!');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.error || 'Lưu lời chào thất bại');
    }
  };

  const handleTestWelcome = async () => {
    try {
      await testWelcome({ welcomeMessage: welcomeDraft.trim() || undefined }).unwrap();
      toast.success('Đã gửi thử! Mở Telegram để kiểm tra.');
    } catch (err: any) {
      // Thông điệp này đến thẳng từ parser của Telegram, ví dụ "can't parse entities".
      toast.error(err?.data?.message || err?.error || 'Gửi thử thất bại');
    }
  };

  const insertCategoryVar = (token: string) => {
    const el = categoryProductsRef.current;
    if (!el) {
      setCategoryProductsDraft((prev) => prev + token);
      return;
    }
    const start = el.selectionStart ?? categoryProductsDraft.length;
    const end = el.selectionEnd ?? start;
    const next = categoryProductsDraft.slice(0, start) + token + categoryProductsDraft.slice(end);
    setCategoryProductsDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const handleSaveMenuMessages = async () => {
    try {
      await updateMenuMessages({
        categoryMenuMessage: categoryMenuDraft.trim() || undefined,
        categoryProductsMessage: categoryProductsDraft.trim() || undefined,
      }).unwrap();
      toast.success('Đã lưu tin nhắn menu danh mục & sản phẩm!');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.error || 'Lưu tin nhắn menu thất bại');
    }
  };

  const handleSaveNotificationGroups = async () => {
    const orderAction = parseTelegramChatId(notifGroups.orderActionGroupChatId);
    const supplierStock = parseTelegramChatId(notifGroups.supplierStockGroupChatId);
    const wallet = parseTelegramChatId(notifGroups.walletGroupChatId);
    const renewal = parseTelegramChatId(notifGroups.renewalGroupChatId);

    if ([orderAction, supplierStock, wallet, renewal].some((v) => typeof v === 'number' && Number.isNaN(v))) {
      toast.error('Chat ID Group không hợp lệ (VD: -1001234567890). Vui lòng kiểm tra lại!');
      return;
    }

    try {
      await updateNotificationGroups({
        orderActionGroupChatId: orderAction,
        supplierStockGroupChatId: supplierStock,
        walletGroupChatId: wallet,
        renewalGroupChatId: renewal,
      }).unwrap();
      toast.success('Đã lưu cấu hình 4 Group thông báo Telegram!');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.error || 'Lưu cấu hình Group thông báo thất bại');
    }
  };

  const handleTestNotificationGroup = async (key: string, rawChatId: string, groupLabel: string) => {
    const parsed = parseTelegramChatId(rawChatId);
    if (parsed === null || Number.isNaN(parsed)) {
      toast.error(`Vui lòng nhập Chat ID hợp lệ cho "${groupLabel}" trước khi gửi thử`);
      return;
    }
    setTestingGroupKey(key);
    try {
      await testNotificationGroup({ chatId: parsed, groupName: groupLabel }).unwrap();
      toast.success(`Đã gửi tin nhắn kiểm tra tới "${groupLabel}"!`);
    } catch (err: any) {
      toast.error(err?.data?.message || err?.error || 'Gửi thử thất bại — kiểm tra Bot đã vào Group và có quyền gửi tin chưa');
    } finally {
      setTestingGroupKey(null);
    }
  };

  const handleScanRenewalsNow = async () => {
    try {
      const summary = await scanRenewalsNow().unwrap();
      toast.success(summary?.message || 'Đã hoàn tất quét đơn sắp hết hạn!');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.error || 'Quét đơn gia hạn thất bại');
    }
  };

  const handleConfirmBotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botAdminPassword.trim()) {
      toast.error('Vui lòng nhập mật khẩu Admin để xác nhận');
      return;
    }

    try {
      if (botActionType === 'DISCONNECT') {
        await disconnectBot({ adminPassword: botAdminPassword.trim() }).unwrap();
        toast.success('Đã ngắt kết nối Telegram Bot an toàn!');
      } else {
        const parsedAdminChatId = parseTelegramChatId(botFormData.adminChatId);
        if (typeof parsedAdminChatId === 'number' && Number.isNaN(parsedAdminChatId)) {
          toast.error('Admin Telegram ID không hợp lệ (chỉ nhập số hoặc ID group -100...)');
          return;
        }
        const payload: BotConfigSaveRequest = {
          mode: botFormData.mode,
          webhookUrl: botFormData.mode === 'WEBHOOK' ? (botFormData.webhookUrl?.trim() || undefined) : undefined,
          webhookSecretToken: botFormData.mode === 'WEBHOOK' ? (botFormData.webhookSecretToken?.trim() || undefined) : undefined,
          clearWebhookSecret: false,
          adminChatId: parsedAdminChatId ?? undefined,
          contactTelegram: botFormData.contactTelegram?.trim() || undefined,
          contactPhone: botFormData.contactPhone?.trim() || undefined,
          adminPassword: botAdminPassword.trim(),
        };
        await updateBotConfig(payload).unwrap();
        toast.success('Cập nhật cấu hình Telegram Bot thành công!');
      }
      setIsBotPasswordModalOpen(false);
      setBotAdminPassword('');
    } catch (err: any) {
      const msg = err?.data?.message || err?.error || 'Thao tác thất bại';
      toast.error(msg);
    }
  };

  // ==================== PAYMENT CONFIG STATE ====================
  const { data: configs = [], isLoading: isPaymentLoading } = useGetPaymentConfigsQuery();
  const { data: webhookInfo } = useGetWebhookInfoQuery();
  const [createConfig, { isLoading: isCreating }] = useCreatePaymentConfigMutation();
  const [updateConfig, { isLoading: isUpdating }] = useUpdatePaymentConfigMutation();

  const isSavingPayment = isCreating || isUpdating;
  const defaultConfig = configs.find(c => c.isDefault) || null;

  const [paymentFormData, setPaymentFormData] = useState({
    bankName: defaultConfig?.bankName || 'ACB',
    bankCode: defaultConfig?.bankCode || '',
    accountNumber: defaultConfig?.accountNumber || '',
    accountHolder: defaultConfig?.accountHolder || '',
    webhookProvider: defaultConfig?.webhookProvider || 'SEPAY',
    webhookApiKey: '',
    paymentTimeoutMinutes: defaultConfig?.paymentTimeoutMinutes !== undefined ? defaultConfig.paymentTimeoutMinutes : 5,
    bankFeeType: defaultConfig?.bankFeeType || 'FIXED',
    bankFeeAmount: defaultConfig?.bankFeeAmount !== undefined ? defaultConfig.bankFeeAmount : 0,
    maxPendingOrdersPerCustomer: defaultConfig?.maxPendingOrdersPerCustomer ?? 0,
    guideContent: defaultConfig?.guideContent || '',
  });

  const [isBankConfigOpen, setIsBankConfigOpen] = useState(true);
  const [isWebhookConfigOpen, setIsWebhookConfigOpen] = useState(true);
  const [isOrderConfigOpen, setIsOrderConfigOpen] = useState(true);
  const [isGuideConfigOpen, setIsGuideConfigOpen] = useState(true);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showSePayGuide, setShowSePayGuide] = useState(false);
  const [isCopiedWebhook, setIsCopiedWebhook] = useState(false);

  const [isPaymentPasswordModalOpen, setIsPaymentPasswordModalOpen] = useState(false);
  const [paymentAdminPassword, setPaymentAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [pendingPaymentPayload, setPendingPaymentPayload] = useState<PaymentConfigSaveRequest | null>(null);

  const DEFAULT_GUIDE_TEMPLATE = `ℹ️ *Hướng dẫn sử dụng BotShop*

🛒 *Xem sản phẩm* — Xem danh mục và mua hàng
💳 *Ví của tôi* — Xem số dư và nạp tiền
📞 *Liên hệ Admin* — Hỗ trợ khi cần

*Chính sách & Bảo hành:*
• Bảo hành 1 đổi 1 trong 24h nếu tài khoản bị lỗi.
• Hỗ trợ / Bảo hành 24/7: {supportTelegram}

*Các lệnh nhanh:*
\`/start\` — Khởi động Bot
\`/menu\` — Xem sản phẩm
\`/wallet\` — Xem ví
\`/help\` — Xem hướng dẫn`;

  const sepayWebhookUrl = webhookInfo?.sepayWebhookUrl || (
    typeof window !== 'undefined'
      ? (import.meta.env.VITE_API_BASE_URL
          ? import.meta.env.VITE_API_BASE_URL.replace(/\/api\/v1\/?$/, '') + '/api/webhook/sepay'
          : `${window.location.origin}/api/webhook/sepay`)
      : 'http://localhost:8080/api/webhook/sepay'
  );

  const suggestedTelegramWebhookUrl = (() => {
    if (webhookInfo?.sepayWebhookUrl) {
      const base = webhookInfo.sepayWebhookUrl.replace(/\/api\/webhook\/sepay\/?$/i, '').replace(/\/+$/, '');
      if (base.toLowerCase().startsWith('https://')) {
        return `${base}/api/v1/telegram/webhook`;
      }
    }
    const apiBase = import.meta.env.VITE_API_BASE_URL;
    if (apiBase) {
      const base = apiBase.replace(/\/api\/v1\/?$/i, '').replace(/\/+$/, '');
      if (base.toLowerCase().startsWith('https://')) {
        return `${base}/api/v1/telegram/webhook`;
      }
    }
    return '';
  })();

  const [isCopiedTgWebhook, setIsCopiedTgWebhook] = useState(false);

  const handleSelectBotMode = (nextMode: BotMode) => {
    setBotFormData((prev) => ({
      ...prev,
      mode: nextMode,
      webhookUrl:
        nextMode === 'WEBHOOK' && !prev.webhookUrl.trim() && suggestedTelegramWebhookUrl
          ? suggestedTelegramWebhookUrl
          : prev.webhookUrl,
    }));
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(sepayWebhookUrl);
    setIsCopiedWebhook(true);
    toast.success('Đã sao chép URL Webhook SePay!');
    setTimeout(() => setIsCopiedWebhook(false), 2000);
  };

  const [banks, setBanks] = useState<BankOption[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchBank, setSearchBank] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (defaultConfig) {
      setPaymentFormData({
        bankName: defaultConfig.bankName,
        bankCode: defaultConfig.bankCode || '',
        accountNumber: defaultConfig.accountNumber,
        accountHolder: defaultConfig.accountHolder,
        webhookProvider: defaultConfig.webhookProvider || 'SEPAY',
        webhookApiKey: '',
        paymentTimeoutMinutes: defaultConfig.paymentTimeoutMinutes !== undefined ? defaultConfig.paymentTimeoutMinutes : 5,
        bankFeeType: defaultConfig.bankFeeType || 'FIXED',
        bankFeeAmount: defaultConfig.bankFeeAmount !== undefined ? defaultConfig.bankFeeAmount : 0,
        maxPendingOrdersPerCustomer: defaultConfig.maxPendingOrdersPerCustomer ?? 0,
        guideContent: defaultConfig.guideContent || '',
      });
    }
  }, [defaultConfig]);

  useEffect(() => {
    const controller = new AbortController();

    fetchVietQrBanks(controller.signal)
      .then(setBanks)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        console.error('Error fetching banks:', err);
      });

    return () => controller.abort();
  }, []);

  const handlePaymentChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setPaymentFormData({ ...paymentFormData, [e.target.name]: e.target.value });
  };

  const hasSensitivePaymentChanges = () => {
    if (!defaultConfig) return true;
    const bankNameChanged = paymentFormData.bankName?.trim() !== defaultConfig.bankName?.trim();
    const bankCodeChanged = paymentFormData.bankCode?.trim() !== (defaultConfig.bankCode || '').trim();
    const accNumChanged = paymentFormData.accountNumber?.trim() !== defaultConfig.accountNumber?.trim();
    const accHolderChanged = paymentFormData.accountHolder?.trim() !== defaultConfig.accountHolder?.trim();
    const providerChanged = paymentFormData.webhookProvider !== defaultConfig.webhookProvider;
    const apiKeyChanged = !!paymentFormData.webhookApiKey && paymentFormData.webhookApiKey.trim() !== '';
    return bankNameChanged || bankCodeChanged || accNumChanged || accHolderChanged || providerChanged || apiKeyChanged;
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentFormData.bankCode.trim()) {
      toast.error('Ngân hàng đang thiếu mã VietQR. Vui lòng chọn lại ngân hàng.');
      return;
    }
    const payload: PaymentConfigSaveRequest = {
      bankName: paymentFormData.bankName?.trim(),
      bankCode: paymentFormData.bankCode.trim(),
      accountNumber: paymentFormData.accountNumber?.trim(),
      accountHolder: paymentFormData.accountHolder?.trim().toUpperCase(),
      webhookProvider: paymentFormData.webhookProvider,
      paymentTimeoutMinutes: Number(paymentFormData.paymentTimeoutMinutes) || 5,
      bankFeeType: paymentFormData.bankFeeType as 'FIXED' | 'PERCENT',
      bankFeeAmount: Number(paymentFormData.bankFeeAmount) || 0,
      maxPendingOrdersPerCustomer: Math.max(0, Math.floor(Number(paymentFormData.maxPendingOrdersPerCustomer) || 0)),
      guideContent: paymentFormData.guideContent,
    };
    if (paymentFormData.webhookApiKey && paymentFormData.webhookApiKey.trim() !== '') {
      payload.webhookApiKey = paymentFormData.webhookApiKey.trim();
    }
    if (hasSensitivePaymentChanges()) {
      setPendingPaymentPayload(payload);
      setPaymentAdminPassword('');
      setIsPaymentPasswordModalOpen(true);
    } else {
      executeSavePayment(payload);
    }
  };

  const executeSavePayment = async (payload: PaymentConfigSaveRequest) => {
    try {
      if (defaultConfig?.id) {
        await updateConfig({ id: defaultConfig.id, data: payload }).unwrap();
      } else {
        await createConfig(payload).unwrap();
      }
      toast.success('Lưu cấu hình thanh toán thành công!');
      setIsPaymentPasswordModalOpen(false);
      setPaymentAdminPassword('');
      setPendingPaymentPayload(null);
    } catch (err: any) {
      const errorMsg = err?.data?.message || err?.error || 'Lỗi khi lưu cấu hình';
      toast.error(errorMsg);
    }
  };

  const handleConfirmPaymentPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentAdminPassword || paymentAdminPassword.trim() === '') {
      toast.error('Vui lòng nhập mật khẩu xác thực');
      return;
    }
    if (pendingPaymentPayload) {
      executeSavePayment({ ...pendingPaymentPayload, adminPassword: paymentAdminPassword.trim() });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header with Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 p-5 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Sliders className="text-blue-500" />
            Cấu Hình Hệ Thống
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Quản lý Telegram Bot động, cổng thanh toán tự động SePay và tham số vận hành
          </p>
        </div>

        {/* Tab switcher */}
        <div className="bg-slate-950 p-1.5 rounded-xl border border-slate-800 flex gap-1 shadow-inner self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('BOT')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'BOT'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Bot size={16} />
            <span>Telegram Bot</span>
          </button>
          <button
            onClick={() => setActiveTab('PAYMENT')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'PAYMENT'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <CreditCard size={16} />
            <span>Thanh Toán & SePay</span>
          </button>
          <button
            onClick={() => setActiveTab('USDT')}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'USDT'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Coins size={16} />
            <span>Thanh Toán USDT</span>
          </button>
        </div>
      </div>

      {/* ==================== TAB 3: USDT PAYMENT CONFIG ==================== */}
      {activeTab === 'USDT' && <UsdtSettingsTab />}

      {/* ==================== TAB 1: TELEGRAM BOT CONFIG ==================== */}
      {activeTab === 'BOT' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
          {/* Card Trạng Thái & Thông Tin Bot Hiện Tại */}
          <div className="glass p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                    <Bot size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Trạng Thái Telegram Bot</h3>
                    <p className="text-xs text-slate-400">Kết nối thời gian thực</p>
                  </div>
                </div>
                {botConfig?.status && (
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      botConfig.status === 'RUNNING'
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : botConfig.status === 'STARTING'
                        ? 'bg-blue-500/20 text-blue-400 border-blue-500/30 animate-pulse'
                        : botConfig.status === 'FAILED'
                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {botConfig.status}
                  </span>
                )}
              </div>

              {isBotLoading ? (
                <div className="py-12 flex items-center justify-center">
                  <Loader2 className="animate-spin text-blue-500" size={32} />
                </div>
              ) : botConfig?.botUsername ? (
                <div className="space-y-4 text-xs">
                  <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium">Tên Bot:</span>
                      <a
                        href={`https://t.me/${botConfig.botUsername}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-400 font-bold hover:underline flex items-center gap-1"
                      >
                        @{botConfig.botUsername}
                        <ExternalLink size={12} />
                      </a>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium">Token (Mã hóa):</span>
                      <span className="font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {botConfig.maskedToken || '••••••••'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium">Phương thức:</span>
                      <span className="font-bold text-white flex items-center gap-1.5">
                        {botConfig.mode === 'WEBHOOK' ? (
                          <>
                            <Globe size={14} className="text-blue-400" />
                            Webhook (HTTPS)
                          </>
                        ) : (
                          <>
                            <Radio size={14} className="text-amber-400" />
                            Long Polling
                          </>
                        )}
                      </span>
                    </div>
                    {botConfig.mode === 'WEBHOOK' && botConfig.webhookUrl && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-medium">Webhook URL:</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(botConfig.webhookUrl || '');
                              setIsCopiedTgWebhook(true);
                              toast.success('Đã sao chép Telegram Webhook URL!');
                              setTimeout(() => setIsCopiedTgWebhook(false), 2000);
                            }}
                            className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1"
                          >
                            {isCopiedTgWebhook ? <Check size={11} /> : <Copy size={11} />}
                            <span>{isCopiedTgWebhook ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-cyan-300 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800 break-all">
                          {botConfig.webhookUrl}
                        </p>
                      </div>
                    )}
                    {botConfig.errorMessage && (
                      <div className="p-2.5 bg-rose-950/40 border border-rose-800/50 rounded-lg text-rose-300 text-[11px] leading-relaxed">
                        ⚠️ <strong>Lỗi:</strong> {botConfig.errorMessage}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center space-y-3">
                  <p className="text-slate-400 text-xs">Chưa có Telegram Bot nào được kết nối với hệ thống.</p>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsConnectBotModalOpen(true)}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all"
              >
                <Bot size={16} />
                <span>{botConfig?.botUsername ? 'Đổi Bot Token Mới' : 'Kết Nối Telegram Bot'}</span>
              </button>

              {botConfig?.botUsername && (
                <button
                  type="button"
                  onClick={handleDisconnectClick}
                  disabled={isDisconnectingBot}
                  className="w-full py-2.5 bg-rose-950/30 hover:bg-rose-900/50 text-rose-400 border border-rose-800/40 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                >
                  <Power size={15} />
                  <span>Ngắt Kết Nối Bot</span>
                </button>
              )}
            </div>
          </div>

          {/* Form Cấu Hình Chi Tiết Bot */}
          <div className="lg:col-span-2 glass p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
              <Sliders size={20} className="text-blue-400" />
              <h3 className="text-base font-bold text-white">Tham Số Vận Hành Telegram Bot</h3>
            </div>

            <form onSubmit={handleBotSubmit} className="space-y-4">
              {/* Phương thức kết nối Telegram: Long Polling / Webhook (HTTPS) */}
              <div className="space-y-3 pb-4 border-b border-slate-800/80">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Globe size={14} className="text-blue-400" />
                  Phương thức kết nối Telegram
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectBotMode('WEBHOOK')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      botFormData.mode === 'WEBHOOK'
                        ? 'bg-blue-600/15 border-blue-500/70 ring-1 ring-blue-500/40'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Globe size={15} className="text-blue-400" />
                        Webhook (HTTPS)
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Khuyên dùng Prod
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                      Telegram đẩy tin tức thì về server HTTPS. Nhẹ RAM/CPU và không bị lỗi 409 khi Render deploy bản mới.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectBotMode('LONG_POLLING')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      botFormData.mode === 'LONG_POLLING'
                        ? 'bg-amber-500/15 border-amber-500/70 ring-1 ring-amber-500/40'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Radio size={15} className="text-amber-400" />
                        Long Polling
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        Local / Dev
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                      Server tự liên tục kéo tin từ Telegram. Không cần HTTPS công khai, phù hợp chạy thử trên máy cá nhân.
                    </p>
                  </button>
                </div>

                {botFormData.mode === 'WEBHOOK' && (
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-blue-500/30 space-y-3 animate-in fade-in duration-200">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                          <Globe size={13} className="text-cyan-400" />
                          Telegram Webhook URL (HTTPS) *
                        </label>
                        {suggestedTelegramWebhookUrl && botFormData.webhookUrl.trim() !== suggestedTelegramWebhookUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setBotFormData((prev) => ({ ...prev, webhookUrl: suggestedTelegramWebhookUrl }))
                            }
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold hover:underline"
                          >
                            Điền tự động URL Backend
                          </button>
                        )}
                      </div>
                      <input
                        type="url"
                        value={botFormData.webhookUrl}
                        onChange={(e) => setBotFormData({ ...botFormData, webhookUrl: e.target.value })}
                        placeholder="https://ten-backend.onrender.com/api/v1/telegram/webhook"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs placeholder:text-slate-500"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        Phải dùng địa chỉ HTTPS của <strong className="text-slate-200">Backend</strong> kết thúc bằng{' '}
                        <code className="text-cyan-300 bg-slate-900 px-1 py-0.5 rounded">/api/v1/telegram/webhook</code>.
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-emerald-400" />
                        Webhook Secret Token (Tùy chọn)
                      </label>
                      <input
                        type="text"
                        value={botFormData.webhookSecretToken}
                        onChange={(e) => setBotFormData({ ...botFormData, webhookSecretToken: e.target.value })}
                        placeholder="Để trống để hệ thống tự sinh & mã hóa mã bảo mật ngẫu nhiên (khuyên dùng)"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs placeholder:text-slate-500"
                      />
                    </div>

                    <div className="flex items-start gap-2 text-[11px] text-blue-200/90 bg-blue-500/10 border border-blue-500/20 rounded-lg p-2.5">
                      <Info size={14} className="text-blue-400 shrink-0 mt-0.5" />
                      <span>
                        Khi bấm <strong>Lưu Cấu Hình Telegram Bot</strong>, hệ thống sẽ tự tắt Long Polling cũ, tự gọi{' '}
                        <code className="font-mono text-blue-300">setWebhook</code> lên Telegram và <strong>giữ nguyên</strong> toàn bộ lời chào, menu & Admin ID hiện tại.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Metadata Contacts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <UserCheck size={14} className="text-cyan-400" />
                      Admin Telegram ID
                    </label>
                    <a
                      href="https://t.me/userinfobot"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1"
                    >
                      Lấy ID ở @userinfobot
                      <ExternalLink size={10} />
                    </a>
                  </div>
                  <input
                    type="text"
                    inputMode="text"
                    pattern="-?[0-9]*"
                    value={botFormData.adminChatId}
                    onChange={(e) => setBotFormData({ ...botFormData, adminChatId: sanitizeTelegramChatId(e.target.value) })}
                    placeholder="VD: 123456789 hoặc -100..."
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs placeholder:text-slate-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Chat ID Admin mặc định (hỗ trợ cả ID cá nhân hoặc Group -100...)</p>

                  {/* Khung hướng dẫn lấy ID */}
                  <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5 mt-2">
                    <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-[11px]">
                      <Info size={13} />
                      <span>Hướng dẫn lấy ID (cho người mới):</span>
                    </div>
                    <ol className="space-y-1 text-slate-300 text-[10px] leading-relaxed list-decimal list-inside pl-0.5">
                      <li>Mở Telegram, tìm bot <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer" className="text-cyan-400 underline font-semibold">@userinfobot</a></li>
                      <li>Bấm <strong>START</strong> (hoặc gõ <code className="bg-slate-800 px-1 py-0.5 rounded text-cyan-300 font-mono">/start</code>)</li>
                      <li>Copy dãy số ở dòng <strong>Id:</strong> (ví dụ: <code className="text-slate-400 font-mono">1234567890</code>) và dán vào ô trên</li>
                    </ol>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <MessageSquare size={14} className="text-blue-400" />
                    Telegram Hỗ Trợ
                  </label>
                  <input
                    type="text"
                    value={botFormData.contactTelegram}
                    onChange={(e) => setBotFormData({ ...botFormData, contactTelegram: e.target.value })}
                    placeholder="VD: @admin_support"
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Tự động hiển thị ở lời chào, bảo hành & nút "Hỗ trợ / Bảo hành"</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <Phone size={14} className="text-emerald-400" />
                    Số Điện Thoại / Zalo
                  </label>
                  <input
                    type="text"
                    value={botFormData.contactPhone}
                    onChange={(e) => setBotFormData({ ...botFormData, contactPhone: e.target.value })}
                    placeholder="VD: 0912345678"
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Kênh hỗ trợ dự phòng</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <button
                  type="submit"
                  disabled={isUpdatingBot || !botConfig?.botUsername}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all"
                >
                  {isUpdatingBot ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                  <span>Lưu Cấu Hình Telegram Bot</span>
                </button>
              </div>
            </form>
          </div>

          {/* ===== GROUP THÔNG BÁO TELEGRAM — KHÔNG CẦN MẬT KHẨU ADMIN ===== */}
          <div className="glass p-6 rounded-2xl border border-slate-800 shadow-xl lg:col-span-3 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                  <Bell size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Cấu Hình Group Thông Báo & Lệnh Tra Cứu Telegram</h3>
                  <p className="text-xs text-slate-400">
                    Tách gọn 3 Group vận hành chính (Đơn cần xử lý, Hàng mới nguồn API, Tiền & Doanh thu) + hỗ trợ hỏi Bot trực tiếp
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 self-start sm:self-auto">
                Lưu nhanh không cần mật khẩu Admin
              </span>
            </div>

            {/* Hướng dẫn thiết lập nhanh & nói chuyện với Bot */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-blue-500/25 space-y-1.5">
                <div className="flex items-center gap-1.5 text-blue-300 font-bold">
                  <Info size={14} />
                  <span>Cách lấy Group Chat ID (-100...) trong 10 giây:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px] leading-relaxed pl-0.5">
                  <li>
                    Tạo Group Telegram và thêm Bot{' '}
                    <strong className="text-cyan-300 font-mono">@{botConfig?.botUsername || 'ten_bot_cua_ban'}</strong>{' '}
                    vào Group.
                  </li>
                  <li>
                    Gõ lệnh <code className="bg-slate-800 px-1.5 py-0.5 rounded text-amber-300 font-mono font-bold">/chatid</code>{' '}
                    → Copy ID dạng <code className="text-cyan-300 font-mono">-100xxxxxxxxxx</code> dán xuống dưới.
                  </li>
                  <li>
                    Bấm <strong>Gửi thử</strong> để kiểm tra kết nối rồi bấm <strong>Lưu Cấu Hình Group</strong>.
                  </li>
                </ol>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/25 space-y-1.5">
                <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                  <MessageSquare size={14} />
                  <span>Hỏi đáp & xem báo cáo trực tiếp trong Group:</span>
                </div>
                <ul className="space-y-1 text-slate-300 text-[11px] leading-relaxed">
                  <li>
                    • <strong>Lệnh nhanh:</strong>{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-300 font-mono">/dt</code> (doanh thu),{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-300 font-mono">/sp</code> (từng SP),{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-300 font-mono">/vi</code>,{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded text-rose-300 font-mono">/donloi</code>,{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded text-cyan-300 font-mono">/nguon</code>,{' '}
                    <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">/lenh</code>.
                  </li>
                  <li>
                    • <strong>Nói tiếng Việt tự nhiên</strong> (<em>&ldquo;doanh thu hôm nay&rdquo;</em>, <em>&ldquo;doanh thu chatgpt 7 ngày&rdquo;</em>): chỉ cần{' '}
                    <strong className="text-white">cấp quyền Admin cho Bot</strong> trong Group (hoặc Reply tin Bot).
                  </li>
                </ul>
              </div>
            </div>

            {/* Lưới 3 Group chính */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Group 1: Đơn hàng cần xử lý */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-rose-500/30 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                    <AlertTriangle size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">1. Group Đơn Hàng Cần Xử Lý</h4>
                    <p className="text-[11px] text-slate-400">
                      Đơn giao thủ công vừa thanh toán + Đơn bị lỗi giao/nguồn API + Chuyển khoản cần đối soát.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="text"
                    pattern="-?[0-9]*"
                    value={notifGroups.orderActionGroupChatId}
                    onChange={(e) =>
                      setNotifGroups((prev) => ({
                        ...prev,
                        orderActionGroupChatId: sanitizeTelegramChatId(e.target.value),
                      }))
                    }
                    placeholder="VD: -1001234567890 (trống = dùng Admin ID)"
                    className="flex-1 bg-slate-950/90 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono text-xs placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleTestNotificationGroup(
                        'orderAction',
                        notifGroups.orderActionGroupChatId,
                        'Group 1 — Đơn hàng cần xử lý'
                      )
                    }
                    disabled={
                      testingGroupKey === 'orderAction' ||
                      !notifGroups.orderActionGroupChatId.trim() ||
                      botConfig?.status !== 'RUNNING'
                    }
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {testingGroupKey === 'orderAction' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>Gửi thử</span>
                  </button>
                </div>
                <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span>Lệnh nhanh:</span>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-rose-300 font-mono">/donloi</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-rose-300 font-mono">/don ORD_...</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300 font-mono">/lenh</code>
                </div>
              </div>

              {/* Group 2: Sản phẩm có hàng mới ở nguồn API */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-cyan-500/30 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shrink-0">
                    <Package size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">2. Group Nguồn API Có Hàng Mới</h4>
                    <p className="text-[11px] text-slate-400">
                      Tất cả sản phẩm mới / về thêm hàng từ TunVnMMO, Roboticvn, QuangTruc (gồm cả SP chưa bán).
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="text"
                    pattern="-?[0-9]*"
                    value={notifGroups.supplierStockGroupChatId}
                    onChange={(e) =>
                      setNotifGroups((prev) => ({
                        ...prev,
                        supplierStockGroupChatId: sanitizeTelegramChatId(e.target.value),
                      }))
                    }
                    placeholder="VD: -1001234567890 (để trống để tắt)"
                    className="flex-1 bg-slate-950/90 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono text-xs placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleTestNotificationGroup(
                        'supplierStock',
                        notifGroups.supplierStockGroupChatId,
                        'Group 2 — Nguồn API có hàng mới'
                      )
                    }
                    disabled={
                      testingGroupKey === 'supplierStock' ||
                      !notifGroups.supplierStockGroupChatId.trim() ||
                      botConfig?.status !== 'RUNNING'
                    }
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {testingGroupKey === 'supplierStock' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>Gửi thử</span>
                  </button>
                </div>
                <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span>Lệnh nhanh:</span>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-cyan-300 font-mono">/nguon</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-cyan-300 font-mono">/quetkho</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-cyan-300 font-mono">/hangmoi chatgpt</code>
                </div>
              </div>

              {/* Group 3: Biến động tiền / Ví & Báo cáo doanh thu */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-emerald-500/30 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <Wallet size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">3. Group Tiền, Ví & Báo Cáo Doanh Thu</h4>
                    <p className="text-[11px] text-slate-400">
                      Nạp/trừ/hoàn ví + Chuyển khoản thanh toán đơn + Tự động tổng kết doanh thu 23:55 hằng ngày.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="text"
                    pattern="-?[0-9]*"
                    value={notifGroups.walletGroupChatId}
                    onChange={(e) =>
                      setNotifGroups((prev) => ({
                        ...prev,
                        walletGroupChatId: sanitizeTelegramChatId(e.target.value),
                      }))
                    }
                    placeholder="VD: -1001234567890 (để trống để tắt)"
                    className="flex-1 bg-slate-950/90 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-xs placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleTestNotificationGroup(
                        'wallet',
                        notifGroups.walletGroupChatId,
                        'Group 3 — Tiền & Doanh thu'
                      )
                    }
                    disabled={
                      testingGroupKey === 'wallet' ||
                      !notifGroups.walletGroupChatId.trim() ||
                      botConfig?.status !== 'RUNNING'
                    }
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {testingGroupKey === 'wallet' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>Gửi thử</span>
                  </button>
                </div>
                <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span>Lệnh nhanh:</span>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-300 font-mono">/dt</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-300 font-mono">/dt homqua</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-300 font-mono">/sp</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-300 font-mono">/sp chatgpt</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-300 font-mono">/vi</code>
                  <code className="bg-slate-950 px-1.5 py-0.5 rounded text-amber-300 font-mono">/lenh</code>
                </div>
              </div>

              {/* Group 4 (Tùy chọn): Đơn hàng cần gia hạn */}
              <div className="p-4 rounded-xl bg-slate-900/55 border border-slate-700/70 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/15 text-violet-300 border border-violet-500/25 flex items-center justify-center shrink-0">
                      <RefreshCw size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">4. Group Đơn Cần Gia Hạn</h4>
                      <p className="text-[11px] text-slate-400">
                        Nhắc mốc ≤ 3 ngày, ≤ 24h & hết hạn cho gói có thời hạn. Để trống nếu chưa cần dùng.
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-400 border border-slate-700 shrink-0">
                    Tùy chọn
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    inputMode="text"
                    pattern="-?[0-9]*"
                    value={notifGroups.renewalGroupChatId}
                    onChange={(e) =>
                      setNotifGroups((prev) => ({
                        ...prev,
                        renewalGroupChatId: sanitizeTelegramChatId(e.target.value),
                      }))
                    }
                    placeholder="Để trống để tắt (mở rộng sau)"
                    className="flex-1 min-w-[180px] bg-slate-950/90 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-violet-500 font-mono text-xs placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleTestNotificationGroup(
                        'renewal',
                        notifGroups.renewalGroupChatId,
                        'Group 4 — Đơn cần gia hạn'
                      )
                    }
                    disabled={
                      testingGroupKey === 'renewal' ||
                      !notifGroups.renewalGroupChatId.trim() ||
                      botConfig?.status !== 'RUNNING'
                    }
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {testingGroupKey === 'renewal' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>Gửi thử</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleScanRenewalsNow}
                    disabled={
                      isScanningRenewals ||
                      !botConfig?.renewalGroupChatId ||
                      botConfig?.status !== 'RUNNING'
                    }
                    title="Quét ngay toàn bộ ghế ChatGPT & đơn có thời hạn sắp hết hạn và gửi về Group 4"
                    className="px-3 py-2 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 disabled:opacity-40 disabled:cursor-not-allowed text-violet-200 text-xs font-semibold border border-violet-500/40 flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    {isScanningRenewals ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                    <span>Quét ngay</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                <span>
                  Mã OTP quên mật khẩu luôn gửi riêng về Telegram cá nhân trong Hồ sơ Admin, không bao giờ gửi vào Group.
                </span>
              </p>
              <button
                type="button"
                onClick={handleSaveNotificationGroups}
                disabled={isSavingNotifGroups || !botConfig?.botUsername}
                className="sm:w-64 py-3 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-600/25 transition-all shrink-0"
              >
                {isSavingNotifGroups ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                <span>Lưu Cấu Hình Group</span>
              </button>
            </div>
          </div>

          {/* ===== Lời chào /start — ĐẶT NGOÀI <form> ở trên, nếu không sẽ bật modal mật khẩu ===== */}
          <div className="glass p-6 rounded-2xl border border-slate-800 shadow-xl lg:col-span-3 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-400 border border-violet-500/30 flex items-center justify-center">
                  <MessageSquare size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Lời chào khi khách bấm /start</h3>
                  <p className="text-xs text-slate-400">Hỗ trợ Markdown Telegram — *đậm*, _nghiêng_, `code`</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWelcomeDraft(DEFAULT_WELCOME_TEMPLATE)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700 transition-colors"
              >
                <RotateCcw size={13} />
                Dùng mẫu mặc định
              </button>
            </div>

            {/* Thanh Chèn biến Smart Chips & Nút xem hướng dẫn */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-300 font-semibold">
                  <Sparkles size={14} className="text-amber-400" />
                  <span>Chèn biến tự động điền thông tin khách:</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVariableGuide(!showVariableGuide)}
                  className="flex items-center gap-1 text-[11px] text-violet-400 hover:text-violet-300 transition-colors font-medium cursor-pointer"
                >
                  <HelpCircle size={13} />
                  <span>{showVariableGuide ? 'Thu gọn chú giải' : 'Xem chú giải ý nghĩa các biến'}</span>
                </button>
              </div>

              {/* Danh sách các nút chèn biến dạng Chip thông minh */}
              <div className="flex flex-wrap items-center gap-2">
                {WELCOME_VARIABLES.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => insertWelcomeVar(v.key)}
                    title={`${v.key}: ${v.desc}\nVí dụ: ${v.example}`}
                    className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all active:scale-95 ${v.color}`}
                  >
                    <Plus size={12} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                    <span className="font-mono font-bold">{v.key}</span>
                    <span className="text-[10px] opacity-80 pl-1 border-l border-current/20">
                      {v.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Khung Bảng Hướng dẫn & Chú giải chi tiết */}
              {showVariableGuide && (
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center gap-1.5 text-violet-400 font-bold text-xs">
                    <Info size={14} />
                    <span>Ý nghĩa từng biến khi gửi tin nhắn cho khách:</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="pb-1.5 font-semibold w-28">Mã biến</th>
                          <th className="pb-1.5 font-semibold">Ý nghĩa & Ví dụ thực tế</th>
                          <th className="pb-1.5 font-semibold">Khi khách không có dữ liệu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900 text-slate-300">
                        {WELCOME_VARIABLES.map((v) => (
                          <tr key={v.key} className="hover:bg-slate-900/40">
                            <td className="py-2 font-mono font-bold text-violet-300">
                              <button
                                type="button"
                                onClick={() => insertWelcomeVar(v.key)}
                                className="hover:underline cursor-pointer text-left"
                                title="Bấm để chèn vào ô soạn thảo"
                              >
                                {v.key}
                              </button>
                            </td>
                            <td className="py-2 pr-3">
                              <span className="font-medium text-white">{v.desc}</span>
                              <span className="text-slate-400 block text-[10px] mt-0.5">
                                Ví dụ render: <span className="text-emerald-400 font-mono font-semibold">{v.example}</span>
                              </span>
                            </td>
                            <td className="py-2 text-[10px] text-slate-400">
                              {v.fallback}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="pt-2 border-t border-slate-900 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-300 font-semibold">Cú pháp Markdown Telegram:</span>
                      <span><code className="text-violet-300 bg-slate-900 px-1 py-0.5 rounded font-mono">*in đậm*</code></span>
                      <span><code className="text-violet-300 bg-slate-900 px-1 py-0.5 rounded font-mono">_in nghiêng_</code></span>
                      <span><code className="text-violet-300 bg-slate-900 px-1 py-0.5 rounded font-mono">`mã code`</code></span>
                    </div>
                    <span className="text-slate-500 italic">
                      🛡️ Tên khách có ký tự đặc biệt (* _ ` [ ]) sẽ được lọc tự động để chống vỡ tin nhắn.
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <textarea
                ref={welcomeRef}
                rows={8}
                maxLength={4096}
                value={welcomeDraft}
                onChange={(e) => setWelcomeDraft(e.target.value)}
                placeholder="Để trống = dùng lời chào mặc định của hệ thống"
                className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-violet-500 font-mono text-xs leading-relaxed resize-y placeholder:text-slate-500"
              />
              <div className="flex items-center justify-between mt-1 gap-3">
                <p className="text-[10px] text-slate-500">
                  Ký tự * _ ` [ ] trong tên khách được lọc tự động để không làm vỡ định dạng.
                </p>
                <span className={`text-[10px] font-mono shrink-0 ${welcomeDraft.length > 4000 ? 'text-rose-400 font-bold' : 'text-slate-500'}`}>
                  {welcomeDraft.length} / 4096
                </span>
              </div>
            </div>

            {!botConfig?.adminChatId && (
              <div className="flex items-center gap-1.5 text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                <Info size={13} />
                <span>Điền Admin Chat ID ở trên để dùng được chức năng gửi thử.</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={handleTestWelcome}
                disabled={isTestingWelcome || !botConfig?.adminChatId || botConfig?.status !== 'RUNNING'}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-slate-700 transition-all"
              >
                {isTestingWelcome ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                <span>Gửi thử cho tôi</span>
              </button>
              <button
                type="button"
                onClick={handleSaveWelcome}
                disabled={isSavingWelcome || !botConfig?.botUsername}
                className="flex-1 py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-violet-600/30 transition-all"
              >
                {isSavingWelcome ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                <span>Lưu lời chào</span>
              </button>
            </div>
          </div>

          {/* ===== Tin nhắn Menu Danh mục & Sản phẩm — Không cần mật khẩu Admin ===== */}
          <div className="glass p-6 rounded-2xl border border-slate-800 shadow-xl lg:col-span-3 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
                  <BookOpen size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Tin nhắn Menu Danh mục & Sản phẩm</h3>
                  <p className="text-xs text-slate-400">
                    Tùy chỉnh lời dẫn khi khách bấm "🛒 Xem sản phẩm" và khi bấm vào 1 danh mục. Hỗ trợ Markdown Telegram (*đậm*, _nghiêng_, `code`).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCategoryMenuDraft('');
                  setCategoryProductsDraft('');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700 transition-colors self-start sm:self-auto"
              >
                <RotateCcw size={13} />
                Đưa cả 2 về mặc định
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Ô 1: Khi bấm "Danh mục" */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200">
                    1. Khi khách bấm &ldquo;Danh mục&rdquo;
                  </label>
                  <button
                    type="button"
                    onClick={() => setCategoryMenuDraft(DEFAULT_CATEGORY_MENU_TEXT)}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
                  >
                    Chèn mẫu mặc định
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategoryMenuDraft((prev) => (prev ? `${prev} {supportTelegram}` : '{supportTelegram}'))}
                    className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] transition-all active:scale-95 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30"
                  >
                    <Plus size={11} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                    <span className="font-mono font-bold">{'{supportTelegram}'}</span>
                    <span className="text-[10px] opacity-80 pl-1 border-l border-current/20">
                      Tele Admin
                    </span>
                  </button>
                </div>
                <textarea
                  rows={6}
                  maxLength={4096}
                  value={categoryMenuDraft}
                  onChange={(e) => setCategoryMenuDraft(e.target.value)}
                  placeholder={`Để trống = dùng mẫu mặc định DTPREMIUM`}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono text-xs leading-relaxed resize-y placeholder:text-slate-500"
                />
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                  <span>Hiển thị phía trên các nút chọn danh mục (và khi bấm Quay lại / Làm mới).</span>
                  <span className={`font-mono shrink-0 ${categoryMenuDraft.length > 4000 ? 'text-rose-400 font-bold' : ''}`}>
                    {categoryMenuDraft.length} / 4096
                  </span>
                </div>
              </div>

              {/* Ô 2: Khi bấm vào 1 danh mục */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-200">
                    2. Khi khách bấm vào 1 danh mục
                  </label>
                  <button
                    type="button"
                    onClick={() => setCategoryProductsDraft(DEFAULT_CATEGORY_PRODUCTS_TEXT)}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
                  >
                    Chèn mẫu mặc định
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => insertCategoryVar('{categoryEmoji}')}
                    className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] transition-all active:scale-95 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-500/30"
                  >
                    <Plus size={11} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                    <span className="font-mono font-bold">{'{categoryEmoji}'}</span>
                    <span className="text-[10px] opacity-80 pl-1 border-l border-current/20">
                      Emoji DM
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertCategoryVar('{categoryName}')}
                    className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] transition-all active:scale-95 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-500/30"
                  >
                    <Plus size={11} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                    <span className="font-mono font-bold">{'{categoryName}'}</span>
                    <span className="text-[10px] opacity-80 pl-1 border-l border-current/20">
                      Tên DM
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertCategoryVar('{categoryDescription}')}
                    className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] transition-all active:scale-95 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-500/30"
                  >
                    <Plus size={11} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                    <span className="font-mono font-bold">{'{categoryDescription}'}</span>
                    <span className="text-[10px] opacity-80 pl-1 border-l border-current/20">
                      Mô tả DM
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => insertCategoryVar('{supportTelegram}')}
                    className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] transition-all active:scale-95 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30"
                  >
                    <Plus size={11} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                    <span className="font-mono font-bold">{'{supportTelegram}'}</span>
                    <span className="text-[10px] opacity-80 pl-1 border-l border-current/20">
                      Tele Admin
                    </span>
                  </button>
                </div>
                <textarea
                  ref={categoryProductsRef}
                  rows={6}
                  maxLength={4096}
                  value={categoryProductsDraft}
                  onChange={(e) => setCategoryProductsDraft(e.target.value)}
                  placeholder="Để trống = dùng mẫu mặc định (Chính sách bảo hành NW/W/FW)"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono text-xs leading-relaxed resize-y placeholder:text-slate-500"
                />
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                  <span>Hiển thị phía trên danh sách sản phẩm thuộc danh mục đó.</span>
                  <span className={`font-mono shrink-0 ${categoryProductsDraft.length > 4000 ? 'text-rose-400 font-bold' : ''}`}>
                    {categoryProductsDraft.length} / 4096
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Info size={13} className="text-cyan-400 shrink-0" />
                <span>Để trống ô nào thì bot sẽ tự dùng lại dòng chữ mặc định cho ô đó. Áp dụng ngay sau khi bấm lưu.</span>
              </p>
              <button
                type="button"
                onClick={handleSaveMenuMessages}
                disabled={isSavingMenuMessages || !botConfig?.botUsername}
                className="sm:w-64 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/30 transition-all shrink-0"
              >
                {isSavingMenuMessages ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                <span>Lưu tin nhắn menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: PAYMENT & SEPAY CONFIG ==================== */}
      {activeTab === 'PAYMENT' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-300">
          <div className="glass p-6 rounded-xl border border-slate-700/50">
            <div className="flex items-center space-x-2 mb-6 border-b border-slate-700/50 pb-4">
              <CreditCard className="text-blue-400" />
              <h2 className="text-xl font-semibold text-white">Cấu hình Thanh toán</h2>
            </div>

            {isPaymentLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="animate-spin text-slate-500" size={32} />
              </div>
            ) : (
              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                {/* ACCORDION 1: THÔNG TIN TÀI KHOẢN NGÂN HÀNG */}
                <div className="bg-slate-900/60 rounded-xl border border-slate-700/60 overflow-hidden transition-all duration-200">
                  <button
                    type="button"
                    onClick={() => setIsBankConfigOpen(!isBankConfigOpen)}
                    className="w-full p-4 flex items-center justify-between bg-slate-800/40 hover:bg-slate-800/70 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Thông tin Tài khoản Ngân hàng</h4>
                        <p className="text-xs text-slate-400">Tài khoản nhận tiền và tạo mã VietQR</p>
                      </div>
                    </div>
                    <div className="text-slate-400">
                      {isBankConfigOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </button>

                  {isBankConfigOpen && (
                    <div className="p-4 space-y-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="relative" ref={dropdownRef}>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Mã Ngân hàng (BIN / Tên viết tắt)</label>
                        <div
                          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus-within:ring-2 focus-within:ring-blue-500 cursor-pointer flex justify-between items-center text-sm"
                          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        >
                          <span className={paymentFormData.bankName ? 'text-white font-medium' : 'text-gray-400'}>
                            {paymentFormData.bankName
                              ? banks.find((b) => b.shortName === paymentFormData.bankName || b.qrCode === paymentFormData.bankCode)?.displayName || paymentFormData.bankName
                              : '-- Chọn Ngân hàng --'}
                          </span>
                          <ChevronDown size={18} className="text-gray-400" />
                        </div>

                        {isDropdownOpen && (
                          <div className="absolute z-20 w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                            <div className="p-2 border-b border-slate-700/50 flex items-center space-x-2 bg-slate-800/80 sticky top-0">
                              <Search size={16} className="text-gray-400" />
                              <input
                                type="text"
                                autoFocus
                                placeholder="Tìm ngân hàng (VD: MB, Vietcombank...)"
                                value={searchBank}
                                onChange={(e) => setSearchBank(e.target.value)}
                                className="w-full bg-transparent text-white focus:outline-none text-sm"
                              />
                            </div>
                            <div className="max-h-60 overflow-y-auto custom-scrollbar">
                              {banks
                                .filter(
                                  (bank) =>
                                    bank.displayName.toLowerCase().includes(searchBank.toLowerCase()) ||
                                    bank.shortName.toLowerCase().includes(searchBank.toLowerCase())
                                )
                                .map((bank) => (
                                  <div
                                    key={bank.key}
                                    className="px-4 py-2 hover:bg-blue-600/20 cursor-pointer text-sm text-slate-200 flex flex-col"
                                    onClick={() => {
                                      setPaymentFormData({
                                        ...paymentFormData,
                                        bankName: bank.shortName,
                                        bankCode: bank.qrCode,
                                      });
                                      setIsDropdownOpen(false);
                                      setSearchBank('');
                                    }}
                                  >
                                    <span className="font-medium text-blue-400">{bank.shortName}</span>
                                    <span className="text-xs text-slate-400">{bank.displayName}</span>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Số Tài Khoản</label>
                        <input
                          type="text"
                          name="accountNumber"
                          required
                          value={paymentFormData.accountNumber}
                          onChange={handlePaymentChange}
                          placeholder="Nhập số tài khoản ngân hàng"
                          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Tên Chủ Tài Khoản</label>
                        <input
                          type="text"
                          name="accountHolder"
                          required
                          value={paymentFormData.accountHolder}
                          onChange={handlePaymentChange}
                          placeholder="VIET HOA CHU KHONG DAU"
                          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* ACCORDION 2: CỔNG THANH TOÁN TỰ ĐỘNG (WEBHOOK / SEPAY) */}
                <div className="bg-slate-900/60 rounded-xl border border-slate-700/60 overflow-hidden transition-all duration-200">
                  <button
                    type="button"
                    onClick={() => setIsWebhookConfigOpen(!isWebhookConfigOpen)}
                    className="w-full p-4 flex items-center justify-between bg-slate-800/40 hover:bg-slate-800/70 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-600/20 text-amber-400 flex items-center justify-center">
                        <Zap size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Cổng Thanh toán Tự động (SePay Webhook)</h4>
                        <p className="text-xs text-slate-400">Tích hợp SePay tự động đối soát và giao hàng</p>
                      </div>
                    </div>
                    <div className="text-slate-400">
                      {isWebhookConfigOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </button>

                  {isWebhookConfigOpen && (
                    <div className="p-4 space-y-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Cổng thanh toán tự động</label>
                        <select
                          name="webhookProvider"
                          value={paymentFormData.webhookProvider}
                          onChange={handlePaymentChange}
                          className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer text-sm mb-2"
                        >
                          <option value="NONE">Tắt (Admin tự kiểm tra và duyệt đơn thủ công)</option>
                          <option value="SEPAY">SePay (sepay.vn) - Tự động đối soát & giao hàng</option>
                        </select>
                      </div>

                      {paymentFormData.webhookProvider === 'SEPAY' && (
                        <div className="space-y-4 pt-3 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                🔗 <strong>URL Webhook của bạn</strong> (Dán vào SePay)
                              </span>
                              <span className="text-[11px] text-emerald-400 font-normal">Sẵn sàng nhận dữ liệu</span>
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                readOnly
                                value={sepayWebhookUrl}
                                className="w-full bg-slate-950/70 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 font-mono select-all focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={handleCopyWebhook}
                                className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
                              >
                                {isCopiedWebhook ? <Check size={14} className="text-white" /> : <Copy size={14} />}
                                <span>{isCopiedWebhook ? 'Đã chép' : 'Sao chép'}</span>
                              </button>
                            </div>
                          </div>

                          <div className="bg-blue-950/30 border border-blue-800/40 rounded-xl p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-blue-300 flex items-center gap-1.5">
                                <BookOpen size={15} className="text-blue-400" />
                                Hướng dẫn kết nối SePay trong 3 bước (Người mới)
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowSePayGuide(!showSePayGuide)}
                                className="text-xs text-blue-400 hover:text-blue-300 hover:underline font-medium"
                              >
                                {showSePayGuide ? 'Thu gọn' : 'Xem chi tiết'}
                              </button>
                            </div>

                            {showSePayGuide && (
                              <div className="text-xs text-slate-300 space-y-2.5 pt-2 border-t border-blue-900/40 animate-in fade-in slide-in-from-top-1 duration-200">
                                <div className="flex items-start gap-2">
                                  <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">1</span>
                                  <div>
                                    Đăng nhập vào <a href="https://my.sepay.vn" target="_blank" rel="noreferrer" className="text-blue-400 underline font-medium inline-flex items-center gap-0.5">my.sepay.vn <ExternalLink size={11} /></a> $\rightarrow$ Menu bên trái chọn <strong>Tích hợp Webhook</strong> $\rightarrow$ Bấm <strong>Tạo Webhook mới</strong>.
                                  </div>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">2</span>
                                  <div>
                                    Dán <strong>URL Webhook</strong> vừa copy ở trên vào ô URL. Ở mục <em>Điều kiện gửi Webhook</em>, chọn: <strong>"Gửi tất cả giao dịch"</strong> (Mặc định).
                                  </div>
                                </div>
                                <div className="flex items-start gap-2">
                                  <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">3</span>
                                  <div>
                                    Copy chuỗi <strong>API Key</strong> bí mật trên SePay dán vào ô <em>Webhook API Key</em> bên dưới $\rightarrow$ Bấm <strong>Lưu Cấu Hình</strong> là hoàn tất!
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                              <span className="flex items-center gap-2">
                                Webhook API Key
                                {defaultConfig?.isWebhookApiKeyConfigured && (
                                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                                    ✓ Đã cấu hình an toàn
                                  </span>
                                )}
                              </span>
                            </label>
                            <div className="relative">
                              <input
                                type={showApiKey ? 'text' : 'password'}
                                name="webhookApiKey"
                                value={paymentFormData.webhookApiKey}
                                onChange={handlePaymentChange}
                                placeholder={defaultConfig?.isWebhookApiKeyConfigured ? '•••••••• (Để trống nếu giữ nguyên API Key hiện tại)' : 'Dán mã API Key lấy từ SePay vào đây'}
                                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 text-sm font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => setShowApiKey(!showApiKey)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                              >
                                {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ACCORDION 3: CẤU HÌNH ĐƠN HÀNG & PHÍ GIAO DỊCH */}
                <div className="bg-slate-900/60 rounded-xl border border-slate-700/60 overflow-hidden transition-all duration-200">
                  <button
                    type="button"
                    onClick={() => setIsOrderConfigOpen(!isOrderConfigOpen)}
                    className="w-full p-4 flex items-center justify-between bg-slate-800/40 hover:bg-slate-800/70 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center">
                        <Sliders size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Cấu hình Đơn hàng & Phí</h4>
                        <p className="text-xs text-slate-400">Thời gian chờ & phí giao dịch</p>
                      </div>
                    </div>
                    <div className="text-slate-400">
                      {isOrderConfigOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </button>

                  {isOrderConfigOpen && (
                    <div className="p-4 space-y-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                          <Clock size={14} className="text-amber-400" />
                          Thời gian chờ thanh toán (Phút)
                        </label>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            min="1"
                            max="120"
                            name="paymentTimeoutMinutes"
                            value={paymentFormData.paymentTimeoutMinutes}
                            onChange={handlePaymentChange}
                            className="w-24 bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center font-bold"
                          />
                          <span className="text-xs text-slate-400 leading-relaxed">
                            Sau <strong className="text-amber-400">{paymentFormData.paymentTimeoutMinutes || 5} phút</strong>, mã QR sẽ tự động bị xóa khỏi chat.
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-200">
                          Số đơn chờ thanh toán tối đa (Mỗi khách)
                        </label>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            name="maxPendingOrdersPerCustomer"
                            value={paymentFormData.maxPendingOrdersPerCustomer}
                            onChange={handlePaymentChange}
                            placeholder="0 = Không giới hạn"
                            className="w-24 bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center font-bold"
                          />
                          <span className="text-xs text-slate-400 leading-relaxed">
                            Gõ con số bạn muốn (VD: 3, 5, 10...). Nhập <strong className="text-amber-400">0</strong> để cho phép khách tạo đơn chuyển khoản không giới hạn.
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 space-y-3">
                        <label className="block text-xs font-semibold text-slate-200">Phí giao dịch (Khách chịu)</label>
                        <div className="grid grid-cols-2 gap-4">
                          <select
                            name="bankFeeType"
                            value={paymentFormData.bankFeeType}
                            onChange={(e) => setPaymentFormData({ ...paymentFormData, bankFeeType: e.target.value as 'FIXED' | 'PERCENT' })}
                            className="bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                          >
                            <option value="FIXED">Cố định (VNĐ)</option>
                            <option value="PERCENT">Phần trăm (%)</option>
                          </select>
                          {paymentFormData.bankFeeType === 'PERCENT' ? (
                            <input
                              type="number"
                              name="bankFeeAmount"
                              value={paymentFormData.bankFeeAmount}
                              onChange={handlePaymentChange}
                              className="bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                              placeholder="%"
                            />
                          ) : (
                            <CurrencyInput
                              value={paymentFormData.bankFeeAmount}
                              onChange={(val) => setPaymentFormData({ ...paymentFormData, bankFeeAmount: Number(val) || 0 })}
                              className="bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono w-full"
                              placeholder="VNĐ"
                              suffix="đ"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* ACCORDION 4: CẤU HÌNH HƯỚNG DẪN & CHÍNH SÁCH BOT */}
                <div className="bg-slate-900/60 rounded-xl border border-slate-700/60 overflow-hidden transition-all duration-200">
                  <button
                    type="button"
                    onClick={() => setIsGuideConfigOpen(!isGuideConfigOpen)}
                    className="w-full p-4 flex items-center justify-between bg-slate-800/40 hover:bg-slate-800/70 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-purple-600/20 text-purple-400 flex items-center justify-center">
                        <BookOpen size={18} />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">Hướng dẫn & Chính sách Bot</h4>
                        <p className="text-xs text-slate-400">Nội dung hiển thị khi khách bấm "Hướng dẫn" trên Telegram</p>
                      </div>
                    </div>
                    <div className="text-slate-400">
                      {isGuideConfigOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </button>

                  {isGuideConfigOpen && (
                    <div className="p-4 space-y-3 border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-200">
                          Nội dung Hướng dẫn (Hỗ trợ Markdown Telegram)
                        </label>
                        <button
                          type="button"
                          onClick={() => setPaymentFormData({ ...paymentFormData, guideContent: DEFAULT_GUIDE_TEMPLATE })}
                          className="text-xs text-blue-400 hover:text-blue-300 hover:underline flex items-center gap-1 font-medium"
                        >
                          <Zap size={13} />
                          Áp dụng mẫu mặc định
                        </button>
                      </div>

                      <textarea
                        name="guideContent"
                        rows={8}
                        value={paymentFormData.guideContent}
                        onChange={(e) => setPaymentFormData({ ...paymentFormData, guideContent: e.target.value })}
                        placeholder={DEFAULT_GUIDE_TEMPLATE}
                        className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs leading-relaxed custom-scrollbar"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-700/50">
                  <button
                    type="submit"
                    disabled={isSavingPayment}
                    className="btn btn-primary w-full bg-blue-600 hover:bg-blue-500 py-3 flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/20"
                  >
                    {isSavingPayment ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                    <span>{isSavingPayment ? 'Đang lưu...' : 'Lưu Cấu Hình Thanh Toán'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="glass p-6 rounded-xl border border-slate-700/50 h-fit">
            <h2 className="text-xl font-semibold text-white mb-4">Mô phỏng VietQR</h2>
            <div className="bg-slate-800 rounded-lg p-6 flex flex-col items-center justify-center text-center border border-slate-700 border-dashed min-h-[300px]">
              {paymentFormData.bankName && paymentFormData.accountNumber ? (
                <>
                  <img
                    key={`${paymentFormData.bankName}-${paymentFormData.accountNumber}`}
                    src={`https://img.vietqr.io/image/${paymentFormData.bankName}-${paymentFormData.accountNumber}-compact2.png?amount=50000&addInfo=TEST_QR&accountName=${encodeURIComponent(paymentFormData.accountHolder)}`}
                    alt="VietQR Preview"
                    className="w-48 h-48 rounded-lg shadow-xl mb-4 bg-white p-2"
                  />
                  <p className="text-slate-300 font-medium">Mô phỏng ảnh QR khi khách mua hàng</p>
                  <p className="text-slate-500 text-sm mt-2">Dùng App ngân hàng quét thử để kiểm tra (không cần chuyển tiền thật).</p>
                </>
              ) : (
                <p className="text-slate-500">Vui lòng điền đủ Mã Ngân hàng và Số Tài Khoản để xem trước mã QR.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL XÁC THỰC MẬT KHẨU BOT CONFIG ==================== */}
      {isBotPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Xác Nhận Bảo Mật Admin</h3>
                  <p className="text-xs text-slate-400">Yêu cầu xác thực tài khoản Quản trị</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBotPasswordModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-amber-950/40 border border-amber-800/40 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed">
              <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                {botActionType === 'DISCONNECT'
                  ? 'Bạn sắp ngắt kết nối Bot Telegram khỏi hệ thống. Bot sẽ ngừng phản hồi khách hàng ngay lập tức.'
                  : 'Bạn đang thay đổi cấu hình runtime/phương thức nhận tin của Bot Telegram. Vui lòng xác thực mật khẩu Admin.'}
              </div>
            </div>

            <form onSubmit={handleConfirmBotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Lock size={14} className="text-blue-400" />
                  Mật khẩu tài khoản Admin
                </label>
                <div className="relative">
                  <input
                    type={showBotAdminPassword ? 'text' : 'password'}
                    autoFocus
                    required
                    value={botAdminPassword}
                    onChange={(e) => setBotAdminPassword(e.target.value)}
                    placeholder="Nhập mật khẩu Admin của bạn"
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-4 pr-10 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBotAdminPassword(!showBotAdminPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showBotAdminPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBotPasswordModalOpen(false)}
                  className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingBot || isDisconnectingBot || !botAdminPassword.trim()}
                  className="w-1/2 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-colors"
                >
                  {isUpdatingBot || isDisconnectingBot ? <Loader2 className="animate-spin" size={16} /> : <ShieldCheck size={16} />}
                  <span>Xác Nhận</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL XÁC THỰC MẬT KHẨU PAYMENT ==================== */}
      {isPaymentPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Xác nhận Bảo Mật</h3>
                  <p className="text-xs text-slate-400">Yêu cầu quyền Quản trị viên</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPaymentPasswordModalOpen(false);
                  setPaymentAdminPassword('');
                  setPendingPaymentPayload(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-amber-950/40 border border-amber-800/40 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-200 leading-relaxed">
              <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                Bạn đang thay đổi <strong>Số tài khoản ngân hàng</strong> hoặc <strong>Khóa Webhook</strong> nhận tiền. Vui lòng nhập mật khẩu tài khoản Admin để xác nhận.
              </div>
            </div>

            <form onSubmit={handleConfirmPaymentPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Lock size={14} className="text-blue-400" />
                  Mật khẩu tài khoản Admin hiện tại
                </label>
                <div className="relative">
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    autoFocus
                    required
                    value={paymentAdminPassword}
                    onChange={(e) => setPaymentAdminPassword(e.target.value)}
                    placeholder="Nhập mật khẩu Admin của bạn"
                    className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {showAdminPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsPaymentPasswordModalOpen(false);
                    setPaymentAdminPassword('');
                    setPendingPaymentPayload(null);
                  }}
                  className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSavingPayment || !paymentAdminPassword.trim()}
                  className="w-1/2 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-colors"
                >
                  {isSavingPayment ? <Loader2 className="animate-spin" size={16} /> : <ShieldCheck size={16} />}
                  <span>{isSavingPayment ? 'Đang lưu...' : 'Xác Nhận & Lưu'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Connect Bot Modal */}
      <ConnectBotModal
        isOpen={isConnectBotModalOpen}
        onClose={() => setIsConnectBotModalOpen(false)}
      />
    </div>
  );
};
