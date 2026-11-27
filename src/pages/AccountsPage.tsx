import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGetAccountsQuery, useDeleteAccountMutation, useDeleteAccountsBulkMutation, useImportExcelMutation, useAddBulkAccountsMutation } from '../api/accountApi';
import { useGetProductsQuery } from '../api/productApi';
import { Users, Upload, Trash2, Search, Filter, Eye, X, RotateCcw, ChevronDown, ShieldCheck, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Pagination } from '../components/ui/Pagination';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { useDebounce } from '../hooks/useDebounce';

export const AccountsPage = () => {
  const [searchParams] = useSearchParams();
  const productIdFromUrl = searchParams.get('productId');

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProductId, setFilterProductId] = useState<string>(productIdFromUrl ?? '');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  useEffect(() => {
    const pid = searchParams.get('productId');
    if (pid !== null) {
      setFilterProductId(pid);
      setPage(0);
    }
  }, [searchParams]);

  const { data: pageResponse, isLoading: accountsLoading } = useGetAccountsQuery({
    page,
    size: pageSize,
    keyword: debouncedSearchTerm,
    productId: filterProductId ? Number(filterProductId) : undefined,
    status: filterStatus || undefined
  });
  
  const accounts = pageResponse?.content || [];
  
  const { data: productPage } = useGetProductsQuery({ size: 100 });
  const products = productPage?.content || [];
  
  const [deleteAccount] = useDeleteAccountMutation();
  const [deleteAccountsBulk, { isLoading: isBulkDeleting }] = useDeleteAccountsBulkMutation();
  const [importExcel, { isLoading: isImporting }] = useImportExcelMutation();
  
  const [activeTab, setActiveTab] = useState<'LIST' | 'IMPORT'>('LIST');
  const [importMode, setImportMode] = useState<'MANUAL' | 'TEXTAREA' | 'EXCEL'>('MANUAL');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productSearchInput, setProductSearchInput] = useState<string>('');
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState<boolean>(false);
  const [file, setFile] = useState<File | null>(null);
  const [manualData, setManualData] = useState<string[]>([]);
  const [bulkText, setBulkText] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [notifyCustomers, setNotifyCustomers] = useState(false);
  const [customNotificationMessage, setCustomNotificationMessage] = useState('');
  const [importCostPrice, setImportCostPrice] = useState<string>('');
  
  const [viewAccount, setViewAccount] = useState<any | null>(null);

  const [addBulkAccounts, { isLoading: isAddingManual }] = useAddBulkAccountsMutation();

  const deletableAccounts = accounts.filter((account) => account.status === 'AVAILABLE');
  const deletableIds = deletableAccounts.map((account) => account.id);
  const allDeletableSelected = deletableIds.length > 0 && deletableIds.every((id) => selectedAccountIds.includes(id));
  const someDeletableSelected = !allDeletableSelected && deletableIds.some((id) => selectedAccountIds.includes(id));

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someDeletableSelected;
    }
  }, [someDeletableSelected]);

  useEffect(() => {
    setSelectedAccountIds([]);
    setShowBulkDeleteConfirm(false);
  }, [page, pageSize, debouncedSearchTerm, filterProductId, filterStatus]);

  const handlePageSizeChange = (nextPageSize: number) => {
    setPageSize(nextPageSize);
    setPage(0);
  };

  const autoProducts = products.filter(p => p.deliveryMode === 'AUTO');
  const filteredAutoProducts = autoProducts.filter(p => {
    if (!productSearchInput.trim()) return true;
    const term = productSearchInput.trim().toLowerCase().replace(/^#/, '');
    const idMatch = String(p.id).includes(term);
    const nameMatch = p.name.toLowerCase().includes(term);
    const slugMatch = (p.slug || '').toLowerCase().includes(term);
    return idMatch || nameMatch || slugMatch;
  });

  const selectedProduct = products.find(p => p.id.toString() === selectedProductId);
  const accountFormatFields = selectedProduct?.accountFormat?.split('|').filter(f => f.trim() !== '') || ['Tài khoản', 'Mật khẩu'];
  
  useEffect(() => {
    if (selectedProductId && manualData.length !== accountFormatFields.length) {
      setManualData(new Array(accountFormatFields.length).fill(''));
    }
  }, [selectedProductId, accountFormatFields.length, manualData.length]);

  useEffect(() => {
    if (!selectedProductId) {
      setImportCostPrice('');
      return;
    }
    const prod = products.find(p => p.id.toString() === selectedProductId);
    setImportCostPrice(prod?.costPrice != null ? String(prod.costPrice) : '');
  }, [selectedProductId]);



  const handleFileUploadTXT = (fileObj: File) => {
    if (!fileObj) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        setBulkText(prev => prev ? prev + '\n' + text : text);
        toast.success('Đã đọc file thành công!');
      }
    };
    reader.readAsText(fileObj);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUploadTXT(e.dataTransfer.files[0]);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Bạn có chắc muốn xóa account này?')) {
      try {
        await deleteAccount(id).unwrap();
        toast.success('Đã xóa account');
      } catch (err: any) {
        toast.error(err?.data?.message || 'Lỗi khi xóa account');
      }
    }
  };

  const handleToggleAccount = (accountId: number, checked: boolean) => {
    setSelectedAccountIds((currentIds) => {
      if (checked) {
        return currentIds.includes(accountId) ? currentIds : [...currentIds, accountId];
      }
      return currentIds.filter((id) => id !== accountId);
    });
  };

  const handleToggleAllCurrentPage = (checked: boolean) => {
    setSelectedAccountIds(checked ? deletableIds : []);
  };

  const handleBulkDelete = async () => {
    if (selectedAccountIds.length === 0 || isBulkDeleting) return;

    try {
      const result = await deleteAccountsBulk({ accountIds: selectedAccountIds }).unwrap();
      toast.success(`Đã xóa ${result.deletedCount} account chưa bán`);
      setSelectedAccountIds([]);
      setShowBulkDeleteConfirm(false);
    } catch (err: any) {
      const conflicts = err?.data?.data?.conflicts;
      if (err?.status === 409 && Array.isArray(conflicts) && conflicts.length > 0) {
        const conflictedIds = conflicts.map((item: { id: number }) => `#${item.id}`).join(', ');
        toast.error(`Không thể xóa. Account đã đổi trạng thái: ${conflictedIds}`);
      } else {
        toast.error(err?.data?.message || 'Không thể xóa các account đã chọn');
      }
      setShowBulkDeleteConfirm(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error('Vui lòng chọn sản phẩm');
      return;
    }

    const customMsgParam = customNotificationMessage.trim() || undefined;
    const parsedCostPrice = importCostPrice.trim() !== '' ? Number(importCostPrice) : undefined;
    if (parsedCostPrice !== undefined && (!Number.isFinite(parsedCostPrice) || parsedCostPrice < 0)) {
      toast.error('Giá vốn không hợp lệ (phải >= 0)');
      return;
    }
    
    if (importMode === 'EXCEL') {
      if (!file) {
        toast.error('Vui lòng chọn file Excel');
        return;
      }
      try {
        const res = await importExcel({ 
          productId: Number(selectedProductId), 
          file, 
          costPrice: parsedCostPrice,
          notifyCustomers,
          customMessage: customMsgParam
        }).unwrap();
        toast.success(`Đã nạp thành công ${res.successCount} account` + (notifyCustomers ? ' (Đang gửi thông báo Telegram cho khách)' : ''));
        setFile(null);
        setActiveTab('LIST');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.data?.error || (typeof err?.data === 'string' ? err.data : null) || 'Lỗi khi nạp account');
      }
    } else if (importMode === 'TEXTAREA') {
      if (!bulkText.trim()) {
        toast.error('Vui lòng nhập dữ liệu');
        return;
      }
      
      const lines = bulkText.split('\n').filter(line => line.trim() !== '');
      const accountDataList = lines.map(line => line.split('|').map(s => s.trim()));
      
      try {
        await addBulkAccounts({ 
          productId: Number(selectedProductId), 
          accountDataList,
          costPrice: parsedCostPrice,
          notifyCustomers,
          customMessage: customMsgParam
        }).unwrap();
        toast.success(`Đã nạp ${accountDataList.length} account thành công` + (notifyCustomers ? ' (Đang gửi thông báo Telegram cho khách)' : ''));
        setBulkText('');
      } catch (err: any) {
        toast.error(err?.data?.message || err?.data?.error || (typeof err?.data === 'string' ? err.data : null) || 'Lỗi khi thêm account');
      }
    } else {
      if (manualData.some(d => !d.trim())) {
        toast.error('Vui lòng điền đầy đủ các trường');
        return;
      }
      try {
        await addBulkAccounts({ 
          productId: Number(selectedProductId), 
          accountDataList: [manualData],
          costPrice: parsedCostPrice,
          notifyCustomers,
          customMessage: customMsgParam
        }).unwrap();
        toast.success('Đã thêm 1 account thành công' + (notifyCustomers ? ' (Đang gửi thông báo Telegram cho khách)' : ''));
        setManualData(new Array(accountFormatFields.length).fill(''));
      } catch (err: any) {
        toast.error(err?.data?.message || err?.data?.error || (typeof err?.data === 'string' ? err.data : null) || 'Lỗi khi thêm account');
      }
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-white">Kho Tài Khoản</h1>
        <p className="text-gray-400 mt-1">Quản lý và nạp tài khoản hàng loạt bằng Excel</p>
      </div>

      <div className="flex space-x-4 border-b border-slate-700/50">
        <button 
          onClick={() => setActiveTab('LIST')}
          className={`py-3 px-4 font-medium border-b-2 transition-colors ${activeTab === 'LIST' ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
        >
          Danh sách Account
        </button>
        <button 
          onClick={() => setActiveTab('IMPORT')}
          className={`py-3 px-4 font-medium border-b-2 transition-colors flex items-center space-x-2 ${activeTab === 'IMPORT' ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
        >
          <Upload size={18} />
          <span>Nạp Account (Excel)</span>
        </button>
      </div>

      {activeTab === 'LIST' ? (
        <div className="glass rounded-xl border border-slate-700/50 overflow-hidden">
          <div className="p-4 border-b border-slate-700/50 flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm account (dữ liệu)..." 
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(0);
                }}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="flex w-full sm:w-auto gap-4">
              <div className="relative w-full sm:w-48">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <select 
                  value={filterProductId}
                  onChange={(e) => {
                    setFilterProductId(e.target.value);
                    setPage(0);
                  }}
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">Tất cả sản phẩm</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>[{p.slug}] {p.name}</option>
                  ))}
                </select>
              </div>

              <select 
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(0);
                }}
                className="w-full sm:w-40 bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Mọi trạng thái</option>
                <option value="AVAILABLE">Đang rảnh</option>
                <option value="SOLD">Đã bán</option>
              </select>
            </div>
          </div>
           {selectedAccountIds.length > 0 && (
             <div className="px-4 py-3 border-b border-slate-700/50 bg-red-500/5 flex items-center justify-between gap-3">
               <span className="text-sm text-slate-300">
                 Đã chọn <strong className="text-white">{selectedAccountIds.length}</strong> account chưa bán trên trang này
               </span>
               <button
                 type="button"
                 onClick={() => setShowBulkDeleteConfirm(true)}
                 disabled={isBulkDeleting}
                 className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold disabled:opacity-50"
               >
                 <Trash2 size={16} />
                 Xóa {selectedAccountIds.length} account
               </button>
             </div>
           )}
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700/50 bg-slate-800/30">
                   <th className="p-4 w-12">
                     <input
                       ref={selectAllRef}
                       type="checkbox"
                       aria-label="Chọn tất cả account có thể xóa trên trang"
                       checked={allDeletableSelected}
                       disabled={deletableIds.length === 0}
                       onChange={(event) => handleToggleAllCurrentPage(event.target.checked)}
                       className="h-4 w-4 rounded border-slate-600 disabled:opacity-30"
                     />
                   </th>
                   <th className="p-4 font-semibold text-slate-300">ID</th>
                  <th className="p-4 font-semibold text-slate-300">Dữ liệu (Tài khoản)</th>
                  <th className="p-4 font-semibold text-slate-300">Giá vốn</th>
                  <th className="p-4 font-semibold text-slate-300">Trạng thái</th>
                  <th className="p-4 font-semibold text-slate-300">Ngày bán</th>
                  <th className="p-4 font-semibold text-slate-300 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {accountsLoading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td>
                  </tr>
                ) : accounts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      <div className="flex flex-col items-center">
                        <Users size={48} className="mb-2 opacity-20" />
                        <p>Kho đang trống</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  accounts.slice(0, 100).map((acc) => (
                    <tr key={acc.id} className={`border-b border-slate-700/20 transition-colors ${selectedAccountIds.includes(acc.id) ? 'bg-blue-500/10' : 'hover:bg-slate-800/30'}`}>
                      <td className="p-4">
                        <input
                          type="checkbox"
                          aria-label={`Chọn account #${acc.id}`}
                          checked={selectedAccountIds.includes(acc.id)}
                          disabled={acc.status !== 'AVAILABLE'}
                          title={acc.status === 'AVAILABLE' ? 'Chọn để xóa' : 'Chỉ account AVAILABLE mới được xóa'}
                          onChange={(event) => handleToggleAccount(acc.id, event.target.checked)}
                          className="h-4 w-4 rounded border-slate-600 disabled:opacity-30"
                        />
                      </td>
                      <td className="p-4 text-slate-400 font-mono">#{acc.id}</td>
                      <td className="p-4 font-mono text-sm text-blue-300">
                        <div className="truncate max-w-[200px]">{Array.isArray(acc.accountData) ? acc.accountData.join(' | ') : acc.accountData}</div>
                      </td>
                      <td className="p-4 font-mono text-xs">
                        {acc.costPrice != null ? (
                          <span className="text-amber-300 font-semibold">{Number(acc.costPrice).toLocaleString()}đ</span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          acc.status === 'AVAILABLE' ? 'bg-green-500/20 text-green-400' :
                          acc.status === 'SOLD' ? 'bg-slate-500/20 text-slate-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {acc.status}
                        </span>
                      </td>
                      <td className="p-4 text-slate-400 text-sm">
                        {acc.soldAt ? new Date(acc.soldAt).toLocaleString() : '-'}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button 
                          onClick={() => setViewAccount(acc)}
                          className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded transition-colors"
                          title="Xem chi tiết"
                        >
                          <Eye size={16} />
                        </button>
                        {acc.status === 'AVAILABLE' && (
                          <button
                            onClick={() => handleDelete(acc.id)}
                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
                            title="Xóa account chưa bán"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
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
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </div>
      ) : (
        <div className="glass p-6 rounded-xl border border-slate-700/50 max-w-2xl">
          <form onSubmit={handleImport} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Chọn sản phẩm cần nạp <span className="text-rose-400">*</span>
              </label>

              {selectedProduct ? (
                <div className="bg-slate-800/80 border border-purple-500/40 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-purple-500/5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 px-3 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-300 font-mono font-bold text-sm shrink-0">
                      {selectedProduct.slug}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white text-base">{selectedProduct.name}</span>
                        <span className="text-xs font-mono text-slate-500 bg-slate-900/60 px-2 py-0.5 rounded border border-slate-700">ID: #{selectedProduct.id}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                        <span className="text-emerald-400 font-medium">Kho hiện tại: <strong className="text-emerald-300 font-mono">{selectedProduct.stockCount}</strong> acc</span>
                        <span>•</span>
                        <span>Định dạng: <code className="text-cyan-300 font-mono">{selectedProduct.accountFormat || 'Tài khoản|Mật khẩu'}</code></span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductId('');
                      setProductSearchInput('');
                      setIsProductDropdownOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded-lg border border-slate-600 transition-colors shrink-0 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Đổi sản phẩm</span>
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      type="text"
                      placeholder="Tìm hoặc dán Mã Slug (vd: netflix-482), Tên sản phẩm hoặc #ID..."
                      value={productSearchInput}
                      onChange={(e) => {
                        setProductSearchInput(e.target.value);
                        setIsProductDropdownOpen(true);
                      }}
                      onFocus={() => setIsProductDropdownOpen(true)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (filteredAutoProducts.length > 0) {
                            setSelectedProductId(String(filteredAutoProducts[0].id));
                            setIsProductDropdownOpen(false);
                            setProductSearchInput('');
                          }
                        }
                      }}
                      className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-10 pr-10 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                    />
                    {productSearchInput ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProductSearchInput('');
                        }}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                      >
                        <X size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                      >
                        <ChevronDown size={16} />
                      </button>
                    )}
                  </div>

                  {isProductDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-20" onClick={() => setIsProductDropdownOpen(false)} />
                      <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-30 max-h-64 overflow-y-auto custom-scrollbar divide-y divide-slate-800">
                        {filteredAutoProducts.length === 0 ? (
                          <div className="p-4 text-center text-sm text-slate-400">
                            Không tìm thấy sản phẩm nào khớp với &quot;<span className="text-white font-mono">{productSearchInput}</span>&quot;
                          </div>
                        ) : (
                          filteredAutoProducts.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSelectedProductId(String(p.id));
                                setIsProductDropdownOpen(false);
                                setProductSearchInput('');
                              }}
                              className="w-full p-3 text-left hover:bg-purple-600/10 hover:border-l-4 hover:border-l-purple-500 transition-all flex items-center justify-between gap-3 group cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-purple-950/50 text-purple-300 border border-purple-800/60 group-hover:border-purple-500/50">
                                  {p.slug}
                                </span>
                                <div>
                                  <div className="font-medium text-white text-sm group-hover:text-purple-200 transition-colors">
                                    {p.name}
                                  </div>
                                  <div className="text-xs text-slate-500 font-mono">ID: #{p.id}</div>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className={`text-xs px-2 py-0.5 rounded font-mono font-medium ${p.stockCount > 0 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                                  Kho: {p.stockCount}
                                </span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            
            {selectedProduct && (
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-700/70 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Giá vốn nhập lô này (VNĐ / 1 tài khoản)
                  </label>
                  {(() => {
                    const effectiveCost = importCostPrice.trim() !== ''
                      ? Number(importCostPrice)
                      : (selectedProduct.costPrice ?? NaN);
                    if (!Number.isFinite(effectiveCost) || effectiveCost < 0 || !selectedProduct.price) return null;
                    const profit = selectedProduct.price - effectiveCost;
                    const margin = Math.round((profit / selectedProduct.price) * 1000) / 10;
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
                        Giá bán {selectedProduct.price.toLocaleString()}đ • {profit < 0 ? 'Lỗ ' : 'Lãi '}
                        {profit >= 0 ? '+' : ''}
                        {profit.toLocaleString()}đ ({margin}%)
                      </span>
                    );
                  })()}
                </div>
                <CurrencyInput
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3.5 py-2 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  value={importCostPrice}
                  onChange={(val) => setImportCostPrice(val === '' ? '' : String(val))}
                  placeholder={
                    selectedProduct.costPrice != null
                      ? `Mặc định SP: ${selectedProduct.costPrice.toLocaleString()}đ`
                      : 'VD: 35.000 (để trống nếu chưa xác định)'
                  }
                  suffix="đ"
                />
                <p className="text-[11px] text-slate-400">
                  {selectedProduct.costPrice != null
                    ? `Tự điền giá vốn mặc định của SP (${selectedProduct.costPrice.toLocaleString()}đ). Bạn có thể sửa lại nếu lô hàng này nhập giá khác.`
                    : 'Sản phẩm chưa cài giá vốn mặc định. Nhập giá vốn cho lô hàng này để Dashboard tự tính lợi nhuận chính xác theo từng lô (FIFO).'}
                </p>
              </div>
            )}

            {selectedProductId && (
              <div className="flex space-x-4 mb-4">
                <button
                  type="button"
                  onClick={() => setImportMode('MANUAL')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${importMode === 'MANUAL' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                >
                  Nhập từng Account
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('TEXTAREA')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${importMode === 'TEXTAREA' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                >
                  Dán từ Notepad
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('EXCEL')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${importMode === 'EXCEL' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                >
                  Nạp từ file Excel
                </button>
              </div>
            )}

            {selectedProductId && importMode === 'MANUAL' && (
              <div className="space-y-4 p-4 border border-slate-700/50 rounded-xl bg-slate-800/30">
                <p className="text-sm text-slate-400 mb-2">Hệ thống tự động sinh form dựa trên Định dạng của sản phẩm:</p>
                {accountFormatFields.map((field, idx) => (
                  <div key={idx}>
                    <label className="block text-sm font-medium text-slate-300 mb-1">{field}</label>
                    <input 
                      type="text" 
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={manualData[idx] || ''}
                      onChange={(e) => {
                        const newData = [...manualData];
                        newData[idx] = e.target.value;
                        setManualData(newData);
                      }}
                      placeholder={`Nhập ${field}`}
                      required
                    />
                  </div>
                ))}
              </div>
            )}

            {selectedProductId && importMode === 'TEXTAREA' && (
              <div className="space-y-4 p-4 border border-slate-700/50 rounded-xl bg-slate-800/30">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2 gap-2">
                  <p className="text-sm text-slate-400">Dán danh sách tài khoản (Mỗi tài khoản 1 dòng, ngăn cách các trường bởi dấu <code className="text-blue-400">|</code>)</p>
                  <label className="cursor-pointer text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg flex items-center space-x-1 transition-colors shrink-0">
                    <Upload size={14} />
                    <span>Chọn file .txt</span>
                    <input 
                      type="file" 
                      accept=".txt" 
                      className="hidden" 
                      onChange={(e) => {
                        if (e.target.files?.[0]) handleFileUploadTXT(e.target.files[0]);
                        e.target.value = '';
                      }} 
                    />
                  </label>
                </div>
                <div className="font-mono text-xs bg-slate-900/50 p-3 rounded-lg border border-slate-700 mb-2">
                  <div className="text-slate-500 mb-1">Cấu trúc chuẩn:</div>
                  <div className="text-green-400">{accountFormatFields.join('|')}</div>
                </div>
                <div 
                  className={`relative transition-all duration-200 rounded-lg ${isDragging ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-slate-900' : ''}`}
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                >
                  {isDragging && (
                    <div className="absolute inset-0 bg-blue-500/20 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-blue-400 z-10 pointer-events-none">
                      <Upload size={32} className="text-blue-400 mb-2 animate-bounce" />
                      <span className="text-blue-300 font-medium">Thả file .txt vào đây</span>
                    </div>
                  )}
                  <textarea
                    rows={8}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm leading-relaxed"
                    placeholder={`acc1|pass1|2fa\nacc2|pass2|2fa\n\n(Hoặc kéo thả file .txt trực tiếp vào đây)`}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {selectedProductId && importMode === 'EXCEL' && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Upload file Excel (.xlsx)</label>
                <div className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center hover:border-blue-500 transition-colors cursor-pointer bg-slate-800/30">
                  <input 
                    type="file" 
                    accept=".xlsx, .xls"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="file-upload"
                    required={importMode === 'EXCEL'}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                    <Upload size={32} className="text-slate-400 mb-3" />
                    <span className="text-slate-300 font-medium">
                      {file ? file.name : 'Nhấn để chọn file Excel'}
                    </span>
                    <span className="text-slate-500 text-sm mt-2 font-mono">
                      Cột A: {accountFormatFields[0] || 'Dữ liệu'} <br/>
                      {accountFormatFields.length > 1 && accountFormatFields.slice(1).map((f, i) => `Cột ${String.fromCharCode(66 + i)}: ${f}`).join(', ')}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {selectedProductId && (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-gradient-to-r from-blue-950/40 via-slate-900/60 to-purple-950/40 border border-blue-500/30 flex items-start gap-3 transition-all">
                  <input
                    type="checkbox"
                    id="notifyCustomersCheck"
                    checked={notifyCustomers}
                    onChange={(e) => setNotifyCustomers(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-blue-600 focus:ring-blue-500 bg-slate-800 border-slate-700 cursor-pointer shrink-0"
                  />
                  <label htmlFor="notifyCustomersCheck" className="cursor-pointer space-y-0.5 select-none">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>📢 Gửi thông báo Telegram cho toàn bộ khách hàng về đợt hàng mới này</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Tất cả khách hàng từng nhắn tin với Bot sẽ nhận được tin nhắn thông báo kèm nút <strong>"🛒 Mua ngay"</strong> để đặt mua tức thì.
                    </p>
                  </label>
                </div>

                {notifyCustomers && (
                  <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-700 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                        <span>📝 Tùy chỉnh nội dung thông báo (Để trống nếu muốn dùng mẫu mặc định):</span>
                      </label>
                      <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">Tùy chọn</span>
                    </div>

                    <textarea
                      rows={4}
                      value={customNotificationMessage}
                      onChange={(e) => setCustomNotificationMessage(e.target.value)}
                      placeholder={`[e:5864125355551364392] *THÔNG BÁO CÓ HÀNG MỚI!*\n\n{product_emoji} *{product_name}*\n[e:5197434882321567830] Giá bán: *{price} VNĐ*\n[e:5443127283898405358] Thêm: *+{stock_count}* sản phẩm\n[e:5229064374403998351] Tổng còn: *{total_stock}* sản phẩm`}
                      className="w-full bg-slate-950/80 border border-slate-700/80 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono leading-relaxed resize-y"
                    />

                    {/* Danh sách biến hỗ trợ */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Bấm chèn biến:</span>
                      {[
                        { label: '{product_emoji}', desc: 'Emoji cố định của sản phẩm' },
                        { label: '{product_name}', desc: 'Tên sản phẩm' },
                        { label: '{price}', desc: 'Giá tiền' },
                        { label: '{stock_count}', desc: 'Số lượng nạp' },
                        { label: '{total_stock}', desc: 'Tổng tồn kho' },
                        { label: '{description}', desc: 'Mô tả sản phẩm' },
                      ].map((tag) => (
                        <button
                          key={tag.label}
                          type="button"
                          onClick={() => setCustomNotificationMessage((prev) => prev + tag.label)}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-blue-300 rounded border border-slate-700 text-[10px] font-mono transition-colors"
                          title={tag.desc}
                        >
                          {tag.label}
                        </button>
                      ))}
                    </div>

                    {/* Cảnh báo Markdown */}
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300/90 flex items-start gap-2">
                      <span className="shrink-0 text-xs">⚠️</span>
                      <span>
                        <strong>Lưu ý:</strong> Nếu dùng định dạng Telegram Markdown (ví dụ <code className="text-amber-200">*in đậm*</code> hoặc <code className="text-amber-200">_in nghiêng_</code>), bắt buộc phải có đủ cặp dấu đóng/mở. Nếu gõ sai cú pháp, Telegram sẽ hủy gửi thông báo.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedProductId && (
              <button 
                type="submit" 
                disabled={isImporting || isAddingManual}
                className="w-full btn btn-primary py-3 flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-lg disabled:opacity-70"
              >
                {(isImporting || isAddingManual) ? <span className="animate-spin text-xl">⭮</span> : <Upload size={18} />}
                <span>{(isImporting || isAddingManual) ? 'Đang nạp dữ liệu...' : 'Tiến hành Nạp'}</span>
              </button>
            )}
          </form>
        </div>
      )}

      {/* Modal Chi tiết Account */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-red-500/10 p-2 text-red-400">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Xóa hàng loạt account?</h3>
                <p className="mt-2 text-sm text-slate-400">
                  Bạn sắp xóa vĩnh viễn <strong className="text-white">{selectedAccountIds.length}</strong> account chưa bán.
                </p>
                <p className="mt-2 text-sm text-red-300">Hành động này không thể hoàn tác.</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={handleBulkDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {isBulkDeleting ? 'Đang xóa...' : `Xóa ${selectedAccountIds.length} account`}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewAccount && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/50">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <ShieldCheck size={24} className="text-blue-400" />
                Chi Tiết Account #{viewAccount.id}
              </h2>
              <button onClick={() => setViewAccount(null)} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-slate-700 transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/50 space-y-3 text-sm">
                <p>
                  <span className="text-slate-400 inline-block w-24">Sản phẩm:</span> 
                  <span className="text-white font-medium">
                    {products.find(p => p.id === viewAccount.productId)?.name || `ID: ${viewAccount.productId}`}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400 inline-block w-24">Giá vốn:</span>
                  <span className="text-amber-300 font-mono font-medium">
                    {viewAccount.costPrice != null ? `${Number(viewAccount.costPrice).toLocaleString()}đ` : 'Chưa nhập'}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400 inline-block w-24">Trạng thái:</span> 
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    viewAccount.status === 'AVAILABLE' ? 'bg-green-500/20 text-green-400' :
                    viewAccount.status === 'SOLD' ? 'bg-slate-500/20 text-slate-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {viewAccount.status}
                  </span>
                </p>
                {viewAccount.status === 'SOLD' && (
                  <>
                    <p>
                      <span className="text-slate-400 inline-block w-24">Mã đơn:</span> 
                      <span className="text-blue-400 font-mono font-medium">{viewAccount.orderCode || 'Không rõ'}</span>
                    </p>
                    <p>
                      <span className="text-slate-400 inline-block w-24">Ngày bán:</span> 
                      <span className="text-white">{viewAccount.soldAt ? new Date(viewAccount.soldAt).toLocaleString() : '-'}</span>
                    </p>
                  </>
                )}
              </div>

              <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
                <div className="bg-slate-800/80 px-4 py-2 border-b border-slate-700/50 text-sm font-semibold text-slate-300">
                  Dữ liệu tài khoản
                </div>
                <div className="p-4 space-y-3 font-mono text-sm">
                  {(() => {
                    const productFormat = products.find(p => p.id === viewAccount.productId)?.accountFormat;
                    const formatFields = productFormat ? productFormat.split('|') : [];
                    const dataArray = Array.isArray(viewAccount.accountData) ? viewAccount.accountData : [viewAccount.accountData];
                    
                    return (
                      <>
                        {dataArray.map((dataItem: string, idx: number) => (
                          <div key={idx} className="flex flex-col">
                            <span className="text-slate-500 text-xs mb-1">
                              {formatFields[idx] || `Trường ${idx + 1}`}
                            </span>
                            <span className="text-blue-300 bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50 break-words">
                              {dataItem}
                            </span>
                          </div>
                        ))}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
