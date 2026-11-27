import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useGetDefaultSupplierQuery,
  useUpdateDefaultSupplierMutation,
  useTestSupplierConnectionMutation,
  useGetRemoteProductsQuery,
  useImportRemoteProductsMutation,
  useSyncSupplierNowMutation,
} from '../api/supplierApi';
import { useGetCategoriesQuery } from '../api/categoryApi';
import {
  Globe,
  Wallet,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Zap,
  ShieldAlert,
  Download,
  Search,
  KeyRound,
  Save,
  Package,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';

const roundUpToStep = (value: number, step: number) => {
  if (step <= 1) return Math.ceil(value);
  return Math.ceil(value / step) * step;
};

export const SuppliersPage = () => {
  const { data: supplier, isLoading } = useGetDefaultSupplierQuery();
  const [updateSupplier, { isLoading: isSaving }] = useUpdateDefaultSupplierMutation();
  const [testConnection, { isLoading: isTesting }] = useTestSupplierConnectionMutation();
  const [syncNow, { isLoading: isSyncing }] = useSyncSupplierNowMutation();
  const [importProducts, { isLoading: isImporting }] = useImportRemoteProductsMutation();

  const { data: categoriesPage } = useGetCategoriesQuery({ size: 100 });
  const categories = categoriesPage?.content || [];

  const [activeTab, setActiveTab] = useState<'config' | 'catalog'>('config');

  const {
    data: remoteProducts,
    isFetching: isLoadingRemote,
    refetch: refetchRemoteProducts,
    error: remoteError,
  } = useGetRemoteProductsQuery(undefined, {
    skip: activeTab !== 'catalog' || !supplier?.apiKeyConfigured,
  });

  // Config form state
  const [name, setName] = useState('TunVnMMO API');
  const [baseUrl, setBaseUrl] = useState('https://tunvnmmo.duckdns.org');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [syncIntervalSeconds, setSyncIntervalSeconds] = useState(60);
  const [restockBroadcastEnabled, setRestockBroadcastEnabled] = useState(true);
  const [restockCooldownMinutes, setRestockCooldownMinutes] = useState(30);
  const [restockBroadcastTemplate, setRestockBroadcastTemplate] = useState('');
  const restockTemplateRef = useRef<HTMLTextAreaElement>(null);
  const [lowBalanceThresholdVnd, setLowBalanceThresholdVnd] = useState(200000);

  const DEFAULT_RESTOCK_TEMPLATE =
    '🔥 *HÀNG MỚI VỀ / VỪA NẠP THÊM KHO!* 🔥\n\n' +
    '{product_emoji} *Sản phẩm:* `{product_name}`\n' +
    '💰 *Giá bán:* `{price}đ`\n' +
    '✨ *Vừa bổ sung:* `+{stock_count}` tài khoản có sẵn trong kho!\n' +
    '📝 *Mô tả:* _{description}_\n\n' +
    '👇 *Bấm nút bên dưới để đặt mua ngay:*';

  const RESTOCK_VARS = [
    { key: '{product_emoji}', label: 'Emoji cố định của SP' },
    { key: '{product_name}', label: 'Tên sản phẩm' },
    { key: '{price}', label: 'Giá bán shop' },
    { key: '{stock_count}', label: 'SL vừa về' },
    { key: '{total_stock}', label: 'Tổng tồn kho' },
    { key: '{description}', label: 'Mô tả SP' },
  ];
  const [priceIncreaseGuard, setPriceIncreaseGuard] = useState<'BLOCK_ON_ANY_INCREASE' | 'BLOCK_ON_LOSS'>(
    'BLOCK_ON_ANY_INCREASE'
  );

  // Default product pricing
  const [defaultPricingMode, setDefaultPricingMode] = useState<'MARKUP_PERCENT' | 'MARKUP_FIXED' | 'FIXED'>(
    'MARKUP_PERCENT'
  );
  const [defaultMarkupValue, setDefaultMarkupValue] = useState(20);
  const [defaultMinProfit, setDefaultMinProfit] = useState(3000);
  const [roundingStep, setRoundingStep] = useState(1000);

  // Buff Token config
  const [buffEnabled, setBuffEnabled] = useState(false);
  const [buffCategoryId, setBuffCategoryId] = useState<string>('');
  const [buffPricingMode, setBuffPricingMode] = useState<'PER_BILLION' | 'FIXED_PER_ORDER' | 'PERCENT'>('PER_BILLION');
  const [buffMarkupValue, setBuffMarkupValue] = useState(500);
  const [buffMinProfit, setBuffMinProfit] = useState(2000);
  const [buffRoundingStep, setBuffRoundingStep] = useState(1000);

  // Remote catalog filters & selection
  const [catalogSearch, setCatalogSearch] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyUnlinked, setOnlyUnlinked] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    if (!supplier) return;
    setName(supplier.name || 'TunVnMMO API');
    setBaseUrl(supplier.baseUrl || 'https://tunvnmmo.duckdns.org');
    setIsActive(Boolean(supplier.isActive));
    setSyncIntervalSeconds(supplier.syncIntervalSeconds ?? 60);
    setRestockBroadcastEnabled(supplier.restockBroadcastEnabled ?? true);
    setRestockCooldownMinutes(supplier.restockCooldownMinutes ?? 30);
    setRestockBroadcastTemplate(supplier.restockBroadcastTemplate || '');
    setLowBalanceThresholdVnd(supplier.lowBalanceThresholdVnd ?? 200000);
    setPriceIncreaseGuard(supplier.priceIncreaseGuard || 'BLOCK_ON_ANY_INCREASE');
    setDefaultPricingMode(supplier.defaultPricingMode || 'MARKUP_PERCENT');
    setDefaultMarkupValue(supplier.defaultMarkupValue ?? 20);
    setDefaultMinProfit(supplier.defaultMinProfit ?? 3000);
    setRoundingStep(supplier.roundingStep ?? 1000);
    setBuffEnabled(Boolean(supplier.buffEnabled));
    setBuffCategoryId(supplier.buffCategoryId ? String(supplier.buffCategoryId) : '');
    setBuffPricingMode(supplier.buffPricingMode || 'PER_BILLION');
    setBuffMarkupValue(supplier.buffMarkupValue ?? 500);
    setBuffMinProfit(supplier.buffMinProfit ?? 2000);
    setBuffRoundingStep(supplier.buffRoundingStep ?? 1000);
  }, [supplier]);

  const sampleProductSellPrice = useMemo(() => {
    const sampleCost = 20000;
    let computed = sampleCost;
    if (defaultPricingMode === 'MARKUP_FIXED') {
      computed = sampleCost + Math.max(0, defaultMarkupValue);
    } else if (defaultPricingMode === 'MARKUP_PERCENT') {
      computed = sampleCost * (1 + Math.max(0, defaultMarkupValue) / 100);
    } else {
      computed = sampleCost + Math.max(0, defaultMinProfit);
    }
    computed = Math.max(computed, sampleCost + Math.max(0, defaultMinProfit));
    return roundUpToStep(computed, Math.max(1, roundingStep));
  }, [defaultPricingMode, defaultMarkupValue, defaultMinProfit, roundingStep]);

  const syncedBuffUnitCost =
    supplier?.buffUnitCostVnd != null && supplier.buffUnitCostVnd > 0 ? supplier.buffUnitCostVnd : null;

  const liveAutoBuffUnitPrice = useMemo(() => {
    if (syncedBuffUnitCost == null) return null;
    if (buffPricingMode === 'FIXED_PER_ORDER') {
      return Math.ceil(syncedBuffUnitCost);
    }
    if (buffPricingMode === 'PERCENT') {
      return Math.ceil(syncedBuffUnitCost * (1 + Math.max(0, buffMarkupValue) / 100));
    }
    return Math.ceil(syncedBuffUnitCost + Math.max(0, buffMarkupValue));
  }, [syncedBuffUnitCost, buffPricingMode, buffMarkupValue]);

  const liveAutoBuffPriceLabel = useMemo(() => {
    if (liveAutoBuffUnitPrice == null) return null;
    if (buffPricingMode === 'FIXED_PER_ORDER') {
      const fee = Math.ceil(Math.max(Math.max(0, buffMarkupValue), Math.max(0, buffMinProfit)));
      return fee > 0
        ? `${liveAutoBuffUnitPrice.toLocaleString('en-US')}đ/1B + ${fee.toLocaleString('en-US')}đ/đơn`
        : `${liveAutoBuffUnitPrice.toLocaleString('en-US')}đ/1B`;
    }
    return `${liveAutoBuffUnitPrice.toLocaleString('en-US')}đ/1B`;
  }, [liveAutoBuffUnitPrice, buffPricingMode, buffMarkupValue, buffMinProfit]);

  const sampleBuffUnitCost = syncedBuffUnitCost ?? 1500;
  const sampleBuffOrderCost = sampleBuffUnitCost * 20;

  const sampleBuffSellPrice = useMemo(() => {
    const sampleB = 20;
    const sampleCost = sampleBuffUnitCost * sampleB;
    let computed = sampleCost;
    if (buffPricingMode === 'FIXED_PER_ORDER') {
      computed = sampleCost + Math.max(0, buffMarkupValue);
    } else if (buffPricingMode === 'PERCENT') {
      computed = sampleCost * (1 + Math.max(0, buffMarkupValue) / 100);
    } else {
      computed = sampleCost + Math.max(0, buffMarkupValue) * sampleB;
    }
    computed = Math.max(computed, sampleCost + Math.max(0, buffMinProfit));
    return roundUpToStep(computed, Math.max(1, buffRoundingStep));
  }, [sampleBuffUnitCost, buffPricingMode, buffMarkupValue, buffMinProfit, buffRoundingStep]);

  const filteredRemoteProducts = useMemo(() => {
    const list = remoteProducts || [];
    const q = catalogSearch.trim().toLowerCase();
    return list.filter((p) => {
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyUnlinked && p.linkedProductId) return false;
      if (q && !p.name.toLowerCase().includes(q) && !String(p.externalProductId).includes(q)) return false;
      return true;
    });
  }, [remoteProducts, catalogSearch, onlyInStock, onlyUnlinked]);

  const insertRestockVar = (token: string) => {
    const el = restockTemplateRef.current;
    if (!el) {
      setRestockBroadcastTemplate((prev) => prev + token);
      return;
    }
    const start = el.selectionStart ?? restockBroadcastTemplate.length;
    const end = el.selectionEnd ?? start;
    const next = restockBroadcastTemplate.slice(0, start) + token + restockBroadcastTemplate.slice(end);
    setRestockBroadcastTemplate(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const restockPreviewText = useMemo(() => {
    const tpl = restockBroadcastTemplate.trim() || DEFAULT_RESTOCK_TEMPLATE;
    return tpl
      .replace(/\{product_emoji\}/g, '🤖')
      .replace(/\{product_name\}/g, 'Muse AI Pro 1 Tháng')
      .replace(/\{price\}/g, '50,000')
      .replace(/\{stock_count\}/g, '10')
      .replace(/\{total_stock\}/g, '12')
      .replace(/\{description\}/g, 'Tài khoản giao tự động ngay sau khi thanh toán');
  }, [restockBroadcastTemplate]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSupplier({
        name: name.trim(),
        baseUrl: baseUrl.trim(),
        apiKey: apiKeyInput.trim() || undefined,
        isActive,
        syncIntervalSeconds: Number(syncIntervalSeconds) || 60,
        restockBroadcastEnabled,
        restockCooldownMinutes: Math.max(0, Number(restockCooldownMinutes) || 0),
        restockBroadcastTemplate: restockBroadcastTemplate.trim(),
        lowBalanceThresholdVnd: Number(lowBalanceThresholdVnd) || 0,
        priceIncreaseGuard,
        defaultPricingMode,
        defaultMarkupValue: Number(defaultMarkupValue) || 0,
        defaultMinProfit: Number(defaultMinProfit) || 0,
        roundingStep: Number(roundingStep) || 1000,
        buffEnabled,
        buffCategoryId: buffCategoryId ? Number(buffCategoryId) : null,
        buffPricingMode,
        buffMarkupValue: Number(buffMarkupValue) || 0,
        buffMinProfit: Number(buffMinProfit) || 0,
        buffRoundingStep: Number(buffRoundingStep) || 1000,
      }).unwrap();
      setApiKeyInput('');
      toast.success('Đã lưu cấu hình nguồn hàng API & cập nhật giá sản phẩm liên kết!');
    } catch (err: any) {
      toast.error(err?.data?.message || 'Lỗi khi lưu cấu hình nguồn hàng');
    }
  };

  const handleTestConnection = async () => {
    try {
      const res = await testConnection({
        baseUrl: baseUrl.trim(),
        apiKey: apiKeyInput.trim() || undefined,
      }).unwrap();
      if (res.success) {
        toast.success(
          `${res.message} — Số dư: ${(res.balanceVnd ?? 0).toLocaleString()}đ`
        );
      } else {
        toast.error(res.message || 'Kiểm tra kết nối thất bại');
      }
    } catch (err: any) {
      toast.error(err?.data?.message || 'Không thể kiểm tra kết nối');
    }
  };

  const handleSyncNow = async () => {
    try {
      const res = await syncNow().unwrap();
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          `Đồng bộ xong ${res.syncedProducts} sản phẩm (${res.updatedPrices} thay đổi giá). Ví nguồn: ${(res.balanceVnd ?? 0).toLocaleString()}đ`
        );
      }
    } catch (err: any) {
      toast.error(err?.data?.message || 'Đồng bộ thất bại');
    }
  };

  const toggleSelect = (extId: number) => {
    setSelectedIds((prev) =>
      prev.includes(extId) ? prev.filter((id) => id !== extId) : [...prev, extId]
    );
  };

  const handleImportSelected = async (idsToImport: number[]) => {
    if (idsToImport.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 sản phẩm để nhập vào Shop');
      return;
    }
    try {
      const res = await importProducts({
        categoryId: targetCategoryId ? Number(targetCategoryId) : null,
        externalProductIds: idsToImport,
        pricingMode: 'INHERIT_SUPPLIER',
        isActive: true,
      }).unwrap();
      toast.success(`Đã nhập ${res.importedCount} sản phẩm vào Shop (bỏ qua ${res.skippedCount} đã có).`);
      setSelectedIds([]);
      refetchRemoteProducts();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Lỗi khi nhập sản phẩm từ nguồn');
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Globe className="text-cyan-400" size={26} />
            <span>Nguồn hàng API (Dropship & Buff Token)</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tự động đồng bộ tồn kho/giá và mua hàng thời gian thực từ ví nạp sẵn bên nguồn khi khách thanh toán.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={isTesting}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={isTesting ? 'animate-spin' : ''} />
            <span>Kiểm tra ví nguồn</span>
          </button>
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={isSyncing || !supplier?.apiKeyConfigured}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-cyan-600/20 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
            <span>Đồng bộ kho & giá ngay</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass p-4 rounded-xl border border-slate-700/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Số dư ví VND nguồn</span>
            <Wallet size={16} className="text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {supplier?.lastBalanceVnd != null ? `${supplier.lastBalanceVnd.toLocaleString()}đ` : '—'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {supplier?.lastRemoteUsername ? `TK: @${supplier.lastRemoteUsername}` : 'Chưa kiểm tra kết nối'}
          </div>
        </div>

        <div className="glass p-4 rounded-xl border border-slate-700/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Trạng thái kết nối</span>
            {supplier?.isActive ? (
              <CheckCircle2 size={16} className="text-emerald-400" />
            ) : (
              <XCircle size={16} className="text-slate-500" />
            )}
          </div>
          <div className="text-lg font-bold text-white">
            {supplier?.isActive ? 'Đang hoạt động' : 'Đang tắt'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-mono truncate">
            {supplier?.apiKeyConfigured ? `Key: ${supplier.maskedApiKey}` : 'Chưa nhập API Key'}
          </div>
        </div>

        <div className="glass p-4 rounded-xl border border-slate-700/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Sản phẩm Dropship</span>
            <Package size={16} className="text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {supplier?.linkedProductCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Đồng bộ mỗi {supplier?.syncIntervalSeconds ?? 60} giây
          </div>
        </div>

        <div className="glass p-4 rounded-xl border border-slate-700/60">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Buff Token Muse AI</span>
            <Zap size={16} className={supplier?.buffEnabled ? 'text-amber-400' : 'text-slate-500'} />
          </div>
          <div className="text-lg font-bold text-white">
            {supplier?.buffEnabled
              ? supplier?.buffAutoPriceLabel || 'Đang mở trên Bot'
              : 'Đang ẩn'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {supplier?.buffUnitCostVnd != null && supplier.buffUnitCostVnd > 0
              ? `Gốc ${supplier.buffUnitCostVnd.toLocaleString('en-US')}đ/1B • `
              : ''}
            {supplier?.buffPricingMode === 'PER_BILLION'
              ? `+${(supplier?.buffMarkupValue ?? 0).toLocaleString('en-US')}đ/1B`
              : supplier?.buffPricingMode === 'FIXED_PER_ORDER'
              ? `+${(supplier?.buffMarkupValue ?? 0).toLocaleString('en-US')}đ/đơn`
              : `+${supplier?.buffMarkupValue ?? 0}% giá nguồn`}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('config')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
            activeTab === 'config'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <SlidersHorizontal size={16} />
          <span>Cấu hình kết nối, Giá & Buff Token</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
            activeTab === 'catalog'
              ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/25'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Download size={16} />
          <span>Nhập sản phẩm từ API nguồn</span>
        </button>
      </div>

      {/* TAB 1: CONFIG */}
      {activeTab === 'config' && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          {/* Kết nối API */}
          <div className="glass p-6 rounded-2xl border border-slate-700/60 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <KeyRound size={18} className="text-cyan-400" />
                <span>1. Kết nối API & Bảo vệ tăng giá</span>
              </h2>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-cyan-500 rounded"
                />
                <span className="text-sm font-semibold text-white">Kích hoạt nguồn API</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Tên nguồn hàng</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Base URL</label>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://tunvnmmo.duckdns.org"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  X-API-Key {supplier?.apiKeyConfigured && `(Đã lưu: ${supplier.maskedApiKey})`}
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={supplier?.apiKeyConfigured ? 'Để trống nếu giữ nguyên API Key cũ' : 'Nhập API Key từ bot nguồn...'}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Ngưỡng cảnh báo ví nguồn thấp (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={lowBalanceThresholdVnd}
                  onChange={(e) => setLowBalanceThresholdVnd(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Chu kỳ đồng bộ kho & giá (giây)
                </label>
                <input
                  type="number"
                  min={15}
                  max={3600}
                  value={syncIntervalSeconds}
                  onChange={(e) => setSyncIntervalSeconds(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1 flex items-center gap-1">
                  <ShieldAlert size={13} className="text-amber-400" />
                  <span>Khi nguồn tăng giá trước lúc giao hàng</span>
                </label>
                <select
                  value={priceIncreaseGuard}
                  onChange={(e) => setPriceIncreaseGuard(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white"
                >
                  <option value="BLOCK_ON_ANY_INCREASE">Chặn ngay khi giá nguồn tăng → Hoàn ví khách + Báo Admin</option>
                  <option value="BLOCK_ON_LOSS">Chỉ chặn khi giá nguồn vượt giá bán (lỗ) → Hoàn ví khách + Báo Admin</option>
                </select>
              </div>
            </div>

            {/* Tự động phát sóng hàng mới về tới khách */}
            <div className="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="space-y-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={restockBroadcastEnabled}
                    onChange={(e) => setRestockBroadcastEnabled(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded"
                  />
                  <span className="text-sm font-semibold text-white">
                    Tự động phát sóng thông báo hàng mới về tới khách
                  </span>
                </label>
                <p className="text-[11px] text-slate-400">
                  Mỗi khi sản phẩm nguồn API đang mở bán tăng tồn kho, Bot tự gửi tin &ldquo;🔥 HÀNG MỚI VỀ&rdquo; kèm nút 🛒 Mua Ngay cho toàn bộ khách hàng.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Giãn cách chống spam mỗi sản phẩm (phút)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  disabled={!restockBroadcastEnabled}
                  value={restockCooldownMinutes}
                  onChange={(e) => setRestockCooldownMinutes(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono disabled:opacity-50"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Khuyên dùng 30 phút (nhập 0 nếu muốn báo mỗi lần tồn tăng không giới hạn).
                </p>
              </div>
            </div>

            {restockBroadcastEnabled && (
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-200">
                      Nội dung tin nhắn phát sóng hàng mới về (tùy chỉnh)
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Hỗ trợ Markdown Telegram (*đậm*, _nghiêng_, `code`). Luôn dùng <strong className="text-emerald-400">giá bán của shop</strong> và đính kèm nút 🛒 Mua Ngay.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRestockBroadcastTemplate(DEFAULT_RESTOCK_TEMPLATE)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold border border-slate-700 transition-colors"
                    >
                      Chèn mẫu mặc định
                    </button>
                    {restockBroadcastTemplate.trim() && (
                      <button
                        type="button"
                        onClick={() => setRestockBroadcastTemplate('')}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700 transition-colors"
                      >
                        Về mặc định
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Chèn biến:</span>
                  {RESTOCK_VARS.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => insertRestockVar(v.key)}
                      className="px-2 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] transition-colors"
                    >
                      <span className="font-mono font-bold">{v.key}</span>
                      <span className="opacity-75 ml-1">({v.label})</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div>
                    <textarea
                      ref={restockTemplateRef}
                      rows={6}
                      maxLength={4096}
                      value={restockBroadcastTemplate}
                      onChange={(e) => setRestockBroadcastTemplate(e.target.value)}
                      placeholder={`Để trống = dùng mẫu mặc định:\n${DEFAULT_RESTOCK_TEMPLATE}`}
                      className="w-full bg-slate-950/90 border border-slate-700 rounded-lg px-3.5 py-2.5 text-white font-mono text-xs leading-relaxed resize-y placeholder:text-slate-500"
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                      <span>Để trống nếu muốn dùng lại mẫu mặc định của hệ thống.</span>
                      <span className="font-mono">{restockBroadcastTemplate.length} / 4096</span>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-2">
                    <div className="text-[10px] uppercase font-bold text-slate-400">
                      Xem trước tin nhắn khách nhận (ví dụ)
                    </div>
                    <pre className="whitespace-pre-wrap break-words text-xs text-slate-200 font-sans leading-relaxed">
                      {restockPreviewText}
                    </pre>
                    <div className="flex gap-2 pt-1">
                      <span className="flex-1 text-center py-1 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-200 font-semibold">
                        🛒 Mua Ngay
                      </span>
                      <span className="flex-1 text-center py-1 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-200 font-semibold">
                        📜 Xem Menu
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Công thức giá sản phẩm Dropship */}
          <div className="glass p-6 rounded-2xl border border-slate-700/60 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-white">2. Công thức set giá mặc định (Sản phẩm Dropship)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Tự động áp dụng cho mọi sản phẩm chọn chế độ &ldquo;Kế thừa từ nguồn&rdquo;. Có thể chỉnh riêng từng sản phẩm ở trang Sản phẩm.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Kiểu cộng lãi</label>
                <select
                  value={defaultPricingMode}
                  onChange={(e) => setDefaultPricingMode(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="MARKUP_PERCENT">Cộng % trên giá nguồn</option>
                  <option value="MARKUP_FIXED">Cộng tiền cố định (VNĐ)</option>
                  <option value="FIXED">Đặt giá cố định tay</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  {defaultPricingMode === 'MARKUP_PERCENT' ? 'Mức lãi (%)' : 'Mức cộng (VNĐ)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={defaultMarkupValue}
                  onChange={(e) => setDefaultMarkupValue(Number(e.target.value))}
                  disabled={defaultPricingMode === 'FIXED'}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Lãi tối thiểu (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={defaultMinProfit}
                  onChange={(e) => setDefaultMinProfit(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Làm tròn lên (VNĐ)</label>
                <select
                  value={roundingStep}
                  onChange={(e) => setRoundingStep(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                >
                  <option value={1}>Không làm tròn (1đ)</option>
                  <option value={100}>100đ</option>
                  <option value={500}>500đ</option>
                  <option value={1000}>1.000đ (Khuyên dùng)</option>
                  <option value={5000}>5.000đ</option>
                </select>
              </div>
            </div>

            <div className="bg-blue-950/30 border border-blue-500/30 rounded-xl px-4 py-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <span>
                Ví dụ: Sản phẩm giá nguồn <b className="text-white font-mono">20.000đ</b> → Giá bán tự động:{' '}
                <b className="text-emerald-400 font-mono text-sm">{sampleProductSellPrice.toLocaleString()}đ</b>
              </span>
              <span className="text-emerald-300 font-mono">
                Lãi dự kiến: +{(sampleProductSellPrice - 20000).toLocaleString()}đ
              </span>
            </div>
          </div>

          {/* Cấu hình Buff Token Muse AI */}
          <div className="glass p-6 rounded-2xl border border-slate-700/60 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Zap size={18} className="text-amber-400" />
                  <span>3. Dịch vụ Buff Token Muse AI</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Hiển thị nút &ldquo;⚡ Buff Token Muse AI&rdquo; bên trong danh mục sản phẩm (và lệnh /buff) để khách nạp token bằng mã mời.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={buffEnabled}
                  onChange={(e) => setBuffEnabled(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span className="text-sm font-semibold text-white">Bật Buff Token</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Danh mục hiển thị nút Buff Token trên Bot
                </label>
                <select
                  value={buffCategoryId}
                  onChange={(e) => setBuffCategoryId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">-- Tự động: Danh mục có chữ &quot;Muse&quot; (VD: Muse AI) --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-semibold uppercase">Giá tự động trên Bot</span>
                  {syncedBuffUnitCost != null ? (
                    <span className="text-emerald-400 font-mono font-semibold">
                      Giá nguồn: {syncedBuffUnitCost.toLocaleString('en-US')}đ/1B
                    </span>
                  ) : (
                    <span className="text-amber-400 text-[11px]">
                      Chưa đồng bộ giá nguồn (bấm &ldquo;Đồng bộ kho &amp; giá ngay&rdquo;)
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-amber-300">
                  {liveAutoBuffPriceLabel
                    ? `⚡ Buff Token Muse AI - ${liveAutoBuffPriceLabel}`
                    : '⚡ Buff Token Muse AI'}
                </div>
                <div className="text-[11px] text-slate-400">
                  Tự động cộng giá gốc bên nguồn với mức lãi bạn cài bên dưới — luôn đồng bộ &amp; nhất quán, không cần nhập tay.
                </div>
                {buffPricingMode !== 'FIXED_PER_ORDER' &&
                  liveAutoBuffUnitPrice != null &&
                  buffRoundingStep > 1 &&
                  liveAutoBuffUnitPrice % buffRoundingStep !== 0 && (
                    <div className="text-[11px] text-amber-300/90 pt-1">
                      Lưu ý: Đơn lẻ (VD 1B = {liveAutoBuffUnitPrice.toLocaleString('en-US')}đ) sẽ làm tròn lên bội{' '}
                      {buffRoundingStep.toLocaleString('en-US')}đ khi tính tổng. Chọn làm tròn 500đ hoặc 1đ nếu muốn giữ đúng{' '}
                      {liveAutoBuffUnitPrice.toLocaleString('en-US')}đ cho mọi số lượng.
                    </div>
                  )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Kiểu cộng lãi Buff</label>
                <select
                  value={buffPricingMode}
                  onChange={(e) => setBuffPricingMode(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="PER_BILLION">Cộng cố định mỗi 1B token (VNĐ)</option>
                  <option value="FIXED_PER_ORDER">Cộng cố định mỗi đơn (VNĐ)</option>
                  <option value="PERCENT">Cộng % trên giá nguồn</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  {buffPricingMode === 'PERCENT'
                    ? 'Mức lãi (%)'
                    : buffPricingMode === 'PER_BILLION'
                    ? 'Lãi mỗi 1B (VNĐ)'
                    : 'Lãi mỗi đơn (VNĐ)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={buffMarkupValue}
                  onChange={(e) => setBuffMarkupValue(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Lãi tối thiểu / đơn (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={buffMinProfit}
                  onChange={(e) => setBuffMinProfit(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Làm tròn lên (VNĐ)</label>
                <select
                  value={buffRoundingStep}
                  onChange={(e) => setBuffRoundingStep(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono"
                >
                  <option value={1}>Không làm tròn (1đ)</option>
                  <option value={500}>500đ</option>
                  <option value={1000}>1.000đ (Khuyên dùng)</option>
                  <option value={5000}>5.000đ</option>
                </select>
              </div>
            </div>

            <div className="bg-amber-950/25 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <span>
                Ví dụ: Khách buff <b className="text-white">20B</b> (giá nguồn{' '}
                <b className="text-white font-mono">{sampleBuffOrderCost.toLocaleString('en-US')}đ</b> —{' '}
                <span className="font-mono">{sampleBuffUnitCost.toLocaleString('en-US')}đ/1B</span>
                {syncedBuffUnitCost == null ? ' minh họa' : ''}) → Khách thanh toán:{' '}
                <b className="text-amber-300 font-mono text-sm">{sampleBuffSellPrice.toLocaleString('en-US')}đ</b>
              </span>
              <span className="text-emerald-300 font-mono">
                Lãi dự kiến: +{(sampleBuffSellPrice - sampleBuffOrderCost).toLocaleString('en-US')}đ
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50"
            >
              <Save size={16} />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu cấu hình nguồn hàng'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: REMOTE CATALOG IMPORT */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          {!supplier?.apiKeyConfigured ? (
            <div className="glass p-8 rounded-2xl border border-amber-500/30 text-center space-y-2">
              <p className="text-amber-300 font-semibold">Bạn chưa nhập API Key nguồn hàng.</p>
              <p className="text-xs text-slate-400">
                Vui lòng quay lại tab &ldquo;Cấu hình kết nối&rdquo;, nhập API Key và lưu trước khi tải danh sách sản phẩm.
              </p>
            </div>
          ) : (
            <>
              <div className="glass p-4 rounded-xl border border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <div className="relative min-w-[220px] flex-1 max-w-sm">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Tìm theo tên hoặc ID nguồn..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white"
                    />
                  </div>
                  <select
                    value={targetCategoryId}
                    onChange={(e) => setTargetCategoryId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="">-- Nhập vào danh mục mặc định --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Danh mục: {c.name}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyInStock}
                      onChange={(e) => setOnlyInStock(e.target.checked)}
                      className="accent-cyan-500"
                    />
                    Chỉ còn hàng
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyUnlinked}
                      onChange={(e) => setOnlyUnlinked(e.target.checked)}
                      className="accent-cyan-500"
                    />
                    Chưa nhập vào Shop
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => refetchRemoteProducts()}
                    disabled={isLoadingRemote}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} className={isLoadingRemote ? 'animate-spin' : ''} />
                    <span>Tải lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleImportSelected(selectedIds)}
                    disabled={isImporting || selectedIds.length === 0}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Download size={14} />
                    <span>Nhập {selectedIds.length} sản phẩm đã chọn</span>
                  </button>
                </div>
              </div>

              {remoteError ? (
                <div className="glass p-6 rounded-xl border border-rose-500/40 text-rose-300 text-sm">
                  Không tải được danh sách sản phẩm từ nguồn: {(remoteError as any)?.data?.message || 'Lỗi kết nối'}
                </div>
              ) : (
                <div className="glass rounded-xl border border-slate-700/60 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-700/60 bg-slate-800/40 text-xs uppercase text-slate-400">
                          <th className="p-3.5 w-10"></th>
                          <th className="p-3.5">ID Nguồn</th>
                          <th className="p-3.5">Sản phẩm bên nguồn</th>
                          <th className="p-3.5">Giá nhập (VNĐ)</th>
                          <th className="p-3.5">Giá bán dự kiến</th>
                          <th className="p-3.5">Tồn kho nguồn</th>
                          <th className="p-3.5 text-right">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-sm">
                        {isLoadingRemote ? (
                          <tr>
                            <td colSpan={7} className="p-8 text-center text-slate-400">
                              Đang tải sản phẩm từ API nguồn...
                            </td>
                          </tr>
                        ) : filteredRemoteProducts.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-8 text-center text-slate-500">
                              Không có sản phẩm nào khớp bộ lọc.
                            </td>
                          </tr>
                        ) : (
                          filteredRemoteProducts.map((rp) => {
                            const isLinked = Boolean(rp.linkedProductId);
                            const isChecked = selectedIds.includes(rp.externalProductId);
                            const profit = (rp.suggestedSellPriceVnd || 0) - (rp.priceVnd || 0);
                            return (
                              <tr key={rp.externalProductId} className="hover:bg-slate-800/30 transition-colors">
                                <td className="p-3.5">
                                  <input
                                    type="checkbox"
                                    disabled={isLinked}
                                    checked={isChecked}
                                    onChange={() => toggleSelect(rp.externalProductId)}
                                    className="w-4 h-4 accent-emerald-500 disabled:opacity-30"
                                  />
                                </td>
                                <td className="p-3.5 font-mono text-xs text-cyan-400">#{rp.externalProductId}</td>
                                <td className="p-3.5">
                                  <div className="font-semibold text-white">{rp.name}</div>
                                  {rp.description && (
                                    <div className="text-xs text-slate-400 line-clamp-1 max-w-md mt-0.5">
                                      {rp.description}
                                    </div>
                                  )}
                                </td>
                                <td className="p-3.5 font-mono text-slate-200">
                                  {(rp.priceVnd ?? 0).toLocaleString()}đ
                                </td>
                                <td className="p-3.5">
                                  <div className="font-mono font-bold text-emerald-400">
                                    {(rp.linkedSellPriceVnd ?? rp.suggestedSellPriceVnd ?? 0).toLocaleString()}đ
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-mono">
                                    Lãi: +{profit.toLocaleString()}đ
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${
                                      rp.stock > 0
                                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                    }`}
                                  >
                                    {rp.stock}
                                  </span>
                                </td>
                                <td className="p-3.5 text-right">
                                  {isLinked ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                                      <CheckCircle2 size={12} />
                                      Đã nhập (#{rp.linkedProductId})
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isImporting}
                                      onClick={() => handleImportSelected([rp.externalProductId])}
                                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600 hover:text-white transition-colors"
                                    >
                                      + Nhập vào Shop
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
