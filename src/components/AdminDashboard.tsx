import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Maximize2,
  Package,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  FILTER_OPTIONS,
  STORE_INFO,
  buildTelegramUrl,
  formatEtb,
  type ProductCategory,
  type ProductItem,
} from '../data/catalog';
import {
  computeOverallRatingSummary,
  deleteOrderAdmin,
  deleteProductOverride,
  deleteReview,
  fetchAllOrdersForAdmin,
  fetchOrderReceipt,
  saveProductOverride,
  saveStoreSettings,
  toggleReviewVerifiedAdmin,
  updateOrderStatusAdmin,
  type OrderReceiptRecord,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type ReviewRecord,
  type StoreSettingsRecord,
} from '../lib/storeService';
import { formatBytes, isSafeReceiptDataUrl } from '../lib/paymentScreenshot';
import type { TranslationStrings } from '../i18n/translations';
import type { GoogleSignInResult } from '../lib/firebase';
import { StarDisplay, VerifiedBadge } from './StarRating';
import { AdminLoginCard, AdminSecurityTab } from './AdminAccountPanels';

interface AdminDashboardProps {
  user: User | null;
  isAdmin: boolean;
  products: ProductItem[];
  overrideIds: Set<string>;
  settings: StoreSettingsRecord;
  reviews: ReviewRecord[];
  t: TranslationStrings;
  onClose: () => void;
  onSignIn: () => Promise<GoogleSignInResult>;
  onRefreshAuth: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onDataChanged: () => Promise<void>;
}

type AdminTab = 'overview' | 'orders' | 'products' | 'reviews' | 'settings' | 'security';
type StockFilter = 'all' | 'in_stock' | 'out_of_stock' | 'modified';

const ALL_STATUSES: OrderStatus[] = [
  'pending_payment',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending_payment: 'text-amber-300',
  confirmed: 'text-[#7aa4ff]',
  preparing: 'text-sky-300',
  ready: 'text-emerald-300',
  completed: 'text-emerald-400',
  cancelled: 'text-rose-300',
};

const STATUS_BAR: Record<OrderStatus, string> = {
  pending_payment: 'bg-amber-400/80',
  confirmed: 'bg-[#3d7bff]',
  preparing: 'bg-sky-400/80',
  ready: 'bg-emerald-400/80',
  completed: 'bg-emerald-500',
  cancelled: 'bg-rose-400/75',
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  telebirr: 'Telebirr',
  cbe_birr: 'CBE Birr',
  bank_transfer: 'Bank Transfer',
  cash_on_delivery: 'Cash on Delivery',
};

function formatTimestamp(ts?: { toMillis?: () => number } | null): string {
  const ms = ts?.toMillis?.();
  if (!ms) return '—';
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' | ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminDashboard({
  user,
  isAdmin,
  products,
  overrideIds,
  settings,
  reviews,
  t,
  onClose,
  onSignIn,
  onRefreshAuth,
  onSignOut,
  onDataChanged,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<OrderStatus>('pending_payment');
  const [drawerPaymentRef, setDrawerPaymentRef] = useState('');
  const [drawerAdminNote, setDrawerAdminNote] = useState('');
  const [savingOrderDetail, setSavingOrderDetail] = useState(false);
  const [orderReceipt, setOrderReceipt] = useState<OrderReceiptRecord | null>(null);
  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [receiptLightboxOpen, setReceiptLightboxOpen] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Products manager state
  const [prodSearch, setProdSearch] = useState('');
  const [prodCategoryFilter, setProdCategoryFilter] = useState<ProductCategory>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<Exclude<ProductCategory, 'all'>>('computers');
  const [editPrice, setEditPrice] = useState('');
  const [editAvailability, setEditAvailability] = useState('');
  const [editInStock, setEditInStock] = useState(true);
  const [editSummary, setEditSummary] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<Exclude<ProductCategory, 'all'>>('computers');
  const [newPrice, setNewPrice] = useState('15000');
  const [newAvailability, setNewAvailability] = useState('In Store · New');
  const [newSummary, setNewSummary] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');

  // Reviews moderation state
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewVerifiedFilter, setReviewVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [reviewBusyId, setReviewBusyId] = useState<string | null>(null);

  // Store settings form
  const [telebirrNumber, setTelebirrNumber] = useState(settings.telebirrNumber);
  const [telebirrName, setTelebirrName] = useState(settings.telebirrName);
  const [cbeAccount, setCbeAccount] = useState(settings.cbeAccount);
  const [cbeName, setCbeName] = useState(settings.cbeName);
  const [bankDetails, setBankDetails] = useState(settings.bankDetails);
  const [deliveryFeeEtb, setDeliveryFeeEtb] = useState(String(settings.deliveryFeeEtb));
  const [telegramUsername, setTelegramUsername] = useState(settings.telegramUsername);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setTelebirrNumber(settings.telebirrNumber);
    setTelebirrName(settings.telebirrName);
    setCbeAccount(settings.cbeAccount);
    setCbeName(settings.cbeName);
    setBankDetails(settings.bankDetails);
    setDeliveryFeeEtb(String(settings.deliveryFeeEtb));
    setTelegramUsername(settings.telegramUsername);
  }, [settings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (receiptLightboxOpen) {
        setReceiptLightboxOpen(false);
      } else if (selectedOrder) {
        setSelectedOrder(null);
      } else if (editingProduct) {
        setEditingProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receiptLightboxOpen, selectedOrder, editingProduct]);

  const notify = (msg: string) => {
    setFeedback(msg);
    setErrorMsg(null);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const loadOrders = async () => {
    if (!isAdmin) return;
    setLoadingOrders(true);
    setErrorMsg(null);
    try {
      const data = await fetchAllOrdersForAdmin();
      setOrders(data);
    } catch {
      setErrorMsg('Failed to load orders from Firestore.');
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadOrders();
    }
  }, [isAdmin]);

  const openOrderDrawer = async (order: OrderRecord) => {
    setSelectedOrder(order);
    setDrawerStatus(order.status);
    setDrawerPaymentRef(order.paymentRef ?? '');
    setDrawerAdminNote(order.adminNote ?? '');
    setOrderReceipt(null);
    setReceiptLightboxOpen(false);

    if (order.hasPaymentScreenshot) {
      setLoadingReceipt(true);
      try {
        const receipt = await fetchOrderReceipt(order.id);
        setOrderReceipt(receipt);
      } catch {
        setOrderReceipt(null);
      } finally {
        setLoadingReceipt(false);
      }
    } else {
      setLoadingReceipt(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q) ||
        (o.paymentRef ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, statusFilter]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCategoryFilter !== 'all' && p.category !== prodCategoryFilter) return false;
      if (stockFilter === 'in_stock' && p.inStock === false) return false;
      if (stockFilter === 'out_of_stock' && p.inStock !== false) return false;
      if (stockFilter === 'modified' && !overrideIds.has(p.id)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [products, prodSearch, prodCategoryFilter, stockFilter, overrideIds]);

  const filteredReviews = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();
    return reviews.filter((r) => {
      if (reviewVerifiedFilter === 'verified' && !r.verified) return false;
      if (reviewVerifiedFilter === 'unverified' && r.verified) return false;
      if (!q) return true;
      return (
        r.productName.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q) ||
        (r.title ?? '').toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewSearch, reviewVerifiedFilter]);

  const reviewSummary = useMemo(() => computeOverallRatingSummary(reviews), [reviews]);

  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const revenue = activeOrders.reduce((sum, o) => sum + o.totalEtb, 0);
    const pending = orders.filter((o) => o.status === 'pending_payment').length;
    const completed = orders.filter((o) => o.status === 'completed').length;
    const outOfStock = products.filter((p) => p.inStock === false);
    const avgOrderValue = activeOrders.length > 0 ? Math.round(revenue / activeOrders.length) : 0;

    const statusCounts: Record<OrderStatus, number> = {
      pending_payment: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
      cancelled: 0,
    };
    const paymentTotals: Record<PaymentMethod, { count: number; totalEtb: number }> = {
      telebirr: { count: 0, totalEtb: 0 },
      cbe_birr: { count: 0, totalEtb: 0 },
      bank_transfer: { count: 0, totalEtb: 0 },
      cash_on_delivery: { count: 0, totalEtb: 0 },
    };

    for (const o of orders) {
      statusCounts[o.status] += 1;
      if (o.status !== 'cancelled' && paymentTotals[o.paymentMethod]) {
        paymentTotals[o.paymentMethod].count += 1;
        paymentTotals[o.paymentMethod].totalEtb += o.totalEtb;
      }
    }

    return {
      revenue,
      totalOrders: orders.length,
      pending,
      completed,
      avgOrderValue,
      activeProducts: products.length - outOfStock.length,
      outOfStock,
      statusCounts,
      paymentTotals,
    };
  }, [orders, products]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatusAdmin(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
        setDrawerStatus(nextStatus);
      }
      notify(`Order status updated to ${t.orderStatus[nextStatus]}`);
    } catch {
      setErrorMsg('Could not update order status.');
    }
  };

  const handleSaveOrderDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrderDetail(true);
    setErrorMsg(null);
    try {
      await updateOrderStatusAdmin(
        selectedOrder.id,
        drawerStatus,
        drawerAdminNote,
        drawerPaymentRef,
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? {
                ...o,
                status: drawerStatus,
                adminNote: drawerAdminNote.trim(),
                paymentRef: drawerPaymentRef.trim(),
              }
            : o,
        ),
      );
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              status: drawerStatus,
              adminNote: drawerAdminNote.trim(),
              paymentRef: drawerPaymentRef.trim(),
            }
          : null,
      );
      notify(`Saved updates for ${selectedOrder.orderCode}.`);
    } catch {
      setErrorMsg('Could not save order details.');
    } finally {
      setSavingOrderDetail(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrderAdmin(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
      notify('Order removed.');
    } catch {
      setErrorMsg('Could not delete order.');
    }
  };

  const handleExportOrdersCsv = () => {
    if (filteredOrders.length === 0) return;
    const headers = [
      'Order Code',
      'Date',
      'Status',
      'Customer',
      'Phone',
      'Email',
      'Delivery',
      'Address',
      'Payment Method',
      'Payment Ref',
      'Items',
      'Subtotal ETB',
      'Delivery ETB',
      'Total ETB',
      'Customer Note',
      'Admin Note',
    ];
    const rows = filteredOrders.map((o) => [
      o.orderCode,
      formatTimestamp(o.createdAt),
      t.orderStatus[o.status],
      o.customerName,
      o.customerPhone,
      o.customerEmail,
      o.deliveryMethod,
      o.deliveryAddress ?? '',
      PAYMENT_LABELS[o.paymentMethod] ?? o.paymentMethod,
      o.paymentRef ?? '',
      o.itemsSummary,
      o.subtotalEtb,
      o.deliveryFeeEtb,
      o.totalEtb,
      o.note ?? '',
      o.adminNote ?? '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mebaset-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredOrders.length} orders to CSV.`);
  };

  const startEditProduct = (product: ProductItem) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditCategory(product.category);
    setEditPrice(String(product.priceEtb));
    setEditAvailability(product.availability);
    setEditInStock(product.inStock !== false);
    setEditSummary(product.summary);
    setEditImageUrl(product.imageUrl);
  };

  const handleSaveProductEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const numericPrice = Number(editPrice);
    if (editName.trim().length < 2 || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setErrorMsg('Enter a valid product name and ETB price.');
      return;
    }
    setSavingProduct(true);
    try {
      await saveProductOverride(editingProduct.id, {
        name: editName.trim(),
        category: editCategory,
        priceEtb: numericPrice,
        availability: editAvailability.trim() || 'In Store',
        inStock: editInStock,
        summary: editSummary.trim(),
        imageUrl: editImageUrl.trim(),
      });
      setEditingProduct(null);
      await onDataChanged();
      notify(`Saved ${editName.trim()} (${formatEtb(numericPrice)}).`);
    } catch {
      setErrorMsg('Could not save product update.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickRestock = async (product: ProductItem) => {
    try {
      await saveProductOverride(product.id, {
        name: product.name,
        category: product.category,
        priceEtb: product.priceEtb,
        availability: 'In Store',
        inStock: true,
        summary: product.summary,
        imageUrl: product.imageUrl,
      });
      await onDataChanged();
      notify(`${product.name} marked back in stock.`);
    } catch {
      setErrorMsg('Could not restock product.');
    }
  };

  const handleResetOverride = async (productId: string) => {
    try {
      await deleteProductOverride(productId);
      await onDataChanged();
      notify('Removed database override.');
    } catch {
      setErrorMsg('Could not reset product override.');
    }
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(newPrice);
    if (newName.trim().length < 2 || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setErrorMsg('Please provide a valid product name and ETB price.');
      return;
    }
    const slug = `${newName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)}-${Date.now().toString(36).slice(-4)}`;

    try {
      await saveProductOverride(slug, {
        name: newName.trim(),
        category: newCategory,
        priceEtb: numericPrice,
        availability: newAvailability.trim() || 'In Store · New',
        inStock: true,
        summary: newSummary.trim() || `${newName.trim()} available at Mebaset Computers.`,
        imageUrl:
          newImageUrl.trim() || '/src/assets/images/device_27inch_monitor_1798546991472.jpg',
      });
      setShowAddForm(false);
      setNewName('');
      setNewSummary('');
      setNewImageUrl('');
      await onDataChanged();
      notify(`Added ${newName.trim()} to storefront.`);
    } catch {
      setErrorMsg('Could not add new product.');
    }
  };

  const handleToggleReviewVerified = async (review: ReviewRecord) => {
    setReviewBusyId(review.id);
    setErrorMsg(null);
    try {
      await toggleReviewVerifiedAdmin(review.id, !review.verified);
      await onDataChanged();
      notify(
        !review.verified
          ? `Verified ${review.authorName}'s review.`
          : `Removed Verified badge from ${review.authorName}'s review.`,
      );
    } catch {
      setErrorMsg('Could not update review verification status.');
    } finally {
      setReviewBusyId(null);
    }
  };

  const handleDeleteReviewAdmin = async (reviewId: string) => {
    setReviewBusyId(reviewId);
    setErrorMsg(null);
    try {
      await deleteReview(reviewId);
      await onDataChanged();
      notify('Review removed.');
    } catch {
      setErrorMsg('Could not delete review.');
    } finally {
      setReviewBusyId(null);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setErrorMsg(null);
    try {
      await saveStoreSettings({
        telebirrNumber,
        telebirrName,
        cbeAccount,
        cbeName,
        bankDetails,
        deliveryFeeEtb: Number(deliveryFeeEtb) || 0,
        telegramUsername,
      });
      await onDataChanged();
      notify('Payment and delivery settings saved.');
    } catch {
      setErrorMsg('Could not save store settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeTone?: 'amber' | 'neutral';
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'orders',
      label: 'Orders',
      icon: ShoppingBag,
      badge: kpis.pending > 0 ? kpis.pending : orders.length || undefined,
      badgeTone: kpis.pending > 0 ? 'amber' : 'neutral',
    },
    { id: 'products', label: 'Products', icon: Package, badge: products.length },
    { id: 'reviews', label: 'Reviews', icon: Star, badge: reviews.length || undefined },
    { id: 'settings', label: 'Payments', icon: Settings },
    { id: 'security', label: 'Account', icon: KeyRound },
  ];

  const activeTabTitle: Record<AdminTab, string> = {
    overview: 'Store Overview',
    orders: 'Online Orders',
    products: 'Catalog & ETB Prices',
    reviews: 'Reviews Moderation',
    settings: 'Payment & Delivery Settings',
    security: 'Account & Security',
  };

  return (
    <div className="min-h-screen bg-[#0b0c0e] text-[#eef0f3]">
      {/* Unauthenticated / Non-Admin Gate */}
      {!user || !isAdmin ? (
        <>
          <header className="border-b border-white/10 bg-[#0b0c0e]/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-8">
              <button
                type="button"
                onClick={onClose}
                className="font-label inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white whitespace-nowrap sm:px-4"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden min-[380px]:inline">Storefront</span>
              </button>
              <div className="flex min-w-0 items-center gap-2">
                <img
                  src="/assets/mebaset-logo.png"
                  alt="Mebaset Computers logo"
                  width={32}
                  height={32}
                  className="h-8 w-8 shrink-0 rounded-full object-contain"
                />
                <span className="font-display truncate text-base font-bold tracking-[0.06em] uppercase sm:text-lg">
                  {STORE_INFO.name} Admin
                </span>
              </div>
              {user ? (
                <button
                  type="button"
                  onClick={() => onSignOut()}
                  aria-label={t.signOut}
                  className="font-label inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold tracking-wider text-rose-200 uppercase hover:bg-rose-500/20 hover:text-white whitespace-nowrap sm:px-4"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden min-[400px]:inline">{t.signOut}</span>
                </button>
              ) : (
                <span className="w-10 shrink-0 sm:w-20" aria-hidden="true" />
              )}
            </div>
          </header>

          <main className="mx-auto max-w-md px-5 py-14 sm:py-20">
            <AdminLoginCard
              user={user}
              onGoogleSignIn={onSignIn}
              onRefreshAuth={onRefreshAuth}
              onSignOut={onSignOut}
            />
          </main>
        </>
      ) : (
        <div className="flex min-h-screen flex-col lg:flex-row">
          {/* Desktop Left Rail Sidebar */}
          <aside className="hidden w-64 shrink-0 flex-col border-e border-white/10 bg-[#0d0e11] lg:flex">
            <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
              <img
                src="/assets/mebaset-logo.png"
                alt="Mebaset Computers logo"
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-full object-contain"
              />
              <div className="min-w-0">
                <p className="font-display text-lg font-bold leading-none tracking-[0.06em] uppercase">
                  Mebaset
                </p>
                <p className="font-label mt-0.5 text-[10px] font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
                  Store Console
                </p>
              </div>
            </div>

            <nav aria-label="Admin sections" className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-start text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#3d7bff] text-white'
                        : 'text-[#a8adb8] hover:bg-white/[0.05] hover:text-[#eef0f3]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`font-mono-tech text-[11px] tabular-nums ${
                          active
                            ? 'text-white/90'
                            : item.badgeTone === 'amber'
                              ? 'text-amber-300'
                              : 'text-[#8d929b]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="space-y-3 border-t border-white/10 p-4">
              <div className="min-w-0">
                <p className="font-label text-[10px] font-semibold tracking-[0.14em] text-[#8d929b] uppercase">
                  Signed in
                </p>
                <p className="mt-0.5 truncate text-xs text-[#eef0f3]">{user.email}</p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="font-label inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/15 px-3 py-2 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Storefront</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSignOut()}
                  className="font-label inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold tracking-wider text-rose-200 uppercase transition-colors hover:bg-rose-500/20 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Top Workspace Header */}
            <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0c0e]/92 backdrop-blur-md">
              <div className="flex h-16 items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-8">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Back to storefront"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#eef0f3] lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <h1 className="font-display truncate text-xl font-bold leading-none tracking-tight uppercase sm:text-[1.75rem]">
                      {activeTabTitle[tab]}
                    </h1>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await Promise.all([loadOrders(), onDataChanged()]);
                      notify('Dashboard refreshed.');
                    }}
                    aria-label="Refresh dashboard"
                    className="font-label inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-[#121317] px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] whitespace-nowrap sm:px-3.5"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="font-label hidden min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#3d7bff] px-4 py-1.5 text-[11px] font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] sm:inline-flex whitespace-nowrap"
                  >
                    <span>View Store</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSignOut()}
                    aria-label={t.signOut}
                    title={t.signOut}
                    className="font-label inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-rose-200 uppercase transition-colors hover:bg-rose-500/20 hover:text-white lg:hidden whitespace-nowrap sm:px-3.5"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden min-[420px]:inline">{t.signOut}</span>
                  </button>
                </div>
              </div>

              {/* Mobile / Tablet Horizontal Tab Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-t border-white/10 px-3.5 py-2.5 sm:px-8 lg:hidden">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`font-label inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold tracking-wider uppercase whitespace-nowrap ${
                        active
                          ? 'bg-[#3d7bff] text-white'
                          : 'border border-white/12 bg-[#121317] text-[#a8adb8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                      {typeof item.badge === 'number' && (
                        <span className="font-mono-tech opacity-80">{item.badge}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1260px] flex-1 space-y-6 px-5 py-6 sm:px-8 sm:py-8">
              {feedback && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{feedback}</span>
                </div>
              )}
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  {/* Primary KPI Row */}
                  <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <div className="rounded-2xl border border-white/10 bg-[#121317] p-5">
                      <p className="font-label text-[11px] font-semibold tracking-[0.14em] text-[#8d929b] uppercase">
                        Active Revenue
                      </p>
                      <p className="font-mono-tech mt-2 text-2xl font-semibold text-[#7aa4ff] tabular-nums">
                        {formatEtb(kpis.revenue)}
                      </p>
                      <p className="mt-1 font-mono-tech text-[11px] text-[#8d929b] tabular-nums">
                        Avg {formatEtb(kpis.avgOrderValue)} / order
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter(kpis.pending > 0 ? 'pending_payment' : 'all');
                        setTab('orders');
                      }}
                      className="cursor-pointer rounded-2xl border border-white/10 bg-[#121317] p-5 text-start transition-colors hover:border-[#7aa4ff]/50"
                    >
                      <p className="font-label text-[11px] font-semibold tracking-[0.14em] text-[#8d929b] uppercase">
                        Pending Payment
                      </p>
                      <p className="font-mono-tech mt-2 text-2xl font-semibold text-amber-300 tabular-nums">
                        {kpis.pending}
                      </p>
                      <p className="mt-1 text-[11px] text-[#8d929b]">
                        {kpis.totalOrders} total orders
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStockFilter(kpis.outOfStock.length > 0 ? 'out_of_stock' : 'all');
                        setTab('products');
                      }}
                      className="cursor-pointer rounded-2xl border border-white/10 bg-[#121317] p-5 text-start transition-colors hover:border-[#7aa4ff]/50"
                    >
                      <p className="font-label text-[11px] font-semibold tracking-[0.14em] text-[#8d929b] uppercase">
                        Catalog In Stock
                      </p>
                      <p className="font-mono-tech mt-2 text-2xl font-semibold text-emerald-300 tabular-nums">
                        {kpis.activeProducts}
                        <span className="text-sm font-normal text-[#8d929b]">
                          /{products.length}
                        </span>
                      </p>
                      <p className="mt-1 text-[11px] text-[#8d929b]">
                        {overrideIds.size} saved in database
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('reviews')}
                      className="cursor-pointer rounded-2xl border border-white/10 bg-[#121317] p-5 text-start transition-colors hover:border-[#7aa4ff]/50"
                    >
                      <p className="font-label text-[11px] font-semibold tracking-[0.14em] text-[#8d929b] uppercase">
                        Customer Rating
                      </p>
                      <p className="font-mono-tech mt-2 text-2xl font-semibold text-[#eef0f3] tabular-nums">
                        {reviewSummary.count > 0 ? `${reviewSummary.average.toFixed(1)} / 5` : '—'}
                      </p>
                      <p className="mt-1 text-[11px] text-[#7aa4ff]">
                        {reviewSummary.verifiedCount} verified of {reviewSummary.count}
                      </p>
                    </button>
                  </div>

                  {/* Order Status & Payment Breakdown */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-2xl border border-white/10 bg-[#121317] p-6 lg:col-span-7">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-bold uppercase">
                          Order Pipeline
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="font-label inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold tracking-wider text-[#7aa4ff] uppercase hover:text-white"
                        >
                          <span>Manage All</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-5 space-y-3">
                        {ALL_STATUSES.map((status) => {
                          const count = kpis.statusCounts[status];
                          const pct =
                            kpis.totalOrders > 0 ? Math.round((count / kpis.totalOrders) * 100) : 0;
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() => {
                                setStatusFilter(status);
                                setTab('orders');
                              }}
                              className="group flex w-full cursor-pointer items-center gap-3 text-start text-xs"
                            >
                              <span
                                className={`w-32 shrink-0 font-medium ${STATUS_BADGE[status]}`}
                              >
                                {t.orderStatus[status]}
                              </span>
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${STATUS_BAR[status]}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono-tech w-12 text-end text-[#eef0f3] tabular-nums">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#121317] p-6 lg:col-span-5">
                      <h2 className="font-display text-xl font-bold uppercase">
                        Payment Method Mix
                      </h2>
                      <p className="mt-1 text-xs text-[#8d929b]">
                        Active (non-cancelled) order volume by method.
                      </p>

                      <div className="mt-5 space-y-3.5">
                        {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => {
                          const entry = kpis.paymentTotals[method];
                          const pct =
                            kpis.revenue > 0
                              ? Math.round((entry.totalEtb / kpis.revenue) * 100)
                              : 0;
                          return (
                            <div
                              key={method}
                              className="flex items-center justify-between gap-3 border-b border-white/8 pb-3 last:border-b-0 last:pb-0"
                            >
                              <div>
                                <p className="text-sm font-medium text-[#eef0f3]">
                                  {PAYMENT_LABELS[method]}
                                </p>
                                <p className="font-mono-tech text-[11px] text-[#8d929b] tabular-nums">
                                  {entry.count} {entry.count === 1 ? 'order' : 'orders'} · {pct}%
                                </p>
                              </div>
                              <p className="font-mono-tech text-sm font-semibold text-[#7aa4ff] tabular-nums">
                                {formatEtb(entry.totalEtb)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Recent Orders & Stock Alerts */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-2xl border border-white/10 bg-[#121317] p-6 lg:col-span-7">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-bold uppercase">
                          Recent Orders
                        </h2>
                        <span className="font-mono-tech text-[11px] text-[#8d929b] tabular-nums">
                          Latest {Math.min(5, orders.length)}
                        </span>
                      </div>

                      {orders.length === 0 ? (
                        <p className="mt-6 text-sm text-[#8d929b]">
                          No online orders submitted yet. Orders placed via the checkout drawer will
                          appear here live.
                        </p>
                      ) : (
                        <div className="mt-4 divide-y divide-white/8">
                          {orders.slice(0, 5).map((order) => (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => openOrderDrawer(order)}
                              className="flex w-full cursor-pointer items-center justify-between gap-4 py-3 text-start transition-colors hover:bg-white/[0.03]"
                            >
                              <div className="min-w-0">
                                <p className="flex items-center gap-2 text-sm font-medium text-[#eef0f3]">
                                  <span className="font-mono-tech text-[#7aa4ff]">
                                    {order.orderCode}
                                  </span>
                                  <span className="truncate">{order.customerName}</span>
                                </p>
                                <p className="mt-0.5 text-xs text-[#8d929b]">
                                  {formatTimestamp(order.createdAt)} ·{' '}
                                  <span className={STATUS_BADGE[order.status]}>
                                    {t.orderStatus[order.status]}
                                  </span>
                                </p>
                              </div>
                              <span className="font-mono-tech text-sm font-semibold text-[#eef0f3] whitespace-nowrap shrink-0 tabular-nums">
                                {formatEtb(order.totalEtb)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#121317] p-6 lg:col-span-5">
                      <h2 className="font-display text-xl font-bold uppercase">
                        Inventory Alerts
                      </h2>
                      {kpis.outOfStock.length === 0 ? (
                        <div className="mt-6 flex items-start gap-3">
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                          <p className="text-sm text-[#a8adb8]">
                            All {products.length} catalog items are currently marked in stock.
                          </p>
                        </div>
                      ) : (
                        <div className="mt-4 divide-y divide-white/8">
                          {kpis.outOfStock.slice(0, 6).map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-[#eef0f3]">
                                  {item.name}
                                </p>
                                <p className="font-mono-tech text-[11px] text-rose-300">
                                  Out of stock · {formatEtb(item.priceEtb)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleQuickRestock(item)}
                                className="font-label cursor-pointer rounded-full border border-emerald-500/40 px-3 py-1 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase transition-colors hover:bg-emerald-500/15 whitespace-nowrap shrink-0"
                              >
                                Restock
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {tab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full sm:w-80">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d929b]" />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search code, phone, email, item..."
                        className="w-full rounded-full border border-white/15 bg-[#121317] py-2 pr-4 pl-10 text-sm text-[#eef0f3] placeholder:text-[#8d929b] focus:border-[#7aa4ff] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
                        className="cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-2 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      >
                        <option value="all">All Statuses ({orders.length})</option>
                        {ALL_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {t.orderStatus[s]} ({kpis.statusCounts[s]})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={filteredOrders.length === 0}
                        onClick={handleExportOrdersCsv}
                        className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-[#121317] px-3.5 py-2 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export CSV</span>
                      </button>
                    </div>
                  </div>

                  {loadingOrders ? (
                    <div className="space-y-3">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="h-16 rounded-2xl bg-white/[0.04]" />
                      ))}
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#121317] py-16 text-center">
                      <ShoppingBag className="mx-auto h-9 w-9 text-[#8d929b]" strokeWidth={1.4} />
                      <p className="font-display mt-3 text-2xl font-bold uppercase">
                        No Orders Found
                      </p>
                      <p className="mt-1 text-xs text-[#8d929b]">
                        Online customer orders submitted at checkout will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121317]">
                      <table className="w-full min-w-[820px] text-left text-xs">
                        <thead className="border-b border-white/10 bg-[#0f1014] text-[#8d929b]">
                          <tr>
                            <th className="px-4 py-3 font-medium">Order</th>
                            <th className="px-4 py-3 font-medium">Customer</th>
                            <th className="px-4 py-3 font-medium">Items</th>
                            <th className="px-4 py-3 font-medium">Payment</th>
                            <th className="px-4 py-3 text-right font-medium">Total</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/8">
                          {filteredOrders.map((order) => (
                            <tr key={order.id} className="hover:bg-white/[0.03]">
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => openOrderDrawer(order)}
                                  className="cursor-pointer text-start font-mono-tech font-semibold text-[#7aa4ff] hover:text-white"
                                >
                                  {order.orderCode}
                                </button>
                                <p className="mt-0.5 text-[10px] text-[#8d929b]">
                                  {formatTimestamp(order.createdAt)}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#eef0f3]">{order.customerName}</p>
                                <p className="font-mono-tech text-[#8d929b]">
                                  {order.customerPhone}
                                </p>
                              </td>
                              <td className="max-w-[240px] px-4 py-3">
                                <p className="line-clamp-2 whitespace-pre-line text-[#a8adb8]">
                                  {order.itemsSummary}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-[#eef0f3]">
                                  {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
                                </p>
                                {order.paymentRef && (
                                  <p className="font-mono-tech text-[11px] text-[#7aa4ff]">
                                    {order.paymentRef}
                                  </p>
                                )}
                                {order.hasPaymentScreenshot && (
                                  <button
                                    type="button"
                                    onClick={() => openOrderDrawer(order)}
                                    className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[10px] font-medium text-emerald-300 hover:text-white"
                                  >
                                    <ImageIcon className="h-3 w-3" />
                                    <span>Receipt</span>
                                  </button>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right font-mono-tech font-semibold text-[#7aa4ff] tabular-nums">
                                {formatEtb(order.totalEtb)}
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={order.status}
                                  onChange={(e) =>
                                    handleStatusChange(order.id, e.target.value as OrderStatus)
                                  }
                                  className={`cursor-pointer rounded-lg border border-white/15 bg-[#0b0c0e] px-2.5 py-1 text-xs font-medium focus:border-[#7aa4ff] focus:outline-none ${STATUS_BADGE[order.status]}`}
                                >
                                  {ALL_STATUSES.map((s) => (
                                    <option key={s} value={s} className="text-white">
                                      {t.orderStatus[s]}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openOrderDrawer(order)}
                                    aria-label={`Inspect order ${order.orderCode}`}
                                    className="cursor-pointer rounded-lg p-1.5 text-[#a8adb8] hover:bg-white/[0.06] hover:text-white"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(order.id)}
                                    aria-label={`Delete order ${order.orderCode}`}
                                    className="cursor-pointer rounded-lg p-1.5 text-[#8d929b] hover:bg-white/[0.06] hover:text-rose-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* PRODUCTS & ETB PRICING TAB */}
              {tab === 'products' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d929b]" />
                        <input
                          type="search"
                          value={prodSearch}
                          onChange={(e) => setProdSearch(e.target.value)}
                          placeholder="Filter products..."
                          className="w-full rounded-full border border-white/15 bg-[#121317] py-2 pr-4 pl-10 text-sm text-[#eef0f3] placeholder:text-[#8d929b] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>

                      <select
                        aria-label="Filter products by category"
                        value={prodCategoryFilter}
                        onChange={(e) =>
                          setProdCategoryFilter(e.target.value as ProductCategory)
                        }
                        className="cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-2 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      >
                        {FILTER_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Filter products by stock"
                        value={stockFilter}
                        onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                        className="cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-2 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      >
                        <option value="all">All Stock ({products.length})</option>
                        <option value="in_stock">In Stock ({kpis.activeProducts})</option>
                        <option value="out_of_stock">
                          Out of Stock ({kpis.outOfStock.length})
                        </option>
                        <option value="modified">Modified in DB ({overrideIds.size})</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddForm((v) => !v)}
                      className="font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#3d7bff] px-5 py-2 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{showAddForm ? 'Cancel' : 'Add Product'}</span>
                    </button>
                  </div>

                  {showAddForm && (
                    <form
                      onSubmit={handleAddProduct}
                      className="grid gap-4 rounded-2xl border border-white/12 bg-[#121317] p-5 sm:grid-cols-2 lg:grid-cols-3"
                    >
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Product name *"
                        className="rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      />
                      <select
                        value={newCategory}
                        onChange={(e) =>
                          setNewCategory(e.target.value as Exclude<ProductCategory, 'all'>)
                        }
                        className="rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      >
                        {FILTER_OPTIONS.filter((o) => o.id !== 'all').map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        required
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="Price (ETB) *"
                        className="font-mono-tech rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newAvailability}
                        onChange={(e) => setNewAvailability(e.target.value)}
                        placeholder="Status (e.g. In Store · New)"
                        className="rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        placeholder="Image URL (optional)"
                        className="rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newSummary}
                        onChange={(e) => setNewSummary(e.target.value)}
                        placeholder="Short description"
                        className="rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      />
                      <div className="sm:col-span-2 lg:col-span-3">
                        <button
                          type="submit"
                          className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5]"
                        >
                          <Save className="h-4 w-4" />
                          <span>Save Product to Store</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121317]">
                    <table className="w-full min-w-[740px] text-left text-xs">
                      <thead className="border-b border-white/10 bg-[#0f1014] text-[#8d929b]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Product</th>
                          <th className="px-4 py-3 font-medium">Category</th>
                          <th className="px-4 py-3 font-medium">Stock Status</th>
                          <th className="px-4 py-3 text-right font-medium">Price (ETB)</th>
                          <th className="px-4 py-3 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/8">
                        {filteredProducts.map((product) => {
                          const isOverridden = overrideIds.has(product.id);
                          return (
                            <tr key={product.id} className="hover:bg-white/[0.03]">
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                    className="h-10 w-12 rounded-lg border border-white/10 bg-[#0b0c0e] object-cover shrink-0"
                                    loading="lazy"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-[#eef0f3]">
                                      {product.name}
                                    </p>
                                    {isOverridden && (
                                      <p className="text-[11px] text-[#7aa4ff]">
                                        Saved in database
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-[#8d929b]">
                                {product.categoryLabel}
                              </td>
                              <td className="px-4 py-2.5">
                                <span
                                  className={
                                    product.inStock === false
                                      ? 'text-rose-300'
                                      : 'text-emerald-300'
                                  }
                                >
                                  {product.inStock === false
                                    ? t.outOfStock
                                    : product.availability}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono-tech font-semibold text-[#7aa4ff] tabular-nums">
                                {formatEtb(product.priceEtb)}
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="inline-flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => startEditProduct(product)}
                                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#7aa4ff] hover:text-white"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </button>
                                  {isOverridden && (
                                    <button
                                      type="button"
                                      onClick={() => handleResetOverride(product.id)}
                                      className="cursor-pointer text-xs text-[#8d929b] hover:text-rose-300"
                                    >
                                      Reset
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* REVIEWS MODERATION TAB */}
              {tab === 'reviews' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d929b]" />
                        <input
                          type="search"
                          value={reviewSearch}
                          onChange={(e) => setReviewSearch(e.target.value)}
                          placeholder="Search product, author, text..."
                          className="w-full rounded-full border border-white/15 bg-[#121317] py-2 pr-4 pl-10 text-sm text-[#eef0f3] placeholder:text-[#8d929b] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>

                      <select
                        value={reviewVerifiedFilter}
                        onChange={(e) =>
                          setReviewVerifiedFilter(
                            e.target.value as 'all' | 'verified' | 'unverified',
                          )
                        }
                        className="cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-2 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      >
                        <option value="all">All Reviews ({reviews.length})</option>
                        <option value="verified">
                          Verified Only ({reviewSummary.verifiedCount})
                        </option>
                        <option value="unverified">
                          Unverified Only ({reviews.length - reviewSummary.verifiedCount})
                        </option>
                      </select>
                    </div>

                    {reviewSummary.count > 0 && (
                      <StarDisplay
                        rating={reviewSummary.average}
                        size="sm"
                        showValue
                        count={reviewSummary.count}
                      />
                    )}
                  </div>

                  {filteredReviews.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#121317] py-16 text-center">
                      <Star className="mx-auto h-9 w-9 text-[#8d929b]" strokeWidth={1.4} />
                      <p className="font-display mt-3 text-2xl font-bold uppercase">
                        No Reviews Found
                      </p>
                      <p className="mt-1 text-xs text-[#8d929b]">
                        Customer reviews submitted from the catalog or product drawer will appear
                        here.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121317]">
                      <table className="w-full min-w-[760px] text-left text-xs">
                        <thead className="border-b border-white/10 bg-[#0f1014] text-[#8d929b]">
                          <tr>
                            <th className="px-4 py-3 font-medium">Product</th>
                            <th className="px-4 py-3 font-medium">Author</th>
                            <th className="px-4 py-3 font-medium">Rating</th>
                            <th className="px-4 py-3 font-medium">Review</th>
                            <th className="px-4 py-3 font-medium">Verification</th>
                            <th className="px-4 py-3 text-right font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/8">
                          {filteredReviews.map((review) => (
                            <tr key={review.id} className="hover:bg-white/[0.03]">
                              <td className="px-4 py-3 font-medium text-[#eef0f3]">
                                {review.productName}
                              </td>
                              <td className="px-4 py-3 text-[#a8adb8]">{review.authorName}</td>
                              <td className="px-4 py-3">
                                <StarDisplay rating={review.rating} size="xs" showValue />
                              </td>
                              <td className="max-w-[280px] px-4 py-3">
                                {review.title && (
                                  <p className="font-medium text-[#eef0f3]">{review.title}</p>
                                )}
                                <p className="line-clamp-2 text-[#8d929b]">{review.comment}</p>
                              </td>
                              <td className="px-4 py-3">
                                {review.verified ? (
                                  <div>
                                    <VerifiedBadge compact />
                                    {review.verifiedOrderId && (
                                      <p className="mt-0.5 font-mono-tech text-[10px] text-[#8d929b]">
                                        {review.verifiedOrderId.toUpperCase()}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[#8d929b]">Unverified</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={reviewBusyId === review.id}
                                    onClick={() => handleToggleReviewVerified(review)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-[#7aa4ff] hover:border-[#7aa4ff] hover:text-white disabled:opacity-50"
                                  >
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                    <span>{review.verified ? 'Unverify' : 'Verify'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={reviewBusyId === review.id}
                                    onClick={() => handleDeleteReviewAdmin(review.id)}
                                    aria-label={`Delete review by ${review.authorName}`}
                                    className="cursor-pointer rounded-lg p-1.5 text-[#8d929b] hover:bg-white/[0.06] hover:text-rose-300 disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* PAYMENT & DELIVERY SETTINGS TAB */}
              {tab === 'settings' && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleSaveSettings}
                    className="space-y-5 rounded-2xl border border-white/10 bg-[#121317] p-6 lg:col-span-7"
                  >
                    <div>
                      <h2 className="font-display text-2xl font-bold uppercase">
                        Payment Ways &amp; Delivery
                      </h2>
                      <p className="mt-1 text-xs text-[#8d929b]">
                        Updates appear live to shoppers inside the online checkout drawer.
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                          Telebirr Phone Number
                        </label>
                        <input
                          type="text"
                          value={telebirrNumber}
                          onChange={(e) => setTelebirrNumber(e.target.value)}
                          className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                          Telebirr Account Name
                        </label>
                        <input
                          type="text"
                          value={telebirrName}
                          onChange={(e) => setTelebirrName(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                          CBE Account Number
                        </label>
                        <input
                          type="text"
                          value={cbeAccount}
                          onChange={(e) => setCbeAccount(e.target.value)}
                          className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                          CBE Account Holder
                        </label>
                        <input
                          type="text"
                          value={cbeName}
                          onChange={(e) => setCbeName(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                        Other Bank Transfer Instructions
                      </label>
                      <input
                        type="text"
                        value={bankDetails}
                        onChange={(e) => setBankDetails(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                          Local Delivery Fee (ETB)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={deliveryFeeEtb}
                          onChange={(e) => setDeliveryFeeEtb(e.target.value)}
                          className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                          Telegram Username (no @)
                        </label>
                        <input
                          type="text"
                          value={telegramUsername}
                          onChange={(e) => setTelegramUsername(e.target.value)}
                          className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-7 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
                    </button>
                  </form>

                  {/* Live Checkout Preview */}
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-[#121317] p-6 lg:col-span-5">
                    <p className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
                      Live Checkout Preview
                    </p>
                    <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
                      <div>
                        <p className="text-[#8d929b]">Telebirr</p>
                        <p className="font-mono-tech mt-0.5 text-sm font-medium text-[#eef0f3]">
                          {telebirrNumber || '—'}
                        </p>
                        <p className="text-[#a8adb8]">{telebirrName || '—'}</p>
                      </div>
                      <div className="border-t border-white/8 pt-3">
                        <p className="text-[#8d929b]">CBE Birr / Bank</p>
                        <p className="font-mono-tech mt-0.5 text-sm font-medium text-[#eef0f3]">
                          {cbeAccount || '—'}
                        </p>
                        <p className="text-[#a8adb8]">{cbeName || '—'}</p>
                      </div>
                      <div className="border-t border-white/8 pt-3">
                        <p className="text-[#8d929b]">Other Banks</p>
                        <p className="mt-0.5 text-[#a8adb8]">{bankDetails || '—'}</p>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/8 pt-3">
                        <span className="text-[#8d929b]">Local Delivery</span>
                        <span className="font-mono-tech font-semibold text-[#7aa4ff]">
                          {formatEtb(Number(deliveryFeeEtb) || 0)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/8 pt-3">
                        <span className="text-[#8d929b]">Telegram Handle</span>
                        <span className="font-mono-tech text-[#eef0f3]">
                          @{telegramUsername.replace(/^@/, '') || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ACCOUNT & SECURITY TAB */}
              {tab === 'security' && (
                <AdminSecurityTab
                  user={user}
                  onRefreshAuth={onRefreshAuth}
                  onSignOut={onSignOut}
                  signOutLabel={t.signOut}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Order Details Slide-Over Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-order-title"
          onClick={() => setSelectedOrder(null)}
        >
          <aside
            className="drawer-enter flex h-full w-full max-w-lg flex-col border-s border-white/10 bg-[#101114] shadow-[-24px_0_70px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <p className="font-label text-[10px] font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
                  Order Details
                </p>
                <h2
                  id="admin-order-title"
                  className="font-mono-tech text-lg font-semibold text-[#eef0f3]"
                >
                  {selectedOrder.orderCode}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#eef0f3] hover:border-[#7aa4ff]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveOrderDetails}
              className="flex flex-1 flex-col overflow-y-auto px-6 py-5 space-y-5"
            >
              <div className="space-y-2 border-b border-white/10 pb-4 text-xs">
                <p className="text-sm font-semibold text-[#eef0f3]">
                  {selectedOrder.customerName}
                </p>
                <p className="flex items-center gap-2 font-mono-tech text-[#a8adb8]">
                  <Phone className="h-3.5 w-3.5 text-[#7aa4ff]" />
                  <span>{selectedOrder.customerPhone}</span>
                </p>
                <p className="text-[#8d929b]">{selectedOrder.customerEmail}</p>
                <p className="flex items-start gap-2 pt-1 text-[#a8adb8]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7aa4ff]" />
                  <span>
                    {selectedOrder.deliveryMethod === 'delivery'
                      ? selectedOrder.deliveryAddress || 'Bale Robe local delivery'
                      : 'In-store pickup — Bale Robe Market Center'}
                  </span>
                </p>
              </div>

              <div className="border-b border-white/10 pb-4">
                <p className="font-label text-[11px] font-semibold tracking-[0.14em] text-[#8d929b] uppercase">
                  Items ({selectedOrder.itemCount})
                </p>
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#eef0f3]">
                  {selectedOrder.itemsSummary}
                </p>
                <div className="mt-3 space-y-1 border-t border-white/8 pt-3 text-xs">
                  <div className="flex justify-between text-[#8d929b]">
                    <span>Subtotal</span>
                    <span className="font-mono-tech tabular-nums">
                      {formatEtb(selectedOrder.subtotalEtb)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8d929b]">
                    <span>Delivery</span>
                    <span className="font-mono-tech tabular-nums">
                      {formatEtb(selectedOrder.deliveryFeeEtb)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm font-semibold text-[#7aa4ff]">
                    <span>Total</span>
                    <span className="font-mono-tech tabular-nums">
                      {formatEtb(selectedOrder.totalEtb)}
                    </span>
                  </div>
                </div>
              </div>

              {selectedOrder.note && (
                <div className="rounded-xl border border-white/10 bg-[#121317] p-3.5 text-xs">
                  <p className="font-label text-[10px] font-semibold tracking-wider text-[#8d929b] uppercase">
                    Customer Note
                  </p>
                  <p className="mt-1 text-[#eef0f3]">{selectedOrder.note}</p>
                </div>
              )}

              {selectedOrder.paymentMethod !== 'cash_on_delivery' && (
                <div className="rounded-xl border border-white/10 bg-[#121317] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-label flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#a8adb8] uppercase">
                      <ImageIcon className="h-3.5 w-3.5 text-[#7aa4ff]" />
                      <span>Payment Screenshot</span>
                    </p>
                    {orderReceipt && isSafeReceiptDataUrl(orderReceipt.imageData) && (
                      <a
                        href={orderReceipt.imageData}
                        download={`${selectedOrder.orderCode}-receipt.jpg`}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7aa4ff] hover:text-white"
                      >
                        <Download className="h-3 w-3" />
                        <span>Download</span>
                      </a>
                    )}
                  </div>

                  {loadingReceipt ? (
                    <div className="mt-3 h-36 rounded-lg bg-white/[0.05]" />
                  ) : orderReceipt && isSafeReceiptDataUrl(orderReceipt.imageData) ? (
                    <div className="mt-3 space-y-2">
                      <button
                        type="button"
                        onClick={() => setReceiptLightboxOpen(true)}
                        className="group relative block w-full cursor-pointer overflow-hidden rounded-lg border border-white/10 bg-[#0b0c0e]"
                      >
                        <img
                          src={orderReceipt.imageData}
                          alt={`Payment receipt for order ${selectedOrder.orderCode}`}
                          className="max-h-56 w-full object-contain"
                        />
                        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-medium text-white opacity-90 transition-opacity group-hover:opacity-100">
                          <Maximize2 className="h-3 w-3" />
                          <span>Enlarge</span>
                        </span>
                      </button>
                      <p className="text-[11px] text-[#8d929b]">
                        {orderReceipt.fileName || 'payment-receipt.jpg'} ·{' '}
                        {formatBytes(orderReceipt.sizeBytes)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-[#8d929b]">
                      {selectedOrder.hasPaymentScreenshot
                        ? 'Receipt screenshot could not be loaded.'
                        : 'No payment screenshot uploaded by the customer yet.'}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                    Order Status
                  </label>
                  <select
                    value={drawerStatus}
                    onChange={(e) => setDrawerStatus(e.target.value as OrderStatus)}
                    className={`w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2.5 text-sm font-medium focus:border-[#7aa4ff] focus:outline-none ${STATUS_BADGE[drawerStatus]}`}
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s} className="text-white">
                        {t.orderStatus[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                    Payment Reference ({PAYMENT_LABELS[selectedOrder.paymentMethod]})
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={drawerPaymentRef}
                    onChange={(e) => setDrawerPaymentRef(e.target.value)}
                    placeholder="e.g. Telebirr / CBE transaction ID"
                    className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                    Admin Note (Visible to Customer)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={drawerAdminNote}
                    onChange={(e) => setDrawerAdminNote(e.target.value)}
                    placeholder="Pickup time, receipt confirmation, or delivery ETA..."
                    className="w-full resize-y rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-auto space-y-2.5 border-t border-white/10 pt-4">
                <button
                  type="submit"
                  disabled={savingOrderDetail}
                  className="font-label inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3d7bff] px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingOrderDetail ? 'Saving...' : 'Save Order Update'}</span>
                </button>

                <div className="flex gap-2">
                  <a
                    href={buildTelegramUrl(
                      `Hello ${selectedOrder.customerName}, regarding your Mebaset Computers order ${selectedOrder.orderCode} (${formatEtb(selectedOrder.totalEtb)}).`,
                      settings.telegramUsername,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-[11px] font-semibold tracking-wider text-[#eef0f3] uppercase hover:border-[#7aa4ff]"
                  >
                    <Send className="h-3.5 w-3.5 text-[#7aa4ff]" />
                    <span>Telegram</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteOrder(selectedOrder.id)}
                    className="font-label inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-500/35 px-4 py-2 text-[11px] font-semibold tracking-wider text-rose-300 uppercase hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Full-Screen Payment Screenshot Lightbox */}
      {receiptLightboxOpen && selectedOrder && orderReceipt && isSafeReceiptDataUrl(orderReceipt.imageData) && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setReceiptLightboxOpen(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121317]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="font-mono-tech text-sm font-semibold text-[#7aa4ff]">
                  {selectedOrder.orderCode} · {selectedOrder.customerName}
                </p>
                <p className="text-[11px] text-[#8d929b]">
                  {PAYMENT_LABELS[selectedOrder.paymentMethod]} · {formatEtb(selectedOrder.totalEtb)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={orderReceipt.imageData}
                  download={`${selectedOrder.orderCode}-receipt.jpg`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold text-[#eef0f3] hover:border-[#7aa4ff]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setReceiptLightboxOpen(false)}
                  aria-label="Close enlarged screenshot"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#eef0f3] hover:border-[#7aa4ff]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#0b0c0e] p-4">
              <img
                src={orderReceipt.imageData}
                alt={`Full payment receipt for ${selectedOrder.orderCode}`}
                className="max-h-[75vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Full Product Editor Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-product-title"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProductEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl space-y-4 rounded-2xl border border-white/12 bg-[#121317] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 id="edit-product-title" className="font-display text-2xl font-bold uppercase">
                Edit Product
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close editor"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#eef0f3] hover:border-[#7aa4ff]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(e.target.value as Exclude<ProductCategory, 'all'>)
                  }
                  className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                >
                  {FILTER_OPTIONS.filter((o) => o.id !== 'all').map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                  Price (ETB)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="font-mono-tech w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                  Availability Label
                </label>
                <input
                  type="text"
                  value={editAvailability}
                  onChange={(e) => setEditAvailability(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#eef0f3]">
                  <input
                    type="checkbox"
                    checked={editInStock}
                    onChange={(e) => setEditInStock(e.target.checked)}
                    className="h-4 w-4 accent-[#3d7bff]"
                  />
                  <span>In stock &amp; available to buy</span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                  Image URL
                </label>
                <input
                  type="text"
                  value={editImageUrl}
                  onChange={(e) => setEditImageUrl(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-xs text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                  Short Description
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full resize-y rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="font-label cursor-pointer rounded-full border border-white/15 px-5 py-2 text-xs font-semibold tracking-wider text-[#a8adb8] uppercase hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingProduct ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
