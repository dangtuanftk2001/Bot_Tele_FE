import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useTestSupplierConnectionByIdMutation,
  useGetRemoteProductsBySupplierQuery,
  useImportRemoteProductsBySupplierMutation,
  useSyncSupplierNowByIdMutation,
  useGetQuangTrucCustomersQuery,
} from '../api/supplierApi';
import { useGetCategoriesQuery } from '../api/categoryApi';
import { RemoteProductView } from '../types';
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
  Plus,
  Trash2,
  X,
  AlertTriangle,
  Layers,
  Info,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';

const roundUpToStep = (value: number, step: number) => {
  if (step <= 1) return Math.ceil(value);
  return Math.ceil(value / step) * step;
};

const getRemoteKey = (rp: RemoteProductView): string =>
  rp.itemKey ||
  rp.externalVariantKey ||
  rp.externalProductKey ||
  (rp.externalProductId != null ? String(rp.externalProductId) : '');

type ProviderKey = 'LEHAIPREMIUM' | 'CANBOSO' | 'ROBOTICVN' | 'QUANGTRUC' | 'TUNVNMMO';

const PROVIDER_PRESETS: Record<
  ProviderKey,
  { label: string; badge: string; defaultName: string; defaultUrl: string; desc: string }
> = {
  LEHAIPREMIUM: {
    label: 'LeHai Premium Buyer API v1.5',
    badge: 'LeHaiPremium',
    defaultName: 'LeHaiPremium API',
    defaultUrl: 'https://api.lehaipremium.me',
    desc: 'Hỗ trợ cả giao ngay (/purchase) & mời ChatGPT Business tự động qua email (/chatgpt-business/orders).',
  },
  CANBOSO: {
    label: 'CanBoSo Buyer API v2.2',
    badge: 'CanBoSo',
    defaultName: 'CanBoSo API',
    defaultUrl: 'https://canboso.com',
    desc: 'Đồng bộ sản phẩm & tồn kho tự động, mua tài khoản giao ngay kèm Idempotency-Key chống mua trùng.',
  },
  QUANGTRUC: {
    label: 'QuangTruc ChatGPT Business API',
    badge: 'QuangTruc',
    defaultName: 'QuangTruc ChatGPT API',
    defaultUrl: 'https://api.quangtruc.me',
    desc: 'Gửi lời mời ChatGPT Business theo email khách (1–20 email/đơn) & hỗ trợ gia hạn 1/3/6 tháng tự động.',
  },
  ROBOTICVN: {
    label: 'Roboticvn Customer API v2',
    badge: 'Roboticvn',
    defaultName: 'Roboticvn API',
    defaultUrl: 'https://api.roboticvn.com',
    desc: 'Đồng bộ từng biến thể, báo giá realtime (/quote), tạo đơn ví VND & nhận tài khoản tự động qua /delivery.',
  },
  TUNVNMMO: {
    label: 'TunVnMMO API',
    badge: 'TunVnMMO',
    defaultName: 'TunVnMMO API',
    defaultUrl: 'https://tunvnmmo.duckdns.org',
    desc: 'Hỗ trợ Dropship tài khoản giao ngay & dịch vụ Buff Token Muse AI.',
  },
};

export const SuppliersPage = () => {
  const { data: suppliers = [], isLoading } = useGetSuppliersQuery();
  const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: isSaving }] = useUpdateSupplierMutation();
  const [deleteSupplier, { isLoading: isDeleting }] = useDeleteSupplierMutation();
  const [testConnection, { isLoading: isTesting }] = useTestSupplierConnectionByIdMutation();
  const [syncNow, { isLoading: isSyncing }] = useSyncSupplierNowByIdMutation();
  const [importProducts, { isLoading: isImporting }] = useImportRemoteProductsBySupplierMutation();

  const { data: categoriesPage } = useGetCategoriesQuery({ size: 100 });
  const categories = categoriesPage?.content || [];

  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'config' | 'catalog' | 'customers'>('config');
  const [qtCustomerStatus, setQtCustomerStatus] = useState<string>('');

  // Create supplier modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProviderType, setNewProviderType] = useState<ProviderKey>('QUANGTRUC');
  const [newName, setNewName] = useState(PROVIDER_PRESETS.QUANGTRUC.defaultName);
  const [newBaseUrl, setNewBaseUrl] = useState(PROVIDER_PRESETS.QUANGTRUC.defaultUrl);
  const [newApiKey, setNewApiKey] = useState('');
  const [newIsActive, setNewIsActive] = useState(false);

  // Sync selectedSupplierId with loaded list
  useEffect(() => {
    if (suppliers.length === 0) return;
    if (selectedSupplierId == null || !suppliers.some((s) => s.id === selectedSupplierId)) {
      setSelectedSupplierId(suppliers[0].id);
    }
  }, [suppliers, selectedSupplierId]);

  const supplier = useMemo(
    () => suppliers.find((s) => s.id === selectedSupplierId) ?? suppliers[0] ?? null,
    [suppliers, selectedSupplierId]
  );

  const providerUpper = supplier?.providerType?.toUpperCase() || 'TUNVNMMO';
  const isRoboticvn = providerUpper === 'ROBOTICVN';
  const isQuangTruc = providerUpper === 'QUANGTRUC';
  const isCanBoSo = providerUpper === 'CANBOSO';
  const isLeHai = providerUpper === 'LEHAIPREMIUM';
  const isTunVnMmo = !isRoboticvn && !isQuangTruc && !isCanBoSo && !isLeHai;

  const [forceCatalogRefresh, setForceCatalogRefresh] = useState(false);

  const {
    data: remoteProducts,
    isFetching: isLoadingRemote,
    refetch: refetchRemoteProducts,
    error: remoteError,
  } = useGetRemoteProductsBySupplierQuery(
    { id: supplier?.id ?? 0, refresh: forceCatalogRefresh },
    {
      skip: activeTab !== 'catalog' || !supplier?.id || !supplier?.apiKeyConfigured,
    }
  );

  const {
    data: qtCustomersData,
    isFetching: isLoadingQtCustomers,
    refetch: refetchQtCustomers,
    error: qtCustomersError,
  } = useGetQuangTrucCustomersQuery(
    { id: supplier?.id ?? 0, status: qtCustomerStatus || undefined, page: 1, limit: 100 },
    {
      skip: activeTab !== 'customers' || !isQuangTruc || !supplier?.id || !supplier?.apiKeyConfigured,
    }
  );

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
    '[e:5864125355551364392] *THÔNG BÁO CÓ HÀNG MỚI!*\n\n' +
    '{product_emoji} *{product_name}*\n' +
    '[e:5197434882321567830] Giá bán: *{price} VNĐ*\n' +
    '[e:5443127283898405358] Thêm: *+{stock_count}* sản phẩm\n' +
    '[e:5229064374403998351] Tổng còn: *{total_stock}* sản phẩm';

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

  // Buff Token config (TunVnMMO only)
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
  const [hideManualUpgrade, setHideManualUpgrade] = useState(true);
  const [targetCategoryId, setTargetCategoryId] = useState<string>('');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const hydratedSupplierIdRef = useRef<number | null>(null);

  const applySupplierToForm = (target: typeof supplier) => {
    if (!target) return;
    setName(target.name || 'TunVnMMO API');
    setBaseUrl(target.baseUrl || '');
    setIsActive(Boolean(target.isActive));
    setSyncIntervalSeconds(target.syncIntervalSeconds ?? 60);
    setRestockBroadcastEnabled(target.restockBroadcastEnabled ?? true);
    setRestockCooldownMinutes(target.restockCooldownMinutes ?? 30);
    setRestockBroadcastTemplate(target.restockBroadcastTemplate || '');
    setLowBalanceThresholdVnd(target.lowBalanceThresholdVnd ?? 200000);
    setPriceIncreaseGuard(target.priceIncreaseGuard || 'BLOCK_ON_ANY_INCREASE');
    setDefaultPricingMode(target.defaultPricingMode || 'MARKUP_PERCENT');
    setDefaultMarkupValue(target.defaultMarkupValue ?? 20);
    setDefaultMinProfit(target.defaultMinProfit ?? 3000);
    setRoundingStep(target.roundingStep ?? 1000);
    setBuffEnabled(Boolean(target.buffEnabled));
    setBuffCategoryId(target.buffCategoryId ? String(target.buffCategoryId) : '');
    setBuffPricingMode(target.buffPricingMode || 'PER_BILLION');
    setBuffMarkupValue(target.buffMarkupValue ?? 500);
    setBuffMinProfit(target.buffMinProfit ?? 2000);
    setBuffRoundingStep(target.buffRoundingStep ?? 1000);
  };

  // Chỉ reset form & bộ lọc khi chuyển sang nguồn hàng khác (không xóa nhầm nội dung đang sửa khi bấm Kiểm tra ví nguồn)
  useEffect(() => {
    if (!supplier) return;
    if (hydratedSupplierIdRef.current !== supplier.id) {
      hydratedSupplierIdRef.current = supplier.id;
      applySupplierToForm(supplier);
      setApiKeyInput('');
      setSelectedKeys([]);
      setCatalogSearch('');
      setForceCatalogRefresh(false);
      setHideManualUpgrade(
        supplier.providerType?.toUpperCase() === 'ROBOTICVN' || supplier.providerType?.toUpperCase() === 'CANBOSO'
      );
      if (supplier.providerType?.toUpperCase() !== 'QUANGTRUC') {
        setActiveTab((prev) => (prev === 'customers' ? 'config' : prev));
      }
    }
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

  const catalogStats = useMemo(() => {
    const list = remoteProducts || [];
    let inStock = 0;
    let manualUpgrade = 0;
    let linked = 0;
    for (const p of list) {
      if (p.stock > 0) inStock++;
      if (p.manualUpgrade) manualUpgrade++;
      if (p.linkedProductId) linked++;
    }
    return { total: list.length, inStock, manualUpgrade, autoCount: list.length - manualUpgrade, linked };
  }, [remoteProducts]);

  const filteredRemoteProducts = useMemo(() => {
    const list = remoteProducts || [];
    const q = catalogSearch.trim().toLowerCase();
    return list.filter((p) => {
      if (hideManualUpgrade && p.manualUpgrade) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (onlyUnlinked && p.linkedProductId) return false;
      if (q) {
        const hay = [
          p.name,
          p.itemKey,
          p.externalProductKey,
          p.externalVariantKey,
          p.externalProductId != null ? String(p.externalProductId) : '',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [remoteProducts, catalogSearch, onlyInStock, onlyUnlinked, hideManualUpgrade]);

  const importableFilteredKeys = useMemo(
    () =>
      filteredRemoteProducts
        .filter((rp) => !rp.linkedProductId && !rp.manualUpgrade)
        .map(getRemoteKey)
        .filter(Boolean),
    [filteredRemoteProducts]
  );

  const allImportableSelected =
    importableFilteredKeys.length > 0 && importableFilteredKeys.every((k) => selectedKeys.includes(k));

  const toggleSelectAllImportable = () => {
    if (allImportableSelected) {
      setSelectedKeys((prev) => prev.filter((k) => !importableFilteredKeys.includes(k)));
    } else {
      setSelectedKeys((prev) => Array.from(new Set([...prev, ...importableFilteredKeys])));
    }
  };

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

  const openAddModal = (preset: ProviderKey = 'QUANGTRUC') => {
    setNewProviderType(preset);
    setNewName(PROVIDER_PRESETS[preset].defaultName);
    setNewBaseUrl(PROVIDER_PRESETS[preset].defaultUrl);
    setNewApiKey('');
    setNewIsActive(false);
    setIsAddModalOpen(true);
  };

  const handleSelectPreset = (preset: ProviderKey) => {
    setNewProviderType(preset);
    setNewName(PROVIDER_PRESETS[preset].defaultName);
    setNewBaseUrl(PROVIDER_PRESETS[preset].defaultUrl);
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await createSupplier({
        providerType: newProviderType,
        name: newName.trim() || PROVIDER_PRESETS[newProviderType].defaultName,
        baseUrl: newBaseUrl.trim() || PROVIDER_PRESETS[newProviderType].defaultUrl,
        apiKey: newApiKey.trim() || undefined,
        isActive: newApiKey.trim() ? newIsActive : false,
      }).unwrap();
      setIsAddModalOpen(false);
      setSelectedSupplierId(created.id);
      setActiveTab('config');
      toast.success(`Đã thêm nguồn hàng "${created.name}"!`);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Không thể thêm nguồn hàng mới');
    }
  };

  const handleDeleteCurrentSupplier = async () => {
    if (!supplier) return;
    if ((supplier.linkedProductCount ?? 0) > 0) {
      toast.error('Không thể xóa nguồn đang có sản phẩm liên kết.');
      return;
    }
    if (!window.confirm(`Bạn có chắc muốn xóa nguồn hàng "${supplier.name}" không?`)) {
      return;
    }
    try {
      await deleteSupplier(supplier.id).unwrap();
      setSelectedSupplierId(null);
      toast.success(`Đã xóa nguồn hàng "${supplier.name}"`);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Lỗi khi xóa nguồn hàng');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplier) return;
    try {
      const saved = await updateSupplier({
        id: supplier.id,
        data: {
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
          ...(!isTunVnMmo
            ? { buffEnabled: false }
            : {
                buffEnabled,
                buffCategoryId: buffCategoryId ? Number(buffCategoryId) : null,
                buffPricingMode,
                buffMarkupValue: Number(buffMarkupValue) || 0,
                buffMinProfit: Number(buffMinProfit) || 0,
                buffRoundingStep: Number(buffRoundingStep) || 1000,
              }),
        },
      }).unwrap();
      applySupplierToForm(saved);
      setApiKeyInput('');
      toast.success(`Đã lưu cấu hình "${saved.name}" & cập nhật giá sản phẩm liên kết!`);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Lỗi khi lưu cấu hình nguồn hàng');
    }
  };

  const handleTestConnection = async () => {
    if (!supplier) return;
    try {
      const res = await testConnection({
        id: supplier.id,
        data: {
          baseUrl: baseUrl.trim(),
          apiKey: apiKeyInput.trim() || undefined,
          providerType: supplier.providerType,
        },
      }).unwrap();
      if (res.success) {
        const usdNote =
          (isRoboticvn || isQuangTruc || isCanBoSo || isLeHai) && res.balanceUsdt != null && res.balanceUsdt > 0
            ? ` / $${res.balanceUsdt.toLocaleString()}`
            : '';
        toast.success(`${res.message} — Số dư: ${(res.balanceVnd ?? 0).toLocaleString()}đ${usdNote}`);
      } else {
        toast.error(res.message || 'Kiểm tra kết nối thất bại');
      }
    } catch (err: any) {
      toast.error(err?.data?.message || 'Không thể kiểm tra kết nối');
    }
  };

  const handleSyncNow = async () => {
    if (!supplier) return;
    try {
      const res = await syncNow(supplier.id).unwrap();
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

  const toggleSelect = (key: string) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleForceRefreshCatalog = () => {
    if (forceCatalogRefresh) {
      refetchRemoteProducts();
    } else {
      setForceCatalogRefresh(true);
    }
  };

  const handleImportSelected = async (keysToImport: string[], allowDuplicate = false) => {
    if (!supplier) return;
    if (keysToImport.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 sản phẩm để nhập vào Shop');
      return;
    }
    try {
      setForceCatalogRefresh(false);
      const res = await importProducts({
        id: supplier.id,
        data: {
          categoryId: targetCategoryId ? Number(targetCategoryId) : null,
          externalKeys: keysToImport,
          pricingMode: 'INHERIT_SUPPLIER',
          isActive: true,
          allowDuplicate,
        },
      }).unwrap();
      toast.success(
        allowDuplicate
          ? `Đã tạo thêm ${res.importedCount} gói bán dùng chung mã nguồn (${res.importedNames.join(', ')}). Vào trang Sản phẩm để chỉnh tên & giá riêng!`
          : `Đã nhập ${res.importedCount} sản phẩm vào Shop (bỏ qua ${res.skippedCount} đã có hoặc không hỗ trợ).`
      );
      setSelectedKeys([]);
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
            <span>Nguồn hàng API (Đa nguồn Dropship & Buff Token)</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Chạy song song nhiều nguồn API (TunVnMMO, Roboticvn...) — tự động đồng bộ kho/giá và mua hàng thời gian thực từ ví nguồn.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAddModal('ROBOTICVN')}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition-colors"
          >
            <Plus size={14} />
            <span>Thêm nguồn hàng</span>
          </button>
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={isTesting || !supplier}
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

      {/* Multi-Supplier Selector Strip */}
      <div className="glass p-3.5 rounded-2xl border border-slate-700/60">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Layers size={14} className="text-cyan-400" />
            Danh sách nguồn API đang quản lý ({suppliers.length})
          </span>
          <span className="text-[11px] text-slate-500">
            Bấm vào từng nguồn để cấu hình, kiểm tra ví hoặc nhập sản phẩm riêng
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {suppliers.map((item) => {
            const selected = item.id === supplier?.id;
            const itemProv = item.providerType?.toUpperCase();
            const itemIsRobotic = itemProv === 'ROBOTICVN';
            const itemIsQuangTruc = itemProv === 'QUANGTRUC';
            const itemIsCanBoSo = itemProv === 'CANBOSO';
            const itemIsLeHai = itemProv === 'LEHAIPREMIUM';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedSupplierId(item.id)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  selected
                    ? 'bg-cyan-950/40 border-cyan-500/70 ring-1 ring-cyan-500/40 shadow-lg shadow-cyan-900/20'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-600 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        item.isActive ? 'bg-emerald-400 shadow-sm shadow-emerald-400/60' : 'bg-slate-600'
                      }`}
                    />
                    <span className="font-bold text-sm text-white truncate">{item.name}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide shrink-0 border ${
                      itemIsRobotic
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                        : itemIsQuangTruc
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : itemIsCanBoSo
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : itemIsLeHai
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                    }`}
                  >
                    {itemIsRobotic
                      ? 'Roboticvn'
                      : itemIsQuangTruc
                      ? 'QuangTruc'
                      : itemIsCanBoSo
                      ? 'CanBoSo'
                      : itemIsLeHai
                      ? 'LeHai'
                      : 'TunVnMMO'}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400 font-semibold">
                    {item.lastBalanceVnd != null ? `${item.lastBalanceVnd.toLocaleString()}đ` : 'Chưa check ví'}
                  </span>
                  <span className="text-slate-400">
                    {item.linkedProductCount ?? 0} SP • {item.isActive ? 'Đang bật' : 'Đang tắt'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      {supplier && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass p-4 rounded-xl border border-slate-700/60">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span>Số dư ví VND nguồn</span>
                <Wallet size={16} className="text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {supplier.lastBalanceVnd != null ? `${supplier.lastBalanceVnd.toLocaleString()}đ` : '—'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">
                {supplier.lastRemoteUsername
                  ? `TK: ${supplier.lastRemoteUsername}${
                      (isRoboticvn || isQuangTruc || isCanBoSo || isLeHai) &&
                      supplier.lastBalanceUsdt != null &&
                      supplier.lastBalanceUsdt > 0
                        ? ` • $${supplier.lastBalanceUsdt.toLocaleString()}`
                        : ''
                    }`
                  : 'Chưa kiểm tra kết nối'}
              </div>
            </div>

            <div className="glass p-4 rounded-xl border border-slate-700/60">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span>
                  Trạng thái (
                  {isRoboticvn
                    ? 'Roboticvn v2'
                    : isQuangTruc
                    ? 'QuangTruc v1'
                    : isCanBoSo
                    ? 'CanBoSo v2'
                    : isLeHai
                    ? 'LeHaiPremium v1.5'
                    : 'TunVnMMO'}
                  )
                </span>
                {supplier.isActive ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : (
                  <XCircle size={16} className="text-slate-500" />
                )}
              </div>
              <div className="text-lg font-bold text-white">
                {supplier.isActive ? 'Đang hoạt động' : 'Đang tắt'}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono truncate">
                {supplier.apiKeyConfigured ? `Key: ${supplier.maskedApiKey}` : 'Chưa nhập API Key'}
              </div>
            </div>

            <div className="glass p-4 rounded-xl border border-slate-700/60">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span>Sản phẩm Dropship</span>
                <Package size={16} className="text-blue-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-white">
                {supplier.linkedProductCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Đồng bộ mỗi {supplier.syncIntervalSeconds ?? 60} giây
              </div>
            </div>

            {isRoboticvn ? (
              <div className="glass p-4 rounded-xl border border-cyan-500/30 bg-cyan-950/15">
                <div className="flex items-center justify-between text-xs text-cyan-300 mb-1.5">
                  <span>Giao thức Roboticvn v2</span>
                  <Info size={16} className="text-cyan-400" />
                </div>
                <div className="text-base font-bold text-white">Quote → Ví VND → Delivery</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Chỉ sync sản phẩm đã nhập để chống rate-limit; tự poll /delivery nếu trễ.
                </div>
              </div>
            ) : isQuangTruc ? (
              <div className="glass p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/15">
                <div className="flex items-center justify-between text-xs text-emerald-300 mb-1.5">
                  <span>Mời Email &amp; Gia hạn</span>
                  <Users size={16} className="text-emerald-400" />
                </div>
                <div className="text-base font-bold text-white">ChatGPT Business 1/3/6T</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Khách nhập email trên Bot → tự gửi mời &amp; gia hạn tự động qua /renew.
                </div>
              </div>
            ) : isLeHai ? (
              <div className="glass p-4 rounded-xl border border-rose-500/30 bg-rose-950/15">
                <div className="flex items-center justify-between text-xs text-rose-300 mb-1.5">
                  <span>Giao thức LeHaiPremium v1.5</span>
                  <Zap size={16} className="text-rose-400" />
                </div>
                <div className="text-base font-bold text-white">Instant &amp; ChatGPT Business</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Hỗ trợ giao ngay kèm idempotency &amp; mời email ChatGPT Business bất đồng bộ.
                </div>
              </div>
            ) : isCanBoSo ? (
              <div className="glass p-4 rounded-xl border border-amber-500/30 bg-amber-950/15">
                <div className="flex items-center justify-between text-xs text-amber-300 mb-1.5">
                  <span>Giao thức CanBoSo v2.2</span>
                  <Zap size={16} className="text-amber-400" />
                </div>
                <div className="text-base font-bold text-white">Buyer API + Idempotency</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Giao tài khoản tức thì kèm khóa chống mua trùng &amp; khuyến mãi theo số lượng.
                </div>
              </div>
            ) : (
              <div className="glass p-4 rounded-xl border border-slate-700/60">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                  <span>Buff Token Muse AI</span>
                  <Zap size={16} className={supplier.buffEnabled ? 'text-amber-400' : 'text-slate-500'} />
                </div>
                <div className="text-lg font-bold text-white">
                  {supplier.buffEnabled ? supplier.buffAutoPriceLabel || 'Đang mở trên Bot' : 'Đang ẩn'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {supplier.buffUnitCostVnd != null && supplier.buffUnitCostVnd > 0
                    ? `Gốc ${supplier.buffUnitCostVnd.toLocaleString('en-US')}đ/1B • `
                    : ''}
                  {supplier.buffPricingMode === 'PER_BILLION'
                    ? `+${(supplier.buffMarkupValue ?? 0).toLocaleString('en-US')}đ/1B`
                    : supplier.buffPricingMode === 'FIXED_PER_ORDER'
                    ? `+${(supplier.buffMarkupValue ?? 0).toLocaleString('en-US')}đ/đơn`
                    : `+${supplier.buffMarkupValue ?? 0}% giá nguồn`}
                </div>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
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
              <span>{isTunVnMmo ? 'Cấu hình kết nối, Giá & Buff Token' : 'Cấu hình kết nối & Giá bán'}</span>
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
              <span>Nhập sản phẩm từ {supplier.name}</span>
            </button>
            {isQuangTruc && (
              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                  activeTab === 'customers'
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Users size={16} />
                <span>Tài khoản &amp; Hạn dùng</span>
              </button>
            )}
          </div>

          {/* TAB 1: CONFIG */}
          {activeTab === 'config' && (
            <form onSubmit={handleSaveConfig} className="space-y-6">
              {/* Kết nối API */}
              <div className="glass p-6 rounded-2xl border border-slate-700/60 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <KeyRound size={18} className="text-cyan-400" />
                      <span>1. Kết nối API & Bảo vệ tăng giá</span>
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                        isRoboticvn
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                          : isQuangTruc
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : isCanBoSo
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : isLeHai
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                      }`}
                    >
                      {supplier.providerType}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="w-4 h-4 accent-cyan-500 rounded"
                      />
                      <span className="text-sm font-semibold text-white">Kích hoạt nguồn API</span>
                    </label>
                    {suppliers.length > 1 && (
                      <button
                        type="button"
                        onClick={handleDeleteCurrentSupplier}
                        disabled={isDeleting || (supplier.linkedProductCount ?? 0) > 0}
                        title={
                          (supplier.linkedProductCount ?? 0) > 0
                            ? `Đang có ${supplier.linkedProductCount} sản phẩm liên kết, không thể xóa`
                            : 'Xóa nguồn hàng này'
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={13} />
                        <span>Xóa nguồn</span>
                      </button>
                    )}
                  </div>
                </div>

                {isRoboticvn && (
                  <div className="bg-cyan-950/30 border border-cyan-500/30 rounded-xl px-4 py-3 text-xs text-cyan-200 flex items-start gap-2.5">
                    <Info size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-cyan-100">
                        Lưu ý tích hợp Roboticvn Customer API v2.3.0 (giới hạn 120 req/phút):
                      </p>
                      <p className="text-slate-300 leading-relaxed">
                        Hệ thống đã tích hợp bộ giới hạn lưu lượng ưu tiên tự động: luôn dành sẵn hạn mức cho đơn mua thật của khách (<code className="text-cyan-300 font-mono">/quote → /orders → /delivery</code>), giới hạn tác vụ nền &amp; tải danh mục tối đa 70 req/phút kèm cache 3 phút. Các gói nâng cấp thủ công (<code className="text-amber-300 font-mono">manual_upgrade</code>) được khóa sẵn.
                      </p>
                    </div>
                  </div>
                )}

                {isQuangTruc && (
                  <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl px-4 py-3 text-xs text-emerald-200 flex items-start gap-2.5">
                    <Info size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-emerald-100">
                        Lưu ý tích hợp QuangTruc Seller API v1.2.0 (3 req/giây):
                      </p>
                      <p className="text-slate-300 leading-relaxed">
                        Xác thực qua <code className="text-emerald-300 font-mono">X-API-Key: GPT_...</code>. Khi khách mua trên Bot, Bot tự động yêu cầu khách nhập Email (1–20 email/đơn), gửi đơn kèm <code className="text-emerald-300 font-mono">idempotency_key</code> chống mua trùng, tự poll đến khi mời xong hoặc tự hoàn tiền ví cho email lỗi. Hỗ trợ nút <b>Gia hạn 1/3/6 tháng</b> và lệnh <code className="text-emerald-300 font-mono">/renew</code>.
                      </p>
                    </div>
                  </div>
                )}

                {isCanBoSo && (
                  <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
                    <Info size={16} className="text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-amber-100">
                        Lưu ý tích hợp CanBoSo Buyer API v2.2.0 (60 req/phút, 30 req/phút mỗi endpoint):
                      </p>
                      <p className="text-slate-300 leading-relaxed">
                        Xác thực qua <code className="text-amber-300 font-mono">x-buyer-key: tgb_...</code>. Khi khách mua tài khoản (<code className="text-amber-300 font-mono">account</code>), hệ thống gửi <code className="text-amber-300 font-mono">Idempotency-Key</code> chống mua trùng và giao ngay. Các gói slot/nâng cấp thủ công (<code className="text-amber-300 font-mono">slot / upgrade_account</code>) được đánh dấu riêng. Tự động tôn trọng <code className="text-amber-300 font-mono">Retry-After</code> tránh phạt 429.
                      </p>
                    </div>
                  </div>
                )}

                {isLeHai && (
                  <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5">
                    <Info size={16} className="text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-rose-100">
                        Lưu ý tích hợp LeHai Premium Buyer API v1.5.0:
                      </p>
                      <p className="text-slate-300 leading-relaxed">
                        Xác thực qua header <code className="text-rose-300 font-mono">X-API-Key</code>. Tài khoản Telegram gắn API Key cần tham gia kênh{' '}
                        <code className="text-rose-300 font-mono">@lehaipreshopnoti</code> để API mua hoạt động. Bot tự thu email khách đối với sản phẩm{' '}
                        <code className="text-rose-300 font-mono">chatgpt_business</code> (mời danh sách email + poll tự động) và sản phẩm có{' '}
                        <code className="text-rose-300 font-mono">requiresCustomerEmail=true</code>.
                      </p>
                    </div>
                  </div>
                )}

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
                      placeholder={
                        isRoboticvn
                          ? 'https://api.roboticvn.com'
                          : isQuangTruc
                          ? 'https://api.quangtruc.me'
                          : isCanBoSo
                          ? 'https://canboso.com'
                          : isLeHai
                          ? 'https://api.lehaipremium.me'
                          : 'https://tunvnmmo.duckdns.org'
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                      {isRoboticvn
                        ? 'x-api-key (Roboticvn)'
                        : isQuangTruc
                        ? 'X-API-Key (GPT_...)'
                        : isCanBoSo
                        ? 'x-buyer-key (tgb_...)'
                        : isLeHai
                        ? 'X-API-Key (LeHaiPremium)'
                        : 'X-API-Key'}{' '}
                      {supplier.apiKeyConfigured && `(Đã lưu: ${supplier.maskedApiKey})`}
                    </label>
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={
                        supplier.apiKeyConfigured
                          ? 'Để trống nếu giữ nguyên API Key cũ'
                          : isRoboticvn
                          ? 'Dán API Key từ tài khoản Roboticvn...'
                          : isQuangTruc
                          ? 'Dán khóa GPT_... lấy từ bot QuangTruc...'
                          : isCanBoSo
                          ? 'Dán buyer key tgb_... lấy từ bot CanBoSo...'
                          : isLeHai
                          ? 'Dán Buyer X-API-Key lấy từ LeHaiPremium...'
                          : 'Nhập API Key từ bot nguồn...'
                      }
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
                      min={isRoboticvn ? 60 : isCanBoSo ? 30 : 15}
                      max={3600}
                      value={syncIntervalSeconds}
                      onChange={(e) => setSyncIntervalSeconds(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                    />
                    {isRoboticvn && (
                      <p className="text-[10px] text-cyan-300/80 mt-1">
                        Roboticvn giới hạn 120 req/phút — tối thiểu 60s, khuyên dùng 120–180s.
                      </p>
                    )}
                    {isCanBoSo && (
                      <p className="text-[10px] text-amber-300/80 mt-1">
                        CanBoSo giới hạn 30 req/phút cho products/balance — tối thiểu 30s, khuyên dùng 60s.
                      </p>
                    )}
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
                        <div className="pt-1">
                          <span className="block w-full text-center py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-sm">
                            🛒 Mua ngay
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
                    Tự động áp dụng cho mọi sản phẩm nhập từ nguồn <b className="text-slate-200">{supplier.name}</b> chọn chế độ &ldquo;Kế thừa từ nguồn&rdquo;. Có thể chỉnh riêng từng sản phẩm ở trang Sản phẩm.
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

              {/* Cấu hình Buff Token Muse AI (chỉ hiển thị cho TunVnMMO) */}
              {isTunVnMmo && (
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
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{isSaving ? 'Đang lưu...' : `Lưu cấu hình ${supplier.name}`}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: REMOTE CATALOG IMPORT */}
          {activeTab === 'catalog' && (
            <div className="space-y-4">
              {!supplier.apiKeyConfigured ? (
                <div className="glass p-8 rounded-2xl border border-amber-500/30 text-center space-y-2">
                  <p className="text-amber-300 font-semibold">Bạn chưa nhập API Key cho nguồn &ldquo;{supplier.name}&rdquo;.</p>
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
                          placeholder="Tìm theo tên hoặc ID/Variant nguồn..."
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
                      {(isRoboticvn || isCanBoSo) && catalogStats.manualUpgrade > 0 && (
                        <label className="inline-flex items-center gap-1.5 text-xs text-amber-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hideManualUpgrade}
                            onChange={(e) => setHideManualUpgrade(e.target.checked)}
                            className="accent-amber-500"
                          />
                          Ẩn nâng cấp thủ công ({catalogStats.manualUpgrade})
                        </label>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleForceRefreshCatalog}
                        disabled={isLoadingRemote}
                        title="Tải mới trực tiếp từ API nguồn (bỏ qua bộ nhớ đệm 3 phút)"
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <RefreshCw size={13} className={isLoadingRemote ? 'animate-spin' : ''} />
                        <span>Tải mới</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleImportSelected(selectedKeys)}
                        disabled={isImporting || selectedKeys.length === 0}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                      >
                        <Download size={14} />
                        <span>Nhập {selectedKeys.length} sản phẩm đã chọn</span>
                      </button>
                    </div>
                  </div>

                  {!isLoadingRemote && catalogStats.total > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 px-1">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                        Tổng: <b className="text-white font-mono">{catalogStats.total}</b>
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                        Còn hàng: <b className="text-emerald-400 font-mono">{catalogStats.inStock}</b>
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                        Đã nhập Shop: <b className="text-blue-300 font-mono">{catalogStats.linked}</b>
                      </span>
                      {isRoboticvn && (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
                          Giao tự động: <b className="text-cyan-300 font-mono">{catalogStats.autoCount}</b>
                          {catalogStats.manualUpgrade > 0 && (
                            <> • Nâng cấp thủ công: <b className="text-amber-300 font-mono">{catalogStats.manualUpgrade}</b></>
                          )}
                        </span>
                      )}
                      <span className="ml-auto text-slate-500">
                        Đang hiển thị {filteredRemoteProducts.length} mục
                      </span>
                    </div>
                  )}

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
                              <th className="p-3.5 w-10">
                                <input
                                  type="checkbox"
                                  checked={allImportableSelected}
                                  disabled={importableFilteredKeys.length === 0}
                                  onChange={toggleSelectAllImportable}
                                  title="Chọn tất cả sản phẩm hợp lệ đang hiển thị"
                                  className="w-4 h-4 accent-emerald-500 disabled:opacity-30"
                                />
                              </th>
                              <th className="p-3.5">{isRoboticvn ? 'Mã Variant / SP' : 'ID Nguồn'}</th>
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
                                  Đang tải danh sách sản phẩm từ {supplier.name}...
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
                                const key = getRemoteKey(rp);
                                const isLinked = Boolean(rp.linkedProductId);
                                const isManualUpgrade = Boolean(rp.manualUpgrade);
                                const isChecked = selectedKeys.includes(key);
                                const costVnd = rp.priceVnd ?? 0;
                                const sellPreview = rp.linkedSellPriceVnd ?? rp.suggestedSellPriceVnd ?? 0;
                                const profit = sellPreview - costVnd;
                                return (
                                  <tr
                                    key={key}
                                    className={`transition-colors ${
                                      isManualUpgrade ? 'bg-amber-950/10 opacity-75' : 'hover:bg-slate-800/30'
                                    }`}
                                  >
                                    <td className="p-3.5">
                                      <input
                                        type="checkbox"
                                        disabled={isLinked || isManualUpgrade}
                                        checked={isChecked}
                                        onChange={() => toggleSelect(key)}
                                        className="w-4 h-4 accent-emerald-500 disabled:opacity-30"
                                      />
                                    </td>
                                    <td className="p-3.5 font-mono text-xs text-cyan-400">
                                      {rp.externalVariantKey ? (
                                        <div className="max-w-[140px]">
                                          <div className="truncate font-semibold" title={rp.externalVariantKey}>
                                            {rp.externalVariantKey}
                                          </div>
                                          {rp.externalProductKey && (
                                            <div className="text-[10px] text-slate-500 truncate" title={rp.externalProductKey}>
                                              SP: {rp.externalProductKey}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <span>#{rp.externalProductId ?? key}</span>
                                      )}
                                    </td>
                                    <td className="p-3.5">
                                      <div className="flex items-start gap-2.5">
                                        {rp.thumbnail && (
                                          <img
                                            src={rp.thumbnail}
                                            alt={rp.name}
                                            className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0 mt-0.5"
                                          />
                                        )}
                                        <div className="min-w-0">
                                          <div className="font-semibold text-white flex flex-wrap items-center gap-1.5">
                                            <span>{rp.name}</span>
                                            {isManualUpgrade && (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                                <AlertTriangle size={11} />
                                                Nâng cấp thủ công
                                              </span>
                                            )}
                                            {(rp.requiresCustomerEmails || rp.purchaseType === 'chatgpt_business') && (
                                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                                                Mời Email ChatGPT
                                              </span>
                                            )}
                                            {!rp.requiresCustomerEmails &&
                                              rp.purchaseType !== 'chatgpt_business' &&
                                              rp.requiresCustomerEmail && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                                  Yêu cầu 1 Email
                                                </span>
                                              )}
                                          </div>
                                          {rp.description && (
                                            <div className="text-xs text-slate-400 line-clamp-1 max-w-md mt-0.5">
                                              {rp.description}
                                            </div>
                                          )}
                                          {rp.resellerNotes && (
                                            <div className="text-[11px] text-amber-300/80 line-clamp-1 max-w-md mt-0.5">
                                              Ghi chú đại lý: {rp.resellerNotes}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="p-3.5 font-mono text-slate-200">
                                      {costVnd > 0 ? `${costVnd.toLocaleString()}đ` : '—'}
                                    </td>
                                    <td className="p-3.5">
                                      <div className="font-mono font-bold text-emerald-400">
                                        {sellPreview > 0 ? `${sellPreview.toLocaleString()}đ` : '—'}
                                      </div>
                                      {costVnd > 0 && sellPreview > 0 && (
                                        <div className="text-[11px] text-slate-400 font-mono">
                                          Lãi: +{profit.toLocaleString()}đ
                                        </div>
                                      )}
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
                                        <div className="inline-flex items-center gap-1.5 justify-end flex-wrap">
                                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                                            <CheckCircle2 size={12} />
                                            {(rp.linkedProductCount ?? 1) > 1
                                              ? `Đã nhập (${rp.linkedProductCount} gói)`
                                              : `Đã nhập (#${rp.linkedProductId})`}
                                          </span>
                                          {!isManualUpgrade && (
                                            <button
                                              type="button"
                                              disabled={isImporting}
                                              onClick={() => handleImportSelected([key], true)}
                                              title="Tạo thêm 1 gói bán mới trên Shop dùng chung mã sản phẩm nguồn này (VD: gói NW / FW khác giá & bảo hành)"
                                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-600 hover:text-white transition-colors"
                                            >
                                              + Thêm gói
                                            </button>
                                          )}
                                        </div>
                                      ) : isManualUpgrade ? (
                                        <span
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30 cursor-help"
                                          title="Biến thể yêu cầu khách nhập tài khoản để nâng cấp thủ công, chưa hỗ trợ giao tự động."
                                        >
                                          Chưa hỗ trợ auto
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={isImporting}
                                          onClick={() => handleImportSelected([key])}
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

          {/* TAB 3: QUANGTRUC CUSTOMERS / SEATS & EXPIRY */}
          {activeTab === 'customers' && isQuangTruc && (
            <div className="space-y-4">
              {!supplier.apiKeyConfigured ? (
                <div className="glass p-8 rounded-2xl border border-amber-500/30 text-center space-y-2">
                  <p className="text-amber-300 font-semibold">Bạn chưa nhập API Key cho nguồn &ldquo;{supplier.name}&rdquo;.</p>
                </div>
              ) : (
                <>
                  <div className="glass p-4 rounded-xl border border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        value={qtCustomerStatus}
                        onChange={(e) => setQtCustomerStatus(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      >
                        <option value="">Tất cả trạng thái</option>
                        <option value="active">🟢 Đang hoạt động (active)</option>
                        <option value="expiring">🟡 Sắp hết hạn &lt; 24h (expiring)</option>
                        <option value="expired">🔴 Đã hết hạn (expired)</option>
                      </select>
                      {qtCustomersData?.counts && (
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                            Active: {qtCustomersData.counts.active ?? 0}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono">
                            Expiring: {qtCustomersData.counts.expiring ?? 0}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 font-mono">
                            Expired: {qtCustomersData.counts.expired ?? 0}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => refetchQtCustomers()}
                      disabled={isLoadingQtCustomers}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw size={13} className={isLoadingQtCustomers ? 'animate-spin' : ''} />
                      <span>Tải lại</span>
                    </button>
                  </div>

                  {qtCustomersError ? (
                    <div className="glass p-6 rounded-xl border border-rose-500/40 text-rose-300 text-sm">
                      Không tải được danh sách tài khoản QuangTruc:{' '}
                      {(qtCustomersError as any)?.data?.message || 'Lỗi kết nối'}
                    </div>
                  ) : (
                    <div className="glass rounded-xl border border-slate-700/60 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-700/60 bg-slate-800/40 text-xs uppercase text-slate-400">
                              <th className="p-3.5">Email</th>
                              <th className="p-3.5">Mã đơn nguồn</th>
                              <th className="p-3.5">Trạng thái</th>
                              <th className="p-3.5">Hạn sử dụng (UTC+7)</th>
                              <th className="p-3.5 text-right">Gia hạn (/renew)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 text-sm">
                            {isLoadingQtCustomers ? (
                              <tr>
                                <td colSpan={5} className="p-8 text-center text-slate-400">
                                  Đang tải danh sách tài khoản từ QuangTruc...
                                </td>
                              </tr>
                            ) : (qtCustomersData?.customers || []).length === 0 ? (
                              <tr>
                                <td colSpan={5} className="p-8 text-center text-slate-500">
                                  Chưa có tài khoản nào trên nguồn QuangTruc.
                                </td>
                              </tr>
                            ) : (
                              (qtCustomersData?.customers || []).map((c) => (
                                <tr key={`${c.customer_id ?? ''}-${c.order_id}-${c.email}`} className="hover:bg-slate-800/30">
                                  <td className="p-3.5 font-mono text-xs text-white font-semibold">{c.email}</td>
                                  <td className="p-3.5 font-mono text-xs text-cyan-400">#{c.order_id}</td>
                                  <td className="p-3.5">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                        c.status === 'active'
                                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                          : c.status === 'expiring'
                                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                      }`}
                                    >
                                      {c.status}
                                    </span>
                                  </td>
                                  <td className="p-3.5 font-mono text-xs text-slate-300">{c.expires_at || '—'}</td>
                                  <td className="p-3.5 text-right">
                                    {c.renewable ? (
                                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                        Có thể gia hạn
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-700/50 text-slate-400 border border-slate-700">
                                        Không gia hạn
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))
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
        </>
      )}

      {/* Modal Thêm nguồn hàng mới */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="glass w-full max-w-2xl p-6 rounded-2xl border border-slate-700 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Plus className="text-emerald-400" size={20} />
                <span>Thêm nguồn hàng API mới</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                  Chọn loại nền tảng nguồn hàng
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(['LEHAIPREMIUM', 'CANBOSO', 'QUANGTRUC', 'ROBOTICVN', 'TUNVNMMO'] as const).map((type) => {
                    const preset = PROVIDER_PRESETS[type];
                    const active = newProviderType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleSelectPreset(type)}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          active
                            ? 'bg-cyan-950/50 border-cyan-500 ring-1 ring-cyan-500/40'
                            : 'bg-slate-900/70 border-slate-700/70 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-white">{preset.badge}</span>
                          {active && <CheckCircle2 size={15} className="text-cyan-400" />}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{preset.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Tên hiển thị (*)</label>
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Base URL (*)</label>
                <input
                  required
                  type="url"
                  value={newBaseUrl}
                  onChange={(e) => setNewBaseUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  API Key (tùy chọn — có thể dán sau)
                </label>
                <input
                  type="password"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  placeholder={
                    newProviderType === 'LEHAIPREMIUM'
                      ? 'Dán Buyer X-API-Key từ LeHaiPremium...'
                      : newProviderType === 'CANBOSO'
                      ? 'Dán buyer key tgb_... từ bot CanBoSo...'
                      : newProviderType === 'ROBOTICVN'
                      ? 'Dán x-api-key từ trang tài khoản Roboticvn...'
                      : newProviderType === 'QUANGTRUC'
                      ? 'Dán X-API-Key (GPT_...) từ bot QuangTruc...'
                      : 'Dán X-API-Key từ TunVnMMO...'
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white font-mono"
                />
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newApiKey.trim() ? newIsActive : false}
                  disabled={!newApiKey.trim()}
                  onChange={(e) => setNewIsActive(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500 rounded disabled:opacity-40"
                />
                <span className="text-xs text-slate-300">
                  Kích hoạt nguồn hàng ngay sau khi tạo {!newApiKey.trim() && '(cần nhập API Key trước)'}
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Plus size={14} />
                  <span>{isCreating ? 'Đang tạo...' : 'Tạo nguồn hàng'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
