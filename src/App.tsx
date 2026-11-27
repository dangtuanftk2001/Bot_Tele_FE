import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { useSelector } from 'react-redux';
import { RootState } from './store/store';
import { useGetMeQuery } from './api/userApi';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProductsPage = lazy(() => import('./pages/ProductsPage').then((m) => ({ default: m.ProductsPage })));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const AccountsPage = lazy(() => import('./pages/AccountsPage').then((m) => ({ default: m.AccountsPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const PaymentEventsPage = lazy(() => import('./pages/PaymentEventsPage').then((m) => ({ default: m.PaymentEventsPage })));
const CustomersPage = lazy(() => import('./pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const BroadcastPage = lazy(() => import('./pages/BroadcastPage').then((m) => ({ default: m.BroadcastPage })));
const AdminsPage = lazy(() => import('./pages/AdminsPage').then((m) => ({ default: m.AdminsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const VouchersPage = lazy(() => import('./pages/VouchersPage').then((m) => ({ default: m.VouchersPage })));
const SuppliersPage = lazy(() => import('./pages/SuppliersPage').then((m) => ({ default: m.SuppliersPage })));

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-[var(--bg-color)]">
    <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
  </div>
);

const RootRedirect = () => {
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const { data: meData } = useGetMeQuery(undefined, { skip: !isAuthenticated });
  const currentUser = meData || user;
  return <Navigate to={currentUser?.role === 'ADMIN' ? '/dashboard' : '/orders'} replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/accounts" element={<AccountsPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/payment-events" element={<PaymentEventsPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              
              {/* Admin Only Routes */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/vouchers" element={<VouchersPage />} />
                <Route path="/suppliers" element={<SuppliersPage />} />
                <Route path="/broadcast" element={<BroadcastPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/admins" element={<AdminsPage />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Toaster 
        position="top-right" 
        toastOptions={{
          className: 'glass text-white border border-slate-700',
          style: {
            background: '#1e293b',
            color: '#fff',
          },
        }} 
      />
    </BrowserRouter>
  )
}

export default App
