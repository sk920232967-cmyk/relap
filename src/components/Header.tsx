import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Plus, Search, X } from 'lucide-react';
import { LAPTOP_BRANDS } from '../types/laptop';
import type { LaptopBrand } from '../types/laptop';
import { KovaBrandLockup } from './BrandMark';

interface HeaderProps {
  activeView: 'storefront' | 'detail' | 'admin';
  activeBrand: LaptopBrand | 'All';
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onNavigateHome: (sectionId?: string) => void;
  onSelectBrand: (brand: LaptopBrand | 'All') => void;
  onOpenAdmin: () => void;
}

export function Header({
  activeView,
  activeBrand,
  searchQuery,
  onSearchChange,
  onNavigateHome,
  onSelectBrand,
  onOpenAdmin,
}: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const brandsDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        brandsDropdownRef.current &&
        !brandsDropdownRef.current.contains(e.target as Node)
      ) {
        setBrandsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (sectionId?: string) => {
    setMobileMenuOpen(false);
    setBrandsOpen(false);
    onNavigateHome(sectionId);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    onNavigateHome('collection');
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors ${
        activeView === 'storefront'
          ? 'bg-[#D9E7CC]/95 backdrop-blur-md'
          : 'bg-white/95 backdrop-blur-md border-b border-[#E4E9E1]'
      } pt-3 pb-2.5 px-3 sm:px-6 lg:px-10`}
    >
      <div className="max-w-[1360px] mx-auto bg-white/95 backdrop-blur-md rounded-full border border-white/80 shadow-[0_8px_28px_-10px_rgba(18,24,20,0.12)] px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('top')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D6B3E] shrink-0"
          aria-label="ReLap Home"
        >
          <KovaBrandLockup size="sm" />
        </button>

        {/* Zone 2: Primary Navigation (5 concise single-line links) */}
        <nav
          className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-[#3C463E]"
          aria-label="Primary navigation"
        >
          <button
            type="button"
            onClick={() => handleNavClick('collection')}
            className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'storefront'
                ? 'text-[#121814] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#3D6B3E] after:rounded-full'
                : 'hover:text-[#121814]'
            }`}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('spotlight')}
            className="hover:text-[#121814] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            New Arrivals
          </button>

          {/* Brands Dropdown */}
          <div className="relative" ref={brandsDropdownRef}>
            <button
              type="button"
              onClick={() => setBrandsOpen((prev) => !prev)}
              aria-expanded={brandsOpen}
              className={`inline-flex items-center gap-1 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeBrand !== 'All' ? 'text-[#3D6B3E]' : 'hover:text-[#121814]'
              }`}
            >
              <span>Brands</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  brandsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {brandsOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-56 rounded-[12px] bg-white border border-[#E4E9E1] shadow-[0_18px_40px_-14px_rgba(18,24,20,0.2)] p-2 grid grid-cols-2 gap-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setBrandsOpen(false);
                    onSelectBrand('All');
                  }}
                  className={`col-span-2 text-left px-3 py-2 rounded-[8px] text-xs font-semibold transition-colors ${
                    activeBrand === 'All'
                      ? 'bg-[#E3ECD8] text-[#121814]'
                      : 'text-[#3C463E] hover:bg-[#F3F6F0]'
                  }`}
                >
                  All Brands
                </button>
                {LAPTOP_BRANDS.map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => {
                      setBrandsOpen(false);
                      onSelectBrand(brand);
                    }}
                    className={`text-left px-3 py-2 rounded-[8px] text-xs font-medium transition-colors ${
                      activeBrand === brand
                        ? 'bg-[#121814] text-white'
                        : 'text-[#3C463E] hover:bg-[#F3F6F0] hover:text-[#121814]'
                    }`}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('about')}
            className="hover:text-[#121814] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            className="hover:text-[#121814] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Search Icon + Post a Laptop CTA (Admin Dashboard) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="w-9 h-9 rounded-full bg-[#F3F6F0] hover:bg-[#E4ECD9] flex items-center justify-center text-[#121814] transition-colors"
            aria-label="Search laptops"
            aria-expanded={searchOpen}
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAdmin();
            }}
            className={`hidden sm:inline-flex items-center gap-2.5 pl-4 pr-1.5 h-9 rounded-full text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'admin'
                ? 'bg-[#3D6B3E] text-white'
                : 'bg-[#121814] text-white hover:bg-[#2C4F2E]'
            }`}
          >
            <span>Post a Laptop</span>
            <span className="w-6 h-6 rounded-full bg-white text-[#121814] flex items-center justify-center">
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden w-9 h-9 rounded-full bg-[#F3F6F0] flex items-center justify-center text-[#121814] transition-colors"
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="max-w-[1360px] mx-auto mt-2 bg-white rounded-[12px] border border-[#E4E9E1] shadow-md">
          <form onSubmit={handleSearchSubmit} className="px-5 py-3 flex items-center gap-3">
            <Search className="w-4 h-4 text-[#556057] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'storefront') {
                  onNavigateHome('collection');
                }
              }}
              placeholder="Search by brand, model, processor, or budget in ₹ (e.g. MacBook, Dell, 80000)..."
              className="w-full text-sm text-[#121814] placeholder:text-[#556057]/70 bg-transparent focus:outline-none py-1"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="text-xs font-medium text-[#556057] hover:text-[#121814] whitespace-nowrap shrink-0 px-2 py-1"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#121814] text-white hover:bg-[#3D6B3E] transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden max-w-[1360px] mx-auto mt-2 rounded-[14px] border border-[#E4E9E1] bg-white shadow-lg px-4 py-3 space-y-1">
          {[
            { label: 'Shop Collection', target: 'collection' },
            { label: 'New Arrivals', target: 'spotlight' },
            { label: 'Explore Brands', target: 'brands' },
            { label: 'About Us', target: 'about' },
            { label: 'Contact Concierge', target: 'contact' },
          ].map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNavClick(item.target)}
              className="w-full text-left px-3 py-3 text-sm font-medium text-[#121814] hover:bg-[#EEF4E7] rounded-[10px] transition-colors block"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAdmin();
            }}
            className="w-full text-left px-3 py-3 text-sm font-semibold text-[#3D6B3E] hover:bg-[#EEF4E7] rounded-[10px] transition-colors flex items-center justify-between border-t border-[#E4E9E1] mt-1 pt-3"
          >
            <span>Post a Laptop (Admin)</span>
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
}
