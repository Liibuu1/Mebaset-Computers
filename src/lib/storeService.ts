import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import { TELEGRAM_USERNAME, type ProductCategory } from '../data/catalog';
import {
  isSafeReceiptDataUrl,
  sanitizeReceiptFileName,
  type PreparedPaymentScreenshot,
  type ReceiptMimeType,
} from './paymentScreenshot';

export type DeliveryMethod = 'pickup' | 'delivery';
export type PaymentMethod = 'telebirr' | 'cbe_birr' | 'bank_transfer' | 'cash_on_delivery';
export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface ProductOverrideRecord {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'all'>;
  priceEtb: number;
  availability: string;
  inStock: boolean;
  summary?: string;
  imageUrl?: string;
  updatedAt?: Timestamp | null;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerUid: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  paymentRef?: string;
  hasPaymentScreenshot?: boolean;
  note?: string;
  adminNote?: string;
  itemsSummary: string;
  itemCount: number;
  subtotalEtb: number;
  deliveryFeeEtb: number;
  totalEtb: number;
  status: OrderStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderReceiptRecord {
  orderId: string;
  customerUid: string;
  mimeType: ReceiptMimeType;
  imageData: string;
  fileName?: string;
  sizeBytes: number;
  uploadedAt?: Timestamp | null;
}

export interface StoreSettingsRecord {
  telebirrNumber: string;
  telebirrName: string;
  cbeAccount: string;
  cbeName: string;
  bankDetails: string;
  deliveryFeeEtb: number;
  telegramUsername: string;
  updatedAt?: Timestamp | null;
}

export const DEFAULT_STORE_SETTINGS: StoreSettingsRecord = {
  telebirrNumber: '+251 911 000 000',
  telebirrName: 'Mebaset Computers',
  cbeAccount: '1000 0000 0000 0',
  cbeName: 'Mebaset Computers',
  bankDetails: 'Abyssinia / Awash / Dashn Bank — ask on Telegram for branch account',
  deliveryFeeEtb: 250,
  telegramUsername: TELEGRAM_USERNAME,
};

function sanitizeId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 80) || 'item';
}

export async function fetchProductOverrides(): Promise<ProductOverrideRecord[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProductOverrideRecord, 'id'>),
    }));
  } catch (error) {
    console.warn('Could not load product overrides:', error);
    return [];
  }
}

export async function saveProductOverride(
  productId: string,
  payload: Omit<ProductOverrideRecord, 'id' | 'updatedAt'>,
): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `products/${safeId}`;
  try {
    const cleanPayload: Record<string, unknown> = {
      name: payload.name.trim().slice(0, 140),
      category: payload.category,
      priceEtb: Math.max(0, Math.min(5000000, Math.round(payload.priceEtb))),
      availability: payload.availability.trim().slice(0, 60) || 'In Store',
      inStock: Boolean(payload.inStock),
      updatedAt: serverTimestamp(),
    };
    if (payload.summary && payload.summary.trim()) {
      cleanPayload.summary = payload.summary.trim().slice(0, 500);
    }
    if (payload.imageUrl && payload.imageUrl.trim()) {
      cleanPayload.imageUrl = payload.imageUrl.trim().slice(0, 600);
    }
    await setDoc(doc(db, 'products', safeId), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductOverride(productId: string): Promise<void> {
  const safeId = sanitizeId(productId);
  const path = `products/${safeId}`;
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettingsRecord> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    return { ...DEFAULT_STORE_SETTINGS, ...(snap.data() as Partial<StoreSettingsRecord>) };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function saveStoreSettings(
  payload: Omit<StoreSettingsRecord, 'updatedAt'>,
): Promise<void> {
  const path = 'settings/store';
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      telebirrNumber: payload.telebirrNumber.trim().slice(0, 40),
      telebirrName: payload.telebirrName.trim().slice(0, 100),
      cbeAccount: payload.cbeAccount.trim().slice(0, 60),
      cbeName: payload.cbeName.trim().slice(0, 100),
      bankDetails: payload.bankDetails.trim().slice(0, 300),
      deliveryFeeEtb: Math.max(0, Math.min(100000, Math.round(payload.deliveryFeeEtb))),
      telegramUsername: payload.telegramUsername.trim().slice(0, 64) || TELEGRAM_USERNAME,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  paymentRef?: string;
  hasPaymentScreenshot?: boolean;
  note?: string;
  itemsSummary: string;
  itemCount: number;
  subtotalEtb: number;
  deliveryFeeEtb: number;
}

export function generateOrderCode(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `MB-${stamp}-${rand}`;
}

export async function createOnlineOrder(input: CreateOrderInput): Promise<{ id: string; orderCode: string }> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Please sign in with Google to place an online order.');
  }

  const orderCode = generateOrderCode();
  const orderId = sanitizeId(orderCode);
  const path = `orders/${orderId}`;
  const subtotal = Math.max(0, Math.round(input.subtotalEtb));
  const deliveryFee = Math.max(0, Math.round(input.deliveryFeeEtb));

  const docData: Record<string, unknown> = {
    orderCode,
    customerUid: user.uid,
    customerEmail: user.email,
    customerName: input.customerName.trim().slice(0, 100),
    customerPhone: input.customerPhone.trim().slice(0, 40),
    deliveryMethod: input.deliveryMethod,
    paymentMethod: input.paymentMethod,
    itemsSummary: input.itemsSummary.trim().slice(0, 2000),
    itemCount: Math.max(1, Math.min(200, Math.round(input.itemCount))),
    subtotalEtb: subtotal,
    deliveryFeeEtb: deliveryFee,
    totalEtb: subtotal + deliveryFee,
    status: 'pending_payment',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.deliveryAddress?.trim()) {
    docData.deliveryAddress = input.deliveryAddress.trim().slice(0, 300);
  }
  if (input.paymentRef?.trim()) {
    docData.paymentRef = input.paymentRef.trim().slice(0, 120);
  }
  if (typeof input.hasPaymentScreenshot === 'boolean') {
    docData.hasPaymentScreenshot = input.hasPaymentScreenshot;
  }
  if (input.note?.trim()) {
    docData.note = input.note.trim().slice(0, 500);
  }

  try {
    await setDoc(doc(db, 'orders', orderId), docData);
    return { id: orderId, orderCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyOrders(): Promise<OrderRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusAdmin(
  orderId: string,
  status: OrderStatus,
  adminNote?: string,
  paymentRef?: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const updateData: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (adminNote !== undefined) {
      updateData.adminNote = adminNote.trim().slice(0, 500);
    }
    if (paymentRef !== undefined) {
      updateData.paymentRef = paymentRef.trim().slice(0, 120);
    }
    await updateDoc(doc(db, 'orders', orderId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadOrderReceipt(
  orderId: string,
  screenshot: PreparedPaymentScreenshot,
  markParentOrder = true,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to upload a payment screenshot.');
  }
  if (!isSafeReceiptDataUrl(screenshot.imageData)) {
    throw new Error('Invalid payment screenshot image data.');
  }
  if (screenshot.sizeBytes < 1 || screenshot.sizeBytes > 450_000) {
    throw new Error('Payment screenshot exceeds the allowed size limit.');
  }

  const safeOrderId = sanitizeId(orderId);
  const path = `orders/${safeOrderId}/receipt/main`;
  try {
    await setDoc(doc(db, 'orders', safeOrderId, 'receipt', 'main'), {
      orderId: safeOrderId,
      customerUid: user.uid,
      mimeType: screenshot.mimeType,
      imageData: screenshot.imageData,
      fileName: sanitizeReceiptFileName(screenshot.fileName),
      sizeBytes: Math.round(screenshot.sizeBytes),
      uploadedAt: serverTimestamp(),
    });
    if (markParentOrder) {
      await updateDoc(doc(db, 'orders', safeOrderId), {
        hasPaymentScreenshot: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchOrderReceipt(orderId: string): Promise<OrderReceiptRecord | null> {
  const safeOrderId = sanitizeId(orderId);
  const path = `orders/${safeOrderId}/receipt/main`;
  try {
    const snap = await getDoc(doc(db, 'orders', safeOrderId, 'receipt', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data() as OrderReceiptRecord;
    if (!isSafeReceiptDataUrl(data.imageData)) return null;
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteOrderReceipt(orderId: string): Promise<void> {
  const safeOrderId = sanitizeId(orderId);
  const path = `orders/${safeOrderId}/receipt/main`;
  try {
    await deleteDoc(doc(db, 'orders', safeOrderId, 'receipt', 'main'));
    await updateDoc(doc(db, 'orders', safeOrderId), {
      hasPaymentScreenshot: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteOrderAdmin(orderId: string): Promise<void> {
  const safeOrderId = sanitizeId(orderId);
  const path = `orders/${safeOrderId}`;
  try {
    // Best-effort cleanup of isolated payment receipt subdocument
    try {
      await deleteDoc(doc(db, 'orders', safeOrderId, 'receipt', 'main'));
    } catch {
      // Ignore if receipt does not exist
    }
    await deleteDoc(doc(db, 'orders', safeOrderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkIsAdminInDb(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureAdminUidRegistered(uid: string, email: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      email: email.trim().slice(0, 160),
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ReviewRecord {
  id: string;
  productId: string;
  productName: string;
  authorUid: string;
  authorName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title?: string;
  comment: string;
  verified: boolean;
  verifiedOrderId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RatingSummary {
  average: number;
  count: number;
  verifiedCount: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const VERIFIED_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'confirmed',
  'preparing',
  'ready',
  'completed',
]);

export function buildReviewId(productId: string, uid: string): string {
  return `${sanitizeId(productId)}__${uid}`;
}

export function findEligibleVerifiedOrder(
  orders: OrderRecord[],
  productName: string,
): OrderRecord | null {
  const eligible = orders.filter((order) => VERIFIED_ORDER_STATUSES.has(order.status));
  if (eligible.length === 0) return null;
  const target = productName.trim().toLowerCase();
  const exactMatch = eligible.find((order) =>
    target.length > 0 && order.itemsSummary.toLowerCase().includes(target),
  );
  return exactMatch ?? null;
}

export function computeRatingSummaryMap(reviews: ReviewRecord[]): Record<string, RatingSummary> {
  const acc: Record<string, { sum: number; count: number; verifiedCount: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> }> = {};

  for (const review of reviews) {
    const ratingVal = Math.max(1, Math.min(5, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
    if (!acc[review.productId]) {
      acc[review.productId] = {
        sum: 0,
        count: 0,
        verifiedCount: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }
    acc[review.productId].sum += ratingVal;
    acc[review.productId].count += 1;
    if (review.verified) acc[review.productId].verifiedCount += 1;
    acc[review.productId].distribution[ratingVal] += 1;
  }

  const out: Record<string, RatingSummary> = {};
  for (const [productId, entry] of Object.entries(acc)) {
    out[productId] = {
      average: entry.count > 0 ? Number((entry.sum / entry.count).toFixed(1)) : 0,
      count: entry.count,
      verifiedCount: entry.verifiedCount,
      distribution: entry.distribution,
    };
  }
  return out;
}

export function computeOverallRatingSummary(reviews: ReviewRecord[]): RatingSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  let verifiedCount = 0;
  for (const review of reviews) {
    const r = Math.max(1, Math.min(5, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
    sum += r;
    distribution[r] += 1;
    if (review.verified) verifiedCount += 1;
  }
  const count = reviews.length;
  return {
    average: count > 0 ? Number((sum / count).toFixed(1)) : 0,
    count,
    verifiedCount,
    distribution,
  };
}

export async function fetchAllReviews(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ReviewRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    console.warn('Could not load customer reviews:', error);
    return [];
  }
}

export interface SaveReviewInput {
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedOrderId?: string;
  preserveExistingVerified?: boolean;
}

export async function saveProductReview(input: SaveReviewInput): Promise<{ id: string }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to submit a review.');
  }

  const safeProductId = sanitizeId(input.productId);
  const reviewId = buildReviewId(safeProductId, user.uid);
  const path = `reviews/${reviewId}`;
  const clampedRating = Math.max(1, Math.min(5, Math.round(input.rating))) as 1 | 2 | 3 | 4 | 5;
  const cleanAuthorName = input.authorName.trim().slice(0, 80);
  const cleanProductName = input.productName.trim().slice(0, 140);
  const cleanComment = input.comment.trim().slice(0, 1000);
  const cleanTitle = input.title?.trim().slice(0, 100) ?? '';
  const cleanOrderId = input.verifiedOrderId ? sanitizeId(input.verifiedOrderId) : '';

  if (cleanAuthorName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (cleanComment.length < 5) {
    throw new Error('Please write at least 5 characters in your review.');
  }

  try {
    const ref = doc(db, 'reviews', reviewId);
    const existingSnap = await getDoc(ref);

    if (existingSnap.exists()) {
      const updateData: Record<string, unknown> = {
        authorName: cleanAuthorName,
        rating: clampedRating,
        comment: cleanComment,
        updatedAt: serverTimestamp(),
      };
      if (cleanTitle) {
        updateData.title = cleanTitle;
      } else {
        updateData.title = deleteField();
      }
      if (cleanOrderId) {
        updateData.verified = true;
        updateData.verifiedOrderId = cleanOrderId;
      } else if (!input.preserveExistingVerified) {
        updateData.verified = false;
        updateData.verifiedOrderId = deleteField();
      }
      await updateDoc(ref, updateData);
    } else {
      const createData: Record<string, unknown> = {
        productId: safeProductId,
        productName: cleanProductName,
        authorUid: user.uid,
        authorName: cleanAuthorName,
        rating: clampedRating,
        comment: cleanComment,
        verified: Boolean(cleanOrderId),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanTitle) {
        createData.title = cleanTitle;
      }
      if (cleanOrderId) {
        createData.verifiedOrderId = cleanOrderId;
      }
      await setDoc(ref, createData);
    }

    return { id: reviewId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleReviewVerifiedAdmin(
  reviewId: string,
  verified: boolean,
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      verified: Boolean(verified),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

