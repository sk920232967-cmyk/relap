import { LAPTOP_BRANDS, LAPTOP_CONDITIONS } from '../types/laptop';
import type { LaptopFormInput } from '../types/laptop';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  brandMax: 32,
  modelMin: 2,
  modelMax: 120,
  priceMax: 2500000,
  originalPriceMax: 3000000,
  ramMax: 32,
  storageMax: 32,
  processorMax: 80,
  generationMax: 60,
  displaySizeMax: 60,
  batteryConditionMax: 80,
  warrantyMax: 120,
  descriptionMin: 10,
  descriptionMax: 3000,
  imagesMin: 1,
  imagesMax: 8,
  imageUrlMax: 500,
  sellerWhatsappPattern: /^[0-9]{7,15}$/,
  sellerEmailMax: 120,
  sellerLocationMax: 80,
  inquiryNameMin: 2,
  inquiryNameMax: 80,
  inquiryMessageMin: 5,
  inquiryMessageMax: 1500,
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${inrFormatter.format(safe)}`;
}

export const OFFICIAL_STORE_CONTACT = {
  whatsapp: '919992369151',
  email: 'ravi23111996@gmail.com',
  location: 'Sector 23, NIT Faridabad, Haryana',
} as const;

export function sanitizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  return digits.slice(0, 15);
}

export function buildWhatsappUrl(
  whatsappNumber: string,
  laptopBrand: string,
  laptopModel: string,
  price: number
): string {
  const cleanDigits = sanitizeWhatsappNumber(whatsappNumber) || OFFICIAL_STORE_CONTACT.whatsapp;
  const message = `Hello ReLap team, I am interested in the ${laptopBrand} ${laptopModel} listed at ${formatINR(price)}. Is it still available?`;
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function calculateDiscountPercentage(price: number, originalPrice: number): number | null {
  if (!originalPrice || originalPrice <= price) return null;
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
  return pct > 0 ? pct : null;
}

export function validateLaptopInput(input: LaptopFormInput): {
  valid: boolean;
  errors: string[];
  sanitized: LaptopFormInput;
} {
  const errors: string[] = [];

  const sanitized: LaptopFormInput = {
    brand: input.brand,
    model: input.model.trim().slice(0, BLUEPRINT_LIMITS.modelMax),
    price: Number(input.price),
    originalPrice: Number(input.originalPrice) || 0,
    ram: input.ram.trim().slice(0, BLUEPRINT_LIMITS.ramMax),
    storage: input.storage.trim().slice(0, BLUEPRINT_LIMITS.storageMax),
    processor: input.processor.trim().slice(0, BLUEPRINT_LIMITS.processorMax),
    generation: input.generation.trim().slice(0, BLUEPRINT_LIMITS.generationMax),
    displaySize: input.displaySize.trim().slice(0, BLUEPRINT_LIMITS.displaySizeMax),
    batteryCondition: input.batteryCondition.trim().slice(0, BLUEPRINT_LIMITS.batteryConditionMax),
    condition: input.condition,
    warranty: input.warranty.trim().slice(0, BLUEPRINT_LIMITS.warrantyMax),
    description: input.description.trim().slice(0, BLUEPRINT_LIMITS.descriptionMax),
    images: input.images
      .map((u) => u.trim().slice(0, BLUEPRINT_LIMITS.imageUrlMax))
      .filter(Boolean)
      .slice(0, BLUEPRINT_LIMITS.imagesMax),
    availability: input.availability,
    publishStatus: input.publishStatus,
    featured: Boolean(input.featured),
    sellerWhatsapp: sanitizeWhatsappNumber(input.sellerWhatsapp),
    sellerEmail: input.sellerEmail.trim().slice(0, BLUEPRINT_LIMITS.sellerEmailMax),
    sellerLocation: input.sellerLocation.trim().slice(0, BLUEPRINT_LIMITS.sellerLocationMax),
  };

  if (!LAPTOP_BRANDS.includes(sanitized.brand)) {
    errors.push('Please select a supported laptop brand.');
  }
  if (sanitized.model.length < BLUEPRINT_LIMITS.modelMin) {
    errors.push('Model name must be at least 2 characters.');
  }
  if (!Number.isFinite(sanitized.price) || sanitized.price <= 0 || sanitized.price > BLUEPRINT_LIMITS.priceMax) {
    errors.push('Selling price must be between ₹1 and ₹25,00,000.');
  }
  if (sanitized.originalPrice < 0 || sanitized.originalPrice > BLUEPRINT_LIMITS.originalPriceMax) {
    errors.push('Original price must be between ₹0 and ₹30,00,000.');
  }
  if (sanitized.ram.length < 2) errors.push('RAM specification is required.');
  if (sanitized.storage.length < 2) errors.push('Storage specification is required.');
  if (sanitized.processor.length < 2) errors.push('Processor model is required.');
  if (sanitized.generation.length < 1) errors.push('Processor generation is required.');
  if (sanitized.displaySize.length < 2) errors.push('Display size is required.');
  if (sanitized.batteryCondition.length < 2) errors.push('Battery condition is required.');
  if (!LAPTOP_CONDITIONS.includes(sanitized.condition)) {
    errors.push('Select a valid physical condition grade.');
  }
  if (sanitized.warranty.length < 1) errors.push('Warranty details are required.');
  if (sanitized.description.length < BLUEPRINT_LIMITS.descriptionMin) {
    errors.push('Description must be at least 10 characters.');
  }
  if (sanitized.images.length < BLUEPRINT_LIMITS.imagesMin) {
    errors.push('Please upload or attach at least one laptop photograph.');
  }
  if (!BLUEPRINT_LIMITS.sellerWhatsappPattern.test(sanitized.sellerWhatsapp)) {
    errors.push('WhatsApp number must include country code and 7 to 15 digits (e.g. 919992369151).');
  }
  if (sanitized.sellerEmail.length < 5 || !sanitized.sellerEmail.includes('@')) {
    errors.push('Enter a valid seller email address.');
  }
  if (sanitized.sellerLocation.length < 2) {
    errors.push('Enter a studio location.');
  }

  return { valid: errors.length === 0, errors, sanitized };
}

export function generateSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
