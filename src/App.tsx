import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  Eye,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Package,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  FILTER_OPTIONS,
  INQUIRY_TOPICS,
  PRODUCTS,
  QUOTE_BAG_STORAGE_KEY,
  REPAIR_POSTER_SRC,
  REPAIR_VIDEO_SRC,
  SERVICES,
  STORE_INFO,
  buildTelegramUrl,
  formatEtb,
  type ProductCategory,
  type ProductItem,
  type QuoteBagItem,
  type ShowcaseModelId,
} from './data/catalog';
import {
  LANG_STORAGE_KEY,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type LangCode,
} from './i18n/translations';
import {
  auth,
  isUserBootstrappedAdmin,
  reloadCurrentUser,
  signInWithGoogle,
  signOutUser,
  testConnection,
  type GoogleSignInResult,
} from './lib/firebase';
import {
  DEFAULT_STORE_SETTINGS,
  checkIsAdminInDb,
  computeRatingSummaryMap,
  fetchAllReviews,
  fetchMyOrders,
  fetchProductOverrides,
  fetchStoreSettings,
  type OrderRecord,
  type ProductOverrideRecord,
  type ReviewRecord,
  type StoreSettingsRecord,
} from './lib/storeService';
import { AdminDashboard } from './components/AdminDashboard';
import { HeroMediaStage } from './components/HeroMediaStage';
import { MotionReelTheater } from './components/MotionReelTheater';
import { MyOrdersModal } from './components/MyOrdersModal';
import { PrecisionIris } from './components/PrecisionIris';
import { PrecisionRingHero } from './components/PrecisionRingHero';
import { PriceRangeSlider } from './components/PriceRangeSlider';
import { ProductReviewsSection } from './components/ProductReviewsSection';
import { ProductStage } from './components/ProductStage';
import { QuickViewModal } from './components/QuickViewModal';
import { QuoteBagDrawer } from './components/QuoteBagDrawer';
import { Reveal } from './components/Reveal';
import { ShowcaseViewer } from './components/ShowcaseViewer';
import { StarDisplay, VerifiedBadge } from './components/StarRating';
import { StoreLocationMap } from './components/StoreLocationMap';
import { TiltCard } from './components/TiltCard';

type FormStatus =
  | { type: 'idle' }
  | { type: 'error'; message: string }
  | { type: 'success'; message: string; telegramHref: string };

type SortOption = 'featured' | 'name-asc' | 'price-asc' | 'price-desc' | 'category';

function loadInitialLang(): LangCode {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'om' || saved === 'am' || saved === 'ar') {
      return saved;
    }
  } catch {
    return 'en';
  }
  return 'en';
}

function loadInitialBag(): QuoteBagItem[] {
  try {
    const raw = window.localStorage.getItem(QUOTE_BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is QuoteBagItem =>
        entry &&
        typeof entry.productId === 'string' &&
        typeof entry.quantity === 'number' &&
        entry.quantity > 0,
    );
  } catch {
    return [];
  }
}

function BrandLogoMark({ scrolled }: { scrolled: boolean }) {
  return (
    <img
      src="/assets/mebaset-logo.png"
      alt="Mebaset Computers logo"
      width={36}
      height={36}
      className={`shrink-0 rounded-full object-contain transition-all duration-300 ${
        scrolled ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-8.5 w-8.5 sm:h-10 sm:w-10'
      }`}
    />
  );
}

export default function App() {
  const [lang, setLang] = useState<LangCode>(loadInitialLang);
  const t = TRANSLATIONS[lang];

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<[number, number] | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedModel, setSelectedModel] = useState<ShowcaseModelId>('elitebook');
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(() => {
    try {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      return hash === '#admin' || params.has('admin');
    } catch {
      return false;
    }
  });
  const [bagItems, setBagItems] = useState<QuoteBagItem[]>(loadInitialBag);
  const [toast, setToast] = useState<{ text: string; action?: 'bag' | 'orders' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [overrides, setOverrides] = useState<ProductOverrideRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettingsRecord>(DEFAULT_STORE_SETTINGS);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [formStatus, setFormStatus] = useState<FormStatus>({ type: 'idle' });

  const refreshStoreData = useCallback(async () => {
    const [nextOverrides, nextSettings, nextReviews] = await Promise.all([
      fetchProductOverrides(),
      fetchStoreSettings(),
      fetchAllReviews(),
    ]);
    setOverrides(nextOverrides);
    setSettings(nextSettings);
    setReviews(nextReviews);
  }, []);

  useEffect(() => {
    testConnection();
    refreshStoreData();
  }, [refreshStoreData]);

  useEffect(() => {
    const syncAdminFromUrl = () => {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (hash === '#admin' || params.has('admin')) {
        setShowAdmin(true);
      }
    };
    window.addEventListener('hashchange', syncAdminFromUrl);
    return () => window.removeEventListener('hashchange', syncAdminFromUrl);
  }, []);

  useEffect(() => {
    const handleMapsQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleMapsQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleMapsQuota);
  }, []);

  const hiddenClicksRef = useRef<{ count: number; timer: number | null }>({
    count: 0,
    timer: null,
  });

  const openAdminDashboard = useCallback(() => {
    setShowAdmin(true);
    try {
      if (window.location.hash !== '#admin') {
        window.history.replaceState(null, '', '#admin');
      }
    } catch {
      return;
    }
  }, []);

  const handleHiddenAdminTap = () => {
    const tracker = hiddenClicksRef.current;
    tracker.count += 1;
    if (tracker.timer !== null) {
      window.clearTimeout(tracker.timer);
    }
    if (tracker.count >= 3) {
      tracker.count = 0;
      tracker.timer = null;
      openAdminDashboard();
      return;
    }
    tracker.timer = window.setTimeout(() => {
      tracker.count = 0;
      tracker.timer = null;
    }, 1200);
  };

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        openAdminDashboard();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => {
      window.removeEventListener('keydown', onShortcut);
      if (hiddenClicksRef.current.timer !== null) {
        window.clearTimeout(hiddenClicksRef.current.timer);
      }
    };
  }, [openAdminDashboard]);

  const closeAdminDashboard = () => {
    setShowAdmin(false);
    try {
      if (window.location.hash === '#admin') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      return;
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setMyOrders([]);
        return;
      }
      fetchMyOrders()
        .then((orders) => setMyOrders(orders))
        .catch(() => setMyOrders([]));
      if (isUserBootstrappedAdmin(nextUser.email, nextUser.emailVerified)) {
        setIsAdmin(true);
        return;
      }
      const inAdmins = await checkIsAdminInDb(nextUser.uid);
      setIsAdmin(inAdmins);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const activeLang = LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0];
    document.documentElement.lang = activeLang.code;
    document.documentElement.dir = activeLang.dir;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      return;
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUOTE_BAG_STORAGE_KEY, JSON.stringify(bagItems));
    } catch {
      return;
    }
  }, [bagItems]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const overrideIds = useMemo(
    () => new Set(overrides.map((entry) => entry.id)),
    [overrides],
  );

  const ratingMap = useMemo(
    () => computeRatingSummaryMap(reviews),
    [reviews],
  );

  const catalogProducts = useMemo<ProductItem[]>(() => {
    const overrideMap = new Map(overrides.map((entry) => [entry.id, entry]));
    const baseIds = new Set(PRODUCTS.map((p) => p.id));

    const merged = PRODUCTS.map((product) => {
      const patch = overrideMap.get(product.id);
      if (!patch) return product;
      return {
        ...product,
        name: patch.name || product.name,
        category: patch.category || product.category,
        categoryLabel: t.catLabels[patch.category || product.category] || product.categoryLabel,
        priceEtb: typeof patch.priceEtb === 'number' ? patch.priceEtb : product.priceEtb,
        availability: patch.availability || product.availability,
        inStock: patch.inStock,
        summary: patch.summary || product.summary,
        imageUrl: patch.imageUrl || product.imageUrl,
      };
    });

    const customProducts: ProductItem[] = overrides
      .filter((entry) => !baseIds.has(entry.id))
      .map((entry) => {
        const cat = entry.category || 'computers';
        return {
          id: entry.id,
          name: entry.name,
          category: cat,
          categoryLabel: t.catLabels[cat],
          availability: entry.availability || 'In Store',
          inStock: entry.inStock,
          priceEtb: typeof entry.priceEtb === 'number' ? entry.priceEtb : 0,
          stageStyle: 'obsidian-frame',
          imageUrl: entry.imageUrl || '/src/assets/images/device_27inch_monitor_1798546991472.jpg',
          imageAlt: entry.name,
          summary: entry.summary || `${entry.name} available at Mebaset Computers.`,
          specs: ['Available in Bale Robe', 'Online & In-Store Payment', formatEtb(entry.priceEtb)],
          inquiryText: `Hello Mebaset Computers! I would like to buy ${entry.name} (${formatEtb(entry.priceEtb)}).`,
        };
      });

    return [...customProducts, ...merged];
  }, [overrides, t.catLabels]);

  const repairProduct = useMemo(
    () => catalogProducts.find((p) => p.id === 'repair-diagnostics-bench') ?? null,
    [catalogProducts],
  );

  const totalBagCount = useMemo(
    () => bagItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [bagItems],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<ProductCategory, number> = {
      all: catalogProducts.length,
      computers: 0,
      printers: 0,
      bags: 0,
      'stands-hubs': 0,
      'storage-network': 0,
      services: 0,
    };
    catalogProducts.forEach((p) => {
      counts[p.category] += 1;
    });
    return counts;
  }, [catalogProducts]);

  const catalogPrices = useMemo(
    () => catalogProducts.map((p) => p.priceEtb),
    [catalogProducts],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalogProducts.filter((p) => {
      const catMatch = activeCategory === 'all' || p.category === activeCategory;
      if (!catMatch) return false;
      if (priceRange && (p.priceEtb < priceRange[0] || p.priceEtb > priceRange[1])) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        t.catLabels[p.category].toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.specs.some((s) => s.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceEtb - b.priceEtb);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceEtb - a.priceEtb);
    }
    if (sortBy === 'category') {
      return [...list].sort((a, b) => {
        const catDiff = t.catLabels[a.category].localeCompare(t.catLabels[b.category]);
        return catDiff !== 0 ? catDiff : a.name.localeCompare(b.name);
      });
    }
    return list;
  }, [catalogProducts, activeCategory, priceRange, searchQuery, sortBy, t.catLabels]);

  const showToast = (text: string, action?: 'bag' | 'orders') => {
    setToast({ text, action });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4200);
  };

  const handleSignIn = async (): Promise<GoogleSignInResult> => {
    const result = await signInWithGoogle();
    if (!result.ok && !result.cancelled && result.message) {
      showToast(result.message);
    }
    return result;
  };

  const handleSignOut = async () => {
    await signOutUser();
    setShowAdmin(false);
  };

  const handleRefreshAuth = useCallback(async () => {
    const refreshed = await reloadCurrentUser();
    const current = auth.currentUser;
    if (!current) {
      setUser(null);
      setIsAdmin(false);
      return;
    }
    setUser(current);
    if (isUserBootstrappedAdmin(refreshed.email, refreshed.emailVerified)) {
      setIsAdmin(true);
      return;
    }
    const inAdmins = await checkIsAdminInDb(current.uid);
    setIsAdmin(inAdmins);
  }, []);

  const getItemQuantity = (productId: string): number =>
    bagItems.find((entry) => entry.productId === productId)?.quantity ?? 0;

  const handleAddToBag = (product: ProductItem, quantity = 1) => {
    if (product.inStock === false) return;
    setBagItems((prev) => {
      const existing = prev.find((entry) => entry.productId === product.id);
      if (existing) {
        return prev.map((entry) =>
          entry.productId === product.id
            ? { ...entry, quantity: entry.quantity + quantity }
            : entry,
        );
      }
      return [...prev, { productId: product.id, quantity }];
    });
    showToast(`${product.name} → ${t.quoteBag}`, 'bag');
  };

  const handleUpdateBagQty = (productId: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((entry) =>
          entry.productId === productId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const handleRemoveFromBag = (productId: string) => {
    setBagItems((prev) => prev.filter((entry) => entry.productId !== productId));
  };

  const handleClearBag = () => {
    setBagItems([]);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    scrollToSection('products');
  };

  const handleViewIn3D = (modelId: ShowcaseModelId) => {
    setSelectedModel(modelId);
    scrollToSection('showcase');
  };

  const handleRequestService = (topicValue: string) => {
    setTopic(topicValue);
    setFormStatus({ type: 'idle' });
    scrollToSection('contact');
  };

  const handleInquirySubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedContact = contact.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedContact || !trimmedMessage) {
      setFormStatus({
        type: 'error',
        message: 'Please fill in your name, phone or Telegram handle, and inquiry message.',
      });
      return;
    }

    const composed = [
      'Hello Mebaset Computers!',
      `Name: ${trimmedName}`,
      `Contact: ${trimmedContact}`,
      `Topic: ${topic}`,
      `Message: ${trimmedMessage}`,
    ].join('\n');

    setFormStatus({
      type: 'success',
      message: `Inquiry prepared for ${trimmedName}. Open Telegram below to send it directly to our Bale Robe desk.`,
      telegramHref: buildTelegramUrl(composed, settings.telegramUsername),
    });
  };

  const activeTelegramHandle = `@${settings.telegramUsername.replace(/^@/, '')}`;

  const navLinks = [
    { href: '#products', label: t.navCatalog },
    { href: '#services', label: t.navServices },
    { href: '#reels', label: t.navReel },
    { href: '#showcase', label: t.navViewer },
    { href: '#reviews', label: 'Reviews' },
    { href: '#contact', label: t.navContact },
  ];

  const activeCategoryLabel = t.catLabels[activeCategory];

  if (showAdmin) {
    return (
      <AdminDashboard
        user={user}
        isAdmin={isAdmin}
        products={catalogProducts}
        overrideIds={overrideIds}
        settings={settings}
        reviews={reviews}
        t={t}
        onClose={closeAdminDashboard}
        onSignIn={handleSignIn}
        onRefreshAuth={handleRefreshAuth}
        onSignOut={handleSignOut}
        onDataChanged={refreshStoreData}
      />
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0b0c0e] text-[#eef0f3]">
      {mapsQuotaExceeded && (
        <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-950 underline hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Subtle film grain texture overlay */}
      <div className="grain-overlay" aria-hidden="true" />

      {/* Fixed Glassmorphic Precision Header */}
      <header
        className={`fixed right-0 left-0 z-40 transition-all duration-300 ${
          mapsQuotaExceeded ? 'top-10' : 'top-0'
        } ${
          scrolled
            ? 'h-[66px] border-b border-white/10 bg-[#0b0c0e]/78 backdrop-blur-md'
            : 'h-[78px] border-b border-transparent bg-gradient-to-b from-[#0b0c0e]/85 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-8">
          <a
            href="#top"
            className="flex min-w-0 shrink-0 items-center gap-2 rounded whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa4ff] sm:gap-2.5"
          >
            <BrandLogoMark scrolled={scrolled} />
            <span className="font-display text-base font-bold tracking-[0.06em] text-[#eef0f3] uppercase sm:text-[1.35rem]">
              {STORE_INFO.name}
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-4 lg:flex xl:gap-6">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="font-label shrink-0 whitespace-nowrap text-[11px] font-semibold tracking-[0.12em] text-[#a8adb8] uppercase transition-colors hover:text-[#eef0f3] xl:text-xs xl:tracking-[0.14em]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Compact 4-language switcher */}
            <div
              role="group"
              aria-label="Language switcher"
              className="hidden items-center rounded-full border border-white/12 bg-[#121317]/90 p-0.5 sm:flex"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = opt.code === lang;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    aria-pressed={active}
                    title={opt.label}
                    className={`shrink-0 cursor-pointer rounded-full px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#3d7bff] text-white'
                        : 'text-[#a8adb8] hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOrdersOpen(true)}
              aria-label={t.myOrders}
              title={t.myOrders}
              className="font-label hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold tracking-wider text-[#a8adb8] uppercase whitespace-nowrap transition-colors hover:text-white md:inline-flex"
            >
              <Package className="h-3.5 w-3.5 text-[#7aa4ff]" />
              <span className="hidden xl:inline">{t.myOrders}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={openAdminDashboard}
                aria-label={t.admin}
                title={t.admin}
                className="font-label hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#7aa4ff]/50 bg-[#3d7bff]/15 px-3 py-1.5 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase whitespace-nowrap transition-colors hover:text-white md:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#7aa4ff]" />
                <span className="hidden lg:inline">{t.admin}</span>
              </button>
            )}

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={t.signOut}
                title={`${t.signOut}${user.email ? ` (${user.email})` : ''}`}
                className="font-label hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-rose-200 uppercase whitespace-nowrap transition-colors hover:bg-rose-500/20 hover:text-white md:inline-flex xl:px-3"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{t.signOut}</span>
              </button>
            )}

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={t.signOut}
                title={t.signOut}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white md:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={`${t.quoteBag} (${totalBagCount})`}
              className="font-label inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#3d7bff] px-3 py-2 text-xs font-semibold tracking-wider text-white uppercase whitespace-nowrap transition-colors hover:bg-[#2d66e5] sm:gap-2 sm:px-4"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.quoteBag}</span>
              <span className="font-mono-tech text-[11px] text-white/90">({totalBagCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#121317] text-[#eef0f3] transition-colors hover:border-[#7aa4ff] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer Menu */}
        {mobileMenuOpen && (
          <div className="max-h-[calc(100vh-66px)] overflow-y-auto border-t border-white/10 bg-[#0d0e11]/98 px-4 py-5 backdrop-blur-md sm:px-6 lg:hidden">
            {/* Language Switcher */}
            <div className="mb-4 grid grid-cols-4 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  className={`min-h-[38px] cursor-pointer rounded-full border py-1.5 text-xs font-medium ${
                    opt.code === lang
                      ? 'border-[#7aa4ff] bg-[#3d7bff] text-white'
                      : 'border-white/12 bg-[#121317] text-[#a8adb8]'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>

            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-label rounded-lg px-3 py-2.5 text-sm font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:bg-white/[0.06]"
                >
                  {link.label}
                </a>
              ))}

              <div className={`mt-3 grid gap-2 border-t border-white/10 pt-3 ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setOrdersOpen(true);
                  }}
                  className="font-label inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/15 bg-[#121317] px-3 py-2 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase"
                >
                  <Package className="h-3.5 w-3.5 text-[#7aa4ff]" />
                  <span>{t.myOrders}</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAdminDashboard();
                    }}
                    className="font-label inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#7aa4ff]/45 bg-[#3d7bff]/15 px-3 py-2 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#7aa4ff]" />
                    <span>{t.admin}</span>
                  </button>
                )}
              </div>

              <div className="mt-3 border-t border-white/10 pt-3">
                {user && (
                  <p className="mb-2 truncate px-1 text-center font-mono-tech text-[11px] text-[#8d929b]">
                    {user.email}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (user) {
                      handleSignOut();
                    } else {
                      handleSignIn();
                    }
                  }}
                  className={`font-label inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
                    user
                      ? 'border-rose-500/45 bg-rose-500/12 text-rose-200 hover:bg-rose-500/20 hover:text-white'
                      : 'border-white/15 bg-[#121317] text-[#eef0f3] hover:border-[#7aa4ff]'
                  }`}
                >
                  {user ? <LogOut className="h-4 w-4" /> : <LogIn className="h-4 w-4 text-[#7aa4ff]" />}
                  <span>{user ? t.signOut : t.signIn}</span>
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* 1. Signature Aperture Row Rotating Precision Ring Hero */}
        <PrecisionRingHero
          products={catalogProducts}
          storeName={STORE_INFO.name}
          cityLabel={STORE_INFO.city}
          heroEyebrow={t.heroEyebrow}
          heroHeadline={t.heroHeadline}
          shopItemsLabel={t.shopItems(catalogProducts.length)}
          inspectLabel={t.quickView}
          addToCartLabel={t.addToBag}
          open3dLabel={t.open3dViewer}
          onInspectProduct={setQuickViewProduct}
          onAddToBag={(p) => handleAddToBag(p, 1)}
          onViewIn3D={handleViewIn3D}
          onJumpToSection={scrollToSection}
        />

        {/* 2. Welcome 3D Video Stage & Live Repair Spotlight */}
        <section id="welcome-film" className="border-b border-white/10 bg-[#0d0e11] py-16 sm:py-20">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
            <Reveal>
              <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
                <div className="lg:col-span-8">
                  <HeroMediaStage
                    welcomeToText={t.welcomeTo}
                    welcomeSubtitleText={t.welcomeSubtitle}
                  />
                </div>

                <div className="flex flex-col justify-between gap-6 lg:col-span-4">
                  {/* Live Repair Video Card */}
                  <div className="group overflow-hidden rounded-2xl border border-white/10 bg-[#121317]">
                    <button
                      type="button"
                      onClick={() => repairProduct && setQuickViewProduct(repairProduct)}
                      aria-label={t.repairSpotlightTitle}
                      className="relative block w-full cursor-pointer overflow-hidden bg-[#07080a] text-start"
                    >
                      <video
                        src={REPAIR_VIDEO_SRC}
                        poster={REPAIR_POSTER_SRC}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={t.repairSpotlightTitle}
                        className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </button>
                    <div className="p-5">
                      <p className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
                        {t.workshopService}
                      </p>
                      <h2 className="font-display mt-1 text-2xl font-bold text-[#eef0f3] uppercase">
                        {t.repairSpotlightTitle}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#8d929b]">
                        {t.repairSpotlightDesc}
                      </p>
                      <button
                        type="button"
                        onClick={() => repairProduct && setQuickViewProduct(repairProduct)}
                        className="font-label mt-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:text-white"
                      >
                        <span>{t.watchVideoBook}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Direct Account & Order Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                    <div className="flex items-center gap-3 text-xs text-[#8d929b]">
                      <button
                        type="button"
                        onClick={() => (user ? handleSignOut() : handleSignIn())}
                        className="font-label inline-flex cursor-pointer items-center gap-1.5 font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:text-[#7aa4ff]"
                      >
                        {user ? <LogOut className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5 text-[#7aa4ff]" />}
                        <span>{user ? t.signOut : t.signIn}</span>
                      </button>
                      <span aria-hidden="true" className="text-white/20">·</span>
                      <a
                        href={buildTelegramUrl(
                          'Hello Mebaset Computers! Please share today’s ETB prices.',
                          settings.telegramUsername,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-label inline-flex items-center gap-1.5 font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{activeTelegramHandle}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. The Bench — Aperture Row Iris & Technical Services */}
        <section id="services" className="border-b border-white/10 bg-[#0b0c0e] py-20 sm:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
            <Reveal>
              <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                <div className="flex justify-center lg:col-span-5">
                  <PrecisionIris centerLabel="MEBASET" readout="GEBEYA MAIKEL" />
                </div>

                <div className="lg:col-span-7">
                  <p className="font-label text-xs font-semibold tracking-[0.18em] text-[#7aa4ff] uppercase">
                    {t.servicesEyebrow}
                  </p>
                  <h2
                    className="font-display mt-2 text-4xl font-bold leading-[0.98] tracking-tight text-[#eef0f3] uppercase sm:text-5xl lg:text-[3.6rem]"
                    style={{ textWrap: 'balance' }}
                  >
                    {t.servicesHeading}
                  </h2>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-[#a8adb8]">
                    {t.servicesSub}
                  </p>

                  {/* Factual store figures */}
                  <div className="mt-8 grid max-w-xl grid-cols-3 gap-6 border-t border-white/10 pt-6">
                    <div>
                      <p className="font-display text-4xl font-bold text-[#eef0f3] tabular-nums">
                        {catalogProducts.length}
                      </p>
                      <p className="font-label mt-1 text-[11px] font-semibold tracking-wider text-[#8d929b] uppercase">
                        In-Store Items
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-4xl font-bold text-[#7aa4ff] tabular-nums">
                        {SERVICES.length}
                      </p>
                      <p className="font-label mt-1 text-[11px] font-semibold tracking-wider text-[#8d929b] uppercase">
                        Service Bays
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-4xl font-bold text-[#eef0f3] tabular-nums">
                        {LANGUAGE_OPTIONS.length}
                      </p>
                      <p className="font-label mt-1 text-[11px] font-semibold tracking-wider text-[#8d929b] uppercase">
                        Languages
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {SERVICES.map((service, index) => (
                <Reveal key={service.index} delayMs={index * 65}>
                  <TiltCard className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121317] hover:border-[#7aa4ff]/50">
                    {service.videoUrl ? (
                      <div className="relative overflow-hidden bg-[#07080a]">
                        <video
                          src={service.videoUrl}
                          poster={service.videoPosterUrl || service.imageUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          controls
                          aria-label={service.imageAlt ?? service.title}
                          className="aspect-[16/10] w-full object-cover"
                        />
                      </div>
                    ) : (
                      service.imageUrl && (
                        <ProductStage
                          src={service.imageUrl}
                          alt={service.imageAlt ?? service.title}
                          title={service.title}
                          stageStyle={index === 1 ? 'plinth-light' : 'obsidian-frame'}
                          aspectClass="aspect-[16/10]"
                        />
                      )
                    )}

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <span className="font-mono-tech text-xs text-[#7aa4ff]">
                        Bay {service.index}
                      </span>
                      <h3 className="font-display mt-1.5 text-2xl font-bold text-[#eef0f3] uppercase">
                        {service.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#a8adb8]">
                        {service.description}
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-xs text-[#8d929b]">
                        {service.details.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>

                      <div className="mt-auto pt-5">
                        <p className="font-mono-tech text-[11px] text-[#8d929b]">{service.turnaround}</p>
                        <button
                          type="button"
                          onClick={() => handleRequestService(service.topicValue)}
                          className="font-label mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:text-white"
                        >
                          <span>{t.bookService}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 4. The Shelf — Full Mebaset Catalog with Search, Filters, Sort & Real ETB Prices */}
        <section id="products" className="border-b border-white/10 bg-[#0d0e11] py-20 sm:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="font-label text-xs font-semibold tracking-[0.18em] text-[#7aa4ff] uppercase">
                  The Shelf
                </p>
                <h2 className="font-display mt-1.5 text-4xl font-bold tracking-tight text-[#eef0f3] uppercase sm:text-5xl">
                  {activeCategory === 'all' ? t.moreToExplore : activeCategoryLabel}
                </h2>
                <p className="mt-2 text-xs text-[#8d929b]">
                  <span className="font-mono-tech text-[#eef0f3]">
                    {t.itemsShown(filteredProducts.length, catalogProducts.length)}
                  </span>
                  {searchQuery.trim() ? ` · "${searchQuery.trim()}"` : ''}
                  {priceRange ? ` · ${formatEtb(priceRange[0])} – ${formatEtb(priceRange[1])}` : ''}
                  {(activeCategory !== 'all' || searchQuery.trim() || priceRange !== null) && (
                    <>
                      <span className="mx-2 text-white/25" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCategory('all');
                          setSearchQuery('');
                          setPriceRange(null);
                          setSortBy('featured');
                        }}
                        className="cursor-pointer font-medium text-[#7aa4ff] hover:text-white"
                      >
                        {t.reset}
                      </button>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <form
                  onSubmit={handleSearchSubmit}
                  role="search"
                  aria-label="Search store catalog"
                  className="relative flex w-full items-center overflow-hidden rounded-full border border-white/15 bg-[#121317] sm:w-80 focus-within:border-[#7aa4ff]"
                >
                  <Search
                    className="pointer-events-none ms-3.5 h-4 w-4 shrink-0 text-[#8d929b]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    aria-label={t.searchPlaceholder}
                    className="w-full bg-transparent px-3 py-2 text-sm text-[#eef0f3] placeholder:text-[#8d929b] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="me-3 cursor-pointer text-[#8d929b] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </form>

                <div className="flex items-center gap-2 text-xs text-[#8d929b]">
                  <label htmlFor="catalog-sort" className="whitespace-nowrap">
                    {t.sortBy}
                  </label>
                  <select
                    id="catalog-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="cursor-pointer rounded-full border border-white/15 bg-[#121317] px-3.5 py-2 text-xs font-medium text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
                  >
                    <option value="featured">{t.sortFeatured}</option>
                    <option value="price-asc">{t.sortPriceAsc}</option>
                    <option value="price-desc">{t.sortPriceDesc}</option>
                    <option value="name-asc">{t.sortNameAsc}</option>
                    <option value="category">{t.sortCategory}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div
              role="tablist"
              aria-label={t.allCategories}
              className="mt-7 flex items-center gap-2 overflow-x-auto border-b border-white/10 pb-4"
            >
              {FILTER_OPTIONS.map((opt) => {
                const isActive = opt.id === activeCategory;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(opt.id)}
                    className={`font-label inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#3d7bff] text-white'
                        : 'border border-white/12 bg-[#121317] text-[#a8adb8] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span>{t.catLabels[opt.id]}</span>
                    <span
                      className={`font-mono-tech text-[11px] ${
                        isActive ? 'text-white/90' : 'text-[#8d929b]'
                      }`}
                    >
                      {categoryCounts[opt.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Dynamic ETB Budget Range Slider */}
            <PriceRangeSlider
              prices={catalogPrices}
              value={priceRange}
              matchingCount={filteredProducts.length}
              resetLabel={t.reset}
              onChange={setPriceRange}
            />

            {filteredProducts.length === 0 ? (
              <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#121317] px-6 py-16 text-center">
                <Search className="h-10 w-10 text-[#8d929b]" strokeWidth={1.4} />
                <p className="font-display mt-4 text-2xl font-bold text-[#eef0f3] uppercase">
                  {t.noResultsTitle}
                </p>
                <p className="mt-2 max-w-sm text-sm text-[#8d929b]">{t.noResultsDesc}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                    setPriceRange(null);
                  }}
                  className="font-label mt-5 cursor-pointer rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5]"
                >
                  {t.showAllItems}
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {filteredProducts.map((product) => {
                  const qtyInBag = getItemQuantity(product.id);
                  const isOut = product.inStock === false;
                  return (
                    <article
                      key={product.id}
                      className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#121317] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7aa4ff]/55 hover:shadow-2xl hover:shadow-black/70"
                    >
                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(product)}
                        aria-label={product.name}
                        className="relative block w-full cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7aa4ff]"
                      >
                        <ProductStage
                          src={product.imageUrl}
                          alt={product.imageAlt}
                          title={product.name}
                          stageStyle={product.stageStyle}
                          videoSrc={product.videoUrl}
                          posterSrc={product.videoPosterUrl}
                          aspectClass="aspect-[4/3]"
                        />
                      </button>

                      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
                        <h3 className="line-clamp-2 text-[13px] font-medium leading-snug text-[#eef0f3] sm:text-sm">
                          <button
                            type="button"
                            onClick={() => setQuickViewProduct(product)}
                            className="cursor-pointer text-start transition-colors hover:text-[#7aa4ff]"
                          >
                            {product.name}
                          </button>
                        </h3>

                        <p className="mt-1 truncate text-[11px] text-[#8d929b]">
                          {t.catLabels[product.category]} · {isOut ? t.outOfStock : product.availability}
                        </p>

                        {ratingMap[product.id] && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <StarDisplay
                              rating={ratingMap[product.id].average}
                              size="xs"
                              showValue
                              count={ratingMap[product.id].count}
                            />
                            {ratingMap[product.id].verifiedCount > 0 && (
                              <VerifiedBadge compact label="Verified" />
                            )}
                          </div>
                        )}

                        <div className="mt-auto pt-3">
                          <p
                            className={`font-mono-tech text-sm font-semibold ${
                              isOut ? 'text-rose-300' : 'text-[#7aa4ff]'
                            }`}
                          >
                            {formatEtb(product.priceEtb)}
                          </p>

                          <div className="mt-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isOut}
                              onClick={() => handleAddToBag(product, 1)}
                              className="font-label inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#3d7bff] px-3 py-1.5 text-[11px] font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#8d929b] whitespace-nowrap shrink-0"
                            >
                              {!isOut && <Plus className="h-3.5 w-3.5 shrink-0" />}
                              <span>
                                {isOut
                                  ? t.outOfStock
                                  : qtyInBag > 0
                                    ? t.inBag(qtyInBag)
                                    : t.addToBag}
                              </span>
                            </button>

                            {product.modelId ? (
                              <button
                                type="button"
                                onClick={() => handleViewIn3D(product.modelId!)}
                                aria-label={t.viewIn3d}
                                title={t.viewIn3d}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white shrink-0"
                              >
                                <Box className="h-3.5 w-3.5 text-[#7aa4ff]" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setQuickViewProduct(product)}
                                aria-label={t.quickView}
                                title={t.quickView}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#eef0f3] transition-colors hover:border-[#7aa4ff] hover:text-white shrink-0"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#7aa4ff]" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 5. Interactive 3D Product Motion Reel Theater */}
        <section id="reels" className="border-b border-white/10 bg-[#0b0c0e] py-20 sm:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
            <Reveal>
              <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="max-w-xl">
                  <p className="font-label text-xs font-semibold tracking-[0.18em] text-[#7aa4ff] uppercase">
                    {t.reelEyebrow}
                  </p>
                  <h2
                    className="font-display mt-1.5 text-4xl font-bold tracking-tight text-[#eef0f3] uppercase sm:text-5xl"
                    style={{ textWrap: 'balance' }}
                  >
                    {t.reelHeading}
                  </h2>
                </div>
                <p className="max-w-sm text-sm text-[#8d929b]">{t.reelSub}</p>
              </div>
            </Reveal>

            <MotionReelTheater
              products={catalogProducts}
              onAddToBag={(p) => handleAddToBag(p, 1)}
              onQuickView={setQuickViewProduct}
              getItemQuantity={getItemQuantity}
            />
          </div>
        </section>

        {/* 6. Interactive 360° 3D Electronics Viewer */}
        <section id="showcase" className="border-b border-white/10 bg-[#0d0e11] py-20 sm:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
            <Reveal>
              <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="max-w-xl">
                  <p className="font-label text-xs font-semibold tracking-[0.18em] text-[#7aa4ff] uppercase">
                    {t.viewerEyebrow}
                  </p>
                  <h2
                    className="font-display mt-1.5 text-4xl font-bold tracking-tight text-[#eef0f3] uppercase sm:text-5xl"
                    style={{ textWrap: 'balance' }}
                  >
                    {t.viewerHeading}
                  </h2>
                </div>
                <p className="max-w-sm text-sm text-[#8d929b]">{t.viewerSub}</p>
              </div>
            </Reveal>

            <ShowcaseViewer
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
            />
          </div>
        </section>

        {/* 6.5 Customer Reviews & Verified Ratings */}
        <ProductReviewsSection
          products={catalogProducts}
          reviews={reviews}
          user={user}
          isAdmin={isAdmin}
          myOrders={myOrders}
          onSignIn={handleSignIn}
          onSelectProduct={setQuickViewProduct}
          onReviewsChanged={refreshStoreData}
        />

        {/* 7. Visit & Inquiry Desk */}
        <section id="contact" className="bg-[#0b0c0e] py-20 sm:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
            <Reveal>
              <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
                <div className="flex flex-col justify-between lg:col-span-5">
                  <div>
                    <p className="font-label text-xs font-semibold tracking-[0.18em] text-[#7aa4ff] uppercase">
                      {t.contactEyebrow}
                    </p>
                    <h2
                      className="font-display mt-2 text-4xl font-bold tracking-tight text-[#eef0f3] uppercase sm:text-5xl"
                      style={{ textWrap: 'balance' }}
                    >
                      {t.contactHeading}
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-[#a8adb8]">{t.contactSub}</p>

                    <div className="mt-8 space-y-6 border-t border-white/10 pt-8">
                      <div className="flex items-start gap-3.5">
                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#7aa4ff]" />
                        <div className="space-y-1">
                          <p className="font-label text-xs font-semibold tracking-wider text-[#eef0f3] uppercase">
                            {t.storeLocation}
                          </p>
                          <p className="text-sm font-medium text-[#eef0f3]">{STORE_INFO.addressAm}</p>
                          <p className="text-sm text-[#a8adb8]">{STORE_INFO.addressOm}</p>
                          <p className="text-xs text-[#8d929b]">
                            {STORE_INFO.address} · {STORE_INFO.city}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#7aa4ff]" />
                        <div>
                          <p className="font-label text-xs font-semibold tracking-wider text-[#eef0f3] uppercase">
                            Phone
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tech text-sm">
                            {STORE_INFO.phones.map((phone, idx) => (
                              <span key={phone} className="inline-flex items-center gap-x-3">
                                <a
                                  href={`tel:${phone}`}
                                  className="text-[#7aa4ff] transition-colors hover:text-white"
                                >
                                  {phone}
                                </a>
                                {idx === 0 && (
                                  <span aria-hidden="true" className="text-[#8d929b]">
                                    /
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#7aa4ff]" />
                        <div>
                          <p className="font-label text-xs font-semibold tracking-wider text-[#eef0f3] uppercase">
                            {t.openingHours}
                          </p>
                          <p className="mt-1 font-mono-tech text-sm text-[#eef0f3]/90">
                            {STORE_INFO.hours}
                          </p>
                          <p className="text-sm text-[#8d929b]">{STORE_INFO.closedDay}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <Send className="mt-0.5 h-5 w-5 shrink-0 text-[#7aa4ff]" />
                        <div>
                          <p className="font-label text-xs font-semibold tracking-wider text-[#eef0f3] uppercase">
                            {t.directTelegram}
                          </p>
                          <a
                            href={buildTelegramUrl(
                              'Hello Mebaset Computers! I would like to check latest prices and stock.',
                              settings.telegramUsername,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-sm font-medium text-[#7aa4ff] transition-colors hover:text-white"
                          >
                            {activeTelegramHandle} — {t.openTelegram}
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rounded Graphite Inquiry Form */}
                <div className="rounded-2xl border border-white/10 bg-[#121317] p-6 sm:p-8 lg:col-span-7">
                  <h3 className="font-display text-2xl font-bold text-[#eef0f3] uppercase">
                    {t.inquiryTitle}
                  </h3>
                  <p className="mt-1 text-sm text-[#8d929b]">{t.inquirySub}</p>

                  <form onSubmit={handleInquirySubmit} noValidate className="mt-6 space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="inquiry-name"
                          className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
                        >
                          {t.fullName}
                        </label>
                        <input
                          id="inquiry-name"
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (formStatus.type !== 'idle') setFormStatus({ type: 'idle' });
                          }}
                          placeholder="Abebe Kebede"
                          className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none focus:ring-2 focus:ring-[#3d7bff]/25"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="inquiry-contact"
                          className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
                        >
                          {t.phoneOrTelegram}
                        </label>
                        <input
                          id="inquiry-contact"
                          type="text"
                          value={contact}
                          onChange={(e) => {
                            setContact(e.target.value);
                            if (formStatus.type !== 'idle') setFormStatus({ type: 'idle' });
                          }}
                          placeholder="+251 9... or @username"
                          className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none focus:ring-2 focus:ring-[#3d7bff]/25"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="inquiry-topic"
                        className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
                      >
                        {t.topic}
                      </label>
                      <select
                        id="inquiry-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none focus:ring-2 focus:ring-[#3d7bff]/25"
                      >
                        {INQUIRY_TOPICS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="inquiry-message"
                        className="font-label mb-1.5 block text-xs font-semibold tracking-wider text-[#a8adb8] uppercase"
                      >
                        {t.message}
                      </label>
                      <textarea
                        id="inquiry-message"
                        rows={4}
                        value={message}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (formStatus.type !== 'idle') setFormStatus({ type: 'idle' });
                        }}
                        placeholder="Tell us the model, specs, or repair issue you need help with..."
                        className="w-full resize-y rounded-xl border border-white/12 bg-[#0b0c0e] px-3.5 py-2.5 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none focus:ring-2 focus:ring-[#3d7bff]/25"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <button
                        type="submit"
                        className="font-label inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3d7bff] px-7 py-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{t.prepareInquiry}</span>
                      </button>
                    </div>

                    {formStatus.type === 'error' && (
                      <p
                        role="alert"
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                      >
                        {formStatus.message}
                      </p>
                    )}

                    {formStatus.type === 'success' && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="flex flex-col gap-3 rounded-xl border border-[#3d7bff]/40 bg-[#3d7bff]/10 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-2.5 text-sm text-[#eef0f3]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7aa4ff]" />
                          <span>{formStatus.message}</span>
                        </div>
                        <a
                          href={formStatus.telegramHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-label inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#7aa4ff] px-5 py-2 text-xs font-semibold tracking-wider text-[#0b0c0e] uppercase transition-colors hover:bg-[#9bbaff]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{t.openTelegram}</span>
                        </a>
                      </div>
                    )}
                  </form>
                </div>
              </div>

              {/* Interactive Google Map pinned to Biyaf Market Center G+1 */}
              <div className="mt-10">
                <StoreLocationMap lang={lang} />
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Giant Editorial Aperture Row Footer */}
      <footer className="overflow-hidden border-t border-white/10 bg-[#07080a] pt-14 pb-10">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <img
                src="/assets/mebaset-logo.png"
                alt="Mebaset Computers & Electronics Hub"
                width={64}
                height={64}
                className="h-14 w-14 shrink-0 rounded-full object-contain sm:h-16 sm:w-16"
              />
              <div>
                <p className="font-label text-xs font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
                  {STORE_INFO.addressOm}
                </p>
                <p className="mt-1 text-xs text-[#eef0f3]/85">{STORE_INFO.addressAm}</p>
                <p className="mt-1 text-xs text-[#8d929b]">
                  {STORE_INFO.city} · {STORE_INFO.hours} ·{' '}
                  <span className="font-mono-tech">{STORE_INFO.phones.join(' / ')}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8d929b]">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="font-label font-semibold tracking-wider uppercase transition-colors hover:text-[#eef0f3]"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="font-label cursor-pointer font-semibold tracking-wider uppercase transition-colors hover:text-[#eef0f3]"
              >
                {t.myOrders}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAdminDashboard}
                  className="font-label cursor-pointer font-semibold tracking-wider text-[#7aa4ff] uppercase transition-colors hover:text-white"
                >
                  {t.admin}
                </button>
              )}
              <a
                href={buildTelegramUrl(undefined, settings.telegramUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-label font-semibold tracking-wider uppercase transition-colors hover:text-[#eef0f3]"
              >
                Telegram
              </a>
            </div>
          </div>

          {/* Massive metallic gradient wordmark */}
          <div className="mt-12 border-y border-white/10 py-6 text-center select-none">
            <p
              className="font-display bg-gradient-to-b from-[#eef0f3] via-[#b7bcc6] to-[#2e3138] bg-clip-text font-bold leading-[0.86] tracking-[0.02em] text-transparent uppercase"
              style={{ fontSize: 'clamp(2.8rem, 11.4vw, 10.6rem)' }}
              aria-hidden="true"
            >
              Mebaset Computers
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8d929b]">
            <p
              onClick={handleHiddenAdminTap}
              className="select-none"
            >
              © {new Date().getFullYear()} {STORE_INFO.name} · {STORE_INFO.city}
            </p>
            <p className="font-mono-tech text-[11px]">{activeTelegramHandle}</p>
          </div>
        </div>
      </footer>

      <QuickViewModal
        product={quickViewProduct}
        telegramUsername={settings.telegramUsername}
        outOfStockLabel={t.outOfStock}
        addToCartLabel={t.addToBag}
        reviews={reviews}
        user={user}
        isAdmin={isAdmin}
        myOrders={myOrders}
        onSignIn={handleSignIn}
        onReviewsChanged={refreshStoreData}
        onClose={() => setQuickViewProduct(null)}
        onAddToBag={handleAddToBag}
        onViewIn3D={handleViewIn3D}
      />

      <QuoteBagDrawer
        isOpen={bagOpen}
        items={bagItems}
        products={catalogProducts}
        settings={settings}
        user={user}
        t={t}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemove={handleRemoveFromBag}
        onClear={handleClearBag}
        onSignIn={handleSignIn}
        onOrderCreated={(orderCode) => {
          showToast(`Order ${orderCode}`, 'orders');
          fetchMyOrders()
            .then((orders) => setMyOrders(orders))
            .catch(() => undefined);
        }}
      />

      <MyOrdersModal
        isOpen={ordersOpen}
        user={user}
        t={t}
        onClose={() => setOrdersOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed end-5 bottom-5 z-40 flex items-center gap-3 rounded-full border border-[#7aa4ff]/40 bg-[#121317] px-5 py-3 text-sm text-[#eef0f3] shadow-2xl shadow-black/80"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7aa4ff]" />
          <span className="max-w-[280px] truncate">{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                const action = toast.action;
                setToast(null);
                if (action === 'orders') {
                  setOrdersOpen(true);
                } else {
                  setBagOpen(true);
                }
              }}
              className="font-label cursor-pointer whitespace-nowrap shrink-0 text-xs font-semibold tracking-wider text-[#7aa4ff] uppercase hover:text-white"
            >
              {toast.action === 'orders' ? t.myOrders : t.quoteBag}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
