import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useGetDashboardAnalyticsQuery,
  useGetProductAnalyticsQuery,
  TimelinePoint,
} from '../api/dashboardApi';
import { useGetProductsQuery } from '../api/productApi';
import { useGetOrdersQuery } from '../api/orderApi';
import { SetupWizard } from '../components/dashboard/SetupWizard';
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  TrendingDown,
  Wallet,
  Users,
  Package,
  Calendar,
  Layers,
  HelpCircle,
  CreditCard,
  Award,
  Clock,
  Search,
  X,
  AlertCircle,
  AlertTriangle,
  ShoppingBag,
  Boxes,
  BarChart3,
  RefreshCw,
  ArrowRight,
  Coins,
  Hand,
  Globe,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

type DatePreset = 'TODAY' | 'YESTERDAY' | '7DAYS' | '30DAYS' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM';
type MainChartMetric = 'REVENUE_PROFIT' | 'PROFIT' | 'ORDERS';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const getVietnamDateParts = () => {
  const vnNow = new Date(Date.now() + VN_OFFSET_MS);
  return {
    year: vnNow.getUTCFullYear(),
    month: vnNow.getUTCMonth(),
    day: vnNow.getUTCDate(),
  };
};

const formatUtcYmd = (d: Date) =>
  [
    d.getUTCFullYear(),
    String(d.getUTCMonth() + 1).padStart(2, '0'),
    String(d.getUTCDate()).padStart(2, '0'),
  ].join('-');

const addCalendarYear = (year: number, month: number, day: number) => {
  const targetYear = year + 1;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, month - 1, Math.min(day, daysInTargetMonth)));
};

const toVietnamStartIso = (dateStr: string) => new Date(`${dateStr}T00:00:00+07:00`).toISOString();

const toVietnamEndExclusiveIso = (inclusiveDateStr: string) => {
  const [year, month, day] = inclusiveDateStr.split('-').map(Number);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  return new Date(`${formatUtcYmd(nextDay)}T00:00:00+07:00`).toISOString();
};

const formatCompactVnd = (val: number) => {
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${sign}${Math.round(abs)}`;
};

const formatPaymentMethodLabel = (method: string) => {
  switch (method) {
    case 'BANK_TRANSFER':
      return 'Chuyển khoản SePay';
    case 'USDT':
      return 'USDT Crypto';
    case 'WALLET':
      return 'Ví Bot';
    case 'FREE_VOUCHER':
    case 'FREE':
      return 'Voucher miễn phí';
    default:
      return method;
  }
};

const formatPaymentShortBadge = (method: string) => {
  switch (method) {
    case 'BANK_TRANSFER':
      return 'SePay';
    case 'USDT':
      return 'USDT';
    case 'WALLET':
      return 'Ví Bot';
    case 'FREE_VOUCHER':
    case 'FREE':
      return 'Voucher';
    default:
      return method;
  }
};

const ORDER_STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  COMPLETED: {
    label: 'Hoàn thành',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  PENDING: {
    label: 'Chờ thanh toán',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  PAID: {
    label: 'Đã thanh toán',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  DELIVERY_PENDING: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  PAID_MANUAL_PENDING: {
    label: 'Chờ giao tay',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  },
  SUPPLIER_PENDING: {
    label: 'Chờ nguồn API',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  DELIVERY_FAILED: {
    label: 'Giao thất bại',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  PAID_REVIEW_REQUIRED: {
    label: 'Đối soát TT',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  DELIVERY_REVIEW_REQUIRED: {
    label: 'KT giao hàng',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  SUPPLIER_REVIEW_REQUIRED: {
    label: 'KT nguồn API',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  REFUNDED: {
    label: 'Đã hoàn tiền',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-slate-600/20 text-slate-400 border-slate-600/40',
  },
  CANCELLED_UNDERPAID: {
    label: 'Thiếu tiền',
    badgeClass: 'bg-slate-600/20 text-slate-400 border-slate-600/40',
  },
  EXPIRED: {
    label: 'Hết hạn',
    badgeClass: 'bg-slate-600/20 text-slate-400 border-slate-600/40',
  },
};

const GrowthBadge = ({ rate }: { rate: number | null | undefined }) => {
  if (rate === undefined) return null;
  if (rate === null) {
    return (
      <span className="text-slate-400 bg-slate-800/80 border border-slate-700/60 px-2 py-0.5 rounded-md font-mono text-[11px]">
        Kỳ mới
      </span>
    );
  }
  const positive = rate >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold border ${
        positive
          ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
          : 'text-rose-300 bg-rose-500/15 border-rose-500/30'
      }`}
    >
      {positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {positive ? `+${rate}%` : `${rate}%`}
    </span>
  );
};

const TimelineTooltip = ({
  active,
  payload,
  label,
  countLabel = 'Số đơn',
  countUnit = 'đơn',
}: {
  active?: boolean;
  payload?: Array<{ payload: TimelinePoint }>;
  label?: string;
  countLabel?: string;
  countUnit?: string;
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const rev = Number(point.revenue ?? 0);
  const cost = Number(point.cost ?? 0);
  const profit = Number(point.profit ?? rev - cost);
  const count = Number(point.orderCount ?? 0);

  return (
    <div className="bg-slate-950/95 border border-slate-700/90 rounded-xl px-3.5 py-2.5 shadow-2xl text-xs space-y-1.5 min-w-[190px]">
      <div className="font-semibold text-slate-200 border-b border-slate-800 pb-1 font-mono">
        {label}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-400" /> Doanh thu
        </span>
        <span className="font-mono font-bold text-white">{rev.toLocaleString()}đ</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400" /> Giá vốn
        </span>
        <span className="font-mono text-amber-300">{cost.toLocaleString()}đ</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" /> Lợi nhuận
        </span>
        <span className={`font-mono font-bold ${profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
          {profit >= 0 ? '+' : ''}
          {profit.toLocaleString()}đ
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800/80">
        <span className="text-slate-400">{countLabel}</span>
        <span className="font-mono text-slate-200 font-semibold">
          {count.toLocaleString()} {countUnit}
        </span>
      </div>
    </div>
  );
};

export const DashboardPage = () => {
  const navigate = useNavigate();

  const [preset, setPreset] = useState<DatePreset>('7DAYS');
  const [chartMetric, setChartMetric] = useState<MainChartMetric>('REVENUE_PROFIT');

  const startDateInputRef = useRef<HTMLInputElement>(null);
  const endDateInputRef = useRef<HTMLInputElement>(null);
  const productDetailRef = useRef<HTMLDivElement>(null);

  const todayStr = useMemo(() => {
    const { year, month, day } = getVietnamDateParts();
    return formatUtcYmd(new Date(Date.UTC(year, month, day)));
  }, []);

  const defaultStartStr = useMemo(() => {
    const { year, month, day } = getVietnamDateParts();
    return formatUtcYmd(new Date(Date.UTC(year, month, day - 6)));
  }, []);

  const [inputStartStr, setInputStartStr] = useState<string>(defaultStartStr);
  const [inputEndStr, setInputEndStr] = useState<string>(todayStr);
  const [appliedCustomDates, setAppliedCustomDates] = useState<{ start: string; end: string }>({
    start: defaultStartStr,
    end: todayStr,
  });

  const queryRange = useMemo(() => {
    const { year, month, day } = getVietnamDateParts();

    switch (preset) {
      case 'TODAY': {
        const d = formatUtcYmd(new Date(Date.UTC(year, month, day)));
        return { start: toVietnamStartIso(d), end: toVietnamEndExclusiveIso(d) };
      }
      case 'YESTERDAY': {
        const d = formatUtcYmd(new Date(Date.UTC(year, month, day - 1)));
        return { start: toVietnamStartIso(d), end: toVietnamEndExclusiveIso(d) };
      }
      case '7DAYS': {
        const start = formatUtcYmd(new Date(Date.UTC(year, month, day - 6)));
        const end = formatUtcYmd(new Date(Date.UTC(year, month, day)));
        return { start: toVietnamStartIso(start), end: toVietnamEndExclusiveIso(end) };
      }
      case '30DAYS': {
        const start = formatUtcYmd(new Date(Date.UTC(year, month, day - 29)));
        const end = formatUtcYmd(new Date(Date.UTC(year, month, day)));
        return { start: toVietnamStartIso(start), end: toVietnamEndExclusiveIso(end) };
      }
      case 'THIS_MONTH': {
        const start = formatUtcYmd(new Date(Date.UTC(year, month, 1)));
        const end = formatUtcYmd(new Date(Date.UTC(year, month + 1, 0)));
        return { start: toVietnamStartIso(start), end: toVietnamEndExclusiveIso(end) };
      }
      case 'LAST_MONTH': {
        const start = formatUtcYmd(new Date(Date.UTC(year, month - 1, 1)));
        const end = formatUtcYmd(new Date(Date.UTC(year, month, 0)));
        return { start: toVietnamStartIso(start), end: toVietnamEndExclusiveIso(end) };
      }
      case 'CUSTOM': {
        return {
          start: toVietnamStartIso(appliedCustomDates.start),
          end: toVietnamEndExclusiveIso(appliedCustomDates.end),
        };
      }
    }
  }, [preset, appliedCustomDates]);

  const validationStatus = useMemo(() => {
    if (!inputStartStr || !inputEndStr) {
      return { valid: false, message: 'Vui lòng chọn đầy đủ ngày bắt đầu và kết thúc' };
    }
    if (inputStartStr > inputEndStr) {
      return { valid: false, message: 'Ngày bắt đầu không được lớn hơn ngày kết thúc' };
    }
    const [sy, sm, sd] = inputStartStr.split('-').map(Number);
    const [ey, em, ed] = inputEndStr.split('-').map(Number);
    const exclusiveLimit = addCalendarYear(sy, sm, sd);
    const maxInclusiveEnd = new Date(exclusiveLimit.getTime() - 24 * 60 * 60 * 1000);
    const selectedEndDate = new Date(Date.UTC(ey, em - 1, ed));

    if (selectedEndDate > maxInclusiveEnd) {
      return { valid: false, message: 'Khoảng thời gian tối đa cho phép phân tích là 1 năm lịch' };
    }
    return { valid: true, message: '' };
  }, [inputStartStr, inputEndStr]);

  const handleApplyCustomRange = () => {
    if (!validationStatus.valid) return;
    setAppliedCustomDates({ start: inputStartStr, end: inputEndStr });
  };

  // Lazy product picker state (only queries product list when user interacts with search)
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [productSearchInput, setProductSearchInput] = useState<string>('');
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [hasOpenedProductPicker, setHasOpenedProductPicker] = useState<boolean>(false);
  const [productChartMetric, setProductChartMetric] = useState<'REVENUE_PROFIT' | 'QUANTITY'>('REVENUE_PROFIT');

  const { data: productsData, isFetching: isProductsFetching } = useGetProductsQuery(
    { size: 500 },
    { skip: !hasOpenedProductPicker }
  );
  const allProducts = productsData?.content || [];

  const filteredProducts = useMemo(() => {
    if (!productSearchInput.trim()) return allProducts.slice(0, 25);
    const term = productSearchInput.trim().toLowerCase().replace(/^#/, '');
    return allProducts
      .filter((p) => {
        const idMatch = String(p.id).includes(term);
        const nameMatch = p.name.toLowerCase().includes(term);
        const slugMatch = (p.slug || '').toLowerCase().includes(term);
        return idMatch || nameMatch || slugMatch;
      })
      .slice(0, 25);
  }, [allProducts, productSearchInput]);

  const {
    data: analytics,
    isLoading: isAnalyticsLoading,
    isFetching: isAnalyticsFetching,
    isError: isAnalyticsError,
    refetch: refetchAnalytics,
  } = useGetDashboardAnalyticsQuery({
    start: queryRange.start,
    end: queryRange.end,
  });

  const {
    data: productAnalytics,
    isLoading: isProductAnalyticsLoading,
    isError: isProductAnalyticsError,
    refetch: refetchProductAnalytics,
  } = useGetProductAnalyticsQuery(
    {
      productId: selectedProductId!,
      start: queryRange.start,
      end: queryRange.end,
    },
    { skip: !selectedProductId }
  );

  const { data: ordersPage, refetch: refetchOrders } = useGetOrdersQuery({ size: 6 });
  const recentOrders = ordersPage?.content || [];

  const handleRefreshAll = () => {
    refetchAnalytics();
    refetchOrders();
    if (selectedProductId) {
      refetchProductAnalytics();
    }
  };

  const handleInspectProduct = (productId: number, productName?: string) => {
    if (selectedProductId === productId) {
      setSelectedProductId(null);
      setProductSearchInput('');
      return;
    }
    setSelectedProductId(productId);
    if (productName) setProductSearchInput(productName);
    setIsDropdownOpen(false);
    setTimeout(() => {
      productDetailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const periodRevenue = Number(analytics?.periodRevenue ?? 0);
  const periodCost = Number(analytics?.periodCost ?? 0);
  const periodProfit = Number(analytics?.periodProfit ?? periodRevenue - periodCost);
  const periodDiscount = Number(analytics?.periodDiscount ?? 0);
  const freeOrderCount = Number(analytics?.freeOrderCount ?? 0);
  const freeItemQuantity = Number(analytics?.freeItemQuantity ?? 0);
  const freeOrderCost = Number(analytics?.freeOrderCost ?? 0);
  const freeOrderOriginalValue = Number(analytics?.freeOrderOriginalValue ?? 0);
  const profitMarginRate = Number(analytics?.profitMarginRate ?? 0);
  const ordersMissingCostCount = Number(analytics?.ordersMissingCostCount ?? 0);
  const averageOrderValue = Number(analytics?.averageOrderValue ?? 0);
  const conversionRate = Number(analytics?.conversionRate ?? 0);
  const totalWalletBalance = Number(analytics?.totalWalletBalance ?? 0);

  const manualPendingOrders = Number(analytics?.manualPendingOrders ?? 0);
  const attentionOrders = Number(analytics?.attentionOrders ?? 0);
  const lowStockProducts = Number(analytics?.lowStockProducts ?? 0);
  const supplierBalanceVnd = analytics?.supplierBalanceVnd ?? null;
  const supplierLowBalanceThreshold = analytics?.supplierLowBalanceThresholdVnd ?? 200000;
  const isSupplierLowBalance =
    supplierBalanceVnd !== null && supplierBalanceVnd <= supplierLowBalanceThreshold;

  const hasActionCenterItems =
    manualPendingOrders > 0 ||
    attentionOrders > 0 ||
    lowStockProducts > 0 ||
    supplierBalanceVnd !== null;

  const topProducts = analytics?.topProducts || [];
  const maxProductRevenue = useMemo(() => {
    return Math.max(...topProducts.map((p) => Number(p.revenue || 0)), 1);
  }, [topProducts]);

  const paymentStats = analytics?.paymentStats || [];
  const pieColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
  const paymentTotalRevenue = useMemo(
    () => paymentStats.reduce((sum, p) => sum + Number(p.revenue || 0), 0),
    [paymentStats]
  );
  const paymentChartData = useMemo(
    () =>
      paymentStats.map((p, idx) => {
        const rev = Number(p.revenue || 0);
        const pct = paymentTotalRevenue > 0 ? Math.round((rev / paymentTotalRevenue) * 1000) / 10 : 0;
        return {
          name: formatPaymentMethodLabel(p.method),
          value: rev,
          count: Number(p.orderCount || 0),
          percent: pct,
          color: pieColors[idx % pieColors.length],
        };
      }),
    [paymentStats, paymentTotalRevenue]
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <SetupWizard />

      {/* ==================== TẦNG 1: HEADER, BỘ LỌC & ACTION CENTER ==================== */}
      <div className="space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-900/90 p-5 rounded-2xl border border-slate-800 shadow-xl">
          <div>
            <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
              <TrendingUp className="text-blue-500" />
              Tổng Quan Kinh Doanh
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1">
              Theo dõi doanh thu, giá vốn, lợi nhuận gộp và tình trạng vận hành theo thời gian thực
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex flex-wrap gap-1 shadow-inner">
              {(
                [
                  { id: 'TODAY', label: 'Hôm nay' },
                  { id: 'YESTERDAY', label: 'Hôm qua' },
                  { id: '7DAYS', label: '7 ngày' },
                  { id: '30DAYS', label: '30 ngày' },
                  { id: 'THIS_MONTH', label: 'Tháng này' },
                  { id: 'LAST_MONTH', label: 'Tháng trước' },
                  { id: 'CUSTOM', label: 'Tùy chọn' },
                ] as { id: DatePreset; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    preset === item.id
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isAnalyticsFetching}
              title="Làm mới dữ liệu"
              className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={15} className={isAnalyticsFetching ? 'animate-spin text-blue-400' : ''} />
            </button>
          </div>
        </div>

        {/* Custom Range Bar */}
        {preset === 'CUSTOM' && (
          <div className="bg-slate-900/95 border border-blue-500/30 p-4 rounded-2xl shadow-xl animate-in slide-in-from-top-2 duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-950 hover:border-blue-500/50 transition-all px-3.5 py-2 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => startDateInputRef.current?.showPicker?.()}
                  className="text-blue-400 hover:text-blue-300 p-0.5 cursor-pointer focus:outline-none"
                  title="Chọn ngày bắt đầu"
                >
                  <Calendar size={15} />
                </button>
                <span className="text-xs text-slate-400 font-medium select-none">Từ:</span>
                <input
                  ref={startDateInputRef}
                  type="date"
                  value={inputStartStr}
                  max={todayStr}
                  style={{ colorScheme: 'dark' }}
                  onChange={(e) => setInputStartStr(e.target.value)}
                  className="bg-transparent text-xs text-white focus:outline-none font-mono"
                />
              </div>

              <span className="text-slate-500 font-bold select-none">→</span>

              <div className="flex items-center gap-2 bg-slate-950 hover:border-blue-500/50 transition-all px-3.5 py-2 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => endDateInputRef.current?.showPicker?.()}
                  className="text-blue-400 hover:text-blue-300 p-0.5 cursor-pointer focus:outline-none"
                  title="Chọn ngày kết thúc"
                >
                  <Calendar size={15} />
                </button>
                <span className="text-xs text-slate-400 font-medium select-none">Đến:</span>
                <input
                  ref={endDateInputRef}
                  type="date"
                  value={inputEndStr}
                  max={todayStr}
                  style={{ colorScheme: 'dark' }}
                  onChange={(e) => setInputEndStr(e.target.value)}
                  className="bg-transparent text-xs text-white focus:outline-none font-mono"
                />
              </div>

              <button
                type="button"
                onClick={handleApplyCustomRange}
                disabled={!validationStatus.valid}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg ${
                  validationStatus.valid
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Search size={14} />
                Áp dụng
              </button>

              <button
                type="button"
                onClick={() => setPreset('7DAYS')}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <X size={14} />
                Đóng
              </button>
            </div>

            {!validationStatus.valid ? (
              <div className="flex items-center gap-1.5 text-xs text-rose-400 font-medium">
                <AlertCircle size={15} />
                <span>{validationStatus.message}</span>
              </div>
            ) : (
              <div className="text-xs text-slate-400 font-mono bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
                Đang lọc: <span className="text-blue-400 font-bold">{appliedCustomDates.start}</span> →{' '}
                <span className="text-blue-400 font-bold">{appliedCustomDates.end}</span>
              </div>
            )}
          </div>
        )}

        {/* Action Center Strip */}
        {hasActionCenterItems && (
          <div className="flex flex-wrap items-center gap-2.5 px-1">
            {attentionOrders > 0 && (
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 transition-colors cursor-pointer"
              >
                <AlertTriangle size={14} />
                <span>{attentionOrders} đơn lỗi / cần đối soát</span>
                <ArrowRight size={12} className="opacity-70" />
              </button>
            )}

            {manualPendingOrders > 0 && (
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 transition-colors cursor-pointer"
              >
                <Hand size={14} />
                <span>{manualPendingOrders} đơn chờ giao thủ công</span>
                <ArrowRight size={12} className="opacity-70" />
              </button>
            )}

            {lowStockProducts > 0 && (
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/35 transition-colors cursor-pointer"
              >
                <Package size={14} />
                <span>{lowStockProducts} SP sắp hết hàng (≤3)</span>
                <ArrowRight size={12} className="opacity-70" />
              </button>
            )}

            {supplierBalanceVnd !== null && (
              <button
                type="button"
                onClick={() => navigate('/suppliers')}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  isSupplierLowBalance
                    ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/35'
                    : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-slate-700/80'
                }`}
              >
                <Globe size={14} className={isSupplierLowBalance ? 'text-rose-400' : 'text-emerald-400'} />
                <span>
                  {isSupplierLowBalance ? 'Số dư nguồn API thấp:' : 'Ví nguồn API:'}{' '}
                  <strong className="font-mono text-white">{Number(supplierBalanceVnd).toLocaleString()}đ</strong>
                </span>
                <ArrowRight size={12} className="opacity-70" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* ==================== TẦNG 2: 4 KPI CARDS THOÁNG RỘNG ==================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Doanh thu trong kỳ */}
        <div className="glass p-5 rounded-2xl border border-slate-800 hover:border-blue-500/30 transition-all flex flex-col justify-between shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Doanh thu trong kỳ</span>
                <div className="relative group/tooltip inline-block">
                  <HelpCircle size={13} className="text-slate-500 hover:text-slate-300 cursor-help" />
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 hidden group-hover/tooltip:block w-56 p-2.5 bg-slate-950 text-[11px] text-slate-300 rounded-lg shadow-xl border border-slate-700 z-50 pointer-events-none normal-case font-normal">
                    Tổng tiền thực thu của các đơn đã thanh toán phát sinh trong kỳ lọc.
                  </div>
                </div>
              </div>
              <h3 className="text-2xl font-extrabold text-white mt-2 tracking-tight font-mono tabular-nums truncate">
                {periodRevenue.toLocaleString()}đ
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/25 shrink-0">
              <DollarSign size={20} />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <GrowthBadge rate={analytics?.growthRevenueRate} />
                <span className="text-slate-500 text-[11px]">kỳ trước</span>
              </div>
              <span className="text-slate-400 font-mono text-[11px]" title="Giá trị trung bình mỗi đơn bán đã thanh toán">
                AOV: <strong className="text-slate-200">{averageOrderValue.toLocaleString()}đ</strong>
              </span>
            </div>
            {periodDiscount > 0 && (
              <div className="text-[11px] text-amber-300/90 font-mono">
                🎟️ Giảm giá đơn bán: -{periodDiscount.toLocaleString()}đ
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Lợi nhuận gộp */}
        <div className="glass p-5 rounded-2xl border border-slate-800 hover:border-emerald-500/30 transition-all flex flex-col justify-between shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Lợi nhuận gộp</span>
                <div className="relative group/tooltip inline-block">
                  <HelpCircle size={13} className="text-slate-500 hover:text-slate-300 cursor-help" />
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 hidden group-hover/tooltip:block w-60 p-2.5 bg-slate-950 text-[11px] text-slate-300 rounded-lg shadow-xl border border-slate-700 z-50 pointer-events-none normal-case font-normal">
                    Bằng Doanh thu trừ Giá vốn (giá nhập kho theo từng lô FIFO hoặc giá mua thực tế bên nguồn API).
                  </div>
                </div>
              </div>
              <h3
                className={`text-2xl font-extrabold mt-2 tracking-tight font-mono tabular-nums truncate ${
                  periodProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {periodProfit >= 0 ? '' : '-'}
                {Math.abs(periodProfit).toLocaleString()}đ
              </h3>
            </div>
            <div
              className={`p-3 rounded-xl border shrink-0 ${
                periodProfit >= 0
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/25'
              }`}
            >
              <Coins size={20} />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <GrowthBadge rate={analytics?.growthProfitRate} />
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono text-[11px]">
                  Biên {profitMarginRate}%
                </span>
              </div>
              <span className="text-slate-400 font-mono text-[11px]">
                Vốn: <strong className="text-amber-300">{periodCost.toLocaleString()}đ</strong>
              </span>
            </div>
            {ordersMissingCostCount > 0 && (
              <div
                className="flex items-center gap-1 text-[11px] text-amber-400/90"
                title="Một số đơn cũ hoặc sản phẩm chưa nhập giá vốn đang tạm tính vốn = 0đ. Vào Sản phẩm / Kho tài khoản để điền giá vốn."
              >
                <AlertCircle size={12} className="shrink-0" />
                <span className="truncate">{ordersMissingCostCount} đơn chưa có giá vốn</span>
              </div>
            )}
          </div>
        </div>

        {/* Card 3: Đơn thanh toán & Tỷ lệ chốt */}
        <div className="glass p-5 rounded-2xl border border-slate-800 hover:border-cyan-500/30 transition-all flex flex-col justify-between shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Đơn đã thanh toán</span>
              </div>
              <h3 className="text-2xl font-extrabold text-white mt-2 tracking-tight font-mono tabular-nums">
                {(analytics?.periodPaidOrders ?? 0).toLocaleString()}
                <span className="text-sm font-normal text-slate-500 ml-1.5">
                  / {(analytics?.periodOrders ?? 0).toLocaleString()} đơn
                </span>
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/25 shrink-0">
              <ShoppingCart size={20} />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <GrowthBadge rate={analytics?.growthOrdersRate} />
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-mono text-[11px]">
                  Chốt {conversionRate}%
                </span>
              </div>
              <span className="text-slate-500 text-[11px] font-mono">
                Tổng: {(analytics?.totalOrdersAllTime ?? 0).toLocaleString()}
              </span>
            </div>
            {freeOrderCount > 0 && (
              <div
                className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-violet-500/10 border border-violet-500/25 text-[11px] text-violet-300 font-mono"
                title={`Đơn giảm 100% / 0đ được tách riêng khỏi doanh thu, đơn bán & lãi kinh doanh. Giá gốc: ${freeOrderOriginalValue.toLocaleString()}đ`}
              >
                <span className="truncate">
                  🎁 0đ tách riêng: <strong>{freeOrderCount}</strong> đơn ({freeItemQuantity} sp)
                </span>
                <span className="shrink-0 text-violet-200">
                  Vốn {freeOrderCost.toLocaleString()}đ
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Card 4: Ví khách & Quy mô vận hành */}
        <div className="glass p-5 rounded-2xl border border-slate-800 hover:border-amber-500/30 transition-all flex flex-col justify-between shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Số dư ví khách</span>
                <div className="relative group/tooltip inline-block">
                  <HelpCircle size={13} className="text-slate-500 hover:text-slate-300 cursor-help" />
                  <div className="absolute right-0 bottom-full mb-1.5 hidden group-hover/tooltip:block w-56 p-2.5 bg-slate-950 text-[11px] text-slate-300 rounded-lg shadow-xl border border-slate-700 z-50 pointer-events-none normal-case font-normal">
                    Tổng số dư hiện còn trong Ví Bot của tất cả khách hàng (tiền đã nạp sẵn sàng chi tiêu).
                  </div>
                </div>
              </div>
              <h3 className="text-2xl font-extrabold text-amber-300 mt-2 tracking-tight font-mono tabular-nums truncate">
                {totalWalletBalance.toLocaleString()}đ
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25 shrink-0">
              <Wallet size={20} />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-300 font-mono">
              <Users size={13} className="text-cyan-400" />
              <strong>{(analytics?.totalCustomersAllTime ?? 0).toLocaleString()}</strong> khách
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300 font-mono">
              <Package size={13} className="text-purple-400" />
              <strong>{(analytics?.availableAccounts ?? 0).toLocaleString()}</strong> acc kho
            </span>
          </div>
        </div>
      </div>

      {/* ==================== TẦNG 3: BIỂU ĐỒ XU HƯỚNG (2/3) & THANH TOÁN (1/3) ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Biểu đồ xu hướng */}
        <div className="xl:col-span-2 glass p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Layers size={18} className="text-blue-400" />
                Xu Hướng Doanh Thu & Lợi Nhuận
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {preset === 'TODAY' || preset === 'YESTERDAY'
                  ? 'Phân bổ theo 24 khung giờ (giờ Việt Nam)'
                  : analytics?.timeline && analytics.timeline.length <= 90
                    ? 'Phân bổ chi tiết theo từng ngày'
                    : 'Tổng hợp theo từng tháng'}
              </p>
            </div>

            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex gap-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartMetric('REVENUE_PROFIT')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartMetric === 'REVENUE_PROFIT'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Doanh thu & Lãi
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('PROFIT')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartMetric === 'PROFIT'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Lợi nhuận
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('ORDERS')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartMetric === 'ORDERS'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Số đơn
              </button>
            </div>
          </div>

          <div className="h-72 w-full min-h-[280px]">
            {isAnalyticsLoading ? (
              <div className="h-full flex items-center justify-center text-slate-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : isAnalyticsError ? (
              <div className="h-full flex items-center justify-center text-rose-400 text-sm gap-2">
                <AlertCircle size={18} /> Không thể tải dữ liệu thống kê. Vui lòng thử lại sau!
              </div>
            ) : !analytics?.timeline || analytics.timeline.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                Không có dữ liệu trong khoảng thời gian này
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {chartMetric === 'REVENUE_PROFIT' ? (
                  <AreaChart data={analytics.timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={6} />
                    <YAxis stroke="#64748b" fontSize={11} tickFormatter={formatCompactVnd} width={52} />
                    <Tooltip content={<TimelineTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Doanh thu"
                      stroke="#3b82f6"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#revGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      name="Lợi nhuận"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#profGrad)"
                    />
                  </AreaChart>
                ) : chartMetric === 'PROFIT' ? (
                  <AreaChart data={analytics.timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="onlyProfitGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={6} />
                    <YAxis stroke="#64748b" fontSize={11} tickFormatter={formatCompactVnd} width={52} />
                    <Tooltip content={<TimelineTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      name="Lợi nhuận"
                      stroke="#10b981"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#onlyProfitGrad)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={analytics.timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={6} />
                    <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} width={38} />
                    <Tooltip content={<TimelineTooltip />} />
                    <Bar dataKey="orderCount" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            )}
          </div>

          {chartMetric === 'REVENUE_PROFIT' && analytics?.timeline && analytics.timeline.length > 0 && (
            <div className="flex items-center justify-end gap-5 text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Doanh thu
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Lợi nhuận gộp
              </span>
            </div>
          )}
        </div>

        {/* Cơ cấu thanh toán */}
        <div className="glass p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <CreditCard size={18} className="text-cyan-400" />
              Kênh Thanh Toán
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">Tỷ trọng doanh thu theo phương thức</p>

            <div className="relative h-52 w-full flex items-center justify-center">
              {paymentChartData.length === 0 || paymentTotalRevenue === 0 ? (
                <div className="text-slate-500 text-xs">Chưa có giao dịch thanh toán trong kỳ</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {paymentChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#090d16',
                          borderColor: '#1e293b',
                          borderRadius: '10px',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                        formatter={(value: number) => [`${Number(value).toLocaleString()}đ`, 'Doanh thu']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Tổng thu
                    </span>
                    <span className="text-base font-extrabold text-white font-mono">
                      {formatCompactVnd(paymentTotalRevenue)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2.5 mt-3 pt-3 border-t border-slate-800">
            {paymentChartData.length === 0 ? (
              <div className="text-center text-xs text-slate-500 py-2">Không có dữ liệu kênh thanh toán</div>
            ) : (
              paymentChartData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-300 font-medium truncate">{item.name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                      {item.percent}%
                    </span>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <span className="font-bold text-white">{item.value.toLocaleString()}đ</span>
                    <span className="text-slate-500 text-[11px] ml-1.5">({item.count})</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ==================== TẦNG 4: TOP 5 SẢN PHẨM & ĐƠN HÀNG MỚI NHẤT ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Top 5 Sản phẩm bán chạy + Tìm nhanh phân tích sản phẩm */}
        <div className="xl:col-span-7 glass p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Award size={18} className="text-amber-400" />
                Top 5 Sản Phẩm Bán Chạy
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Bấm vào sản phẩm hoặc tìm nhanh bên phải để xem biểu đồ chi tiết
              </p>
            </div>

            {/* Lazy Product Search Picker */}
            <div className="relative w-full sm:w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  value={productSearchInput}
                  onFocus={() => {
                    setHasOpenedProductPicker(true);
                    setIsDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    setHasOpenedProductPicker(true);
                    setProductSearchInput(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  placeholder="Soi SP theo tên, #ID, slug..."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500/80 focus:ring-1 focus:ring-emerald-500/40 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-slate-500 outline-none transition-all"
                />
                {(productSearchInput || selectedProductId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setProductSearchInput('');
                      setSelectedProductId(null);
                      setIsDropdownOpen(false);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    title="Đóng phân tích sản phẩm"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {isDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto divide-y divide-slate-800">
                    {isProductsFetching && allProducts.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">Đang tải danh sách sản phẩm...</div>
                    ) : filteredProducts.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">Không tìm thấy sản phẩm khớp</div>
                    ) : (
                      filteredProducts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleInspectProduct(p.id, p.name)}
                          className={`w-full text-left p-2.5 hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            selectedProductId === p.id ? 'bg-emerald-500/10 border-l-2 border-emerald-500' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{p.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono truncate">
                              #{p.id} • {p.slug}
                            </p>
                          </div>
                          <div className="text-right shrink-0 font-mono">
                            <p className="text-[11px] font-bold text-emerald-400">
                              {Number(p.price || 0).toLocaleString()}đ
                            </p>
                            <span className={`text-[10px] ${p.stockCount > 0 ? 'text-slate-400' : 'text-rose-400'}`}>
                              Kho: {p.stockCount ?? 0}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {topProducts.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-sm">
                Chưa có sản phẩm nào bán ra trong kỳ
              </div>
            ) : (
              topProducts.map((prod, idx) => {
                const rev = Number(prod.revenue || 0);
                const profit = Number(prod.profit ?? rev - Number(prod.cost || 0));
                const percent = Math.min(Math.round((rev / maxProductRevenue) * 100), 100);
                const margin = rev > 0 ? Math.round((profit / rev) * 100) : 0;
                const isSelected = selectedProductId === prod.productId;

                return (
                  <button
                    key={prod.productId}
                    type="button"
                    onClick={() => handleInspectProduct(prod.productId, prod.productName)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/30'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : idx === 1
                                ? 'bg-slate-400/20 text-slate-300 border border-slate-400/30'
                                : idx === 2
                                  ? 'bg-amber-800/25 text-amber-500 border border-amber-700/30'
                                  : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{prod.productName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            Đã bán <strong className="text-slate-200">{prod.quantity}</strong> • Lãi{' '}
                            <span className={profit >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                              {profit >= 0 ? '+' : ''}
                              {profit.toLocaleString()}đ
                            </span>{' '}
                            <span className="text-slate-500">({margin}%)</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-blue-300 font-mono">
                          {rev.toLocaleString()}đ
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {isSelected ? 'Đang xem ↑' : 'Xem chi tiết →'}
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-emerald-400 h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Đơn hàng mới nhất */}
        <div className="xl:col-span-5 glass p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Clock size={18} className="text-blue-400" />
                  Đơn Hàng Mới Nhất
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">6 giao dịch gần đây nhất trên sàn</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors cursor-pointer shrink-0"
              >
                Xem tất cả <ArrowRight size={13} />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status] || {
                  label: order.status,
                  badgeClass: 'bg-slate-700/30 text-slate-300 border-slate-600/40',
                };
                return (
                  <div
                    key={order.id}
                    onClick={() => navigate('/orders')}
                    className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between gap-3 hover:bg-slate-800/50 hover:border-slate-700 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white truncate">
                          {order.orderCode}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-medium shrink-0">
                          {formatPaymentShortBadge(order.paymentMethod)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {order.customer?.username
                          ? `@${order.customer.username}`
                          : order.customer?.firstName || 'Khách ẩn danh'}{' '}
                        • <span className="text-[11px] text-slate-500">{new Date(order.createdAt).toLocaleString('vi-VN')}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-emerald-400 font-mono text-xs">
                        {Number(order.totalAmount || 0).toLocaleString()}đ
                      </p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
              {recentOrders.length === 0 && (
                <div className="py-10 text-center text-slate-500 text-sm">Chưa có đơn hàng nào</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ==================== PANEL PHÂN TÍCH SẢN PHẨM (CHỈ HIỆN KHI ĐƯỢC CHỌN) ==================== */}
      {selectedProductId && (
        <div
          ref={productDetailRef}
          className="glass p-6 rounded-2xl border border-emerald-500/35 shadow-2xl space-y-5 animate-in fade-in slide-in-from-top-2 duration-300"
        >
          {isProductAnalyticsLoading ? (
            <div className="py-12 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
              <span className="text-xs">Đang tổng hợp dữ liệu sản phẩm...</span>
            </div>
          ) : isProductAnalyticsError ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} /> Không thể tải dữ liệu phân tích sản phẩm này.
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedProductId(null);
                  setProductSearchInput('');
                }}
                className="text-slate-300 hover:text-white p-1"
              >
                <X size={16} />
              </button>
            </div>
          ) : productAnalytics ? (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {productAnalytics.imageUrl ? (
                    <img
                      src={productAnalytics.imageUrl}
                      alt={productAnalytics.productName}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 bg-slate-900 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0">
                      <ShoppingBag size={20} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        #{productAnalytics.productId}
                      </span>
                      <h3 className="text-base font-extrabold text-white truncate">
                        {productAnalytics.productName}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5 flex flex-wrap gap-x-2">
                      <span>Slug: {productAnalytics.productSlug}</span>
                      <span>•</span>
                      <span>
                        Giá bán:{' '}
                        <strong className="text-blue-300">
                          {Number(productAnalytics.price || 0).toLocaleString()}đ
                        </strong>
                      </span>
                      {productAnalytics.costPrice != null && (
                        <>
                          <span>•</span>
                          <span>
                            Giá vốn:{' '}
                            <strong className="text-amber-300">
                              {Number(productAnalytics.costPrice).toLocaleString()}đ
                            </strong>
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex gap-1">
                    <button
                      type="button"
                      onClick={() => setProductChartMetric('REVENUE_PROFIT')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        productChartMetric === 'REVENUE_PROFIT'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Doanh thu & Lãi
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductChartMetric('QUANTITY')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        productChartMetric === 'QUANTITY'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      SL bán
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductId(null);
                      setProductSearchInput('');
                    }}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Đóng chi tiết sản phẩm"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* 4 Mini KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
                    <span>Đã bán trong kỳ</span>
                    <Boxes size={15} className="text-blue-400" />
                  </div>
                  <div className="text-xl font-bold text-white font-mono mt-1.5">
                    {(productAnalytics.totalQuantitySold ?? 0).toLocaleString()}{' '}
                    <span className="text-xs text-slate-400 font-sans font-normal">acc</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Trong {(productAnalytics.totalOrders ?? 0).toLocaleString()} đơn bán thành công
                  </p>
                  {(productAnalytics.freeQuantity ?? 0) > 0 && (
                    <p className="text-[11px] text-violet-300 font-mono mt-1">
                      🎁 +{(productAnalytics.freeQuantity ?? 0).toLocaleString()} acc 0đ tách riêng (vốn{' '}
                      {Number(productAnalytics.freeCost ?? 0).toLocaleString()}đ)
                    </p>
                  )}
                </div>

                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
                    <span>Doanh thu SP</span>
                    <DollarSign size={15} className="text-blue-400" />
                  </div>
                  <div className="text-xl font-bold text-blue-300 font-mono mt-1.5">
                    {Number(productAnalytics.totalRevenue || 0).toLocaleString()}đ
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Giá vốn: {Number(productAnalytics.totalCost || 0).toLocaleString()}đ
                  </p>
                </div>

                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
                    <span>Lợi nhuận gộp SP</span>
                    <Coins size={15} className="text-emerald-400" />
                  </div>
                  <div
                    className={`text-xl font-bold font-mono mt-1.5 ${
                      Number(productAnalytics.totalProfit || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {Number(productAnalytics.totalProfit || 0) >= 0 ? '+' : ''}
                    {Number(productAnalytics.totalProfit || 0).toLocaleString()}đ
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Biên lãi:{' '}
                    {Number(productAnalytics.totalRevenue || 0) > 0
                      ? `${Math.round(
                          (Number(productAnalytics.totalProfit || 0) /
                            Number(productAnalytics.totalRevenue)) *
                            1000
                        ) / 10}%`
                      : '0%'}
                  </p>
                </div>

                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
                    <span>Tồn kho hiện tại</span>
                    <Package size={15} className="text-purple-400" />
                  </div>
                  <div
                    className={`text-xl font-bold font-mono mt-1.5 ${
                      (productAnalytics.currentStock ?? 0) <= 3 ? 'text-rose-400' : 'text-white'
                    }`}
                  >
                    {(productAnalytics.currentStock ?? 0).toLocaleString()}{' '}
                    <span className="text-xs text-slate-400 font-sans font-normal">sẵn sàng</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Số lượng có sẵn thời điểm hiện tại</p>
                </div>
              </div>

              {/* Product Chart */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <BarChart3 size={14} className="text-emerald-400" />
                    Biểu Đồ Tiêu Thụ Sản Phẩm Trong Kỳ
                  </div>
                </div>
                <div className="h-60 w-full">
                  {!productAnalytics.timeline || productAnalytics.timeline.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                      Chưa có dữ liệu trong khoảng thời gian này
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      {productChartMetric === 'REVENUE_PROFIT' ? (
                        <AreaChart data={productAnalytics.timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="prodRevGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                            </linearGradient>
                            <linearGradient id="prodProfGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={6} />
                          <YAxis stroke="#64748b" fontSize={11} tickFormatter={formatCompactVnd} width={52} />
                          <Tooltip content={<TimelineTooltip countLabel="SL bán" countUnit="acc" />} />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#prodRevGrad)"
                          />
                          <Area
                            type="monotone"
                            dataKey="profit"
                            stroke="#10b981"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#prodProfGrad)"
                          />
                        </AreaChart>
                      ) : (
                        <BarChart data={productAnalytics.timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickMargin={6} />
                          <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} width={38} />
                          <Tooltip content={<TimelineTooltip countLabel="SL bán" countUnit="acc" />} />
                          <Bar dataKey="orderCount" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
};
