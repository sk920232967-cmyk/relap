import { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Headphones,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { STUDIO_IMAGES } from '../data/seedCatalog';
import {
  LAPTOP_BRANDS,
  LAPTOP_CONDITIONS,
  PROCESSOR_FAMILIES,
  RAM_OPTIONS,
  STORAGE_OPTIONS,
} from '../types/laptop';
import type { Laptop, LaptopBrand, LaptopCondition } from '../types/laptop';
import { LaptopCard } from './LaptopCard';
import { ResilientImage } from './ResilientImage';

export interface CollectionFilters {
  brand: LaptopBrand | 'All';
  priceRange: 'All' | 'under-70k' | '70k-110k' | 'over-110k';
  ram: string;
  storage: string;
  processor: string;
  condition: LaptopCondition | 'All';
  sort: 'recent' | 'price-asc' | 'price-desc';
}

interface CollectionSectionProps {
  laptops: Laptop[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  filters: CollectionFilters;
  onFiltersChange: (next: CollectionFilters) => void;
  onClearSearch: () => void;
  onSelectLaptop: (laptop: Laptop) => void;
  onNavigateAbout: () => void;
}

export function CollectionSection({
  laptops,
  loading,
  error,
  searchQuery,
  filters,
  onFiltersChange,
  onClearSearch,
  onSelectLaptop,
  onNavigateAbout,
}: CollectionSectionProps) {
  const filteredLaptops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const numericPriceQuery = /^\d+$/.test(q) ? Number(q) : null;

    const list = laptops.filter((item) => {
      if (filters.brand !== 'All' && item.brand !== filters.brand) return false;
      if (filters.condition !== 'All' && item.condition !== filters.condition) return false;

      if (filters.priceRange === 'under-70k' && item.price >= 70000) return false;
      if (filters.priceRange === '70k-110k' && (item.price < 70000 || item.price > 110000)) {
        return false;
      }
      if (filters.priceRange === 'over-110k' && item.price <= 110000) return false;

      if (filters.ram !== 'All') {
        const itemRam = item.ram.toLowerCase();
        if (!itemRam.includes(filters.ram.toLowerCase())) return false;
      }

      if (filters.storage !== 'All') {
        const itemStorage = item.storage.toLowerCase();
        const targetCap = filters.storage.split(' ')[0].toLowerCase();
        if (!itemStorage.includes(targetCap)) return false;
      }

      if (filters.processor !== 'All') {
        const proc = `${item.processor} ${item.generation}`.toLowerCase();
        const target = filters.processor.toLowerCase();
        if (target === 'apple silicon') {
          if (
            !proc.includes('apple') &&
            !proc.includes('m1') &&
            !proc.includes('m2') &&
            !proc.includes('m3') &&
            !proc.includes('m4')
          ) {
            return false;
          }
        } else if (!proc.includes(target)) {
          return false;
        }
      }

      if (q) {
        const haystack = `${item.brand} ${item.model} ${item.processor} ${item.generation} ${item.ram} ${item.storage} ${item.condition}`.toLowerCase();
        const textMatch = haystack.includes(q);
        const priceMatch = numericPriceQuery !== null && item.price <= numericPriceQuery;
        if (!textMatch && !priceMatch) return false;
      }

      return true;
    });

    if (filters.sort === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (filters.sort === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => {
      const tA = a.createdAt ? a.createdAt.getTime() : 0;
      const tB = b.createdAt ? b.createdAt.getTime() : 0;
      return tB - tA;
    });
  }, [laptops, filters, searchQuery]);

  const hasActiveFilters =
    filters.brand !== 'All' ||
    filters.priceRange !== 'All' ||
    filters.ram !== 'All' ||
    filters.storage !== 'All' ||
    filters.processor !== 'All' ||
    filters.condition !== 'All' ||
    searchQuery.trim().length > 0;

  const resetAll = () => {
    onFiltersChange({
      brand: 'All',
      priceRange: 'All',
      ram: 'All',
      storage: 'All',
      processor: 'All',
      condition: 'All',
      sort: 'recent',
    });
    onClearSearch();
  };

  const selectClass =
    'bg-white border border-[#DCE2D8] hover:border-[#121814]/40 rounded-full px-3.5 py-2 text-xs font-medium text-[#121814] focus:outline-none focus:border-[#3D6B3E] cursor-pointer transition-colors';

  return (
    <section id="collection" className="bg-white">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        {/* Asymmetric 2-Column Layout Matching Reference Screenshot */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Editorial Sidebar */}
          <div className="lg:col-span-3 space-y-4 lg:pt-1">
            <div className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.12em] uppercase text-[#3D6B3E]">
              <span className="w-6 h-[2px] bg-[#3D6B3E] inline-block" aria-hidden="true" />
              <span>Our Collection</span>
            </div>

            <h2 className="font-display text-[30px] sm:text-[34px] font-extrabold text-[#121814] tracking-[-0.03em] leading-[1.08]">
              Find Your Perfect Laptop
            </h2>

            <p className="text-sm text-[#556057] leading-relaxed max-w-[260px]">
              Top brands. Great performance. At unbeatable prices.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#121814] text-xs font-semibold text-[#121814] hover:bg-[#121814] hover:text-white transition-colors whitespace-nowrap"
              >
                <span>Browse All Laptops</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="pt-2 text-xs text-[#556057] tabular-nums">
              Showing <strong className="text-[#121814]">{filteredLaptops.length}</strong> of{' '}
              {laptops.length} certified laptops
              {filters.brand !== 'All' && (
                <span className="block mt-1 text-[#3D6B3E] font-semibold">
                  Filtered by {filters.brand}
                </span>
              )}
            </div>
          </div>

          {/* Right Filter Bar & 4-Column Product Grid */}
          <div className="lg:col-span-9 space-y-5">
            {/* Horizontal Pill Filter Row + Dark Sort Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by brand"
                  value={filters.brand}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      brand: e.target.value as CollectionFilters['brand'],
                    })
                  }
                  className={selectClass}
                >
                  <option value="All">Brand</option>
                  {LAPTOP_BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by price range"
                  value={filters.priceRange}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      priceRange: e.target.value as CollectionFilters['priceRange'],
                    })
                  }
                  className={selectClass}
                >
                  <option value="All">Price Range</option>
                  <option value="under-70k">Under ₹70,000</option>
                  <option value="70k-110k">₹70,000 – ₹1,10,000</option>
                  <option value="over-110k">Over ₹1,10,000</option>
                </select>

                <select
                  aria-label="Filter by RAM"
                  value={filters.ram}
                  onChange={(e) => onFiltersChange({ ...filters, ram: e.target.value })}
                  className={selectClass}
                >
                  <option value="All">RAM</option>
                  {RAM_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Storage"
                  value={filters.storage}
                  onChange={(e) => onFiltersChange({ ...filters, storage: e.target.value })}
                  className={selectClass}
                >
                  <option value="All">Storage</option>
                  {STORAGE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Processor"
                  value={filters.processor}
                  onChange={(e) => onFiltersChange({ ...filters, processor: e.target.value })}
                  className={selectClass}
                >
                  <option value="All">Processor</option>
                  {PROCESSOR_FAMILIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Condition"
                  value={filters.condition}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      condition: e.target.value as CollectionFilters['condition'],
                    })
                  }
                  className={selectClass}
                >
                  <option value="All">Condition</option>
                  {LAPTOP_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#3D6B3E] hover:text-[#121814] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Dark Pill Sort Select (Matches Screenshot Right Sort Control) */}
              <div className="inline-flex items-center gap-1.5 bg-[#121814] text-white rounded-full pl-3.5 pr-3 py-2 shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#CFE0BE] shrink-0" />
                <label htmlFor="sort-select" className="sr-only">
                  Sort laptops
                </label>
                <select
                  id="sort-select"
                  value={filters.sort}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      sort: e.target.value as CollectionFilters['sort'],
                    })
                  }
                  className="bg-[#121814] text-white text-xs font-semibold focus:outline-none cursor-pointer pr-1"
                >
                  <option value="recent">Sort by: Latest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Active Search Query Notice */}
            {searchQuery.trim() && (
              <div className="flex items-center justify-between px-4 py-2.5 rounded-[10px] bg-[#EEF4E7] text-xs text-[#2E3A30]">
                <span>
                  Search results for <strong>&ldquo;{searchQuery.trim()}&rdquo;</strong>
                </span>
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="font-semibold text-[#121814] underline underline-offset-2"
                >
                  Clear search
                </button>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="p-4 rounded-[10px] bg-[#FDF6F6] border border-[#E8CACA] text-sm text-[#7A2E2E]">
                Unable to load live inventory right now: {error}
              </div>
            )}

            {/* Loading Skeletons / Empty State / 4-Col Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E4E9E1] rounded-[10px] overflow-hidden animate-pulse"
                  >
                    <div className="p-2.5 pb-0">
                      <div className="aspect-[4/3] rounded-[6px] bg-[#EFF2ED]" />
                    </div>
                    <div className="p-3.5 space-y-2.5">
                      <div className="h-4 w-36 bg-[#EFF2ED] rounded" />
                      <div className="h-3 w-28 bg-[#EFF2ED] rounded" />
                      <div className="h-5 w-24 bg-[#EFF2ED] rounded" />
                      <div className="pt-2.5 border-t border-[#EFF2ED] flex justify-between">
                        <div className="h-3 w-20 bg-[#EFF2ED] rounded" />
                        <div className="h-7 w-20 bg-[#EFF2ED] rounded-full" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredLaptops.length === 0 ? (
              <div className="py-14 px-6 bg-[#F8FAF6] border border-[#E4E9E1] rounded-[10px] text-center space-y-3">
                <p className="font-display text-xl font-bold text-[#121814]">
                  No laptops match your current selection
                </p>
                <p className="text-sm text-[#556057] max-w-md mx-auto">
                  Try clearing one or more specification filters or selecting another brand from the bar above.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-5 py-2.5 rounded-full bg-[#121814] text-white text-xs font-semibold hover:bg-[#3D6B3E] transition-colors"
                >
                  Show All Available Laptops
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredLaptops.map((laptop) => (
                  <LaptopCard key={laptop.id} laptop={laptop} onSelect={onSelectLaptop} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM TRUST BAR + DARK ABOUT KOVA PROMO CARD (Matches Screenshot Footer Strip) */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Sage-Green 4-Pillar Trust Bar */}
          <div className="lg:col-span-8 rounded-[14px] bg-[linear-gradient(120deg,#E5EEDB_0%,#DCE8CE_100%)] border border-[#D4E2C5] px-5 py-5 flex items-center">
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-y-4 sm:gap-y-0 sm:divide-x sm:divide-[#121814]/12">
              <div className="flex items-center gap-3 sm:pr-4">
                <ShieldCheck className="w-6 h-6 text-[#234B26] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-bold text-[#121814] leading-tight">
                    Trusted Seller
                  </p>
                  <p className="text-[11px] text-[#455447] truncate">Buy with Confidence</p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:px-4">
                <Zap className="w-6 h-6 text-[#234B26] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-bold text-[#121814] leading-tight">
                    Affordable Prices
                  </p>
                  <p className="text-[11px] text-[#455447] truncate">Get More for Less</p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:px-4">
                <Headphones className="w-6 h-6 text-[#234B26] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-bold text-[#121814] leading-tight">
                    Quick Support
                  </p>
                  <p className="text-[11px] text-[#455447] truncate">We&apos;re Here to Help</p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:pl-4">
                <RefreshCw className="w-6 h-6 text-[#234B26] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-bold text-[#121814] leading-tight">
                    Verified Products
                  </p>
                  <p className="text-[11px] text-[#455447] truncate">Quality Guaranteed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Dark "About ReLap ->" Banner Card */}
          <button
            type="button"
            onClick={onNavigateAbout}
            className="lg:col-span-4 group text-left rounded-[14px] bg-[linear-gradient(115deg,#101712_0%,#1C2A20_65%,#28392D_100%)] text-white p-5 flex items-center justify-between gap-4 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div className="space-y-1 z-10">
              <span className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
                <span>About ReLap</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </span>
              <p className="text-xs text-[#C6D5C8]">Smart choice for smart buyers.</p>
            </div>

            <div className="w-28 h-16 rounded-[8px] overflow-hidden shrink-0 border border-white/15 bg-white/10">
              <ResilientImage
                src={STUDIO_IMAGES.apple}
                alt="ReLap certified studio laptop"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
