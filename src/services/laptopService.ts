import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { generateSafeDocId, validateLaptopInput } from '../lib/validation';
import { LAUNCH_CATALOG_LAPTOPS } from '../data/seedCatalog';
import type {
  Inquiry,
  Laptop,
  LaptopAvailability,
  LaptopFormInput,
  PublishStatus,
} from '../types/laptop';

function toDate(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function mapLaptopDoc(id: string, data: Record<string, unknown>): Laptop {
  return {
    id,
    brand: (data.brand as Laptop['brand']) || 'Apple',
    model: String(data.model || ''),
    price: Number(data.price || 0),
    originalPrice: Number(data.originalPrice || 0),
    ram: String(data.ram || ''),
    storage: String(data.storage || ''),
    processor: String(data.processor || ''),
    generation: String(data.generation || ''),
    displaySize: String(data.displaySize || ''),
    batteryCondition: String(data.batteryCondition || ''),
    condition: (data.condition as Laptop['condition']) || 'Excellent',
    warranty: String(data.warranty || ''),
    description: String(data.description || ''),
    images: Array.isArray(data.images) ? data.images.map(String) : [],
    availability: (data.availability as LaptopAvailability) || 'Available',
    publishStatus: (data.publishStatus as PublishStatus) || 'published',
    featured: Boolean(data.featured),
    sellerWhatsapp: String(data.sellerWhatsapp || ''),
    sellerEmail: String(data.sellerEmail || ''),
    sellerLocation: String(data.sellerLocation || ''),
    createdBy: String(data.createdBy || ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function sortByNewest(items: Laptop[]): Laptop[] {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? a.createdAt.getTime() : 0;
    const tB = b.createdAt ? b.createdAt.getTime() : 0;
    return tB - tA;
  });
}

export function subscribePublishedLaptops(
  onUpdate: (laptops: Laptop[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'laptops';
  const q = query(
    collection(db, path),
    where('publishStatus', '==', 'published'),
    limit(60)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) =>
        mapLaptopDoc(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(sortByNewest(rows));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeAdminLaptops(
  onUpdate: (laptops: Laptop[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'laptops';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) =>
        mapLaptopDoc(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(sortByNewest(rows));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createLaptopListing(
  input: LaptopFormInput,
  adminUid: string
): Promise<string> {
  const validation = validateLaptopInput(input);
  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }

  const laptopId = generateSafeDocId('lap');
  const path = `laptops/${laptopId}`;

  try {
    await setDoc(doc(db, 'laptops', laptopId), {
      ...validation.sanitized,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return laptopId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLaptopListing(
  laptopId: string,
  input: LaptopFormInput
): Promise<void> {
  const validation = validateLaptopInput(input);
  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }

  const path = `laptops/${laptopId}`;
  try {
    await updateDoc(doc(db, 'laptops', laptopId), {
      ...validation.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleLaptopAvailability(
  laptopId: string,
  availability: LaptopAvailability
): Promise<void> {
  const path = `laptops/${laptopId}`;
  try {
    await updateDoc(doc(db, 'laptops', laptopId), {
      availability,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleLaptopPublishStatus(
  laptopId: string,
  publishStatus: PublishStatus
): Promise<void> {
  const path = `laptops/${laptopId}`;
  try {
    await updateDoc(doc(db, 'laptops', laptopId), {
      publishStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleLaptopFeatured(
  laptopId: string,
  featured: boolean
): Promise<void> {
  const path = `laptops/${laptopId}`;
  try {
    await updateDoc(doc(db, 'laptops', laptopId), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLaptopListing(laptopId: string): Promise<void> {
  const path = `laptops/${laptopId}`;
  try {
    await deleteDoc(doc(db, 'laptops', laptopId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkCatalogSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'metadata', 'seedState'));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function seedLaunchCatalogToFirestore(adminUid: string): Promise<number> {
  const path = 'laptops';
  try {
    const batch = writeBatch(db);
    for (const item of LAUNCH_CATALOG_LAPTOPS) {
      const ref = doc(db, 'laptops', item.id);
      batch.set(ref, {
        brand: item.brand,
        model: item.model,
        price: item.price,
        originalPrice: item.originalPrice,
        ram: item.ram,
        storage: item.storage,
        processor: item.processor,
        generation: item.generation,
        displaySize: item.displaySize,
        batteryCondition: item.batteryCondition,
        condition: item.condition,
        warranty: item.warranty,
        description: item.description,
        images: item.images,
        availability: item.availability,
        publishStatus: 'published',
        featured: item.featured,
        sellerWhatsapp: item.sellerWhatsapp,
        sellerEmail: item.sellerEmail,
        sellerLocation: item.sellerLocation,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const sentinelRef = doc(db, 'metadata', 'seedState');
    const sentinelSnap = await getDoc(sentinelRef);
    if (!sentinelSnap.exists()) {
      batch.set(sentinelRef, {
        seededBy: adminUid,
        seededCount: LAUNCH_CATALOG_LAPTOPS.length,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return LAUNCH_CATALOG_LAPTOPS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadLaptopImages(files: File[]): Promise<string[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in as an administrator to upload laptop photographs.');
  }

  const token = await currentUser.getIdToken();
  const formData = new FormData();
  for (const file of files) {
    formData.append('images', file);
  }

  const response = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const payload = (await response.json()) as { urls?: string[]; error?: string };
  if (!response.ok || !payload.urls) {
    throw new Error(payload.error || 'Image upload failed. Please try JPG, PNG, or WebP files under 6MB.');
  }
  return payload.urls;
}

export async function submitBuyerInquiry(params: {
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  laptopId?: string;
  laptopTitle?: string;
  message: string;
}): Promise<string> {
  const inquiryId = generateSafeDocId('inq');
  const path = `inquiries/${inquiryId}`;

  const cleanName = params.senderName.trim().slice(0, 80);
  const cleanEmail = params.senderEmail.trim().slice(0, 120);
  const cleanPhone = params.senderPhone.trim().slice(0, 24);
  const cleanMessage = params.message.trim().slice(0, 1500);

  if (cleanName.length < 2) throw new Error('Please enter your full name.');
  if (cleanEmail.length < 5 || !cleanEmail.includes('@')) throw new Error('Please enter a valid email address.');
  if (cleanMessage.length < 5) throw new Error('Please include a brief message (at least 5 characters).');

  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      senderUid: params.senderUid,
      senderName: cleanName,
      senderEmail: cleanEmail,
      senderPhone: cleanPhone,
      laptopId: (params.laptopId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
      laptopTitle: (params.laptopTitle || 'General Inquiry').trim().slice(0, 160),
      message: cleanMessage,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAdminInquiries(
  onUpdate: (inquiries: Inquiry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'inquiries';
  const q = query(collection(db, path), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Inquiry[] = snapshot.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            senderUid: String(data.senderUid || ''),
            senderName: String(data.senderName || ''),
            senderEmail: String(data.senderEmail || ''),
            senderPhone: String(data.senderPhone || ''),
            laptopId: String(data.laptopId || ''),
            laptopTitle: String(data.laptopTitle || ''),
            message: String(data.message || ''),
            status: (data.status as Inquiry['status']) || 'new',
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
          };
        })
        .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: 'new' | 'replied' | 'closed'
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
