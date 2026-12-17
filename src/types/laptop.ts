export type LaptopBrand =
  | 'Apple'
  | 'Dell'
  | 'HP'
  | 'Lenovo'
  | 'ASUS'
  | 'Acer'
  | 'MSI'
  | 'Samsung';

export type LaptopCondition = 'Mint' | 'Excellent' | 'Very Good' | 'Good';
export type LaptopAvailability = 'Available' | 'Sold';
export type PublishStatus = 'published' | 'draft';

export interface Laptop {
  id: string;
  brand: LaptopBrand;
  model: string;
  price: number;
  originalPrice: number;
  ram: string;
  storage: string;
  processor: string;
  generation: string;
  displaySize: string;
  batteryCondition: string;
  condition: LaptopCondition;
  warranty: string;
  description: string;
  images: string[];
  availability: LaptopAvailability;
  publishStatus: PublishStatus;
  featured: boolean;
  sellerWhatsapp: string;
  sellerEmail: string;
  sellerLocation: string;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  isPreviewSeed?: boolean;
}

export interface LaptopFormInput {
  brand: LaptopBrand;
  model: string;
  price: number;
  originalPrice: number;
  ram: string;
  storage: string;
  processor: string;
  generation: string;
  displaySize: string;
  batteryCondition: string;
  condition: LaptopCondition;
  warranty: string;
  description: string;
  images: string[];
  availability: LaptopAvailability;
  publishStatus: PublishStatus;
  featured: boolean;
  sellerWhatsapp: string;
  sellerEmail: string;
  sellerLocation: string;
}

export interface Inquiry {
  id: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  laptopId: string;
  laptopTitle: string;
  message: string;
  status: 'new' | 'replied' | 'closed';
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export const LAPTOP_BRANDS: LaptopBrand[] = [
  'Apple',
  'Dell',
  'HP',
  'Lenovo',
  'ASUS',
  'Acer',
  'MSI',
  'Samsung',
];

export const LAPTOP_CONDITIONS: LaptopCondition[] = [
  'Mint',
  'Excellent',
  'Very Good',
  'Good',
];

export const RAM_OPTIONS = ['8GB', '16GB', '24GB', '32GB', '64GB'];
export const STORAGE_OPTIONS = ['256GB SSD', '512GB SSD', '1TB SSD', '2TB SSD'];
export const PROCESSOR_FAMILIES = [
  'Apple Silicon',
  'Intel Core i5',
  'Intel Core i7',
  'Intel Core i9',
  'Intel Core Ultra',
  'AMD Ryzen',
];
