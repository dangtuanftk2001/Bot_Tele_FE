import { useEffect, useState } from 'react';
import {
  useGetUsdtConfigQuery,
  useSaveUsdtConfigMutation,
  useTestUsdtConnectionMutation,
} from '../../api/usdtConfigApi';
import {
  Coins,
  Save,
  Loader2,
  CheckCircle2,
  Wifi,
  Clock,
  Info,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { UsdtConfigSaveRequest } from '../../api/usdtConfigApi';

export const UsdtSettingsTab = () => {
  const { data: config, isLoading } = useGetUsdtConfigQuery();
  const [saveConfig, { isLoading: isSaving }] = useSaveUsdtConfigMutation();
  const [testConnection] = useTestUsdtConnectionMutation();

  const [isEnabled, setIsEnabled] = useState(false);
  const [exchangeRateVnd, setExchangeRateVnd] = useState('25500');
  const [paymentTimeoutMinutes, setPaymentTimeoutMinutes] = useState('10');
  const [minDepositUsdt, setMinDepositUsdt] = useState('1');

  const [bep20Enabled, setBep20Enabled] = useState(false);
  const [bep20WalletAddress, setBep20WalletAddress] = useState('');
  const [bep20RpcUrl, setBep20RpcUrl] = useState('https://bsc-rpc.publicnode.com');

  const [trc20Enabled, setTrc20Enabled] = useState(false);
  const [trc20WalletAddress, setTrc20WalletAddress] = useState('');
  const [trongridApiKey, setTrongridApiKey] = useState('');

  const [binanceEnabled, setBinanceEnabled] = useState(false);
  const [binancePayId, setBinancePayId] = useState('');
  const [binanceApiKey, setBinanceApiKey] = useState('');
  const [binanceApiSecret, setBinanceApiSecret] = useState('');

  const [testingNet, setTestingNet] = useState<'BEP20' | 'TRC20' | 'BINANCE' | null>(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<UsdtConfigSaveRequest | null>(null);

  useEffect(() => {
    if (!config) return;
    setIsEnabled(Boolean(config.isEnabled));
    setExchangeRateVnd(String(config.exchangeRateVnd ?? 25500));
    setPaymentTimeoutMinutes(String(config.paymentTimeoutMinutes ?? 10));
    setMinDepositUsdt(String(config.minDepositUsdt ?? 1));

    setBep20Enabled(Boolean(config.bep20Enabled));
    setBep20WalletAddress(config.bep20WalletAddress || '');
    setBep20RpcUrl(config.bep20RpcUrl || 'https://bsc-rpc.publicnode.com');

    setTrc20Enabled(Boolean(config.trc20Enabled));
    setTrc20WalletAddress(config.trc20WalletAddress || '');
    setTrongridApiKey('');

    setBinanceEnabled(Boolean(config.binanceEnabled));
    setBinancePayId(config.binancePayId || '');
    setBinanceApiKey('');
    setBinanceApiSecret('');
  }, [config]);

  const hasSensitiveChanges = () => {
    if (!config) return true;
    return (
      isEnabled !== Boolean(config.isEnabled) ||
      bep20WalletAddress.trim() !== (config.bep20WalletAddress || '') ||
      bep20RpcUrl.trim() !== (config.bep20RpcUrl || 'https://bsc-rpc.publicnode.com') ||
      trc20WalletAddress.trim() !== (config.trc20WalletAddress || '') ||
      trongridApiKey.trim().length > 0 ||
      binancePayId.trim() !== (config.binancePayId || '') ||
      binanceApiKey.trim().length > 0 ||
      binanceApiSecret.trim().length > 0
    );
  };

  const executeSave = async (payload: UsdtConfigSaveRequest) => {
    try {
      await saveConfig(payload).unwrap();
      setTrongridApiKey('');
      setBinanceApiKey('');
      setBinanceApiSecret('');
      setIsPasswordModalOpen(false);
      setAdminPassword('');
      setPendingPayload(null);
      toast.success('Đã lưu cấu hình thanh toán USDT!');
    } catch (err: any) {
      toast.error(err?.data?.message || err?.data?.error || 'Lưu cấu hình USDT thất bại.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(exchangeRateVnd);
    const timeout = Number(paymentTimeoutMinutes);
    const minDep = Number(minDepositUsdt);

    if (!Number.isFinite(rate) || rate < 1000) {
      toast.error('Tỷ giá USDT → VND phải lớn hơn hoặc bằng 1,000đ.');
      return;
    }
    if (!Number.isFinite(timeout) || timeout < 3 || timeout > 60) {
      toast.error('Thời gian hết hạn phải từ 3 đến 60 phút.');
      return;
    }
    if (!Number.isFinite(minDep) || minDep < 0.1) {
      toast.error('Mức nạp tối thiểu phải từ 0.1 USDT trở lên.');
      return;
    }

    const payload: UsdtConfigSaveRequest = {
      isEnabled,
      exchangeRateVnd: rate,
      paymentTimeoutMinutes: Math.round(timeout),
      minDepositUsdt: minDep,
      bep20Enabled,
      bep20WalletAddress: bep20WalletAddress.trim(),
      bep20RpcUrl: bep20RpcUrl.trim(),
      trc20Enabled,
      trc20WalletAddress: trc20WalletAddress.trim(),
      trongridApiKey: trongridApiKey.trim() || undefined,
      binanceEnabled,
      binancePayId: binancePayId.trim(),
      binanceApiKey: binanceApiKey.trim() || undefined,
      binanceApiSecret: binanceApiSecret.trim() || undefined,
    };

    if (hasSensitiveChanges()) {
      setPendingPayload(payload);
      setAdminPassword('');
      setIsPasswordModalOpen(true);
      return;
    }

    await executeSave(payload);
  };

  const handleTest = async (network: 'BEP20' | 'TRC20' | 'BINANCE') => {
    setTestingNet(network);
    try {
      const res = await testConnection({
        network,
        walletAddress: network === 'BEP20' ? bep20WalletAddress.trim() : trc20WalletAddress.trim(),
        rpcUrl: network === 'BEP20' ? bep20RpcUrl.trim() : undefined,
        trongridApiKey: network === 'TRC20' ? (trongridApiKey.trim() || undefined) : undefined,
        binancePayId: network === 'BINANCE' ? binancePayId.trim() : undefined,
        binanceApiKey: network === 'BINANCE' ? (binanceApiKey.trim() || undefined) : undefined,
        binanceApiSecret: network === 'BINANCE' ? (binanceApiSecret.trim() || undefined) : undefined,
      }).unwrap();
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch (err: any) {
      toast.error(err?.data?.message || 'Kiểm tra kết nối thất bại.');
    } finally {
      setTestingNet(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
        <Loader2 className="animate-spin" size={20} />
        <span>Đang tải cấu hình thanh toán USDT...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 animate-in fade-in duration-300">
      {/* Cài đặt chung */}
      <div className="glass p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <Coins size={22} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Thanh Toán USDT Tự Động (0% Phí Trung Gian)</h3>
              <p className="text-xs text-slate-400">
                Nhận trực tiếp về ví cá nhân BEP20, TRON (TRC20) hoặc Binance Pay, tự khớp đơn theo số lẻ 4 chữ số.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-700/80">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 rounded"
            />
            <span className={`text-xs font-bold ${isEnabled ? 'text-emerald-400' : 'text-slate-400'}`}>
              {isEnabled ? 'Đang BẬT thanh toán USDT' : 'Đang TẮT thanh toán USDT'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Tỷ giá quy đổi (1 USDT = ? VND)
            </label>
            <input
              type="number"
              min={1000}
              step={100}
              value={exchangeRateVnd}
              onChange={(e) => setExchangeRateVnd(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              VD: 25500 → đơn 25,500đ quy đổi thành ~1.00xx USDT.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Clock size={13} className="text-blue-400" />
              Thời gian hết hạn (phút)
            </label>
            <input
              type="number"
              min={3}
              max={60}
              value={paymentTimeoutMinutes}
              onChange={(e) => setPaymentTimeoutMinutes(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Khuyên dùng 10 phút (giống mẫu).
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Nạp ví tối thiểu (USDT)
            </label>
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={minDepositUsdt}
              onChange={(e) => setMinDepositUsdt(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Áp dụng cho luồng Nạp USDT vào ví.
            </p>
          </div>
        </div>
      </div>

      {/* 3 Cổng thanh toán: BEP20, TRC20, Binance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: BEP20 */}
        <div className="glass p-5 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-emerald-400">🟢 Pay with BEP20</h4>
                <p className="text-[11px] text-slate-400">BNB Smart Chain (phí mạng rẻ nhất)</p>
              </div>
              <input
                type="checkbox"
                checked={bep20Enabled}
                onChange={(e) => setBep20Enabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Địa chỉ ví nhận BEP20 (0x...)
              </label>
              <input
                type="text"
                value={bep20WalletAddress}
                onChange={(e) => setBep20WalletAddress(e.target.value)}
                placeholder="0x9E05A2b4..."
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                BSC RPC URL (tùy chọn)
              </label>
              <input
                type="text"
                value={bep20RpcUrl}
                onChange={(e) => setBep20RpcUrl(e.target.value)}
                placeholder="https://bsc-rpc.publicnode.com"
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Khuyên dùng URL NodeReal/Alchemy riêng hoặc mặc định publicnode.com, tự dự phòng nhiều node.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={testingNet !== null}
            onClick={() => handleTest('BEP20')}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {testingNet === 'BEP20' ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />}
            <span>Kiểm tra kết nối BEP20</span>
          </button>
        </div>

        {/* Card 2: TRON TRC20 */}
        <div className="glass p-5 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-rose-400">🔴 Pay with TRON (TRC20)</h4>
                <p className="text-[11px] text-slate-400">Mạng TRON phổ biến nhất</p>
              </div>
              <input
                type="checkbox"
                checked={trc20Enabled}
                onChange={(e) => setTrc20Enabled(e.target.checked)}
                className="w-4 h-4 accent-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Địa chỉ ví nhận TRC20 (T...)
              </label>
              <input
                type="text"
                value={trc20WalletAddress}
                onChange={(e) => setTrc20WalletAddress(e.target.value)}
                placeholder="T..."
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                TronGrid API Key (tùy chọn, nên có)
              </label>
              <input
                type="password"
                value={trongridApiKey}
                onChange={(e) => setTrongridApiKey(e.target.value)}
                placeholder={
                  config?.hasTrongridApiKey
                    ? `Đã lưu (${config.trongridApiKeyMasked}) — để trống nếu giữ nguyên`
                    : 'Đăng ký miễn phí tại trongrid.io'
                }
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              {config?.hasTrongridApiKey && (
                <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                  <CheckCircle2 size={12} /> Đã mã hóa & lưu TronGrid API Key
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={testingNet !== null}
            onClick={() => handleTest('TRC20')}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {testingNet === 'TRC20' ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />}
            <span>Kiểm tra kết nối TRON</span>
          </button>
        </div>

        {/* Card 3: Binance Pay */}
        <div className="glass p-5 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-amber-400">🟡 Pay with Binance</h4>
                <p className="text-[11px] text-slate-400">Chuyển nội bộ Binance Pay (0 phí)</p>
              </div>
              <input
                type="checkbox"
                checked={binanceEnabled}
                onChange={(e) => setBinanceEnabled(e.target.checked)}
                className="w-4 h-4 accent-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Binance Pay ID (hiển thị cho khách)
              </label>
              <input
                type="text"
                value={binancePayId}
                onChange={(e) => setBinancePayId(e.target.value)}
                placeholder="VD: 512345678"
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Binance API Key (chỉ quyền Enable Reading)
              </label>
              <input
                type="password"
                value={binanceApiKey}
                onChange={(e) => setBinanceApiKey(e.target.value)}
                placeholder={
                  config?.hasBinanceApiKey
                    ? `Đã lưu (${config.binanceApiKeyMasked}) — để trống nếu giữ nguyên`
                    : 'Dán Binance API Key'
                }
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Binance Secret Key
              </label>
              <input
                type="password"
                value={binanceApiSecret}
                onChange={(e) => setBinanceApiSecret(e.target.value)}
                placeholder={
                  config?.hasBinanceApiSecret
                    ? 'Đã mã hóa & lưu — để trống nếu giữ nguyên'
                    : 'Dán Binance Secret Key'
                }
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={testingNet !== null}
            onClick={() => handleTest('BINANCE')}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {testingNet === 'BINANCE' ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />}
            <span>Kiểm tra kết nối Binance</span>
          </button>
        </div>
      </div>

      {/* Ghi chú bảo mật & nút lưu */}
      <div className="glass p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-slate-400">
          <Info size={16} className="text-blue-400 shrink-0 mt-0.5" />
          <p>
            Mọi API Key / Secret Key đều được mã hóa AES-256 trong database. Với Binance API Key, chỉ bật duy nhất quyền{' '}
            <strong className="text-slate-200">Enable Reading</strong> và tắt toàn bộ quyền rút tiền / giao dịch.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all shrink-0"
        >
          {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          <span>{isSaving ? 'Đang lưu...' : 'Lưu Cấu Hình USDT'}</span>
        </button>
      </div>

      {/* Modal xác nhận mật khẩu Admin khi thay đổi ví / API Key */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Xác Nhận Mật Khẩu Admin</h3>
                  <p className="text-[11px] text-slate-400">Thay đổi địa chỉ ví / khóa API USDT cần xác thực lại</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPasswordModalOpen(false);
                  setAdminPassword('');
                  setPendingPayload(null);
                }}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Lock size={14} className="text-emerald-400" />
                Mật khẩu tài khoản Admin hiện tại
              </label>
              <div className="relative">
                <input
                  type={showAdminPassword ? 'text' : 'password'}
                  autoFocus
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && adminPassword.trim() && pendingPayload) {
                      e.preventDefault();
                      executeSave({ ...pendingPayload, adminPassword });
                    }
                  }}
                  placeholder="Nhập mật khẩu Admin của bạn"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showAdminPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsPasswordModalOpen(false);
                  setAdminPassword('');
                  setPendingPayload(null);
                }}
                className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isSaving || !adminPassword.trim() || !pendingPayload}
                onClick={() => pendingPayload && executeSave({ ...pendingPayload, adminPassword })}
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2"
              >
                {isSaving ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                <span>{isSaving ? 'Đang lưu...' : 'Xác Nhận & Lưu'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
