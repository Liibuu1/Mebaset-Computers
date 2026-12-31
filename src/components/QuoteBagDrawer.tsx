import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  ImagePlus,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  buildQuoteBagTelegramMessage,
  buildTelegramUrl,
  formatEtb,
  type ProductItem,
  type QuoteBagItem,
} from '../data/catalog';
import {
  createOnlineOrder,
  uploadOrderReceipt,
  type DeliveryMethod,
  type PaymentMethod,
  type StoreSettingsRecord,
} from '../lib/storeService';
import {
  formatBytes,
  preparePaymentScreenshot,
  type PreparedPaymentScreenshot,
} from '../lib/paymentScreenshot';
import type { TranslationStrings } from '../i18n/translations';
import { ProductStage } from './ProductStage';

import type { GoogleSignInResult } from '../lib/firebase';

interface QuoteBagDrawerProps {
  isOpen: boolean;
  items: QuoteBagItem[];
  products: ProductItem[];
  settings: StoreSettingsRecord;
  user: User | null;
  t: TranslationStrings;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onSignIn: () => Promise<GoogleSignInResult>;
  onOrderCreated: (orderCode: string) => void;
}

type DrawerStep = 'cart' | 'checkout' | 'success';

export function QuoteBagDrawer({
  isOpen,
  items,
  products,
  settings,
  user,
  t,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onSignIn,
  onOrderCreated,
}: QuoteBagDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('telebirr');
  const [paymentRef, setPaymentRef] = useState('');
  const [screenshot, setScreenshot] = useState<PreparedPaymentScreenshot | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [receiptUploadWarning, setReceiptUploadWarning] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdOrderCode, setCreatedOrderCode] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleReceiptSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setProcessingImage(true);
    try {
      const prepared = await preparePaymentScreenshot(file);
      setScreenshot(prepared);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not process the selected screenshot image.',
      );
    } finally {
      setProcessingImage(false);
    }
  };

  const clearScreenshot = () => {
    setScreenshot(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const result = await onSignIn();
      if (!result.ok && result.message) {
        setErrorMsg(
          result.cancelled
            ? 'Sign-in was cancelled. You can also place your order via Telegram.'
            : result.message,
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, user, customerName]);

  useEffect(() => {
    if (!isOpen && step === 'success') {
      setStep('cart');
      setCreatedOrderCode(null);
      setReceiptUploadWarning(null);
    }
  }, [isOpen, step]);

  if (!isOpen) return null;

  const resolvedItems = items
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      return product ? { ...entry, product } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const totalUnits = resolvedItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotalEtb = resolvedItems.reduce(
    (sum, entry) => sum + entry.product.priceEtb * entry.quantity,
    0,
  );
  const deliveryFeeEtb =
    deliveryMethod === 'delivery' && resolvedItems.length > 0 ? settings.deliveryFeeEtb : 0;
  const totalEtb = subtotalEtb + deliveryFeeEtb;

  const itemsSummary = resolvedItems
    .map(({ product, quantity }) => `${product.name} x${quantity} (${formatEtb(product.priceEtb * quantity)})`)
    .join('\n');

  const telegramHref = buildTelegramUrl(
    buildQuoteBagTelegramMessage(items, products, customerName, customerPhone, note),
    settings.telegramUsername,
  );

  const paymentOptions: {
    id: PaymentMethod;
    label: string;
    detail: string;
    icon: typeof Smartphone;
  }[] = [
    {
      id: 'telebirr',
      label: t.telebirr,
      detail: `${settings.telebirrNumber} · ${settings.telebirrName}`,
      icon: Smartphone,
    },
    {
      id: 'cbe_birr',
      label: t.cbeBirr,
      detail: `${settings.cbeAccount} · ${settings.cbeName}`,
      icon: Building2,
    },
    {
      id: 'bank_transfer',
      label: t.bankTransfer,
      detail: settings.bankDetails,
      icon: CreditCard,
    },
    {
      id: 'cash_on_delivery',
      label: t.cashOnDelivery,
      detail: 'Pay in ETB upon pickup or delivery in Bale Robe',
      icon: Banknote,
    },
  ];

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      await triggerSignIn();
      return;
    }

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setErrorMsg('Please enter a valid phone number.');
      return;
    }
    if (deliveryMethod === 'delivery' && deliveryAddress.trim().length < 3) {
      setErrorMsg('Please provide a Bale Robe delivery address or landmark.');
      return;
    }
    if (resolvedItems.length === 0) {
      setErrorMsg('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    setReceiptUploadWarning(null);
    try {
      const shouldUploadScreenshot = paymentMethod !== 'cash_on_delivery' && screenshot !== null;
      const result = await createOnlineOrder({
        customerName,
        customerPhone,
        deliveryMethod,
        deliveryAddress: deliveryMethod === 'delivery' ? deliveryAddress : undefined,
        paymentMethod,
        paymentRef: paymentMethod !== 'cash_on_delivery' ? paymentRef : undefined,
        hasPaymentScreenshot: false,
        note,
        itemsSummary,
        itemCount: totalUnits,
        subtotalEtb,
        deliveryFeeEtb,
      });

      if (shouldUploadScreenshot && screenshot) {
        try {
          await uploadOrderReceipt(result.id, screenshot, true);
        } catch {
          setReceiptUploadWarning(
            'Your order is saved, but the screenshot could not upload. You can attach it later in Orders or send it via Telegram.',
          );
        }
      }

      setCreatedOrderCode(result.orderCode);
      setStep('success');
      clearScreenshot();
      setPaymentRef('');
      onClear();
      onOrderCreated(result.orderCode);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message.includes('Missing or insufficient permissions')
          ? 'Could not submit order due to permissions. Please sign out and sign back in.'
          : 'Could not save your order online right now. You can send it via Telegram instead.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-bag-title"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-s border-white/10 bg-[#101114] shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' ? (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label={t.backToCart}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <ShoppingBag className="h-5 w-5 text-[#7aa4ff]" />
            )}
            <h2 id="quote-bag-title" className="font-display text-lg font-semibold text-white">
              {step === 'checkout' ? t.checkoutTitle : step === 'success' ? t.orderSuccessTitle : t.cartTitle}
            </h2>
            {step === 'cart' && (
              <span className="font-mono-tech text-xs text-slate-400">({totalUnits})</span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-slate-300 transition-colors hover:border-[#7aa4ff] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Success Step */}
        {step === 'success' && createdOrderCode ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/10">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            </div>
            <div>
              <p className="font-display text-xl font-semibold text-white">{t.orderSuccessTitle}</p>
              <p className="mt-2 font-mono-tech text-lg font-semibold text-[#7aa4ff]">
                {createdOrderCode}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {t.orderSuccessDesc}
              </p>
              {receiptUploadWarning && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
                >
                  {receiptUploadWarning}
                </p>
              )}
            </div>
            <div className="mt-2 flex w-full flex-col gap-2.5">
              <a
                href={buildTelegramUrl(
                  `Hello Mebaset Computers! I placed online order ${createdOrderCode}. Total: ${formatEtb(totalEtb)} (${paymentMethod}).`,
                  settings.telegramUsername,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#3d7bff] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2d66e5]"
              >
                <Send className="h-4 w-4" />
                <span>{t.sendViaTelegram}</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-slate-200 hover:text-white"
              >
                {t.browseCatalog}
              </button>
            </div>
          </div>
        ) : resolvedItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#121317]">
              <ShoppingBag className="h-7 w-7 text-slate-400" strokeWidth={1.5} />
            </div>
            <div>
              <p className="font-display text-lg font-medium text-white">{t.emptyCartTitle}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{t.emptyCartDesc}</p>
            </div>
            <a
              href="#products"
              onClick={onClose}
              className="mt-1 inline-flex items-center justify-center rounded-lg bg-[#3d7bff] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2d66e5]"
            >
              {t.browseCatalog}
            </a>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {resolvedItems.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 rounded-xl border border-white/10 bg-[#121317] p-3"
                >
                  <div className="w-20 shrink-0 overflow-hidden rounded-lg">
                    <ProductStage
                      src={product.imageUrl}
                      alt={product.imageAlt}
                      title={product.name}
                      stageStyle={product.stageStyle}
                      aspectClass="aspect-[4/3]"
                      compact
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{product.name}</p>
                        <p className="font-mono-tech text-xs text-slate-400">
                          {formatEtb(product.priceEtb)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="cursor-pointer rounded p-1 text-slate-500 transition-colors hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="font-mono-tech text-xs font-semibold text-[#7aa4ff]">
                        {formatEtb(product.priceEtb * quantity)}
                      </span>
                      <div className="inline-flex items-center rounded-md border border-white/15 bg-[#0b0c0e]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Decrease quantity of ${product.name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-slate-300 hover:text-white"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-tech w-7 text-center text-xs font-medium text-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label={`Increase quantity of ${product.name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-slate-300 hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-white/10 bg-[#0b0c0e] px-5 py-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between text-slate-400">
                  <span>{t.subtotal}</span>
                  <span className="font-mono-tech text-slate-200">{formatEtb(subtotalEtb)}</span>
                </div>
                <div className="flex items-center justify-between border-t border-white/10 pt-2 font-semibold text-white">
                  <span>{t.total}</span>
                  <span className="font-mono-tech text-base text-[#7aa4ff]">{formatEtb(subtotalEtb)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3d7bff] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2d66e5]"
              >
                <CreditCard className="h-4 w-4" />
                <span>{t.proceedCheckout}</span>
              </button>

              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#121317] px-5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#7aa4ff]/60 hover:text-white"
              >
                <Send className="h-3.5 w-3.5 text-[#7aa4ff]" />
                <span>{t.sendViaTelegram}</span>
              </a>

              <button
                type="button"
                onClick={onClear}
                className="w-full cursor-pointer py-0.5 text-center text-xs text-slate-500 hover:text-rose-300"
              >
                Clear Cart
              </button>
            </div>
          </>
        ) : (
          /* Step 2: Online Checkout & Ethiopian Payment Methods */
          <form onSubmit={handlePlaceOrder} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {!user && (
                <div className="rounded-xl border border-[#3d7bff]/35 bg-[#3d7bff]/10 p-3.5 text-xs text-[#eef0f3]">
                  <p>{t.signInToTrack}</p>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={triggerSignIn}
                    className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7aa4ff] px-3 py-1.5 text-xs font-semibold text-[#0b0c0e] hover:bg-[#9bbaff] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{signingIn ? 'Opening Google...' : `${t.signIn} with Google`}</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {t.fullName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Abebe Kebede"
                    className="w-full rounded-lg border border-white/15 bg-[#121317] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#7aa4ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {t.phoneOrTelegram} *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+251 9..."
                    className="w-full rounded-lg border border-white/15 bg-[#121317] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#7aa4ff] focus:outline-none"
                  />
                </div>
              </div>

              {/* Delivery method */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-300">{t.deliveryMethod}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pickup')}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-start text-xs transition-colors ${
                      deliveryMethod === 'pickup'
                        ? 'border-[#7aa4ff] bg-[#3d7bff]/20 text-white'
                        : 'border-white/10 bg-[#121317] text-slate-300 hover:border-white/15'
                    }`}
                  >
                    <p className="font-medium">{t.storePickup}</p>
                    <p className="font-mono-tech mt-0.5 text-[11px] text-[#7aa4ff]">{t.freePickup}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('delivery')}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-start text-xs transition-colors ${
                      deliveryMethod === 'delivery'
                        ? 'border-[#7aa4ff] bg-[#3d7bff]/20 text-white'
                        : 'border-white/10 bg-[#121317] text-slate-300 hover:border-white/15'
                    }`}
                  >
                    <p className="font-medium">{t.localDelivery}</p>
                    <p className="font-mono-tech mt-0.5 text-[11px] text-[#7aa4ff]">
                      +{formatEtb(settings.deliveryFeeEtb)}
                    </p>
                  </button>
                </div>

                {deliveryMethod === 'delivery' && (
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={t.deliveryAddress}
                    className="mt-2.5 w-full rounded-lg border border-white/15 bg-[#121317] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#7aa4ff] focus:outline-none"
                  />
                )}
              </div>

              {/* Payment method selector */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-slate-300">{t.paymentMethod}</p>
                <div className="space-y-2">
                  {paymentOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-start transition-colors ${
                          active
                            ? 'border-[#7aa4ff] bg-[#3d7bff]/15 text-white'
                            : 'border-white/10 bg-[#121317] text-slate-300 hover:border-white/15'
                        }`}
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#7aa4ff]" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-white">{opt.label}</p>
                          <p className="font-mono-tech mt-0.5 break-words text-[11px] text-slate-400">
                            {opt.detail}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentMethod !== 'cash_on_delivery' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {t.paymentRefLabel}
                    </label>
                    <input
                      type="text"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder={t.paymentRefPlaceholder}
                      className="font-mono-tech w-full rounded-lg border border-white/15 bg-[#121317] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#7aa4ff] focus:outline-none"
                    />
                  </div>

                  {/* Payment screenshot upload */}
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      {t.paymentScreenshotLabel}
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleReceiptSelect}
                      className="sr-only"
                      aria-label={t.paymentScreenshotUpload}
                    />

                    {screenshot ? (
                      <div className="rounded-xl border border-[#7aa4ff]/40 bg-[#121317] p-3">
                        <div className="flex items-start gap-3">
                          <img
                            src={screenshot.imageData}
                            alt="Uploaded payment receipt preview"
                            className="h-20 w-20 shrink-0 rounded-lg border border-white/10 bg-[#0b0c0e] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{t.paymentScreenshotAttached}</span>
                            </p>
                            <p className="mt-1 truncate text-[11px] text-slate-400">
                              {screenshot.fileName}
                            </p>
                            <p className="font-mono-tech text-[11px] text-slate-500">
                              {formatBytes(screenshot.sizeBytes)}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={processingImage}
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#7aa4ff] hover:text-white"
                              >
                                <Upload className="h-3 w-3" />
                                <span>{t.paymentScreenshotChange}</span>
                              </button>
                              <button
                                type="button"
                                onClick={clearScreenshot}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/10"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{t.paymentScreenshotRemove}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={processingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/20 bg-[#121317] px-3.5 py-3 text-start transition-colors hover:border-[#7aa4ff]/70 hover:bg-[#161920] disabled:cursor-wait disabled:opacity-60"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0b0c0e] text-[#7aa4ff]">
                          <ImagePlus className="h-4.5 w-4.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-white">
                            {processingImage ? 'Optimizing screenshot...' : t.paymentScreenshotUpload}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {t.paymentScreenshotHint}
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note (e.g. RAM/SSD spec or preferred pickup time)"
                  className="w-full rounded-lg border border-white/15 bg-[#121317] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#7aa4ff] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="space-y-2.5 border-t border-white/10 bg-[#0b0c0e] px-5 py-4">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>{t.subtotal}</span>
                  <span className="font-mono-tech text-slate-200">{formatEtb(subtotalEtb)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>{t.deliveryFee}</span>
                  <span className="font-mono-tech text-slate-200">
                    {deliveryFeeEtb === 0 ? t.freePickup : formatEtb(deliveryFeeEtb)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-1.5 text-sm font-semibold text-white">
                  <span>{t.total}</span>
                  <span className="font-mono-tech text-[#7aa4ff]">{formatEtb(totalEtb)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3d7bff] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2d66e5] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitting ? 'Saving Order...' : user ? t.placeOrderOnline : `${t.signIn} & Order`}</span>
              </button>

              <a
                href={buildTelegramUrl(
                  `${buildQuoteBagTelegramMessage(items, products, customerName, customerPhone, note)}\nPayment: ${paymentMethod}${paymentRef ? ` (Ref: ${paymentRef})` : ''}`,
                  settings.telegramUsername,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#121317] px-5 py-2 text-xs font-medium text-slate-200 hover:border-[#7aa4ff]"
              >
                <Send className="h-3.5 w-3.5 text-[#7aa4ff]" />
                <span>{t.sendViaTelegram}</span>
              </a>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
