import { ArrowRight, ShieldCheck } from 'lucide-react';
import { buildWhatsappUrl, calculateDiscountPercentage, formatINR } from '../lib/validation';
import type { Laptop } from '../types/laptop';
import { BrandMiniIcon } from './BrandLogos';
import { ResilientImage } from './ResilientImage';

interface LaptopCardProps {
  laptop: Laptop;
  onSelect: (laptop: Laptop) => void;
}

function formatShortWarranty(warranty: string): string {
  const match = warranty.match(/(\d+\s*Months?)/i);
  if (match) return `${match[1]} Warranty`;
  return warranty.length > 20 ? `${warranty.slice(0, 18)}…` : warranty;
}

function formatShortProcessor(processor: string): string {
  return processor
    .replace(/\s*\([^)]*\)/g, '')
    .replace('Intel Core ', '')
    .replace('AMD ', '')
    .trim();
}

export function LaptopCard({ laptop, onSelect }: LaptopCardProps) {
  const discount = calculateDiscountPercentage(laptop.price, laptop.originalPrice);
  const isSold = laptop.availability === 'Sold';
  const whatsappHref = buildWhatsappUrl(
    laptop.sellerWhatsapp,
    laptop.brand,
    laptop.model,
    laptop.price
  );

  return (
    <article className="group bg-white border border-[#E4E9E1] rounded-[10px] overflow-hidden flex flex-col transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgba(18,24,20,0.22)]">
      {/* Studio Image Surface */}
      <button
        type="button"
        onClick={() => onSelect(laptop)}
        className="relative block w-full p-2.5 pb-0 text-left focus-visible:outline-2 focus-visible:outline-[#3D6B3E]"
        aria-label={`View ${laptop.brand} ${laptop.model}`}
      >
        <div className="relative aspect-[4/3] rounded-[6px] bg-[#F3F5F2] overflow-hidden">
          <ResilientImage
            src={laptop.images[0] || ''}
            alt={`${laptop.brand} ${laptop.model}`}
            fallbackTitle={`${laptop.brand} ${laptop.model}`}
            className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              isSold ? 'opacity-65 grayscale-[35%]' : ''
            }`}
          />

          {/* Top-right single status/condition label */}
          <span
            className={`absolute top-2 right-2 px-2.5 py-0.5 rounded-[6px] text-[11px] font-semibold tracking-tight ${
              isSold
                ? 'bg-[#121814] text-white'
                : 'bg-[#D3F0C3] text-[#1D4B22]'
            }`}
          >
            {isSold ? 'Sold Out' : laptop.condition}
          </span>
        </div>
      </button>

      {/* Clean Product Info & Pricing */}
      <div className="p-3.5 pt-3 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelect(laptop)}
            className="flex items-center gap-1.5 text-left w-full"
          >
            <BrandMiniIcon brand={laptop.brand} />
            <h3 className="font-sans text-[14px] font-bold text-[#121814] group-hover:text-[#3D6B3E] transition-colors leading-snug truncate">
              {laptop.model}
            </h3>
          </button>

          <p className="text-[11.5px] text-[#556057] leading-relaxed truncate">
            {laptop.ram} <span aria-hidden="true">•</span>{' '}
            {laptop.storage.replace(' SSD', '')} <span aria-hidden="true">•</span>{' '}
            {formatShortProcessor(laptop.processor)}
          </p>
        </div>

        <div className="space-y-3">
          {/* Price Row in INR */}
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="font-sans text-[16px] font-extrabold text-[#121814] tabular-nums">
              {formatINR(laptop.price)}
            </span>
            {laptop.originalPrice > laptop.price && (
              <span className="font-sans text-[11.5px] text-[#7D877F] line-through tabular-nums">
                {formatINR(laptop.originalPrice)}
              </span>
            )}
            {discount && (
              <span className="ml-auto px-1.5 py-0.5 rounded-[4px] bg-[#DEF3D1] text-[10px] font-bold text-[#225827] tabular-nums whitespace-nowrap">
                {discount}% OFF
              </span>
            )}
          </div>

          {/* Warranty & Direct Contact Footer */}
          <div className="pt-2.5 border-t border-[#EFF2EC] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[10.5px] font-medium text-[#556057] min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-[#3D6B3E] shrink-0" />
              <span className="truncate">{formatShortWarranty(laptop.warranty)}</span>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 h-7 rounded-full bg-[#121814] text-white text-[11px] font-semibold hover:bg-[#3D6B3E] transition-colors whitespace-nowrap shrink-0"
              aria-label={`Contact seller on WhatsApp about ${laptop.brand} ${laptop.model}`}
            >
              <span>Contact</span>
              <ArrowRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
