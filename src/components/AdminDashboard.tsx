import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Home,
  Laptop as LaptopIcon,
  ListChecks,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  UploadCloud,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { STUDIO_IMAGES } from '../data/seedCatalog';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  buildWhatsappUrl,
  calculateDiscountPercentage,
  formatINR,
  sanitizeWhatsappNumber,
  validateLaptopInput,
} from '../lib/validation';
import {
  bulkUpdateAllLaptopsContact,
  createLaptopListing,
  deleteLaptopListing,
  seedLaunchCatalogToFirestore,
  subscribeAdminInquiries,
  subscribeAdminLaptops,
  toggleLaptopAvailability,
  toggleLaptopFeatured,
  toggleLaptopPublishStatus,
  updateInquiryStatus,
  updateLaptopListing,
  uploadLaptopImages,
} from '../services/laptopService';
import { LAPTOP_BRANDS, LAPTOP_CONDITIONS } from '../types/laptop';
import type {
  Inquiry,
  Laptop,
  LaptopBrand,
  LaptopCondition,
  LaptopFormInput,
  PublishStatus,
} from '../types/laptop';
import { KovaIconMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';

interface AdminDashboardProps {
  onBackToStorefront: () => void;
  onPreviewLaptop: (laptop: Laptop) => void;
}

type AdminSection =
  | 'dashboard'
  | 'add'
  | 'manage'
  | 'posts'
  | 'inquiries'
  | 'customers'
  | 'settings';

const PREFS_KEY = 'relap_admin_defaults_v3';

interface AdminDefaults {
  sellerWhatsapp: string;
  sellerEmail: string;
  sellerLocation: string;
  warranty: string;
}

const DEFAULT_PREFS: AdminDefaults = {
  sellerWhatsapp: '919992369151',
  sellerEmail: 'ravi23111996@gmail.com',
  sellerLocation: 'Sector 23, NIT Faridabad, Haryana',
  warranty: '12 Months ReLap Certified Hardware Warranty',
};

function loadAdminDefaults(): AdminDefaults {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AdminDefaults>;
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return DEFAULT_PREFS;
  }
}

function buildEmptyForm(defaults: AdminDefaults): LaptopFormInput {
  return {
    brand: 'Apple',
    model: '',
    price: 45000,
    originalPrice: 65000,
    ram: '16GB',
    storage: '512GB SSD',
    processor: '',
    generation: 'Latest Certified Gen',
    displaySize: '14.0" Full HD Display',
    batteryCondition: '95% Capacity · Verified Healthy',
    condition: 'Excellent',
    warranty: defaults.warranty,
    description: '',
    images: [],
    availability: 'Available',
    publishStatus: 'published',
    featured: false,
    sellerWhatsapp: defaults.sellerWhatsapp,
    sellerEmail: defaults.sellerEmail,
    sellerLocation: defaults.sellerLocation,
  };
}

const STUDIO_PRESET_PHOTOS = [
  { label: 'MacBook', url: STUDIO_IMAGES.apple },
  { label: 'Dell XPS', url: STUDIO_IMAGES.dell },
  { label: 'ThinkPad', url: STUDIO_IMAGES.lenovo },
  { label: 'HP Spectre', url: STUDIO_IMAGES.hp },
  { label: 'ASUS Zenbook', url: STUDIO_IMAGES.asus },
];

function KpiSparkline({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 84 26" className="w-20 h-6 shrink-0" fill="none" aria-hidden="true">
      <path
        d="M2 22C11 22 14 14 23 15C32 16 36 20 45 13C54 6 60 12 69 7C75 4 79 3 82 3"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AdminDashboard({
  onBackToStorefront,
  onPreviewLaptop,
}: AdminDashboardProps) {
  const {
    user,
    authReady,
    isAdmin,
    adminCheckLoading,
    authError,
    signInWithGoogle,
    signInWithPhonePassword,
    registerWithPhonePassword,
    resendVerificationEmail,
    refreshAuthSession,
    setAccountPassword,
    signOutUser,
    clearAuthError,
  } = useAuth();

  // Auth gate state
  const [loginMethod, setLoginMethod] = useState<'phone' | 'google'>('phone');
  const [phoneAuthMode, setPhoneAuthMode] = useState<'signin' | 'register'>('signin');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phoneAuthBusy, setPhoneAuthBusy] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Admin workspace navigation & search
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'published' | 'draft' | 'sold'>(
    'all'
  );

  // Store defaults
  const [defaults, setDefaults] = useState<AdminDefaults>(() => loadAdminDefaults());

  // Live Firestore collections
  const [laptops, setLaptops] = useState<Laptop[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Composer / Quick Add state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LaptopFormInput>(() => buildEmptyForm(loadAdminDefaults()));
  const [showAdvancedSpecs, setShowAdvancedSpecs] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingDefaults, setSavingDefaults] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setLaptops([]);
      setInquiries([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setDataError(null);

    const unsubLaptops = subscribeAdminLaptops(
      (rows) => {
        setLaptops(rows);
        setDataLoading(false);
      },
      (err) => {
        setDataError(err.message);
        setDataLoading(false);
      }
    );

    const unsubInquiries = subscribeAdminInquiries(
      (rows) => setInquiries(rows),
      (err) => console.error('Inquiry listener error:', err)
    );

    return () => {
      unsubLaptops();
      unsubInquiries();
    };
  }, [authReady, isAdmin]);

  // Derived customer directory from live Firestore inquiries
  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        email: string;
        phone: string;
        count: number;
        latestLaptop: string;
        latestDate: Date | null;
      }
    >();

    for (const inq of inquiries) {
      const key = (inq.senderEmail || inq.senderUid).toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          name: inq.senderName,
          email: inq.senderEmail,
          phone: inq.senderPhone || '',
          count: 1,
          latestLaptop: inq.laptopTitle,
          latestDate: inq.createdAt ?? null,
        });
      } else {
        existing.count += 1;
        if (!existing.phone && inq.senderPhone) existing.phone = inq.senderPhone;
      }
    }
    return Array.from(map.values());
  }, [inquiries]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const resetComposer = () => {
    setEditingId(null);
    setForm(buildEmptyForm(defaults));
    setFeedback(null);
  };

  const handleOpenNewComposer = (section: AdminSection = 'add') => {
    resetComposer();
    setActiveSection(section);
    setMobileSidebarOpen(false);
  };

  const handleEditLaptop = (item: Laptop) => {
    setEditingId(item.id);
    setForm({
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
      publishStatus: item.publishStatus,
      featured: item.featured,
      sellerWhatsapp: item.sellerWhatsapp,
      sellerEmail: item.sellerEmail,
      sellerLocation: item.sellerLocation,
    });
    setFeedback(null);
    setActiveSection('add');
    setMobileSidebarOpen(false);
  };

  const handleDuplicateLaptop = (item: Laptop) => {
    setEditingId(null);
    setForm({
      brand: item.brand,
      model: `${item.model} (Copy)`,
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
      images: [...item.images],
      availability: 'Available',
      publishStatus: 'draft',
      featured: false,
      sellerWhatsapp: item.sellerWhatsapp,
      sellerEmail: item.sellerEmail,
      sellerLocation: item.sellerLocation,
    });
    showToast('success', `Loaded a copy of "${item.model}" into Add Laptop.`);
    setActiveSection('add');
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 8 - form.images.length;
    if (remainingSlots <= 0) {
      showToast('error', 'Maximum 8 photographs per laptop listing.');
      return;
    }

    const selected = Array.from(files).slice(0, remainingSlots);
    setUploadingImages(true);
    setFeedback(null);
    try {
      const urls = await uploadLaptopImages(selected);
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...urls].slice(0, 8),
      }));
      showToast('success', `Uploaded ${urls.length} studio photo${urls.length > 1 ? 's' : ''}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPresetPhoto = (url: string) => {
    if (form.images.length >= 8) {
      showToast('error', 'Maximum 8 photographs per listing.');
      return;
    }
    if (form.images.includes(url)) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
  };

  const handleAddCustomImageUrl = () => {
    const clean = customImageUrl.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('/')) {
      showToast('error', 'Image URL must start with https:// or /');
      return;
    }
    if (form.images.length >= 8) {
      showToast('error', 'Maximum 8 photographs per listing.');
      return;
    }
    setForm((prev) => ({ ...prev, images: [...prev.images, clean] }));
    setCustomImageUrl('');
  };

  const handleRemoveImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleMakeCoverImage = (index: number) => {
    if (index === 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return { ...prev, images: next };
    });
  };

  const handleSaveListing = async (targetStatus: PublishStatus) => {
    if (!user) return;
    setFeedback(null);

    const payload: LaptopFormInput = {
      ...form,
      publishStatus: targetStatus,
    };

    const check = validateLaptopInput(payload);
    if (!check.valid) {
      showToast('error', check.errors[0]);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateLaptopListing(editingId, payload);
        showToast(
          'success',
          targetStatus === 'published'
            ? `"${payload.brand} ${payload.model}" updated and published live.`
            : `"${payload.brand} ${payload.model}" saved as draft.`
        );
      } else {
        await createLaptopListing(payload, user.uid);
        showToast(
          'success',
          targetStatus === 'published'
            ? `"${payload.brand} ${payload.model}" published live to the storefront.`
            : `"${payload.brand} ${payload.model}" saved to drafts.`
        );
      }
      setEditingId(null);
      setForm(buildEmptyForm(defaults));
      if (activeSection === 'add') {
        setActiveSection('manage');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save listing.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedCatalog = async () => {
    if (!user) return;
    setSeeding(true);
    setFeedback(null);
    try {
      const count = await seedLaunchCatalogToFirestore(user.uid);
      showToast(
        'success',
        `Imported ${count} curated launch laptops into Firestore. You can now edit, mark sold, or feature any listing.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to import starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickToggle = async (
    id: string,
    fn: () => Promise<void>,
    successMessage: string
  ) => {
    setActionBusyId(id);
    setFeedback(null);
    try {
      await fn();
      showToast('success', successMessage);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (item: Laptop) => {
    setActionBusyId(item.id);
    setFeedback(null);
    try {
      await deleteLaptopListing(item.id);
      setConfirmDeleteId(null);
      showToast('success', `Deleted "${item.brand} ${item.model}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDefaults(true);
    setFeedback(null);
    const normalizedDefaults: AdminDefaults = {
      ...defaults,
      sellerWhatsapp: sanitizeWhatsappNumber(defaults.sellerWhatsapp),
      sellerEmail: defaults.sellerEmail.trim(),
      sellerLocation: defaults.sellerLocation.trim(),
      warranty: defaults.warranty.trim(),
    };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(normalizedDefaults));
      setDefaults(normalizedDefaults);
      setForm((prev) => ({
        ...prev,
        sellerWhatsapp: normalizedDefaults.sellerWhatsapp,
        sellerEmail: normalizedDefaults.sellerEmail,
        sellerLocation: normalizedDefaults.sellerLocation,
        warranty: normalizedDefaults.warranty,
      }));
      const updatedCount = await bulkUpdateAllLaptopsContact(
        laptops.map((item) => item.id),
        {
          sellerWhatsapp: normalizedDefaults.sellerWhatsapp,
          sellerEmail: normalizedDefaults.sellerEmail,
          sellerLocation: normalizedDefaults.sellerLocation,
        }
      );
      showToast(
        'success',
        updatedCount > 0
          ? `WhatsApp (+${normalizedDefaults.sellerWhatsapp}) & store contact updated across all ${updatedCount} listings!`
          : 'Default store seller settings saved for new listings.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not update store contact settings.'
      );
    } finally {
      setSavingDefaults(false);
    }
  };

  const handlePhoneAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneAuthBusy(true);
    try {
      if (phoneAuthMode === 'signin') {
        await signInWithPhonePassword(adminPhone, adminPassword);
      } else {
        await registerWithPhonePassword(adminPhone, adminPassword);
      }
    } finally {
      setPhoneAuthBusy(false);
    }
  };

  // Auth loading state
  if (!authReady || adminCheckLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EAF0E6] px-4">
        <div className="text-center space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-[#47594A]">
            Verifying administrator credentials
          </p>
          <p className="font-display text-2xl font-bold text-[#121814]">ReLap Admin Panel</p>
        </div>
      </div>
    );
  }

  // Unauthenticated Sign-In Gate (Phone & Password + Google Account)
  if (!user) {
    return (
      <div className="min-h-screen bg-[linear-gradient(135deg,#DCE8CE_0%,#EEF4E7_50%,#D4E4C5_100%)] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-[#DCE4D7] rounded-[12px] shadow-[0_24px_60px_-24px_rgba(18,32,22,0.22)] p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[#121814] mb-1">
              <KovaIconMark className="w-6 h-6 text-[#3D6B3E]" />
              <span className="font-display font-extrabold tracking-[-0.02em] text-lg">
                Re<span className="font-semibold">Lap</span>
              </span>
              <span className="text-xs font-medium text-[#556057]">· Admin Panel</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#121814] tracking-tight">
              Welcome Back, Admin
            </h1>
            <p className="text-sm text-[#556057] leading-relaxed">
              Sign in with your administrator phone number &amp; password or your authorized Google account.
            </p>
          </div>

          <div className="grid grid-cols-2 bg-[#EEF3EB] p-1 rounded-[10px]">
            <button
              type="button"
              onClick={() => {
                setLoginMethod('phone');
                clearAuthError();
              }}
              className={`py-2 text-xs font-semibold rounded-[8px] transition-colors ${
                loginMethod === 'phone'
                  ? 'bg-white text-[#121814] shadow-xs'
                  : 'text-[#556057] hover:text-[#121814]'
              }`}
            >
              Phone &amp; Password
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMethod('google');
                clearAuthError();
              }}
              className={`py-2 text-xs font-semibold rounded-[8px] transition-colors ${
                loginMethod === 'google'
                  ? 'bg-white text-[#121814] shadow-xs'
                  : 'text-[#556057] hover:text-[#121814]'
              }`}
            >
              Google Account
            </button>
          </div>

          {authError && (
            <div className="p-3.5 bg-[#FDF6F6] border border-[#E8CACA] rounded-[8px] text-xs text-[#8B3A3A] leading-relaxed">
              {authError}
            </div>
          )}

          {loginMethod === 'phone' ? (
            <form onSubmit={(e) => void handlePhoneAuthSubmit(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-phone" className="block text-xs font-semibold text-[#121814]">
                  Admin Phone Number or Email
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#556057] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-phone"
                    type="text"
                    required
                    value={adminPhone}
                    onChange={(e) => setAdminPhone(e.target.value)}
                    placeholder="+91 99923 69151 or admin email"
                    className="w-full border border-[#DCE2D8] rounded-[8px] pl-10 pr-3.5 py-2.5 text-sm font-mono text-[#121814] focus:outline-none focus:border-[#2D5A3D]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#121814]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#556057] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full border border-[#DCE2D8] rounded-[8px] pl-10 pr-10 py-2.5 text-sm text-[#121814] focus:outline-none focus:border-[#2D5A3D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#556057] hover:text-[#121814]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={phoneAuthBusy}
                className="w-full py-3 px-5 rounded-[10px] bg-[#16281C] text-white text-sm font-semibold hover:bg-[#2C4E35] disabled:opacity-50 transition-colors"
              >
                {phoneAuthBusy
                  ? 'Please wait...'
                  : phoneAuthMode === 'signin'
                  ? 'Sign In with Phone & Password'
                  : 'Create Phone & Password Account'}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPhoneAuthMode((prev) => (prev === 'signin' ? 'register' : 'signin'));
                    clearAuthError();
                  }}
                  className="text-[#3D6B3E] hover:text-[#121814] font-medium underline underline-offset-4"
                >
                  {phoneAuthMode === 'signin'
                    ? 'First time? Create Phone Login'
                    : 'Already created? Back to Sign In'}
                </button>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="text-[#556057] hover:text-[#121814]"
                >
                  Use Google
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-3.5 px-5 rounded-[10px] bg-[#16281C] text-white text-sm font-semibold hover:bg-[#2C4E35] transition-colors flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full py-2.5 px-5 rounded-[10px] border border-[#DCE2D8] text-xs font-semibold text-[#556057] hover:text-[#121814] hover:border-[#121814] transition-colors"
          >
            Return to Public Storefront
          </button>
        </div>
      </div>
    );
  }

  // Authenticated non-admin or unverified admin notice
  if (!isAdmin) {
    const isUnverifiedAdminAccount =
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() && !user.emailVerified;

    if (isUnverifiedAdminAccount) {
      return (
        <div className="min-h-screen bg-[#EAF0E6] flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full bg-white border border-[#DCE4D7] rounded-[12px] p-8 sm:p-10 space-y-5">
            <div className="w-10 h-10 bg-[#EDF6E7] border border-[#C7DFB8] rounded-[8px] flex items-center justify-center text-[#2D5A3D]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-[#121814]">
                Verify Your Admin Email Once
              </h1>
              <p className="text-sm text-[#556057] leading-relaxed">
                Password login succeeded for{' '}
                <span className="font-mono text-[#121814]">{user.email}</span>, but Firebase
                requires one-time email verification before unlocking database write access.
              </p>
            </div>

            {verificationNotice && (
              <div className="p-3 bg-[#EDF6E7] border border-[#C7DFB8] rounded-[8px] text-xs text-[#1E4D24] leading-relaxed">
                {verificationNotice}
              </div>
            )}

            {authError && (
              <div className="p-3 bg-[#FDF6F6] border border-[#E8CACA] rounded-[8px] text-xs text-[#8B3A3A] leading-relaxed">
                {authError}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={verificationBusy}
                onClick={async () => {
                  setVerificationBusy(true);
                  setVerificationNotice(null);
                  try {
                    await resendVerificationEmail();
                    setVerificationNotice(
                      `Verification link sent to ${user.email}. Open Gmail (check Spam too), click the link, then click "I Verified — Open Admin Panel" below.`
                    );
                  } catch (err) {
                    setVerificationNotice(
                      err instanceof Error ? err.message : 'Unable to send verification email.'
                    );
                  } finally {
                    setVerificationBusy(false);
                  }
                }}
                className="w-full py-3 px-4 rounded-[10px] bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35] disabled:opacity-50 transition-colors"
              >
                {verificationBusy ? 'Sending...' : '1. Send Verification Link to Gmail'}
              </button>

              <button
                type="button"
                disabled={verificationBusy}
                onClick={async () => {
                  setVerificationBusy(true);
                  setVerificationNotice(null);
                  const ok = await refreshAuthSession();
                  if (!ok) {
                    setVerificationNotice(
                      'Email is still not verified yet. Please click the verification link in your Gmail inbox first, then click this button again.'
                    );
                  }
                  setVerificationBusy(false);
                }}
                className="w-full py-3 px-4 rounded-[10px] bg-[#2D5A3D] text-white text-xs font-semibold hover:bg-[#224730] disabled:opacity-50 transition-colors"
              >
                2. I Verified — Open Admin Panel
              </button>

              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full py-2.5 px-4 rounded-[10px] border border-[#2D5A3D] text-[#1D4B22] text-xs font-semibold hover:bg-[#EDF6E7] transition-colors"
              >
                Or Verify Instantly with Google Sign-In
              </button>
            </div>

            <div className="flex gap-3 pt-2 border-t border-[#EFF3EC]">
              <button
                type="button"
                onClick={signOutUser}
                className="flex-1 py-2.5 px-3 rounded-[10px] border border-[#DCE2D8] text-xs font-semibold text-[#556057] hover:text-[#121814] transition-colors"
              >
                Switch Account
              </button>
              <button
                type="button"
                onClick={onBackToStorefront}
                className="flex-1 py-2.5 px-3 rounded-[10px] border border-[#DCE2D8] text-xs font-semibold text-[#556057] hover:text-[#121814] transition-colors"
              >
                Back to Storefront
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#EAF0E6] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-[#DCE4D7] rounded-[12px] p-8 sm:p-10 space-y-6">
          <div className="w-10 h-10 bg-[#FDF6F6] border border-[#E8CACA] rounded-[8px] flex items-center justify-center text-[#8B3A3A]">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#121814]">
              Administrator Privileges Required
            </h1>
            <p className="text-sm text-[#556057] leading-relaxed">
              You are signed in as <span className="font-mono text-[#121814]">{user.email}</span>,
              which is not the configured Admin account. Please switch to{' '}
              <span className="font-mono font-semibold text-[#121814]">
                {BOOTSTRAPPED_ADMIN_EMAIL}
              </span>{' '}
              (or phone <span className="font-mono font-semibold text-[#121814]">9992369151</span>).
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={signOutUser}
              className="flex-1 py-3 px-4 rounded-[10px] bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35] transition-colors"
            >
              Switch Account
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="flex-1 py-3 px-4 rounded-[10px] border border-[#DCE2D8] text-xs font-semibold text-[#121814] hover:bg-[#EEF3EB] transition-colors"
            >
              Back to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Live computed metrics from Firestore
  const publishedCount = laptops.filter((l) => l.publishStatus === 'published').length;
  const draftCount = laptops.filter((l) => l.publishStatus === 'draft').length;
  const soldCount = laptops.filter((l) => l.availability === 'Sold').length;
  const availableCount = laptops.filter((l) => l.availability === 'Available').length;
  const featuredCount = laptops.filter((l) => l.featured).length;
  const openInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  const visibleInventory = laptops.filter((l) => {
    if (inventoryFilter === 'published' && l.publishStatus !== 'published') return false;
    if (inventoryFilter === 'draft' && l.publishStatus !== 'draft') return false;
    if (inventoryFilter === 'sold' && l.availability !== 'Sold') return false;
    const q = adminSearch.trim().toLowerCase();
    if (q) {
      const hay = `${l.brand} ${l.model} ${l.processor} ${l.ram} ${l.storage} ${l.condition}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredInquiries = inquiries.filter((inq) => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return true;
    return `${inq.senderName} ${inq.senderEmail} ${inq.laptopTitle} ${inq.message}`
      .toLowerCase()
      .includes(q);
  });

  const liveDiscountPreview = calculateDiscountPercentage(form.price, form.originalPrice);
  const adminInitial = (user.displayName || user.email || 'A').charAt(0).toUpperCase();

  const navItems: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'add', label: 'Add Laptop', icon: Plus },
    { id: 'manage', label: 'Manage Laptops', icon: LaptopIcon, badge: laptops.length || undefined },
    { id: 'posts', label: 'Posts / Listings', icon: FileText },
    {
      id: 'inquiries',
      label: 'Orders & Inquiries',
      icon: MessageSquare,
      badge: openInquiriesCount || undefined,
    },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Reusable Quick Add / Full Composer Form Body
  const renderComposerForm = (compact: boolean) => (
    <div className="space-y-4">
      <div className={`grid grid-cols-1 ${compact ? 'xl:grid-cols-12' : 'md:grid-cols-12'} gap-5`}>
        {/* Left: Photo Dropzone & Thumbnail Rail */}
        <div className={`${compact ? 'xl:col-span-4' : 'md:col-span-5'} space-y-3`}>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void handleFileUpload(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer rounded-[12px] border-2 border-dashed p-5 text-center transition-colors flex flex-col items-center justify-center min-h-[155px] ${
              dragOver
                ? 'border-[#3D6B3E] bg-[#E8F2E4]'
                : 'border-[#D5DED0] bg-[#F6F9F4] hover:border-[#3D6B3E]/70'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-[#3D6B3E]/12 text-[#2E6B34] flex items-center justify-center mb-2.5">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-[#121814]">
              {uploadingImages ? 'Uploading Photos...' : 'Upload Laptop Photos'}
            </p>
            <p className="text-[11px] text-[#556057] mt-1">
              Drag &amp; drop or click to upload (Max 8 images)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => void handleFileUpload(e.target.files)}
              className="hidden"
            />
          </div>

          {/* Thumbnail Row + Quick Add Slot */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {form.images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative group w-14 h-12 rounded-[8px] overflow-hidden border border-[#DCE2D8] bg-[#EEF2EC] shrink-0"
              >
                <ResilientImage src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                {idx === 0 && (
                  <span className="absolute bottom-0 inset-x-0 bg-[#121814]/80 text-[8px] text-white text-center py-0.5 font-semibold">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  aria-label="Remove photo"
                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#121814]/85 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => handleMakeCoverImage(idx)}
                    title="Make cover"
                    className="absolute bottom-0.5 left-0.5 px-1 rounded bg-white/90 text-[8px] font-bold text-[#121814] opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    1st
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-14 h-12 rounded-[8px] border border-dashed border-[#C7D2C2] bg-white hover:bg-[#F3F7F0] flex items-center justify-center text-[#556057] hover:text-[#121814] shrink-0 transition-colors"
              title="Add more photos"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Studio Preset Photos (helpful for testing/fast posts) */}
          <div className="space-y-1.5">
            <p className="text-[10.5px] font-semibold text-[#556057]">Quick studio presets:</p>
            <div className="flex flex-wrap gap-1.5">
              {STUDIO_PRESET_PHOTOS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleAddPresetPhoto(preset.url)}
                  className="px-2 py-1 rounded-[6px] bg-[#F3F6F1] hover:bg-[#E2ECD9] text-[10.5px] font-medium text-[#2E3A30] transition-colors"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {!compact && (
            <div className="flex gap-2 pt-1">
              <input
                type="url"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="Or paste https:// image URL..."
                className="flex-1 rounded-[8px] border border-[#DCE2D8] px-3 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
              <button
                type="button"
                onClick={handleAddCustomImageUrl}
                className="px-3 py-2 rounded-[8px] bg-[#EEF3EB] hover:bg-[#DCE8CE] text-xs font-semibold text-[#121814]"
              >
                Add
              </button>
            </div>
          )}
        </div>

        {/* Right: Structured Spec Inputs (Matching Reference Grid) */}
        <div className={`${compact ? 'xl:col-span-8' : 'md:col-span-7'} space-y-3.5`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">Brand</label>
              <select
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value as LaptopBrand })}
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              >
                {LAPTOP_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">Model</label>
              <input
                type="text"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="e.g. MacBook Air M1"
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">Price (₹)</label>
              <input
                type="number"
                min={1000}
                value={form.price || ''}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                placeholder="e.g. 45000"
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs font-mono text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">
                Original Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.originalPrice || ''}
                onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })}
                placeholder="e.g. 65000"
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs font-mono text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">RAM</label>
              <input
                type="text"
                value={form.ram}
                onChange={(e) => setForm({ ...form, ram: e.target.value })}
                placeholder="e.g. 16GB"
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">Storage</label>
              <input
                type="text"
                value={form.storage}
                onChange={(e) => setForm({ ...form, storage: e.target.value })}
                placeholder="e.g. 512GB SSD"
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">Processor</label>
              <input
                type="text"
                value={form.processor}
                onChange={(e) => setForm({ ...form, processor: e.target.value })}
                placeholder="e.g. i5 / M1"
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#3C463E]">Condition</label>
              <select
                value={form.condition}
                onChange={(e) =>
                  setForm({ ...form, condition: e.target.value as LaptopCondition })
                }
                className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
              >
                {LAPTOP_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[#3C463E]">Description</label>
            <textarea
              rows={compact ? 2 : 4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Write detailed description, condition notes, accessories included..."
              className="w-full rounded-[8px] border border-[#DCE2D8] bg-white px-3 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E] resize-none"
            />
          </div>

          {/* Expandable Full Specs (always open in dedicated Add Laptop view, toggleable on Dashboard) */}
          {compact && (
            <button
              type="button"
              onClick={() => setShowAdvancedSpecs((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#3D6B3E] hover:text-[#121814]"
            >
              <span>
                {showAdvancedSpecs
                  ? 'Hide extended specs & WhatsApp'
                  : 'Edit generation, display, battery, warranty & WhatsApp'}
              </span>
              {showAdvancedSpecs ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {(!compact || showAdvancedSpecs) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#3C463E]">Generation</label>
                <input
                  type="text"
                  value={form.generation}
                  onChange={(e) => setForm({ ...form, generation: e.target.value })}
                  placeholder="e.g. 13th Gen / M3 Series"
                  className="w-full rounded-[8px] border border-[#DCE2D8] px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#3C463E]">
                  Display Size
                </label>
                <input
                  type="text"
                  value={form.displaySize}
                  onChange={(e) => setForm({ ...form, displaySize: e.target.value })}
                  placeholder='e.g. 14.0" 2.8K OLED'
                  className="w-full rounded-[8px] border border-[#DCE2D8] px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#3C463E]">
                  Battery Condition
                </label>
                <input
                  type="text"
                  value={form.batteryCondition}
                  onChange={(e) => setForm({ ...form, batteryCondition: e.target.value })}
                  placeholder="e.g. 95% Capacity"
                  className="w-full rounded-[8px] border border-[#DCE2D8] px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#3C463E]">
                  Warranty Details
                </label>
                <input
                  type="text"
                  value={form.warranty}
                  onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                  placeholder="e.g. 12 Months Warranty"
                  className="w-full rounded-[8px] border border-[#DCE2D8] px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#3C463E]">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={form.sellerWhatsapp}
                  onChange={(e) => setForm({ ...form, sellerWhatsapp: e.target.value })}
                  placeholder="919992369151"
                  className="w-full rounded-[8px] border border-[#DCE2D8] px-2.5 py-2 text-xs font-mono text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#3C463E]">
                  Studio Location
                </label>
                <input
                  type="text"
                  value={form.sellerLocation}
                  onChange={(e) => setForm({ ...form, sellerLocation: e.target.value })}
                  placeholder="Sector 23, NIT Faridabad, Haryana"
                  className="w-full rounded-[8px] border border-[#DCE2D8] px-2.5 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
            </div>
          )}

          {/* Bottom Publish Bar (Toggle Switch + Publish Laptop Button matching screenshot) */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFF3EC]">
            <div className="flex flex-wrap items-center gap-4">
              {/* Publish Now Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={form.publishStatus === 'published'}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    publishStatus: prev.publishStatus === 'published' ? 'draft' : 'published',
                  }))
                }
                className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#121814]"
              >
                <span
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                    form.publishStatus === 'published' ? 'bg-[#2F9E44]' : 'bg-[#CBD5C7]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                      form.publishStatus === 'published' ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
                <span>{form.publishStatus === 'published' ? 'Publish Now' : 'Save as Draft'}</span>
              </button>

              {/* Feature on Homepage Toggle */}
              <label className="inline-flex items-center gap-1.5 text-xs text-[#556057] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-[#2F9E44] rounded"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="px-4 py-2.5 rounded-full border border-[#DCE2D8] text-xs font-semibold text-[#556057] hover:text-[#121814]"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="button"
                disabled={saving || uploadingImages}
                onClick={() => void handleSaveListing(form.publishStatus)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#16281C] hover:bg-[#2A4D33] text-white text-xs font-semibold shadow-sm disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {saving
                    ? 'Saving...'
                    : editingId
                    ? 'Update Laptop'
                    : form.publishStatus === 'published'
                    ? 'Publish Laptop'
                    : 'Save Draft'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#EAF0E6] text-[#121814]">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0D1A11]/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* LEFT DARK FOREST SIDEBAR (Exact Reference Aesthetic) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[250px] shrink-0 bg-[linear-gradient(180deg,#112016_0%,#162A1D_55%,#1E3525_100%)] text-[#DCE8D8] flex flex-col justify-between p-4 transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Top Brand Lockup */}
          <div className="flex items-center justify-between px-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveSection('dashboard')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-9 h-9 rounded-[10px] bg-[#2D5A3D]/40 border border-[#62A466]/30 flex items-center justify-center text-[#7DD47D]">
                <KovaIconMark className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-extrabold text-[18px] tracking-[-0.02em] text-white leading-none">
                  Re<span className="font-semibold">Lap</span>
                </p>
                <p className="text-[11px] text-[#9BB49D] mt-0.5">Admin Panel</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden w-8 h-8 rounded-[8px] bg-white/10 flex items-center justify-center text-white"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation Items */}
          <nav className="space-y-1" aria-label="Admin navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'add' && !editingId) {
                      resetComposer();
                    }
                    setActiveSection(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[10px] text-[13px] font-medium transition-all ${
                    active
                      ? 'bg-white/14 text-white shadow-xs'
                      : 'text-[#B8CCB9] hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#4E8E52] text-white' : 'text-[#8FAD91]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-white/10 text-[#C8DFC9]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={signOutUser}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] font-medium text-[#B8CCB9] hover:bg-white/6 hover:text-white transition-colors"
            >
              <span className="w-7 h-7 rounded-[8px] flex items-center justify-center text-[#8FAD91]">
                <LogOut className="w-4 h-4" />
              </span>
              <span>Logout</span>
            </button>
          </nav>
        </div>

        {/* Bottom Sidebar Promo Card (Matching Reference "Smart Business. Bigger Growth.") */}
        <div className="pt-4">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full group rounded-[12px] border border-white/12 bg-white/5 hover:bg-white/10 p-3.5 text-left transition-colors space-y-3"
          >
            <div className="aspect-[16/9] rounded-[8px] overflow-hidden bg-[#0E1912]">
              <ResilientImage
                src={STUDIO_IMAGES.dell}
                alt="ReLap storefront preview"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-white leading-snug">
                  Smart Business.
                  <br />
                  Bigger Growth.
                </p>
                <span className="inline-flex items-center gap-1 text-[10.5px] text-[#98C89B] mt-1">
                  <span>Open Storefront</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </div>
              <div className="flex items-end gap-1 h-7" aria-hidden="true">
                <span className="w-1.5 h-2.5 rounded-t bg-[#4E8E52]/60" />
                <span className="w-1.5 h-4 rounded-t bg-[#4E8E52]/80" />
                <span className="w-1.5 h-5.5 rounded-t bg-[#5EB062]" />
                <span className="w-1.5 h-7 rounded-t bg-[#7CD880]" />
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* RIGHT MAIN WORKSPACE VIEWPORT */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Admin Header Bar (Search + Storefront + Notification Bell + Admin Profile) */}
        <header className="sticky top-0 z-30 bg-[#EAF0E6]/92 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5 border-b border-[#DCE5D7]">
          <div className="max-w-[1260px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden w-9 h-9 rounded-full bg-white border border-[#DCE4D7] flex items-center justify-center text-[#121814] shrink-0"
                aria-label="Open admin navigation"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#556057] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Search laptops, brands..."
                  className="w-full bg-white rounded-full border border-[#DCE4D7] pl-10 pr-4 py-2 text-xs sm:text-sm text-[#121814] placeholder:text-[#6B766D] shadow-2xs focus:outline-none focus:border-[#3D6B3E]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onBackToStorefront}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#DCE4D7] text-xs font-semibold text-[#121814] hover:border-[#3D6B3E] hover:text-[#3D6B3E] transition-colors whitespace-nowrap"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Storefront</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('inquiries')}
                className="relative w-9 h-9 rounded-full bg-white border border-[#DCE4D7] flex items-center justify-center text-[#121814] hover:border-[#3D6B3E] transition-colors"
                aria-label={`Buyer inquiries (${openInquiriesCount} new)`}
                title="View Buyer Inquiries"
              >
                <Bell className="w-4 h-4" />
                {openInquiriesCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D9383A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {openInquiriesCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white border border-[#DCE4D7] hover:border-[#3D6B3E] transition-colors"
                title={user.email || 'Admin Settings'}
              >
                <span className="w-7 h-7 rounded-full bg-[#16281C] text-white text-xs font-bold flex items-center justify-center">
                  {adminInitial}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#121814]">Admin</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content Area */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 lg:py-6">
          <div className="max-w-[1260px] mx-auto space-y-5">
            {/* Live Action Toast Banner */}
            {feedback && (
              <div
                className={`px-4 py-3 rounded-[10px] border text-xs sm:text-sm flex items-center justify-between gap-4 ${
                  feedback.type === 'success'
                    ? 'bg-[#E4F2DE] border-[#BBD9B0] text-[#153B1A]'
                    : 'bg-[#FDF4F4] border-[#ECCACA] text-[#8B2E2E]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {feedback.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                  )}
                  <span className="font-medium">{feedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="opacity-70 hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {dataError && (
              <div className="p-4 rounded-[10px] bg-[#FDF4F4] border border-[#ECCACA] text-xs font-mono text-[#8B2E2E]">
                {dataError}
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 1: DASHBOARD OVERVIEW (EXACT REFERENCE BENTO LAYOUT)    */}
            {/* ============================================================== */}
            {activeSection === 'dashboard' && (
              <div className="space-y-5">
                {/* Welcome Sage Hero Banner */}
                <div className="relative overflow-hidden rounded-[14px] bg-[linear-gradient(120deg,#DCE8CE_0%,#EBF3E1_52%,#C9DDB7_100%)] border border-[#D2DFC6] px-6 py-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="space-y-1.5 z-10">
                    <h1 className="font-display text-2xl sm:text-[28px] font-extrabold text-[#121814] tracking-[-0.025em]">
                      Welcome Back, Admin!
                    </h1>
                    <p className="text-xs sm:text-sm text-[#394A3C]">
                      Here&apos;s what&apos;s happening with your ReLap laptop store today.
                    </p>
                    {laptops.length === 0 && !dataLoading && (
                      <div className="pt-2">
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={handleSeedCatalog}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35] disabled:opacity-50 transition-colors"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {seeding
                              ? 'Importing Launch Laptops...'
                              : 'Import 10 Launch Laptops to Database'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="w-44 sm:w-52 h-28 rounded-[10px] overflow-hidden border border-white/80 shadow-[0_18px_36px_-18px_rgba(18,24,20,0.3)] bg-white shrink-0 z-10">
                    <ResilientImage
                      src={STUDIO_IMAGES.apple}
                      alt="Featured ReLap studio laptop"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* 4 KPI Stat Cards with Sparklines */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {/* Total Laptops */}
                  <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-4 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-[12px] bg-[#2F9E44] text-white flex items-center justify-center shrink-0">
                        <LaptopIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-2xl font-extrabold text-[#121814] tabular-nums leading-none">
                          {laptops.length}
                        </p>
                        <p className="text-xs font-medium text-[#556057] mt-1 truncate">
                          Total Laptops
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] font-semibold text-[#2B8A3E] tabular-nums">
                        {availableCount} active
                      </span>
                      <KpiSparkline color="#2F9E44" />
                    </div>
                  </div>

                  {/* Total Inquiries */}
                  <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-4 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-[12px] bg-[#228BE6] text-white flex items-center justify-center shrink-0">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-2xl font-extrabold text-[#121814] tabular-nums leading-none">
                          {inquiries.length}
                        </p>
                        <p className="text-xs font-medium text-[#556057] mt-1 truncate">
                          Total Inquiries
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] font-semibold text-[#1C7ED6] tabular-nums">
                        {openInquiriesCount} open
                      </span>
                      <KpiSparkline color="#228BE6" />
                    </div>
                  </div>

                  {/* Live Published */}
                  <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-4 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-[12px] bg-[#7950F2] text-white flex items-center justify-center shrink-0">
                        <Eye className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-2xl font-extrabold text-[#121814] tabular-nums leading-none">
                          {publishedCount}
                        </p>
                        <p className="text-xs font-medium text-[#556057] mt-1 truncate">
                          Live Published
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] font-semibold text-[#6741D9] tabular-nums">
                        {featuredCount} featured
                      </span>
                      <KpiSparkline color="#7950F2" />
                    </div>
                  </div>

                  {/* Sold Laptops */}
                  <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-4 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-[12px] bg-[#37B24D] text-white flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-2xl font-extrabold text-[#121814] tabular-nums leading-none">
                          {soldCount}
                        </p>
                        <p className="text-xs font-medium text-[#556057] mt-1 truncate">
                          Sold Laptops
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] font-semibold text-[#2B8A3E] tabular-nums">
                        {draftCount} drafts
                      </span>
                      <KpiSparkline color="#37B24D" />
                    </div>
                  </div>
                </div>

                {/* Middle Row: Add New Laptop (8-col) + Recent Listings (4-col) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Add New Laptop Quick Form Card */}
                  <div className="lg:col-span-8 rounded-[12px] bg-white border border-[#E2E8DE] p-5 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EFF3EC]">
                      <div className="flex items-center gap-2">
                        <LaptopIcon className="w-4 h-4 text-[#121814]" />
                        <h2 className="font-display text-base font-bold text-[#121814]">
                          {editingId ? 'Edit Laptop Listing' : 'Add New Laptop'}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection('add')}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DCF4D1] text-[#1D5B24] text-[11px] font-bold hover:bg-[#CBEBC0] transition-colors"
                      >
                        <span>Quick Add</span>
                        <Zap className="w-3 h-3" />
                      </button>
                    </div>

                    {renderComposerForm(true)}
                  </div>

                  {/* Recent Listings Card */}
                  <div className="lg:col-span-4 rounded-[12px] bg-white border border-[#E2E8DE] p-5 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFF3EC]">
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-[#E6A817] fill-[#E6A817]" />
                        <h2 className="font-display text-base font-bold text-[#121814]">
                          Recent Listings
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection('manage')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#556057] hover:text-[#121814]"
                      >
                        <span>View All</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {dataLoading ? (
                      <div className="py-8 text-center text-xs text-[#556057]">
                        Loading listings...
                      </div>
                    ) : laptops.length === 0 ? (
                      <div className="py-8 text-center space-y-3">
                        <p className="text-xs text-[#556057]">
                          No laptops published in Firestore yet.
                        </p>
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={handleSeedCatalog}
                          className="px-4 py-2 rounded-full bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35]"
                        >
                          {seeding ? 'Importing...' : 'Import 10 Launch Laptops'}
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#EFF3EC]">
                        {laptops.slice(0, 5).map((item) => (
                          <div
                            key={item.id}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => onPreviewLaptop(item)}
                              className="flex items-center gap-3 min-w-0 text-left group"
                            >
                              <div className="w-12 h-10 rounded-[8px] overflow-hidden bg-[#F2F5F0] border border-[#E4E9E1] shrink-0">
                                <ResilientImage
                                  src={item.images[0] || ''}
                                  alt={item.model}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#121814] group-hover:text-[#3D6B3E] truncate">
                                  {item.model}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-xs font-mono font-bold text-[#121814] tabular-nums">
                                    {formatINR(item.price)}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-[5px] text-[10px] font-bold ${
                                      item.availability === 'Available'
                                        ? 'bg-[#DCF4D1] text-[#1D5B24]'
                                        : 'bg-[#FADDDD] text-[#9A2E2E]'
                                    }`}
                                  >
                                    {item.availability}
                                  </span>
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEditLaptop(item)}
                              title="Edit listing"
                              className="w-7 h-7 rounded-[8px] hover:bg-[#F1F5EE] flex items-center justify-center text-[#556057] hover:text-[#121814] shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Row: Manage Posts Table (8-col) + Quick Actions (4-col) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Manage Posts Compact Table */}
                  <div className="lg:col-span-8 rounded-[12px] bg-white border border-[#E2E8DE] p-5 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFF3EC]">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#121814]" />
                        <h2 className="font-display text-base font-bold text-[#121814]">
                          Manage Posts
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveSection('manage')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#556057] hover:text-[#121814]"
                      >
                        <span>View All</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {visibleInventory.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#556057]">
                        No laptop posts yet. Use Quick Add above to publish your first listing.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[580px]">
                          <thead>
                            <tr className="text-[11px] font-semibold text-[#556057] border-b border-[#EFF3EC]">
                              <th className="py-2.5 pr-3 font-semibold">Laptop Photo</th>
                              <th className="py-2.5 px-3 font-semibold">Title</th>
                              <th className="py-2.5 px-3 font-semibold">Price</th>
                              <th className="py-2.5 px-3 font-semibold">Status</th>
                              <th className="py-2.5 pl-3 text-right font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFF3EC] text-xs">
                            {visibleInventory.slice(0, 4).map((item) => {
                              const busy = actionBusyId === item.id;
                              return (
                                <tr key={item.id} className="hover:bg-[#F8FAF6]">
                                  <td className="py-3 pr-3">
                                    <div className="w-14 h-10 rounded-[8px] overflow-hidden bg-[#F2F5F0] border border-[#E4E9E1]">
                                      <ResilientImage
                                        src={item.images[0] || ''}
                                        alt={item.model}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <p className="font-bold text-[#121814] truncate max-w-[180px]">
                                      {item.model}
                                    </p>
                                    <p className="text-[11px] text-[#556057]">{item.brand}</p>
                                  </td>
                                  <td className="py-3 px-3 font-mono font-bold text-[#121814] tabular-nums">
                                    {formatINR(item.price)}
                                  </td>
                                  <td className="py-3 px-3">
                                    <span
                                      className={`inline-block px-2.5 py-1 rounded-[6px] text-[11px] font-bold ${
                                        item.publishStatus === 'published'
                                          ? 'bg-[#DCF4D1] text-[#1D5B24]'
                                          : 'bg-[#EEF1EC] text-[#556057]'
                                      }`}
                                    >
                                      {item.publishStatus === 'published' ? 'Published' : 'Draft'}
                                    </span>
                                  </td>
                                  <td className="py-3 pl-3">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleEditLaptop(item)}
                                        title="Edit"
                                        className="w-8 h-8 rounded-[8px] border border-[#E2E8DE] flex items-center justify-center text-[#556057] hover:text-[#121814] hover:border-[#121814]"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(item.id)}
                                        title="Delete"
                                        className="w-8 h-8 rounded-[8px] border border-[#E2E8DE] flex items-center justify-center text-[#556057] hover:text-[#9A2E2E] hover:border-[#9A2E2E]"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          handleQuickToggle(
                                            item.id,
                                            () =>
                                              toggleLaptopAvailability(
                                                item.id,
                                                item.availability === 'Available'
                                                  ? 'Sold'
                                                  : 'Available'
                                              ),
                                            item.availability === 'Available'
                                              ? `"${item.model}" marked as Sold.`
                                              : `"${item.model}" marked as Available.`
                                          )
                                        }
                                        className="px-3 h-8 rounded-[8px] bg-[#16281C] hover:bg-[#2C4E35] text-white text-[11px] font-semibold whitespace-nowrap disabled:opacity-50"
                                      >
                                        {item.availability === 'Available'
                                          ? 'Mark Sold'
                                          : 'Mark Available'}
                                      </button>
                                    </div>
                                    {confirmDeleteId === item.id && (
                                      <div className="mt-2 flex items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => handleDelete(item)}
                                          className="px-2.5 py-1 rounded-[6px] bg-[#9A2E2E] text-white text-[10.5px] font-semibold"
                                        >
                                          Confirm Delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="px-2 py-1 rounded-[6px] border border-[#DCE2D8] text-[10.5px] text-[#556057]"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions 4-Tile Card */}
                  <div className="lg:col-span-4 rounded-[12px] bg-white border border-[#E2E8DE] p-5 shadow-2xs space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-[#EFF3EC]">
                      <Zap className="w-4 h-4 text-[#121814]" />
                      <h2 className="font-display text-base font-bold text-[#121814]">
                        Quick Actions
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleOpenNewComposer('add')}
                        className="rounded-[10px] border border-[#E2E8DE] bg-[#F8FAF6] hover:bg-[#E7F2E2] hover:border-[#BBD6B2] p-4 flex flex-col items-center justify-center gap-2 transition-colors"
                      >
                        <Plus className="w-5 h-5 text-[#121814]" />
                        <span className="text-xs font-bold text-[#121814]">Add Laptop</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSection('manage')}
                        className="rounded-[10px] border border-[#E2E8DE] bg-[#F8FAF6] hover:bg-[#E7F2E2] hover:border-[#BBD6B2] p-4 flex flex-col items-center justify-center gap-2 transition-colors"
                      >
                        <ListChecks className="w-5 h-5 text-[#121814]" />
                        <span className="text-xs font-bold text-[#121814]">Manage Laptops</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveSection('inquiries')}
                        className="rounded-[10px] border border-[#E2E8DE] bg-[#F8FAF6] hover:bg-[#E7F2E2] hover:border-[#BBD6B2] p-4 flex flex-col items-center justify-center gap-2 transition-colors"
                      >
                        <MessageSquare className="w-5 h-5 text-[#121814]" />
                        <span className="text-xs font-bold text-[#121814]">View Inquiries</span>
                      </button>

                      <button
                        type="button"
                        onClick={onBackToStorefront}
                        className="rounded-[10px] border border-[#E2E8DE] bg-[#F8FAF6] hover:bg-[#E7F2E2] hover:border-[#BBD6B2] p-4 flex flex-col items-center justify-center gap-2 transition-colors"
                      >
                        <Store className="w-5 h-5 text-[#121814]" />
                        <span className="text-xs font-bold text-[#121814]">Live Storefront</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 2: DEDICATED ADD / EDIT LAPTOP STUDIO COMPOSER         */}
            {/* ============================================================== */}
            {activeSection === 'add' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 rounded-[12px] bg-white border border-[#E2E8DE] p-6 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFF3EC]">
                    <div>
                      <h1 className="font-display text-xl font-extrabold text-[#121814]">
                        {editingId ? 'Edit Laptop Listing' : 'Add & Publish New Laptop'}
                      </h1>
                      <p className="text-xs text-[#556057] mt-0.5">
                        Upload photos, enter full specifications, and publish directly to the live ReLap storefront.
                      </p>
                    </div>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetComposer}
                        className="text-xs font-semibold text-[#3D6B3E] hover:underline"
                      >
                        Start Fresh
                      </button>
                    )}
                  </div>

                  {renderComposerForm(false)}
                </div>

                {/* Live 10px Storefront Card Preview */}
                <div className="xl:col-span-4 rounded-[12px] bg-white border border-[#E2E8DE] p-5 shadow-2xs space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#3D6B3E]">
                    Live Storefront Preview
                  </p>
                  <div className="rounded-[10px] border border-[#E4E9E1] overflow-hidden bg-white">
                    <div className="p-2.5 pb-0">
                      <div className="relative aspect-[4/3] rounded-[6px] bg-[#F3F5F2] overflow-hidden">
                        {form.images[0] ? (
                          <ResilientImage
                            src={form.images[0]}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-[#6B766D]">
                            Upload photo to preview
                          </div>
                        )}
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-[6px] bg-[#D3F0C3] text-[#1D4B22] text-[10.5px] font-bold">
                          {form.condition}
                        </span>
                      </div>
                    </div>
                    <div className="p-3.5 space-y-2">
                      <p className="text-sm font-bold text-[#121814] truncate">
                        {form.model || `${form.brand} Laptop Model`}
                      </p>
                      <p className="text-xs text-[#556057] truncate">
                        {form.ram || '16GB'} • {form.storage || '512GB'} •{' '}
                        {form.processor || 'Processor'}
                      </p>
                      <div className="flex items-baseline gap-2 pt-1">
                        <span className="text-base font-extrabold text-[#121814] tabular-nums">
                          {formatINR(form.price || 0)}
                        </span>
                        {form.originalPrice > form.price && (
                          <span className="text-xs text-[#7D877F] line-through tabular-nums">
                            {formatINR(form.originalPrice)}
                          </span>
                        )}
                        {liveDiscountPreview && (
                          <span className="ml-auto px-1.5 py-0.5 rounded-[4px] bg-[#DEF3D1] text-[10px] font-bold text-[#225827]">
                            {liveDiscountPreview}% OFF
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 3: MANAGE LAPTOPS FULL INVENTORY TABLE                 */}
            {/* ============================================================== */}
            {activeSection === 'manage' && (
              <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFF3EC]">
                  <div>
                    <h1 className="font-display text-xl font-extrabold text-[#121814]">
                      Manage Laptops ({laptops.length})
                    </h1>
                    <p className="text-xs text-[#556057] mt-0.5">
                      Edit specs, toggle Available/Sold, feature deals, or publish drafts in real time.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { key: 'all', label: 'All' },
                        { key: 'published', label: 'Published' },
                        { key: 'draft', label: 'Drafts' },
                        { key: 'sold', label: 'Sold' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setInventoryFilter(f.key)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                          inventoryFilter === f.key
                            ? 'bg-[#16281C] text-white'
                            : 'bg-[#F3F6F1] text-[#556057] hover:text-[#121814]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleOpenNewComposer('add')}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#3D6B3E] text-white text-xs font-semibold hover:bg-[#2F5530]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Laptop</span>
                    </button>
                  </div>
                </div>

                {visibleInventory.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <p className="font-display text-lg font-bold text-[#121814]">
                      No matching laptops found
                    </p>
                    <p className="text-xs text-[#556057]">
                      {laptops.length === 0
                        ? 'Create your first listing or import our 10 starter laptops.'
                        : 'Try clearing your search or switching status filters.'}
                    </p>
                    {laptops.length === 0 && (
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={handleSeedCatalog}
                        className="px-5 py-2.5 rounded-full bg-[#16281C] text-white text-xs font-semibold"
                      >
                        {seeding ? 'Importing...' : 'Import 10 Launch Laptops'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-[#EFF3EC] text-[11px] font-semibold uppercase tracking-wider text-[#556057]">
                          <th className="py-3 pr-4">Machine</th>
                          <th className="py-3 px-4">Specs</th>
                          <th className="py-3 px-4">Price</th>
                          <th className="py-3 px-4">Visibility</th>
                          <th className="py-3 px-4">Stock</th>
                          <th className="py-3 pl-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFF3EC] text-xs">
                        {visibleInventory.map((item) => {
                          const busy = actionBusyId === item.id;
                          return (
                            <tr key={item.id} className="hover:bg-[#F8FAF6]">
                              <td className="py-3.5 pr-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-14 h-11 rounded-[8px] bg-[#F2F5F0] border border-[#E4E9E1] overflow-hidden shrink-0">
                                    <ResilientImage
                                      src={item.images[0] || ''}
                                      alt={item.model}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-semibold text-[#556057]">
                                      {item.brand} · {item.condition}
                                    </p>
                                    <p className="font-bold text-[#121814] truncate max-w-[220px]">
                                      {item.model}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-[#556057]">
                                <p className="font-medium text-[#121814]">
                                  {item.ram} · {item.storage}
                                </p>
                                <p className="truncate max-w-[180px]">{item.processor}</p>
                              </td>
                              <td className="py-3.5 px-4 font-mono tabular-nums">
                                <p className="font-bold text-[#121814]">{formatINR(item.price)}</p>
                                {item.originalPrice > item.price && (
                                  <p className="text-[11px] text-[#7D877F] line-through">
                                    {formatINR(item.originalPrice)}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleQuickToggle(
                                      item.id,
                                      () =>
                                        toggleLaptopPublishStatus(
                                          item.id,
                                          item.publishStatus === 'published' ? 'draft' : 'published'
                                        ),
                                      item.publishStatus === 'published'
                                        ? `"${item.model}" moved to drafts.`
                                        : `"${item.model}" published live.`
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold transition-colors ${
                                    item.publishStatus === 'published'
                                      ? 'bg-[#DCF4D1] text-[#1D5B24]'
                                      : 'bg-[#EEF1EC] text-[#556057]'
                                  }`}
                                >
                                  {item.publishStatus === 'published' ? 'Published' : 'Draft'}
                                </button>
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleQuickToggle(
                                      item.id,
                                      () =>
                                        toggleLaptopAvailability(
                                          item.id,
                                          item.availability === 'Available' ? 'Sold' : 'Available'
                                        ),
                                      item.availability === 'Available'
                                        ? `"${item.model}" marked as Sold.`
                                        : `"${item.model}" marked as Available.`
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-bold transition-colors ${
                                    item.availability === 'Available'
                                      ? 'bg-[#E9F5E3] text-[#1F5626]'
                                      : 'bg-[#FADDDD] text-[#9A2E2E]'
                                  }`}
                                >
                                  {item.availability}
                                </button>
                              </td>
                              <td className="py-3.5 pl-4">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleQuickToggle(
                                        item.id,
                                        () => toggleLaptopFeatured(item.id, !item.featured),
                                        item.featured
                                          ? `Removed "${item.model}" from featured.`
                                          : `Featured "${item.model}" on homepage.`
                                      )
                                    }
                                    title="Feature on Homepage"
                                    className={`w-8 h-8 rounded-[8px] border flex items-center justify-center transition-colors ${
                                      item.featured
                                        ? 'border-[#3D6B3E] bg-[#3D6B3E] text-white'
                                        : 'border-[#E2E8DE] text-[#556057] hover:text-[#121814]'
                                    }`}
                                  >
                                    <Star className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onPreviewLaptop(item)}
                                    title="Preview Product Page"
                                    className="w-8 h-8 rounded-[8px] border border-[#E2E8DE] flex items-center justify-center text-[#556057] hover:text-[#121814]"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateLaptop(item)}
                                    title="Duplicate Listing"
                                    className="w-8 h-8 rounded-[8px] border border-[#E2E8DE] flex items-center justify-center text-[#556057] hover:text-[#121814]"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEditLaptop(item)}
                                    title="Edit Listing"
                                    className="w-8 h-8 rounded-[8px] border border-[#E2E8DE] flex items-center justify-center text-[#556057] hover:text-[#121814]"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  {confirmDeleteId === item.id ? (
                                    <div className="inline-flex items-center gap-1 ml-1">
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleDelete(item)}
                                        className="px-2.5 h-8 rounded-[8px] bg-[#9A2E2E] text-white text-[11px] font-semibold"
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 h-8 rounded-[8px] border border-[#E2E8DE] text-[11px] text-[#556057]"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(item.id)}
                                      title="Delete Listing"
                                      className="w-8 h-8 rounded-[8px] border border-[#E2E8DE] flex items-center justify-center text-[#556057] hover:text-[#9A2E2E] hover:border-[#9A2E2E]"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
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
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 4: POSTS / LISTINGS VISUAL FEED                        */}
            {/* ============================================================== */}
            {activeSection === 'posts' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-xl font-extrabold text-[#121814]">
                      Posts &amp; Storefront Feed
                    </h1>
                    <p className="text-xs text-[#556057]">
                      Publish, unpublish, or feature your laptop posts just like a live storefront feed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenNewComposer('add')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Post</span>
                  </button>
                </div>

                {visibleInventory.length === 0 ? (
                  <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-12 text-center text-sm text-[#556057]">
                    No posts to show yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visibleInventory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-[10px] bg-white border border-[#E2E8DE] overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative aspect-[4/3] bg-[#F2F5F0]">
                            <ResilientImage
                              src={item.images[0] || ''}
                              alt={item.model}
                              className="w-full h-full object-cover"
                            />
                            <span
                              className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-[6px] text-[10.5px] font-bold ${
                                item.publishStatus === 'published'
                                  ? 'bg-[#DCF4D1] text-[#1D5B24]'
                                  : 'bg-[#121814] text-white'
                              }`}
                            >
                              {item.publishStatus === 'published' ? 'Live Post' : 'Draft'}
                            </span>
                          </div>
                          <div className="p-4 space-y-1.5">
                            <p className="text-[11px] font-semibold text-[#3D6B3E]">
                              {item.brand} · {item.condition}
                            </p>
                            <h3 className="font-display text-sm font-bold text-[#121814] truncate">
                              {item.model}
                            </h3>
                            <p className="font-mono text-sm font-bold text-[#121814] tabular-nums">
                              {formatINR(item.price)}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 py-3 border-t border-[#EFF3EC] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickToggle(
                                item.id,
                                () =>
                                  toggleLaptopPublishStatus(
                                    item.id,
                                    item.publishStatus === 'published' ? 'draft' : 'published'
                                  ),
                                item.publishStatus === 'published'
                                  ? `Unpublished "${item.model}".`
                                  : `Published "${item.model}" live!`
                              )
                            }
                            className="px-3 py-1.5 rounded-full bg-[#16281C] text-white text-[11px] font-semibold hover:bg-[#2C4E35]"
                          >
                            {item.publishStatus === 'published' ? 'Move to Draft' : 'Publish Now'}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewLaptop(item)}
                              className="px-2.5 py-1.5 rounded-full border border-[#DCE2D8] text-[11px] font-semibold text-[#121814] hover:bg-[#F3F6F1]"
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditLaptop(item)}
                              className="px-2.5 py-1.5 rounded-full border border-[#DCE2D8] text-[11px] font-semibold text-[#121814] hover:bg-[#F3F6F1]"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 5: ORDERS & BUYER INQUIRIES INBOX                      */}
            {/* ============================================================== */}
            {activeSection === 'inquiries' && (
              <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="pb-4 border-b border-[#EFF3EC]">
                  <h1 className="font-display text-xl font-extrabold text-[#121814]">
                    Orders &amp; Buyer Inquiries ({filteredInquiries.length})
                  </h1>
                  <p className="text-xs text-[#556057] mt-0.5">
                    Real-time messages submitted from product pages and the concierge desk.
                  </p>
                </div>

                {filteredInquiries.length === 0 ? (
                  <div className="py-12 text-center text-sm text-[#556057]">
                    No buyer inquiries recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFF3EC]">
                    {filteredInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-[#121814]">{inq.senderName}</span>
                            <span className="text-[#556057] font-mono">{inq.senderEmail}</span>
                            {inq.senderPhone && (
                              <span className="text-[#3D6B3E] font-mono">{inq.senderPhone}</span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase ${
                                inq.status === 'new'
                                  ? 'bg-[#DCF4D1] text-[#1D5B24]'
                                  : inq.status === 'replied'
                                  ? 'bg-[#E7F0FD] text-[#1E5AA8]'
                                  : 'bg-[#EEF1EC] text-[#556057]'
                              }`}
                            >
                              {inq.status}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#3D6B3E]">
                            Regarding: {inq.laptopTitle}
                          </p>
                          <p className="text-sm text-[#2E3A30] leading-relaxed">{inq.message}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {inq.senderPhone && (
                            <a
                              href={buildWhatsappUrl(
                                inq.senderPhone,
                                'ReLap',
                                inq.laptopTitle,
                                0
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2F9E44] text-white text-xs font-semibold hover:bg-[#248236]"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                          {inq.status !== 'replied' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggle(
                                  inq.id,
                                  () => updateInquiryStatus(inq.id, 'replied'),
                                  'Marked inquiry as Replied.'
                                )
                              }
                              className="px-3 py-1.5 rounded-full border border-[#DCE2D8] text-xs font-semibold text-[#121814] hover:bg-[#F3F6F1]"
                            >
                              Mark Replied
                            </button>
                          )}
                          {inq.status !== 'closed' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggle(
                                  inq.id,
                                  () => updateInquiryStatus(inq.id, 'closed'),
                                  'Marked inquiry as Closed.'
                                )
                              }
                              className="px-3 py-1.5 rounded-full bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35]"
                            >
                              Close Inquiry
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 6: CUSTOMERS DIRECTORY                                 */}
            {/* ============================================================== */}
            {activeSection === 'customers' && (
              <div className="rounded-[12px] bg-white border border-[#E2E8DE] p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="pb-4 border-b border-[#EFF3EC]">
                  <h1 className="font-display text-xl font-extrabold text-[#121814]">
                    Customers ({customers.length})
                  </h1>
                  <p className="text-xs text-[#556057] mt-0.5">
                    Verified buyers who have contacted ReLap regarding laptop listings.
                  </p>
                </div>

                {customers.length === 0 ? (
                  <div className="py-12 text-center text-sm text-[#556057]">
                    No customer records yet — customers appear here automatically once buyers submit inquiries.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[600px]">
                      <thead>
                        <tr className="border-b border-[#EFF3EC] text-[11px] font-semibold uppercase tracking-wider text-[#556057]">
                          <th className="py-3 pr-4">Customer</th>
                          <th className="py-3 px-4">Phone</th>
                          <th className="py-3 px-4">Latest Interest</th>
                          <th className="py-3 pl-4 text-right">Inquiries</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFF3EC] text-xs">
                        {customers.map((c) => (
                          <tr key={c.key} className="hover:bg-[#F8FAF6]">
                            <td className="py-3.5 pr-4">
                              <p className="font-bold text-[#121814]">{c.name}</p>
                              <p className="font-mono text-[11px] text-[#556057]">{c.email}</p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[#121814]">
                              {c.phone || '—'}
                            </td>
                            <td className="py-3.5 px-4 text-[#3D6B3E] font-medium">
                              {c.latestLaptop}
                            </td>
                            <td className="py-3.5 pl-4 text-right font-mono font-bold text-[#121814] tabular-nums">
                              {c.count}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* SECTION 7: STORE SETTINGS & DATABASE TOOLS                     */}
            {/* ============================================================== */}
            {activeSection === 'settings' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <form
                  onSubmit={handleSaveDefaults}
                  className="lg:col-span-7 rounded-[12px] bg-white border border-[#E2E8DE] p-6 shadow-2xs space-y-5"
                >
                  <div className="pb-4 border-b border-[#EFF3EC]">
                    <h1 className="font-display text-xl font-extrabold text-[#121814]">
                      Store Defaults &amp; Seller Contact
                    </h1>
                    <p className="text-xs text-[#556057] mt-0.5">
                      Updates all existing live laptop listings and pre-fills every new post automatically.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#121814]">
                        Default WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        value={defaults.sellerWhatsapp}
                        onChange={(e) =>
                          setDefaults({ ...defaults, sellerWhatsapp: e.target.value })
                        }
                        placeholder="919992369151"
                        className="w-full rounded-[8px] border border-[#DCE2D8] px-3 py-2.5 text-sm font-mono text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#121814]">
                        Concierge Email
                      </label>
                      <input
                        type="email"
                        value={defaults.sellerEmail}
                        onChange={(e) => setDefaults({ ...defaults, sellerEmail: e.target.value })}
                        className="w-full rounded-[8px] border border-[#DCE2D8] px-3 py-2.5 text-sm text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#121814]">
                        Default Studio Location
                      </label>
                      <input
                        type="text"
                        value={defaults.sellerLocation}
                        onChange={(e) =>
                          setDefaults({ ...defaults, sellerLocation: e.target.value })
                        }
                        className="w-full rounded-[8px] border border-[#DCE2D8] px-3 py-2.5 text-sm text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#121814]">
                        Default Warranty Line
                      </label>
                      <input
                        type="text"
                        value={defaults.warranty}
                        onChange={(e) => setDefaults({ ...defaults, warranty: e.target.value })}
                        className="w-full rounded-[8px] border border-[#DCE2D8] px-3 py-2.5 text-sm text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingDefaults}
                    className="px-5 py-2.5 rounded-full bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35] disabled:opacity-50 transition-colors"
                  >
                    {savingDefaults ? 'Updating All Listings...' : 'Save & Apply to All Listings'}
                  </button>
                </form>

                <div className="lg:col-span-5 rounded-[12px] bg-white border border-[#E2E8DE] p-6 shadow-2xs space-y-4">
                  <h2 className="font-display text-base font-bold text-[#121814]">
                    Admin Account &amp; Catalog Tools
                  </h2>
                  <div className="p-3.5 rounded-[10px] bg-[#F4F7F2] text-xs space-y-1">
                    <p className="font-semibold text-[#121814]">Signed In Administrator</p>
                    <p className="font-mono text-[#556057] break-all">{user.email}</p>
                    <p className="font-mono text-[10.5px] text-[#6B766D] break-all">
                      UID: {user.uid}
                    </p>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSavingPassword(true);
                      setFeedback(null);
                      try {
                        await setAccountPassword(newAdminPassword);
                        setNewAdminPassword('');
                        showToast(
                          'success',
                          'Admin password saved securely in Firebase Auth. You can now sign in with Email & Password.'
                        );
                      } catch (err) {
                        showToast(
                          'error',
                          err instanceof Error ? err.message : 'Unable to update password.'
                        );
                      } finally {
                        setSavingPassword(false);
                      }
                    }}
                    className="pt-3 border-t border-[#EFF3EC] space-y-2.5"
                  >
                    <label
                      htmlFor="set-admin-password"
                      className="block text-xs font-bold text-[#121814]"
                    >
                      Set / Update Admin Password
                    </label>
                    <p className="text-[11px] text-[#556057]">
                      Links a password securely to <span className="font-mono">{user.email}</span> in Firebase Auth.
                    </p>
                    <div className="flex gap-2">
                      <input
                        id="set-admin-password"
                        type="password"
                        required
                        minLength={6}
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="flex-1 rounded-[8px] border border-[#DCE2D8] px-3 py-2 text-xs text-[#121814] focus:outline-none focus:border-[#3D6B3E]"
                      />
                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="px-4 py-2 rounded-[8px] bg-[#16281C] text-white text-xs font-semibold hover:bg-[#2C4E35] disabled:opacity-50 whitespace-nowrap"
                      >
                        {savingPassword ? 'Saving...' : 'Save Password'}
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={handleSeedCatalog}
                      className="w-full py-2.5 px-4 rounded-full bg-[#3D6B3E] text-white text-xs font-semibold hover:bg-[#2F5530] disabled:opacity-50"
                    >
                      {seeding ? 'Importing...' : 'Import 10 Launch Laptops to Firestore'}
                    </button>
                    <button
                      type="button"
                      onClick={onBackToStorefront}
                      className="w-full py-2.5 px-4 rounded-full border border-[#DCE2D8] text-xs font-semibold text-[#121814] hover:bg-[#F3F6F1]"
                    >
                      Return to Public Storefront
                    </button>
                    <button
                      type="button"
                      onClick={signOutUser}
                      className="w-full py-2.5 px-4 rounded-full border border-[#ECCACA] text-xs font-semibold text-[#9A2E2E] hover:bg-[#FDF4F4]"
                    >
                      Sign Out of Admin Panel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
