import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Download,
  Image as ImageIcon,
  ImagePlus,
  LogOut,
  Package,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatEtb } from '../data/catalog';
import {
  deleteOrderReceipt,
  fetchMyOrders,
  fetchOrderReceipt,
  uploadOrderReceipt,
  type OrderReceiptRecord,
  type OrderRecord,
  type OrderStatus,
} from '../lib/storeService';
import {
  formatBytes,
  isSafeReceiptDataUrl,
  preparePaymentScreenshot,
} from '../lib/paymentScreenshot';
import type { TranslationStrings } from '../i18n/translations';

import type { GoogleSignInResult } from '../lib/firebase';

interface MyOrdersModalProps {
  isOpen: boolean;
  user: User | null;
  t: TranslationStrings;
  onClose: () => void;
  onSignIn: () => Promise<GoogleSignInResult>;
  onSignOut?: () => Promise<void>;
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending_payment: 'text-amber-300',
  confirmed: 'text-[#7aa4ff]',
  preparing: 'text-blue-300',
  ready: 'text-emerald-300',
  completed: 'text-emerald-400',
  cancelled: 'text-rose-300',
};

export function MyOrdersModal({ isOpen, user, t, onClose, onSignIn, onSignOut }: MyOrdersModalProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [uploadingOrderId, setUploadingOrderId] = useState<string | null>(null);
  const [targetOrderId, setTargetOrderId] = useState<string | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<{
    orderCode: string;
    orderId: string;
    canEdit: boolean;
    receipt: OrderReceiptRecord;
  } | null>(null);
  const [loadingReceiptId, setLoadingReceiptId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const triggerSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const result = await onSignIn();
      if (!result.ok && !result.cancelled && result.message) {
        setErrorMsg(result.message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchMyOrders();
      setOrders(list);
    } catch {
      setErrorMsg('Unable to load orders right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !user) return;
    setInfoMsg(null);
    load();
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewingReceipt) {
          setViewingReceipt(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, viewingReceipt, onClose]);

  const handleOpenFilePicker = (orderId: string) => {
    setTargetOrderId(orderId);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const orderId = targetOrderId;
    setTargetOrderId(null);
    if (!file || !orderId) return;

    setUploadingOrderId(orderId);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const prepared = await preparePaymentScreenshot(file);
      await uploadOrderReceipt(orderId, prepared, true);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, hasPaymentScreenshot: true } : o)),
      );
      setInfoMsg(t.paymentScreenshotAttached);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not upload payment screenshot. Try again.',
      );
    } finally {
      setUploadingOrderId(null);
    }
  };

  const handleViewScreenshot = async (order: OrderRecord) => {
    setLoadingReceiptId(order.id);
    setErrorMsg(null);
    try {
      const receipt = await fetchOrderReceipt(order.id);
      if (!receipt) {
        setErrorMsg('No payment screenshot found for this order.');
        return;
      }
      setViewingReceipt({
        orderCode: order.orderCode,
        orderId: order.id,
        canEdit: order.status === 'pending_payment',
        receipt,
      });
    } catch {
      setErrorMsg('Unable to load payment screenshot right now.');
    } finally {
      setLoadingReceiptId(null);
    }
  };

  const handleDeleteScreenshot = async (orderId: string) => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await deleteOrderReceipt(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, hasPaymentScreenshot: false } : o)),
      );
      setViewingReceipt(null);
      setInfoMsg('Payment screenshot removed.');
    } catch {
      setErrorMsg('Could not remove payment screenshot.');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101114] shadow-2xl shadow-black/80 sm:max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Package className="h-5 w-5 shrink-0 text-[#7aa4ff]" />
            <h2 className="font-display truncate text-lg font-semibold text-white">{t.myOrders}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user && onSignOut && (
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                aria-label={t.signOut}
                title={t.signOut}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/20 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={load}
                aria-label="Refresh orders"
                className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close orders"
              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
          aria-label={t.paymentScreenshotUpload}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {infoMsg && (
            <p
              role="status"
              className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{infoMsg}</span>
            </p>
          )}
          {!user ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-300">{t.signInToTrack}</p>
              {errorMsg && (
                <p role="alert" className="mx-auto mt-3 max-w-sm rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {errorMsg}
                </p>
              )}
              <button
                type="button"
                disabled={signingIn}
                onClick={triggerSignIn}
                className="mt-4 cursor-pointer rounded-lg bg-[#3d7bff] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2d66e5] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingIn ? 'Opening Google...' : `${t.signIn} with Google`}
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-white/[0.06]" />
              ))}
            </div>
          ) : errorMsg && orders.length === 0 ? (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
              {errorMsg}
            </p>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="mx-auto h-10 w-10 text-slate-500" strokeWidth={1.4} />
              <p className="mt-3 text-sm font-medium text-white">No orders yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Your placed online orders and payment status will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {errorMsg && (
                <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {errorMsg}
                </p>
              )}
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-white/10 bg-[#121317] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tech font-semibold text-white">
                        {order.orderCode}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className={`font-medium ${STATUS_STYLES[order.status]}`}>
                        {t.orderStatus[order.status]}
                      </span>
                    </div>
                    <span className="font-mono-tech text-sm font-semibold text-[#7aa4ff]">
                      {formatEtb(order.totalEtb)}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-300">
                    {order.itemsSummary}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>{order.paymentMethod.replace('_', ' ')}</span>
                      {order.paymentRef && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tech">Ref: {order.paymentRef}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{order.deliveryMethod === 'pickup' ? t.freePickup : t.localDelivery}</span>
                    </div>

                    {order.paymentMethod !== 'cash_on_delivery' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {order.hasPaymentScreenshot && (
                          <button
                            type="button"
                            disabled={loadingReceiptId === order.id}
                            onClick={() => handleViewScreenshot(order)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#7aa4ff]/40 bg-[#3d7bff]/10 px-2.5 py-1 text-[11px] font-medium text-[#7aa4ff] hover:text-white disabled:opacity-60"
                          >
                            <ImageIcon className="h-3 w-3" />
                            <span>
                              {loadingReceiptId === order.id ? 'Loading...' : 'View Screenshot'}
                            </span>
                          </button>
                        )}
                        {order.status === 'pending_payment' && (
                          <button
                            type="button"
                            disabled={uploadingOrderId === order.id}
                            onClick={() => handleOpenFilePicker(order.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-[#7aa4ff] hover:text-white disabled:opacity-60"
                          >
                            <ImagePlus className="h-3 w-3" />
                            <span>
                              {uploadingOrderId === order.id
                                ? 'Uploading...'
                                : order.hasPaymentScreenshot
                                  ? t.paymentScreenshotChange
                                  : t.paymentScreenshotUpload}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {order.adminNote && (
                    <p className="mt-2 rounded-lg bg-[#0b0c0e] px-3 py-2 text-xs text-[#7aa4ff]">
                      Shop note: {order.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {viewingReceipt && isSafeReceiptDataUrl(viewingReceipt.receipt.imageData) && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            setViewingReceipt(null);
          }}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121317]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="font-mono-tech text-sm font-semibold text-[#7aa4ff]">
                  {viewingReceipt.orderCode}
                </p>
                <p className="text-[11px] text-slate-400">
                  {viewingReceipt.receipt.fileName || 'payment-receipt.jpg'} ·{' '}
                  {formatBytes(viewingReceipt.receipt.sizeBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                aria-label="Close screenshot preview"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#0b0c0e] p-4">
              <img
                src={viewingReceipt.receipt.imageData}
                alt={`Payment screenshot for order ${viewingReceipt.orderCode}`}
                className="max-h-[65vh] max-w-full rounded-lg object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3">
              <a
                href={viewingReceipt.receipt.imageData}
                download={`${viewingReceipt.orderCode}-receipt.jpg`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#7aa4ff] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
              {viewingReceipt.canEdit && (
                <button
                  type="button"
                  onClick={() => handleDeleteScreenshot(viewingReceipt.orderId)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/35 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.paymentScreenshotRemove}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
