import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatINR } from '../lib/validation';
import { LAPTOP_BRANDS } from '../types/laptop';
import type { Laptop, LaptopBrand } from '../types/laptop';
import { BrandMiniIcon, BrandStripWordmark } from './BrandLogos';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  laptops: Laptop[];
  activeBrandFilter: LaptopBrand | 'All';
  onExploreCollection: () => void;
  onBrandSelect: (brand: LaptopBrand | 'All') => void;
  onSelectLaptop: (laptop: Laptop) => void;
}

function circularDelta(index: number, active: number, length: number): number {
  let d = index - active;
  const half = Math.floor(length / 2);
  if (d > half) d -= length;
  if (d < -half) d += length;
  return d;
}

export function HeroSection({
  laptops,
  activeBrandFilter,
  onExploreCollection,
  onBrandSelect,
  onSelectLaptop,
}: HeroSectionProps) {
  // Order laptops cleanly by LAPTOP_BRANDS so scrolling moves seamlessly brand-by-brand
  const brandOrderedLaptops = useMemo(() => {
    const brandOrder = new Map<LaptopBrand, number>(
      LAPTOP_BRANDS.map((b, i) => [b, i])
    );
    return [...laptops].sort((a, b) => {
      const orderA = brandOrder.get(a.brand) ?? 99;
      const orderB = brandOrder.get(b.brand) ?? 99;
      if (orderA !== orderB) return orderA - orderB;
      return Number(b.featured) - Number(a.featured);
    });
  }, [laptops]);

  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  const safeIndex =
    brandOrderedLaptops.length > 0
      ? ((activeIndex % brandOrderedLaptops.length) + brandOrderedLaptops.length) %
        brandOrderedLaptops.length
      : 0;

  const focusedLaptop = brandOrderedLaptops[safeIndex] || null;
  const highlightedBrand: LaptopBrand | null =
    activeBrandFilter !== 'All'
      ? activeBrandFilter
      : focusedLaptop?.brand || null;

  // Whenever the external brand filter changes (from header dropdown or brand strip), smoothly scroll the top laptop stage to that brand
  useEffect(() => {
    if (activeBrandFilter === 'All' || brandOrderedLaptops.length === 0) return;
    const matchIdx = brandOrderedLaptops.findIndex(
      (item) => item.brand === activeBrandFilter
    );
    if (matchIdx >= 0) {
      setActiveIndex(matchIdx);
    }
  }, [activeBrandFilter, brandOrderedLaptops]);

  const stepLaptop = useCallback(
    (dir: 1 | -1) => {
      if (brandOrderedLaptops.length === 0) return;
      setActiveIndex((prev) => {
        const next =
          (prev + dir + brandOrderedLaptops.length) %
          brandOrderedLaptops.length;
        return next;
      });
    },
    [brandOrderedLaptops.length]
  );

  const handleStageWheel = (e: React.WheelEvent) => {
    const dominantX =
      Math.abs(e.deltaX) > Math.abs(e.deltaY)
        ? e.deltaX
        : e.shiftKey
        ? e.deltaY
        : 0;
    if (Math.abs(dominantX) < 12) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 220) return;
    wheelLockRef.current = now;
    stepLaptop(dominantX > 0 ? 1 : -1);
  };

  const handleBrandStripClick = (brand: LaptopBrand) => {
    const firstIdx = brandOrderedLaptops.findIndex((l) => l.brand === brand);
    if (firstIdx >= 0) {
      setActiveIndex(firstIdx);
    }
    // Toggle off if already filtered to this brand, otherwise filter collection & scroll showcase
    if (activeBrandFilter === brand) {
      onBrandSelect('All');
    } else {
      onBrandSelect(brand);
    }
  };

  // Count how many laptops belong to the currently focused brand
  const brandModelIndices = useMemo(() => {
    if (!focusedLaptop) return [];
    return brandOrderedLaptops
      .map((l, idx) => (l.brand === focusedLaptop.brand ? idx : -1))
      .filter((idx) => idx >= 0);
  }, [brandOrderedLaptops, focusedLaptop]);

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[linear-gradient(125deg,#D5E5C6_0%,#EEF4E6_48%,#C9DDB7_100%)] border-b border-[#D2DFC6]"
    >
      {/* Soft radial sunlit glow behind the laptop showcase */}
      <div
        className="pointer-events-none absolute -top-24 right-[10%] w-[520px] h-[520px] rounded-full bg-white/45 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-8 lg:pt-8 lg:pb-10">
        {/* Main Hero Split: Left Copy + Right Brand-Synced Scrollable Laptop Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-4 items-center">
          {/* Left Headline & Primary CTA */}
          <div className="lg:col-span-5 space-y-5 text-left z-20">
            <h1 className="font-display font-extrabold tracking-[-0.035em] leading-[1.02] text-[40px] sm:text-[54px] lg:text-[62px]">
              <span className="block text-[#121814]">PRE-LOVED.</span>
              <span className="block text-[#3D6B3E]">RE-POWERED.</span>
            </h1>

            <p className="text-[15px] sm:text-[17px] font-medium text-[#2E3A30] max-w-md leading-relaxed">
              Premium laptops. Better prices. Smarter choices.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreCollection}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#121814] text-white text-xs sm:text-sm font-semibold hover:bg-[#3D6B3E] transition-colors shadow-[0_12px_28px_-10px_rgba(18,24,20,0.4)] whitespace-nowrap"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {focusedLaptop && (
                <button
                  type="button"
                  onClick={() => onSelectLaptop(focusedLaptop)}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white/80 hover:bg-white border border-white text-xs font-semibold text-[#121814] transition-colors whitespace-nowrap"
                >
                  <span>Inspect {focusedLaptop.brand}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Stage: Interactive Brand-Synced Floating Scrollable Laptops */}
          <div className="lg:col-span-7 relative">
            <div
              className="relative h-[310px] sm:h-[360px] lg:h-[395px] flex items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing"
              onWheel={handleStageWheel}
              onPointerDown={(e) => {
                dragStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (dragStartX.current === null) return;
                const dx = e.clientX - dragStartX.current;
                dragStartX.current = null;
                if (Math.abs(dx) > 32) {
                  stepLaptop(dx < 0 ? 1 : -1);
                }
              }}
              onPointerCancel={() => {
                dragStartX.current = null;
              }}
            >
              {/* Left / Right Scroll Arrows */}
              <button
                type="button"
                onClick={() => stepLaptop(-1)}
                className="absolute left-0 sm:left-1 z-30 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#121814]/10 shadow-sm flex items-center justify-center text-[#121814] transition-all"
                aria-label="Scroll to previous laptop"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => stepLaptop(1)}
                className="absolute right-0 sm:right-1 z-30 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#121814]/10 shadow-sm flex items-center justify-center text-[#121814] transition-all"
                aria-label="Scroll to next laptop"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Floating Staggered Laptop Cards (Scroll smoothly by brand & model) */}
              {brandOrderedLaptops.map((laptop, idx) => {
                const delta = circularDelta(
                  idx,
                  safeIndex,
                  brandOrderedLaptops.length
                );
                const abs = Math.abs(delta);
                if (abs > 2) return null;

                // Staggered organic placement mirroring the floating hero composition
                let translateX = 0;
                let translateY = 0;
                let scale = 1;
                let opacity = 1;
                let zIndex = 25;

                if (delta === -2) {
                  translateX = -102;
                  translateY = -58;
                  scale = 0.6;
                  opacity = 0.78;
                  zIndex = 10;
                } else if (delta === -1) {
                  translateX = -76;
                  translateY = 42;
                  scale = 0.74;
                  opacity = 0.94;
                  zIndex = 16;
                } else if (delta === 0) {
                  translateX = 0;
                  translateY = -4;
                  scale = 1.04;
                  opacity = 1;
                  zIndex = 25;
                } else if (delta === 1) {
                  translateX = 78;
                  translateY = -54;
                  scale = 0.72;
                  opacity = 0.94;
                  zIndex = 16;
                } else if (delta === 2) {
                  translateX = 104;
                  translateY = 50;
                  scale = 0.64;
                  opacity = 0.82;
                  zIndex = 12;
                }

                const isCenter = delta === 0;

                return (
                  <div
                    key={laptop.id}
                    style={{
                      transform: `translate(${translateX}%, ${translateY}px) scale(${scale})`,
                      opacity,
                      zIndex,
                    }}
                    className="absolute transition-all duration-300 ease-out will-change-transform"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isCenter) {
                          onSelectLaptop(laptop);
                        } else {
                          setActiveIndex(idx);
                        }
                      }}
                      className="group relative block w-[210px] sm:w-[270px] lg:w-[300px] text-left focus-visible:outline-2 focus-visible:outline-[#121814]"
                      aria-label={
                        isCenter
                          ? `Open ${laptop.brand} ${laptop.model}`
                          : `Scroll to ${laptop.brand} ${laptop.model}`
                      }
                    >
                      {/* Clean 10px Rounded Studio Showcase Frame */}
                      <div
                        className={`rounded-[10px] overflow-hidden bg-white border transition-shadow duration-300 ${
                          isCenter
                            ? 'border-white shadow-[0_28px_60px_-20px_rgba(18,24,20,0.34)]'
                            : 'border-white/80 shadow-[0_16px_36px_-18px_rgba(18,24,20,0.24)]'
                        }`}
                      >
                        <div className="aspect-[4/3] overflow-hidden bg-[#EFF3EC]">
                          <ResilientImage
                            src={laptop.images[0] || ''}
                            alt={`${laptop.brand} ${laptop.model}`}
                            fallbackTitle={`${laptop.brand} ${laptop.model}`}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      </div>

                      {/* Floating White Price Callout Card (Matches Screenshot Callouts) */}
                      {isCenter ? (
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md rounded-[10px] px-4 py-2 shadow-[0_12px_28px_-8px_rgba(18,24,20,0.22)] border border-white flex items-center gap-3 whitespace-nowrap">
                          <BrandMiniIcon brand={laptop.brand} />
                          <div className="text-left leading-tight">
                            <p className="text-[11px] font-semibold text-[#2E3A30] max-w-[165px] truncate">
                              {laptop.model}
                            </p>
                            <p className="text-xs font-mono font-bold text-[#121814] tabular-nums">
                              {formatINR(laptop.price)}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`hidden sm:block absolute ${
                            delta < 0 ? '-top-3 -left-3' : '-bottom-3 -right-3'
                          } bg-white/95 backdrop-blur-sm rounded-[10px] px-3 py-1.5 shadow-[0_8px_20px_-6px_rgba(18,24,20,0.18)] border border-white text-left whitespace-nowrap`}
                        >
                          <p className="text-[10px] font-medium text-[#556057] max-w-[120px] truncate">
                            {laptop.brand} {laptop.model.split(' ')[0]}
                          </p>
                          <p className="text-[11px] font-mono font-bold text-[#121814] tabular-nums">
                            {formatINR(laptop.price)}
                          </p>
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Subtle Brand Scroll Indicator Bar below the Laptop Stage */}
            {focusedLaptop && (
              <div className="mt-4 flex items-center justify-center gap-3 text-xs text-[#3C463E]">
                <span className="font-medium">
                  Showing <strong className="text-[#121814]">{focusedLaptop.brand}</strong>
                  {brandModelIndices.length > 1
                    ? ` (${brandModelIndices.indexOf(safeIndex) + 1}/${brandModelIndices.length})`
                    : ''}
                </span>
                <span className="text-[#3C463E]/40" aria-hidden="true">
                  ·
                </span>
                <div className="flex items-center gap-1.5">
                  {brandOrderedLaptops.map((item, idx) => (
                    <button
                      key={`dot-${item.id}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Focus ${item.brand} ${item.model}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === safeIndex
                          ? 'w-6 bg-[#121814]'
                          : item.brand === focusedLaptop.brand
                          ? 'w-2.5 bg-[#3D6B3E]/70'
                          : 'w-1.5 bg-[#121814]/20 hover:bg-[#121814]/45'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FLOATING WHITE BRAND LOGO STRIP BAR (Matches Screenshot Exact Bottom Hero Bar) */}
        <div className="mt-7 lg:mt-8 bg-white/95 backdrop-blur-md rounded-full border border-white shadow-[0_14px_34px_-14px_rgba(18,24,20,0.14)] px-2 sm:px-4 py-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center justify-between min-w-[680px] divide-x divide-[#E4E9E1]">
            {LAPTOP_BRANDS.map((brand) => {
              const isSelected = highlightedBrand === brand;
              const isFiltered = activeBrandFilter === brand;
              const count = laptops.filter((l) => l.brand === brand).length;

              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => handleBrandStripClick(brand)}
                  title={`${brand} (${count} available) — click to scroll & filter`}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 transition-all whitespace-nowrap group ${
                    isSelected
                      ? 'text-[#121814]'
                      : 'text-[#3C463E]/80 hover:text-[#121814]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full transition-colors ${
                      isFiltered
                        ? 'bg-[#DCE8CE] text-[#121814]'
                        : isSelected
                        ? 'bg-[#EFF4E7] text-[#121814]'
                        : 'group-hover:bg-[#F4F7F1]'
                    }`}
                  >
                    <BrandStripWordmark brand={brand} active={isSelected} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
