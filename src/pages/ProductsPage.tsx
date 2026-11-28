import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetProductsQuery, useDeleteProductMutation, useCreateProductMutation, useUpdateProductMutation } from '../api/productApi';
import { useGetCategoriesQuery, useCreateCategoryMutation } from '../api/categoryApi';
import { useGetSuppliersQuery } from '../api/supplierApi';
import { ProductUpsertPayload, SupplierConfig } from '../types';
import { Plus, Edit2, Trash2, Package, X, Search, Eye, Tag, Settings, Box, Image as ImageIcon, FolderTree, RefreshCw, Copy, Check, PlusCircle, MinusCircle, Sparkles, Bot, RotateCcw, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { Pagination } from '../components/ui/Pagination';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { useDebounce } from '../hooks/useDebounce';
import { generateShortSlug } from '../utils/slugUtils';

export const ProductsPage = () => {
  const [page, setPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const handleCopyCode = (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(slug);
    setCopiedSlug(slug);
    toast.success(`Đã sao chép mã (Slug): ${slug}`);
    setTimeout(() => {
      setCopiedSlug((prev) => (prev === slug ? null : prev));
    }, 1500);
  };

  const [filterCategoryId, setFilterCategoryId] = useState<string>('');
  const [filterStock, setFilterStock] = useState<string>('');
  const [filterDeliveryMode, setFilterDeliveryMode] = useState<string>('');
  const [filterSupplierId, setFilterSupplierId] = useState<string>('');
  const [filterActive, setFilterActive] = useState<string>('');

  const { data: pageResponse, isLoading } = useGetProductsQuery({
    page,
    size: 10,
    keyword: debouncedSearchTerm,
    categoryId: filterCategoryId ? Number(filterCategoryId) : undefined
  });

  const rawProducts = pageResponse?.content || [];
  const products = rawProducts.filter(p => {
    if (filterStock === 'OUT_OF_STOCK' && p.stockCount > 0) return false;
    if (filterStock === 'IN_STOCK' && p.stockCount === 0) return false;
    if (filterDeliveryMode && p.deliveryMode !== filterDeliveryMode) return false;
    if (filterSupplierId && String(p.supplierId ?? '') !== filterSupplierId) return false;
    if (filterActive === 'ACTIVE' && !p.isActive) return false;
    if (filterActive === 'INACTIVE' && p.isActive) return false;
    return true;
  });

  const hasActiveFilters = Boolean(
    searchTerm || filterCategoryId || filterStock || filterDeliveryMode || filterSupplierId || filterActive
  );

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterCategoryId('');
    setFilterStock('');
    setFilterDeliveryMode('');
    setFilterSupplierId('');
    setFilterActive('');
    setPage(0);
  };
  const { data: categoriesPage } = useGetCategoriesQuery({ size: 100 });
  const categories = categoriesPage?.content || [];
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const supplierById = suppliers.reduce<Record<number, SupplierConfig>>((acc, s) => {
    acc[s.id] = s;
    return acc;
  }, {});
  const [deleteProduct] = useDeleteProductMutation();
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const [createCategoryMutation, { isLoading: isCreatingCategory }] = useCreateCategoryMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewProductInfo, setViewProductInfo] = useState<any | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  const [isQuickCategoryModalOpen, setIsQuickCategoryModalOpen] = useState(false);
  const [quickCategoryName, setQuickCategoryName] = useState('');
  const [quickCategorySlug, setQuickCategorySlug] = useState('');
  const [isQuickSlugManuallyEdited, setIsQuickSlugManuallyEdited] = useState(false);
  const [showIconGuide, setShowIconGuide] = useState(false);

  // Giá trị gốc lúc mở modal. Dùng để chỉ gửi stockCount lên server khi admin thực sự
  // đổi nó — nếu gửi kèm mọi lúc, một đơn hàng phát sinh trong lúc modal đang mở sẽ khiến
  // server từ chối lưu dù admin chỉ sửa giá hoặc mô tả.
  const [initialStockCount, setInitialStockCount] = useState<string>('0');
  const [initialDeliveryMode, setInitialDeliveryMode] = useState<string>('AUTO');

  const [attributeList, setAttributeList] = useState<{ key: string, value: string }[]>([]);
  const [formatFieldsList, setFormatFieldsList] = useState<string[]>(['Tài khoản', 'Mật khẩu']);
  const [formData, setFormData] = useState<{
    name: string;
    slug: string;
    price: string;
    costPrice: string;
    categoryId: string;
    description: string;
    imageUrl: string;
    iconCustomEmojiId: string;
    deliveryMode: 'AUTO' | 'MANUAL' | 'EXTERNAL_API';
    stockCount: string;
    accountFormat: string;
    displayType: 'MULTI_LINE' | 'RAW';
    isActive: boolean;
    supplierId: string;
    externalProductId: string;
    externalProductKey: string;
    externalVariantKey: string;
    pricingMode: 'INHERIT_SUPPLIER' | 'FIXED' | 'MARKUP_FIXED' | 'MARKUP_PERCENT';
    markupValue: string;
    minProfit: string;
    supplierCostPrice: number | null;
    durationDays: string;
  }>({
    name: '',
    slug: '',
    price: '',
    costPrice: '',
    categoryId: '',
    description: '',
    imageUrl: '',
    iconCustomEmojiId: '',
    deliveryMode: 'AUTO',
    stockCount: '0',
    accountFormat: 'Tài khoản|Mật khẩu',
    displayType: 'MULTI_LINE',
    isActive: true,
    supplierId: '',
    externalProductId: '',
    externalProductKey: '',
    externalVariantKey: '',
    pricingMode: 'INHERIT_SUPPLIER',
    markupValue: '',
    minProfit: '',
    supplierCostPrice: null,
    durationDays: '',
  });

  const handleOpenModal = (product?: any) => {
    if (product) {
      setEditingId(product.id);
      setIsSlugManuallyEdited(true);
      setFormData({
        name: product.name,
        slug: product.slug,
        price: String(product.price ?? 0),
        costPrice: product.costPrice != null ? String(product.costPrice) : '',
        categoryId: product.categoryId?.toString() ?? '',
        description: product.description || '',
        imageUrl: product.imageUrl || '',
        iconCustomEmojiId: product.iconCustomEmojiId || '',
        deliveryMode: product.deliveryMode,
        stockCount: String(product.stockCount ?? 0),
        accountFormat: product.accountFormat || 'Tài khoản|Mật khẩu',
        displayType: product.displayType || 'MULTI_LINE',
        isActive: product.isActive,
        supplierId: product.supplierId ? String(product.supplierId) : '',
        externalProductId: product.externalProductId ? String(product.externalProductId) : '',
        externalProductKey: product.externalProductKey || '',
        externalVariantKey: product.externalVariantKey || '',
        pricingMode: product.pricingMode || 'INHERIT_SUPPLIER',
        markupValue: product.markupValue != null ? String(product.markupValue) : '',
        minProfit: product.minProfit != null ? String(product.minProfit) : '',
        supplierCostPrice: product.supplierCostPrice ?? null,
        durationDays: product.durationDays != null ? String(product.durationDays) : '',
      });

      setInitialStockCount(String(product.stockCount ?? 0));
      setInitialDeliveryMode(product.deliveryMode);

      const formatString = product.accountFormat || 'Tài khoản|Mật khẩu';
      setFormatFieldsList(formatString.split('|').filter((f: string) => f.trim() !== ''));

      const attrs = product.attributes
        ? Object.entries(product.attributes).map(([k, v]) => ({ key: k, value: String(v) }))
        : [];
      setAttributeList(attrs);
    } else {
      setEditingId(null);
      setIsSlugManuallyEdited(false);
      setFormData({
        name: '',
        slug: '',
        price: '',
        costPrice: '',
        categoryId: '',
        description: '',
        imageUrl: '',
        iconCustomEmojiId: '',
        deliveryMode: 'AUTO',
        stockCount: '0',
        accountFormat: 'Tài khoản|Mật khẩu',
        displayType: 'MULTI_LINE',
        isActive: true,
        supplierId: suppliers[0] ? String(suppliers[0].id) : '',
        externalProductId: '',
        externalProductKey: '',
        externalVariantKey: '',
        pricingMode: 'INHERIT_SUPPLIER',
        markupValue: '',
        minProfit: '',
        supplierCostPrice: null,
        durationDays: '',
      });
      setInitialStockCount('0');
      setInitialDeliveryMode('AUTO');
      setFormatFieldsList(['Tài khoản', 'Mật khẩu']);
      setAttributeList([]);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(formData.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error('Giá sản phẩm phải lớn hơn 0!');
      return;
    }
    if (formData.deliveryMode !== 'EXTERNAL_API' && formData.costPrice.trim() !== '') {
      const numericCost = Number(formData.costPrice);
      if (!Number.isFinite(numericCost) || numericCost < 0) {
        toast.error('Giá vốn phải lớn hơn hoặc bằng 0!');
        return;
      }
    }
    const numericStock = Number(formData.stockCount);
    if (formData.deliveryMode === 'MANUAL' &&
      (!Number.isInteger(numericStock) || numericStock < 0)) {
      toast.error('Tồn kho thủ công phải là số nguyên từ 0 trở lên!');
      return;
    }

    let parsedDurationDays: number | null = null;
    if (formData.durationDays.trim() !== '') {
      const d = Number(formData.durationDays.trim());
      if (!Number.isInteger(d) || d <= 0 || d > 3650) {
        toast.error('Thời hạn gói (ngày) phải là số nguyên từ 1 đến 3650 ngày!');
        return;
      }
      parsedDurationDays = d;
    }

    if (formData.imageUrl.trim()) {
      const trimmedUrl = formData.imageUrl.trim();
      if (trimmedUrl.startsWith('data:image') || trimmedUrl.length > 2000) {
        toast.error('❌ Lỗi: Bạn đang dán mã Base64! Vui lòng dùng link ảnh thật.');
        return;
      }
      if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
        toast.error('❌ Lỗi: Link hình ảnh phải bắt đầu bằng http:// hoặc https://');
        return;
      }
    }

    try {
      const attributesRecord = attributeList.reduce((acc, curr) => {
        if (curr.key.trim() && curr.value.trim()) {
          acc[curr.key.trim()] = curr.value.trim();
        }
        return acc;
      }, {} as Record<string, string>);
      // Chỉ đính kèm stockCount khi thực sự cần: tạo mới, đổi chế độ giao hàng (backend đọc
      // trường này khi chuyển AUTO -> MANUAL và rơi về 0 nếu thiếu), hoặc admin sửa đúng ô tồn kho.
      // Nhờ vậy việc sửa giá/mô tả không bị server chặn khi sản phẩm đang có đơn chưa hoàn tất.
      const isStockChanged = formData.stockCount !== initialStockCount;
      const isModeChanged = formData.deliveryMode !== initialDeliveryMode;
      const shouldSendStock = !editingId || isModeChanged || isStockChanged;

      const payload: ProductUpsertPayload = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        isActive: formData.isActive,
        deliveryMode: formData.deliveryMode,
        displayType: formData.displayType,
        price: formData.price.trim(),
        costPrice: formData.deliveryMode !== 'EXTERNAL_API'
          ? (formData.costPrice.trim() !== '' ? formData.costPrice.trim() : null)
          : null,
        imageUrl: formData.imageUrl.trim() || undefined,
        iconCustomEmojiId: formData.iconCustomEmojiId.trim() || undefined,
        categoryId: formData.categoryId ? Number(formData.categoryId) : null,
        stockCount: (formData.deliveryMode === 'MANUAL' && shouldSendStock) ? numericStock : undefined,
        attributes: attributesRecord,
        accountFormat: formatFieldsList.filter(f => f.trim() !== '').join('|') || 'Tài khoản',
        durationDays: parsedDurationDays,
        ...(formData.deliveryMode === 'EXTERNAL_API'
          ? {
              supplierId: formData.supplierId ? Number(formData.supplierId) : null,
              externalProductId: formData.externalProductId ? Number(formData.externalProductId) : null,
              externalProductKey: formData.externalProductKey.trim() || null,
              externalVariantKey: formData.externalVariantKey.trim() || null,
              pricingMode: formData.pricingMode,
              markupValue: formData.markupValue !== '' ? Number(formData.markupValue) : null,
              minProfit: formData.minProfit !== '' ? Number(formData.minProfit) : null,
            }
          : {}),
      };
      if (editingId) {
        await updateProduct({ id: editingId, data: payload }).unwrap();
        toast.success('Đã cập nhật sản phẩm!');
      } else {
        await createProduct(payload).unwrap();
        toast.success('Đã thêm sản phẩm mới!');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Lỗi khi lưu sản phẩm');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này? Tất cả dữ liệu tài khoản liên quan sẽ bị xóa!')) {
      try {
        await deleteProduct(id).unwrap();
        toast.success('Đã xóa sản phẩm');
      } catch (err) {
        toast.error('Lỗi khi xóa sản phẩm');
      }
    }
  };

  const handleAddAttribute = () => {
    setAttributeList([...attributeList, { key: '', value: '' }]);
  };

  const handleRemoveAttribute = (index: number) => {
    setAttributeList(attributeList.filter((_, idx) => idx !== index));
  };

  const handleAttributeChange = (index: number, field: 'key' | 'value', value: string) => {
    const updated = [...attributeList];
    updated[index][field] = value;
    setAttributeList(updated);
  };

  const handleAddFormatField = () => {
    setFormatFieldsList([...formatFieldsList, '']);
  };

  const handleRemoveFormatField = (index: number) => {
    if (formatFieldsList.length <= 1) return;
    setFormatFieldsList(formatFieldsList.filter((_, idx) => idx !== index));
  };

  const handleFormatFieldChange = (index: number, value: string) => {
    const updated = [...formatFieldsList];
    updated[index] = value;
    setFormatFieldsList(updated);
  };

  const handleQuickCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCategoryName.trim()) {
      toast.error('Vui lòng nhập tên danh mục!');
      return;
    }
    try {
      const slugToUse = quickCategorySlug.trim() || generateShortSlug(quickCategoryName);
      const created = await createCategoryMutation({
        name: quickCategoryName.trim(),
        slug: slugToUse,
        isActive: true,
        sortOrder: 0,
      }).unwrap();

      setFormData(prev => ({ ...prev, categoryId: String(created.id) }));
      toast.success(`Đã tạo danh mục "${created.name}" và chọn cho sản phẩm!`);
      setIsQuickCategoryModalOpen(false);
      setQuickCategoryName('');
      setQuickCategorySlug('');
      setIsQuickSlugManuallyEdited(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Lỗi khi tạo nhanh danh mục');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Quản lý Sản phẩm</h1>
          <p className="text-gray-400 mt-1">Danh sách sản phẩm dịch vụ đang cung cấp</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="btn btn-primary flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg"
        >
          <Plus size={18} />
          <span>Thêm sản phẩm</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Tìm theo tên, mã slug..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            className="w-full bg-slate-800/80 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Lọc danh mục */}
          <div className="relative min-w-[150px] flex-1 sm:flex-initial">
            <select
              value={filterCategoryId}
              onChange={(e) => {
                setFilterCategoryId(e.target.value);
                setPage(0);
              }}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="">📁 Tất cả danh mục</option>
              {categories.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Lọc tình trạng kho */}
          <div className="relative min-w-[140px] flex-1 sm:flex-initial">
            <select
              value={filterStock}
              onChange={(e) => {
                setFilterStock(e.target.value);
                setPage(0);
              }}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="">📦 Tất cả kho</option>
              <option value="OUT_OF_STOCK">🔴 Hết hàng (0 acc)</option>
              <option value="IN_STOCK">🟢 Còn hàng (&gt; 0 acc)</option>
            </select>
          </div>

          {/* Lọc chế độ giao hàng */}
          <div className="relative min-w-[140px] flex-1 sm:flex-initial">
            <select
              value={filterDeliveryMode}
              onChange={(e) => {
                const nextMode = e.target.value;
                setFilterDeliveryMode(nextMode);
                if (nextMode !== 'EXTERNAL_API') setFilterSupplierId('');
                setPage(0);
              }}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="">⚡ Tất cả chế độ</option>
              <option value="AUTO">⚡ Tự động (Kho)</option>
              <option value="MANUAL">👤 Thủ công (Admin)</option>
              <option value="EXTERNAL_API">🌐 Nguồn API (Dropship)</option>
            </select>
          </div>

          {suppliers.length > 1 && filterDeliveryMode === 'EXTERNAL_API' && (
            <div className="relative min-w-[140px] flex-1 sm:flex-initial">
              <select
                value={filterSupplierId}
                onChange={(e) => {
                  setFilterSupplierId(e.target.value);
                  setPage(0);
                }}
                className="w-full bg-slate-800/80 border border-cyan-500/40 rounded-lg px-3 py-2 text-xs text-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer"
              >
                <option value="">🌐 Tất cả nguồn API</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Lọc trạng thái bán */}
          <div className="relative min-w-[130px] flex-1 sm:flex-initial">
            <select
              value={filterActive}
              onChange={(e) => {
                setFilterActive(e.target.value);
                setPage(0);
              }}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="">🔘 Trạng thái</option>
              <option value="ACTIVE">Đang mở bán</option>
              <option value="INACTIVE">Tạm ngừng bán</option>
            </select>
          </div>

          {/* Nút đặt lại bộ lọc */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors shrink-0 cursor-pointer"
              title="Xóa toàn bộ bộ lọc về mặc định"
            >
              <RotateCcw size={13} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      <div className="glass rounded-xl border border-slate-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700/50 bg-slate-800/30 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="p-4">Mã (Slug)</th>
                <th className="p-4">Ảnh</th>
                <th className="p-4">Sản phẩm</th>
                <th className="p-4">Giá (VND)</th>
                <th className="p-4">Tồn kho</th>
                <th className="p-4">Giao hàng</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center">
                      <Package size={48} className="mb-2 opacity-20" />
                      <p>Chưa có sản phẩm nào</p>
                    </div>
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(e, product.slug)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-all duration-200 group cursor-pointer ${copiedSlug === product.slug
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-1 ring-emerald-500/50'
                          : 'bg-slate-800/80 text-purple-400 border-slate-700 hover:bg-slate-700/80 hover:border-purple-500/50 hover:text-purple-300'
                          }`}
                        title="Bấm chuột trái để sao chép mã Slug"
                      >
                        {copiedSlug === product.slug ? (
                          <Check size={13} className="text-emerald-400 animate-in zoom-in-50" />
                        ) : (
                          <Copy size={13} className="text-slate-400 group-hover:text-purple-400 transition-colors" />
                        )}
                        <span>{product.slug}</span>
                      </button>
                    </td>
                    <td className="p-4">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="w-10 h-10 object-cover rounded-lg border border-slate-700" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700/50 flex items-center justify-center text-slate-600">
                          <ImageIcon size={18} />
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-white">{product.name}</div>
                      <div className="text-xs text-slate-500 font-mono">ID: #{product.id}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-green-400 font-bold font-mono">{product.price.toLocaleString()}đ</div>
                      {(() => {
                        const effectiveCost = product.deliveryMode === 'EXTERNAL_API'
                          ? product.supplierCostPrice
                          : product.costPrice;
                        if (effectiveCost == null) return null;
                        const estProfit = product.price - effectiveCost;
                        return (
                          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 flex-wrap">
                            <span>Vốn: {effectiveCost.toLocaleString()}đ</span>
                            <span className={estProfit >= 0 ? 'text-emerald-400/90' : 'text-rose-400 font-semibold'}>
                              ({estProfit >= 0 ? '+' : ''}{estProfit.toLocaleString()}đ)
                            </span>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="p-4">
                      {product.deliveryMode === 'EXTERNAL_API' ? (
                        <div className="space-y-1">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono border ${product.stockCount > 0 ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' : 'bg-rose-500/20 text-rose-400 border-rose-500/30'}`}>
                            {product.stockCount} nguồn
                          </span>
                          {(product.externalVariantKey || product.externalProductId || product.externalProductKey) && (
                            <div
                              className="text-[11px] text-slate-500 font-mono truncate max-w-[140px]"
                              title={product.externalVariantKey || product.externalProductKey || `#${product.externalProductId}`}
                            >
                              {product.externalVariantKey
                                ? `Var: ${product.externalVariantKey}`
                                : `Ext ID: #${product.externalProductId ?? product.externalProductKey}`}
                            </div>
                          )}
                        </div>
                      ) : product.deliveryMode === 'AUTO' ? (
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono ${product.stockCount > 0 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'}`}>
                            {product.stockCount} acc
                          </span>
                          {product.stockCount === 0 && (
                            <Link
                              to="/accounts"
                              className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 px-2 py-0.5 rounded-md font-medium transition-colors"
                              title="Nhập tài khoản vào kho cho sản phẩm này"
                            >
                              <Plus size={11} /> Nạp kho
                            </Link>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {product.stockCount} có sẵn
                          </span>
                          {/* Đối chiếu với kho tài khoản thật. Chỉ cảnh báo khi kho CÓ hàng nhưng
                              không đủ — đó là dấu hiệu định giao từ kho mà thiếu. Kho bằng 0 nghĩa
                              là sản phẩm giao tay, hoàn toàn bình thường, không được báo động. */}
                          {typeof product.warehouseAvailableCount === 'number' && (
                            product.warehouseAvailableCount > 0 && product.warehouseAvailableCount < product.stockCount ? (
                              <div
                                className="text-[11px] font-medium text-amber-400"
                                title="Số bán được đang lớn hơn số tài khoản thực có trong kho. Nếu giao bằng cách lấy từ kho sẽ không đủ hàng."
                              >
                                ⚠️ Kho chỉ còn {product.warehouseAvailableCount} acc
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-500 font-mono">
                                Kho: {product.warehouseAvailableCount} acc
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-xs font-medium">
                      {product.deliveryMode === 'EXTERNAL_API' ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/25">
                            🌐 {product.supplierId && supplierById[product.supplierId] ? supplierById[product.supplierId].name : 'Nguồn API'}
                          </span>
                        </div>
                      ) : product.deliveryMode === 'AUTO' ? (
                        <span className="inline-flex items-center gap-1 text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
                          ⚡ Tự động (Kho)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                          👤 Thủ công (Admin)
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      {product.isActive ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-500/20 text-green-400 border border-green-500/30">
                          Đang bán
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-500/20 text-slate-400 border border-slate-500/30">
                          Tạm ngừng
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => setViewProductInfo(product)}
                        className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded transition-colors"
                        title="Xem chi tiết"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleOpenModal(product)}
                        className="p-2 text-slate-400 hover:text-orange-400 hover:bg-orange-400/10 rounded transition-colors"
                        title="Sửa"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
                        title="Xóa"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pageResponse && (
          <Pagination
            currentPage={pageResponse.pageNumber}
            totalPages={pageResponse.totalPages}
            totalElements={pageResponse.totalElements}
            pageSize={pageResponse.pageSize}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Modal Thêm/Sửa Sản Phẩm */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-lg p-6 rounded-2xl border border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 border-b border-slate-700/50 pb-3">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Package className="text-blue-500" />
                {editingId ? 'Sửa Sản Phẩm' : 'Thêm Sản Phẩm Mới'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Tên sản phẩm (*)</label>
                <input
                  required
                  type="text"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.name}
                  onChange={(e) => {
                    const newName = e.target.value;
                    if (!editingId && !isSlugManuallyEdited) {
                      setFormData(prev => ({ ...prev, name: newName, slug: generateShortSlug(newName) }));
                    } else {
                      setFormData(prev => ({ ...prev, name: newName }));
                    }
                  }}
                  placeholder="Ví dụ: Netflix Premium 1 Tháng"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Mã (Slug) (*)</label>
                    <button
                      type="button"
                      onClick={() => {
                        const generated = generateShortSlug(formData.name || 'sp');
                        setFormData(prev => ({ ...prev, slug: generated }));
                      }}
                      className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium transition-colors"
                      title="Sinh mã ngẫu nhiên mới"
                    >
                      <Sparkles size={11} />
                      <span>Đổi mã</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      required
                      type="text"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-3.5 pr-8 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.slug}
                      onChange={(e) => {
                        setIsSlugManuallyEdited(true);
                        setFormData({ ...formData, slug: e.target.value });
                      }}
                      placeholder="netflix-482"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const generated = generateShortSlug(formData.name || 'sp');
                        setFormData(prev => ({ ...prev, slug: generated }));
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-400 transition-colors p-1"
                      title="Đổi mã ngẫu nhiên khác"
                    >
                      <Sparkles size={14} />
                    </button>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Danh mục</label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickCategoryName('');
                        setQuickCategorySlug('');
                        setIsQuickSlugManuallyEdited(false);
                        setIsQuickCategoryModalOpen(true);
                      }}
                      className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium transition-colors cursor-pointer"
                      title="Tạo nhanh danh mục mới"
                    >
                      <Plus size={12} />
                      <span> Thêm nhanh</span>
                    </button>
                  </div>
                  <select className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}>
                    <option value="">-- Tự động: Sản phẩm khác --</option>
                    {categories.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Mô tả sản phẩm (Tùy chọn)</label>
                <textarea
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                  placeholder="Gói 4K UHD, dùng được trên 4 thiết bị..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Giá bán (VNĐ) (*)</label>
                  <CurrencyInput
                    required
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.price}
                    onChange={(val) => setFormData({ ...formData, price: val === '' ? '' : String(val) })}
                    placeholder="65.000"
                    suffix="đ"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Loại Giao Hàng</label>
                  <select
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.deliveryMode}
                    onChange={(e) => {
                      const newMode = e.target.value as 'AUTO' | 'MANUAL' | 'EXTERNAL_API';
                      setFormData(prev => {
                        let newStock = prev.stockCount;
                        if (newMode === 'MANUAL' && (newStock === '0' || !newStock)) {
                          const currentProd = editingId ? products.find(p => p.id === editingId) : null;
                          newStock = currentProd ? String(currentProd.stockCount ?? 10) : '10';
                        }
                        return {
                          ...prev,
                          deliveryMode: newMode,
                          stockCount: newStock,
                          supplierId: newMode === 'EXTERNAL_API' && !prev.supplierId && suppliers[0]
                            ? String(suppliers[0].id)
                            : prev.supplierId,
                          displayType: newMode === 'EXTERNAL_API' ? 'RAW' : prev.displayType,
                        };
                      });
                    }}
                  >
                    <option value="AUTO">⚡ Tự động (Kho)</option>
                    <option value="MANUAL">👤 Thủ công (Admin)</option>
                    <option value="EXTERNAL_API">🌐 Nguồn API (Dropship)</option>
                  </select>
                </div>
              </div>

              {formData.deliveryMode !== 'EXTERNAL_API' && (
                <div className="bg-slate-900/70 border border-slate-700/70 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Giá vốn mặc định (VNĐ)
                    </label>
                    {(() => {
                      const p = Number(formData.price);
                      const c = formData.costPrice.trim() !== '' ? Number(formData.costPrice) : NaN;
                      if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(c) || c < 0) return null;
                      const profit = p - c;
                      const margin = Math.round((profit / p) * 1000) / 10;
                      return (
                        <span
                          className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                            profit > 0
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : profit === 0
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {profit < 0 ? 'Bán lỗ ' : 'Lãi '}
                          {profit >= 0 ? '+' : ''}
                          {profit.toLocaleString()}đ ({margin}%)
                        </span>
                      );
                    })()}
                  </div>
                  <CurrencyInput
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.costPrice}
                    onChange={(val) => setFormData({ ...formData, costPrice: val === '' ? '' : String(val) })}
                    placeholder="VD: 35.000 (để trống nếu chưa xác định)"
                    suffix="đ"
                  />
                  <p className="text-[11px] text-slate-400">
                    Tự động điền làm giá vốn khi nạp kho (có thể sửa riêng cho từng lô nhập) và dùng để tính lãi gộp trên Dashboard.
                  </p>
                </div>
              )}

              {/* Banner Hướng Dẫn & Cảnh Báo Chế Độ Giao Hàng */}
              {formData.deliveryMode === 'EXTERNAL_API' ? (
                <div className="bg-emerald-950/30 border border-emerald-500/30 p-3.5 rounded-xl text-xs space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between text-emerald-300 font-bold">
                    <span>🌐 Chế độ Nguồn API (Dropship thời gian thực)</span>
                    {formData.supplierCostPrice != null && (
                      <span className="font-mono text-white bg-slate-900 px-2 py-0.5 rounded">
                        Giá nguồn: {formData.supplierCostPrice.toLocaleString()}đ
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {suppliers.length > 0 && (
                      <div className="col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Nguồn hàng API</label>
                        <select
                          value={formData.supplierId}
                          onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                        >
                          <option value="">-- Chọn nguồn hàng --</option>
                          {suppliers.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.providerType})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {(() => {
                      const chosenSupplier = formData.supplierId ? supplierById[Number(formData.supplierId)] : null;
                      const providerUpper = chosenSupplier?.providerType?.toUpperCase();
                      const isRoboticProduct =
                        providerUpper === 'ROBOTICVN' || Boolean(formData.externalVariantKey);
                      const isQuangTrucProduct = providerUpper === 'QUANGTRUC';
                      return isRoboticProduct ? (
                        <>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Product ID (Roboticvn)</label>
                            <input
                              type="text"
                              value={formData.externalProductKey}
                              onChange={(e) => setFormData({ ...formData, externalProductKey: e.target.value })}
                              placeholder="prod_..."
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">Variant ID (Roboticvn)</label>
                            <input
                              type="text"
                              value={formData.externalVariantKey}
                              onChange={(e) => setFormData({ ...formData, externalVariantKey: e.target.value })}
                              placeholder="variant_..."
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono"
                            />
                          </div>
                        </>
                      ) : isQuangTrucProduct ? (
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Service ID (QuangTruc)</label>
                          <input
                            type="text"
                            value={formData.externalProductKey}
                            onChange={(e) => setFormData({ ...formData, externalProductKey: e.target.value })}
                            placeholder="VD: chatgpt_slot"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">External Product ID</label>
                          <input
                            type="number"
                            value={formData.externalProductId}
                            onChange={(e) => setFormData({ ...formData, externalProductId: e.target.value })}
                            placeholder="VD: 60"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono"
                          />
                        </div>
                      );
                    })()}
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Chế độ tính giá</label>
                      <select
                        value={formData.pricingMode}
                        onChange={(e) => setFormData({ ...formData, pricingMode: e.target.value as any })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                      >
                        <option value="INHERIT_SUPPLIER">Kế thừa cấu hình nguồn</option>
                        <option value="MARKUP_PERCENT">Cộng % riêng</option>
                        <option value="MARKUP_FIXED">Cộng tiền riêng (VNĐ)</option>
                        <option value="FIXED">Giá cố định tay</option>
                      </select>
                    </div>
                    {(formData.pricingMode === 'MARKUP_PERCENT' || formData.pricingMode === 'MARKUP_FIXED') && (
                      <>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            {formData.pricingMode === 'MARKUP_PERCENT' ? 'Mức lãi (%)' : 'Cộng thêm (VNĐ)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.markupValue}
                            onChange={(e) => setFormData({ ...formData, markupValue: e.target.value })}
                            placeholder={formData.pricingMode === 'MARKUP_PERCENT' ? 'VD: 20' : 'VD: 5000'}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Lãi tối thiểu (VNĐ)</label>
                          <input
                            type="number"
                            min={0}
                            value={formData.minProfit}
                            onChange={(e) => setFormData({ ...formData, minProfit: e.target.value })}
                            placeholder="VD: 3000"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs font-mono"
                          />
                        </div>
                      </>
                    )}
                  </div>
                  <p className="text-slate-400">
                    • Tồn kho đồng bộ tự động từ API nguồn. Khi khách thanh toán, bot tự mua bên nguồn và giao toàn bộ tài khoản trả về.
                  </p>
                </div>
              ) : formData.deliveryMode === 'AUTO' ? (
                <div className="bg-blue-950/40 border border-blue-500/30 p-3.5 rounded-xl text-xs space-y-1.5 animate-in fade-in">
                  <div className="flex items-center gap-2 text-blue-300 font-bold">
                    <Bot size={16} />
                    <span>Chế độ Giao tự động (AUTO):</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    • Số lượng tồn kho được <b className="text-emerald-400">hệ thống đếm tự động từ tài khoản thật</b> có sẵn trong <b className="text-white">Kho hàng</b>.
                  </p>
                  <p className="text-slate-400">
                    • Sau khi lưu, bạn chỉ cần vào mục <b className="text-blue-400">Nhập kho</b> để nạp danh sách tài khoản (Email|Password) cho Bot tự phát khi có khách mua.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Số lượng tồn kho thủ công (*)</label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Nhập số lượng tồn kho (vd: 50)"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.stockCount}
                      onChange={(e) => setFormData({ ...formData, stockCount: e.target.value })}
                    />
                  </div>
                  <div className="bg-purple-950/30 border border-purple-500/30 p-3 rounded-xl text-xs text-slate-300 space-y-1">
                    <div className="flex items-center gap-1.5 text-purple-300 font-bold">
                      <Package size={14} />
                      <span>Chế độ Giao thủ công (MANUAL):</span>
                    </div>
                    <p className="text-slate-400">
                      • Bạn tự quản lý con số tồn kho bằng tay. Khi khách thanh toán, bạn sẽ trực tiếp gửi tài khoản cho khách qua chat Telegram.
                    </p>
                  </div>
                </div>
              )}

              {/* Thời hạn gói dùng cho Group 4 nhắc gia hạn */}
              <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Thời hạn gói — ngày (Tùy chọn)
                  </label>
                  <span className="text-[10px] text-violet-300 bg-violet-500/15 border border-violet-500/30 px-2 py-0.5 rounded-full font-semibold">
                    Group 4 nhắc gia hạn
                  </span>
                </div>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  step={1}
                  placeholder="Để trống tự nhận diện từ tên SP (1M, W30, 3 tháng, 1 năm...)"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-500"
                  value={formData.durationDays}
                  onChange={(e) => setFormData({ ...formData, durationDays: e.target.value })}
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '7 ngày', val: '7' },
                    { label: '1 tháng (30d)', val: '30' },
                    { label: '3 tháng (90d)', val: '90' },
                    { label: '6 tháng (180d)', val: '180' },
                    { label: '1 năm (365d)', val: '365' },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, durationDays: preset.val }))}
                      className={`px-2 py-0.5 rounded-md text-[11px] border transition-colors ${
                        formData.durationDays === preset.val
                          ? 'bg-violet-600/30 text-violet-200 border-violet-500/60 font-semibold'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-violet-500/40'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  {formData.durationDays && (
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, durationDays: '' }))}
                      className="px-2 py-0.5 rounded-md text-[11px] bg-slate-800 text-slate-400 hover:text-rose-300 border border-slate-700"
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Link Ảnh Sản Phẩm (Tùy chọn)</label>
                <input type="url" placeholder="https://example.com/product.png" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={formData.imageUrl} onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Emoji / Icon cố định của sản phẩm (Tùy chọn)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowIconGuide(!showIconGuide)}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors py-0.5 px-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20"
                  >
                    <HelpCircle size={13} />
                    <span>{showIconGuide ? 'Ẩn hướng dẫn' : 'Cách lấy ID icon'}</span>
                    {showIconGuide ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                </div>

                <input
                  type="text"
                  name="iconCustomEmojiId"
                  placeholder={(() => {
                    const selectedCat = categories.find((c: any) => String(c.id) === formData.categoryId);
                    return selectedCat?.iconCustomEmojiId
                      ? `Đang dùng chung từ danh mục: ${selectedCat.iconCustomEmojiId}`
                      : 'VD: 🤖 hoặc 5368324170671202286 (Custom Emoji ID)';
                  })()}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.iconCustomEmojiId}
                  onChange={(e) => setFormData({ ...formData, iconCustomEmojiId: e.target.value })}
                />

                {(() => {
                  const selectedCat = categories.find((c: any) => String(c.id) === formData.categoryId);
                  if (!selectedCat?.iconCustomEmojiId) return null;
                  const isOverridden = formData.iconCustomEmojiId.trim().length > 0;
                  return (
                    <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-slate-800/70 border border-slate-700/70">
                      <span className="text-slate-300">
                        {isOverridden ? (
                          <>Đang dùng emoji riêng (ghi đè emoji danh mục <code className="text-blue-300 font-mono">{selectedCat.iconCustomEmojiId}</code>).</>
                        ) : (
                          <>Mặc định dùng chung emoji của danh mục <b>{selectedCat.name}</b>: <code className="text-emerald-300 font-mono">{selectedCat.iconCustomEmojiId}</code></>
                        )}
                      </span>
                      {isOverridden && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, iconCustomEmojiId: '' })}
                          className="shrink-0 text-blue-400 hover:text-blue-300 font-medium underline cursor-pointer"
                        >
                          Dùng theo danh mục
                        </button>
                      )}
                    </div>
                  );
                })()}

                {showIconGuide && (
                  <div className="bg-blue-950/40 border border-blue-500/30 p-3.5 rounded-xl text-xs text-slate-300 space-y-2.5 animate-in fade-in duration-200">
                    <div className="flex items-center gap-1.5 text-blue-400 font-semibold">
                      <Sparkles size={14} />
                      <span>Quy trình lấy mã Icon cho sản phẩm (Mất 5 giây):</span>
                    </div>

                    <div className="grid gap-2 pl-0.5">
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold shrink-0 text-[10px] mt-0.5">1</span>
                        <span>Mở ứng dụng Telegram $\rightarrow$ vào khung chat với <b>chính con Bot của shop</b>.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold shrink-0 text-[10px] mt-0.5">2</span>
                        <span>Mở bảng Emoji $\rightarrow$ chọn Custom Emoji (logo Netflix, Canva, ChatGPT...) rồi <b>Gửi cho Bot</b>.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold shrink-0 text-[10px] mt-0.5">3</span>
                        <span>Bot sẽ tự động trả lời lại tin nhắn chứa <b>mã số ID</b> $\rightarrow$ chạm/bấm vào mã số để Copy.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold shrink-0 text-[10px] mt-0.5">4</span>
                        <span>Dán mã ID vào ô này $\rightarrow$ bấm <b>Lưu thay đổi</b> là xong!</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-blue-500/20 text-[11px] text-slate-400 flex items-center gap-1.5">
                      <span>💡</span>
                      <span><b>Lưu ý:</b> Tài khoản chủ bot cần có <b>Telegram Premium</b> để bot có quyền hiển thị Custom Emoji trên nút bấm.</span>
                    </div>
                  </div>
                )}

                <p className="text-xs text-slate-500">
                  Nhập emoji thường (VD: 🤖, 🎵) hoặc Custom Emoji ID Telegram. Tự động dùng cho nút sản phẩm, chi tiết sản phẩm và thông báo hàng mới về (<code className="text-blue-300">{'{product_emoji}'}</code>). Để trống sẽ tự kế thừa icon của Danh mục.
                </p>
              </div>

              <div className="pt-2 border-t border-slate-700/50">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Định dạng Kho (Cấu trúc Tài khoản)</label>
                  <button type="button" onClick={handleAddFormatField} className="text-blue-400 hover:text-blue-300 flex items-center text-xs space-x-1">
                    <PlusCircle size={14} />
                    <span>Thêm trường</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {formatFieldsList.map((field, idx) => (
                    <div key={idx} className="flex space-x-2 items-center">
                      <div className="bg-slate-700/50 text-slate-400 px-3 py-1.5 rounded-lg text-xs font-mono shrink-0">
                        Cột {String.fromCharCode(65 + idx)}
                      </div>
                      <input
                        required
                        type="text"
                        placeholder="Tên trường (vd: Tài khoản, Mật khẩu...)"
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={field}
                        onChange={(e) => handleFormatFieldChange(idx, e.target.value)}
                      />
                      {formatFieldsList.length > 1 && (
                        <button type="button" onClick={() => handleRemoveFormatField(idx)} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors">
                          <MinusCircle size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Kiểu trả cho khách</label>
                <select className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={formData.displayType} onChange={(e) => setFormData({ ...formData, displayType: e.target.value as 'MULTI_LINE' | 'RAW' })}>
                  <option value="MULTI_LINE">Chi tiết nhiều dòng (Tài khoản: abc...)</option>
                  <option value="RAW">Một dòng thô (abc|123...)</option>
                </select>
              </div>

              <div>
                <label className="flex items-center space-x-3 cursor-pointer mt-2 bg-slate-800/40 border border-slate-700/50 p-3 rounded-lg">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    <div className={`block w-12 h-7 rounded-full transition-colors ${formData.isActive ? 'bg-green-500' : 'bg-slate-600'}`}></div>
                    <div className={`absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${formData.isActive ? 'transform translate-x-5' : ''}`}></div>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-slate-300">Trạng thái bán hàng</span>
                    <span className={`text-xs ${formData.isActive ? 'text-green-400' : 'text-slate-500'}`}>
                      {formData.isActive ? 'Sản phẩm đang được mở bán' : 'Sản phẩm đang tạm ngừng bán'}
                    </span>
                  </div>
                </label>
              </div>

              {/* Hướng dẫn & Lưu ý sau mua */}
              <div className="pt-2 border-t border-slate-700/50">
                <div className="mb-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Hướng dẫn & Lưu ý cho khách (Gửi kèm khi giao hàng)
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Nội dung này sẽ tự động đính kèm vào tin nhắn giao hàng trên Telegram sau khi khách thanh toán.
                  </p>
                </div>

                {attributeList.length === 0 ? (
                  <div className="text-xs text-slate-500 italic bg-slate-900/40 p-2.5 rounded-lg border border-dashed border-slate-700 mb-2">
                    Chưa có hướng dẫn nào. Bấm nút bên dưới để thêm (VD: "Link đăng nhập": "https://netflix.com", "Lưu ý": "Không đổi mật khẩu").
                  </div>
                ) : (
                  <div className="space-y-2 mb-2">
                    {attributeList.map((attr, idx) => (
                      <div key={idx} className="flex space-x-2 items-start">
                        <input
                          type="text"
                          placeholder="Tên mục (vd: Link login, Lưu ý)"
                          className="w-1/3 bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={attr.key}
                          onChange={(e) => handleAttributeChange(idx, 'key', e.target.value)}
                        />
                        <textarea
                          rows={2}
                          placeholder="Nội dung (vd: Link đăng nhập, Bước 1, Bước 2... )"
                          className="flex-1 bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[42px] resize-y"
                          value={attr.value}
                          onChange={(e) => handleAttributeChange(idx, 'value', e.target.value)}
                        />
                        <button type="button" onClick={() => handleRemoveAttribute(idx)} className="p-2 text-slate-400 hover:text-red-400 transition-colors mt-0.5 cursor-pointer">
                          <MinusCircle size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddAttribute}
                  className="w-full py-2 px-3 bg-slate-800/50 hover:bg-slate-800 border border-dashed border-slate-700 hover:border-slate-600 rounded-lg text-blue-400 hover:text-blue-300 flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  <PlusCircle size={15} />
                  <span>Thêm mục hướng dẫn</span>
                </button>
              </div>

              <button type="submit" disabled={isCreating} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-lg mt-6 shadow-lg disabled:opacity-50">
                {isCreating ? 'Đang lưu...' : 'Lưu Sản Phẩm'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xem Chi Tiết Sản Phẩm */}
      {viewProductInfo && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="glass w-full max-w-2xl rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/50">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Box size={24} className="text-blue-400" />
                Chi Tiết Sản Phẩm
              </h2>
              <button onClick={() => setViewProductInfo(null)} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-slate-700 transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">
              {viewProductInfo.imageUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-700 max-h-56 bg-slate-950 flex items-center justify-center">
                  <img src={viewProductInfo.imageUrl} alt={viewProductInfo.name} className="object-contain max-h-56 w-full" />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/50 space-y-2 text-sm">
                  <div className="flex items-center gap-2 mb-3 text-slate-300 font-semibold border-b border-slate-700/50 pb-2">
                    <Package size={18} /> Thông Tin Chung
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Mã (Slug):</span>
                    <button
                      type="button"
                      onClick={(e) => handleCopyCode(e, viewProductInfo.slug)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-bold border transition-all cursor-pointer ${copiedSlug === viewProductInfo.slug
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-900/80 text-purple-400 border-slate-700 hover:bg-slate-700 hover:text-white'
                        }`}
                      title="Bấm để sao chép mã Slug"
                    >
                      {copiedSlug === viewProductInfo.slug ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      {viewProductInfo.slug}
                    </button>
                  </div>
                  <p><span className="text-slate-400">Tên SP:</span> <span className="text-white font-medium">{viewProductInfo.name}</span></p>
                  <p><span className="text-slate-400">ID hệ thống:</span> <span className="text-slate-400 font-mono">#{viewProductInfo.id}</span></p>
                  <p><span className="text-slate-400">Giá:</span> <span className="text-green-400 font-bold">{viewProductInfo.price.toLocaleString()}đ</span></p>
                  {(() => {
                    const effectiveCost = viewProductInfo.deliveryMode === 'EXTERNAL_API'
                      ? viewProductInfo.supplierCostPrice
                      : viewProductInfo.costPrice;
                    if (effectiveCost == null) return null;
                    const estProfit = viewProductInfo.price - effectiveCost;
                    return (
                      <p>
                        <span className="text-slate-400">Giá vốn:</span>{' '}
                        <span className="text-amber-300 font-mono font-semibold">{effectiveCost.toLocaleString()}đ</span>{' '}
                        <span className={`text-xs font-mono ${estProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          (Lãi {estProfit >= 0 ? '+' : ''}{estProfit.toLocaleString()}đ)
                        </span>
                      </p>
                    );
                  })()}
                  <p><span className="text-slate-400">Danh mục ID:</span> <span className="text-white">{viewProductInfo.categoryId}</span></p>
                  <p>
                    <span className="text-slate-400">Trạng thái:</span>
                    <span className={`ml-2 px-2 py-0.5 rounded text-xs font-semibold ${viewProductInfo.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                      {viewProductInfo.isActive ? 'Đang bán' : 'Đã ẩn'}
                    </span>
                  </p>
                  {viewProductInfo.description && (
                    <div className="pt-2 border-t border-slate-700/30">
                      <span className="text-slate-400 block mb-1">Mô tả sản phẩm:</span>
                      <p className="text-white text-xs whitespace-pre-wrap bg-slate-900/60 p-2.5 rounded-lg border border-slate-700/40">
                        {viewProductInfo.description}
                      </p>
                    </div>
                  )}
                </div>

                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/50 space-y-2 text-sm">
                  <div className="flex items-center gap-2 mb-3 text-slate-300 font-semibold border-b border-slate-700/50 pb-2">
                    <Settings size={18} /> Kho & Giao Hàng
                  </div>
                  <p><span className="text-slate-400">Tồn kho:</span> <span className="text-white font-bold">{viewProductInfo.stockCount}</span></p>
                  <p>
                    <span className="text-slate-400">Kiểu giao:</span>{' '}
                    <span className="text-white">
                      {viewProductInfo.deliveryMode === 'EXTERNAL_API'
                        ? `Nguồn API (${viewProductInfo.supplierId && supplierById[viewProductInfo.supplierId] ? supplierById[viewProductInfo.supplierId].name : 'Dropship'})`
                        : viewProductInfo.deliveryMode === 'AUTO'
                          ? 'Tự động'
                          : 'Thủ công'}
                    </span>
                  </p>
                  {viewProductInfo.deliveryMode === 'EXTERNAL_API' && (viewProductInfo.externalVariantKey || viewProductInfo.externalProductKey || viewProductInfo.externalProductId) && (
                    <p>
                      <span className="text-slate-400">Mã nguồn:</span>{' '}
                      <span className="text-cyan-300 font-mono text-xs break-all">
                        {viewProductInfo.externalVariantKey
                          ? `${viewProductInfo.externalProductKey || ''} / ${viewProductInfo.externalVariantKey}`
                          : `#${viewProductInfo.externalProductId ?? viewProductInfo.externalProductKey}`}
                      </span>
                    </p>
                  )}
                  <p><span className="text-slate-400">Kiểu trả KH:</span> <span className="text-white">{viewProductInfo.displayType === 'MULTI_LINE' ? 'Chi tiết nhiều dòng' : 'Một dòng thô'}</span></p>

                  <div className="pt-2 mt-2 border-t border-slate-700/30">
                    <span className="text-slate-400 mb-1 block">Cấu trúc lưu kho:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(viewProductInfo.accountFormat || 'Tài khoản|Mật khẩu').split('|').map((col: string, idx: number) => (
                        <span key={idx} className="bg-slate-700 text-blue-300 px-2 py-0.5 rounded text-xs font-mono border border-slate-600">
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {viewProductInfo.attributes && Object.keys(viewProductInfo.attributes).length > 0 && (
                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/50">
                  <div className="flex items-center gap-2 mb-3 text-slate-300 font-semibold border-b border-slate-700/50 pb-2">
                    <Tag size={18} /> 📌 Hướng dẫn & Lưu ý gửi kèm khi giao hàng
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    {Object.entries(viewProductInfo.attributes).map(([key, val]) => (
                      <div key={key} className="flex bg-slate-900/50 rounded-lg overflow-hidden border border-slate-700/50">
                        <div className="bg-slate-800 px-3 py-2 text-slate-400 font-medium whitespace-nowrap min-w-[100px]">
                          {key}
                        </div>
                        <div className="px-3 py-2 text-white flex-1 break-words whitespace-pre-wrap">
                          {String(val)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tạo Danh Mục Nhanh Trực Tiếp */}
      {isQuickCategoryModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in">
          <div className="glass w-full max-w-sm p-5 rounded-2xl border border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-slate-700/50 pb-2.5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FolderTree className="text-blue-400" size={18} />
                Thêm Nhanh Danh Mục
              </h3>
              <button
                type="button"
                onClick={() => setIsQuickCategoryModalOpen(false)}
                className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleQuickCreateCategory} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Tên danh mục (*)</label>
                <input
                  autoFocus
                  required
                  type="text"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={quickCategoryName}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setQuickCategoryName(newName);
                    if (!isQuickSlugManuallyEdited) {
                      setQuickCategorySlug(generateShortSlug(newName));
                    }
                  }}
                  placeholder="Ví dụ: Tài khoản AI, Âm nhạc..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Mã (Slug)</label>
                <div className="relative">
                  <input
                    required
                    type="text"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={quickCategorySlug}
                    onChange={(e) => {
                      setIsQuickSlugManuallyEdited(true);
                      setQuickCategorySlug(e.target.value);
                    }}
                    placeholder="ai-482"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setQuickCategorySlug(generateShortSlug(quickCategoryName || 'danhmuc'));
                    }}
                    title="Tạo lại mã ngẫu nhiên"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-400 p-1 rounded transition-colors"
                  >
                    <RefreshCw size={13} />
                  </button>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-slate-700/50">
                <button
                  type="button"
                  onClick={() => setIsQuickCategoryModalOpen(false)}
                  className="btn bg-slate-800 text-slate-300 hover:bg-slate-700 px-3.5 py-1.5 text-xs font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCategory}
                  className="btn bg-blue-600 text-white hover:bg-blue-500 px-4 py-1.5 text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isCreatingCategory ? 'Đang tạo...' : 'Tạo & Chọn Luôn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
