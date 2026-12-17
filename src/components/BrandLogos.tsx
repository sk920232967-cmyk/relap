import type { LaptopBrand } from '../types/laptop';

export function BrandStripWordmark({
  brand,
  active = false,
}: {
  brand: LaptopBrand;
  active?: boolean;
}) {
  const color = active ? 'text-[#121814]' : 'text-[#222B24]';

  switch (brand) {
    case 'Apple':
      return (
        <span className={`inline-flex items-center justify-center ${color}`} aria-label="Apple">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.68-.82 1.14-1.97 1.01-3.12-.98.04-2.16.65-2.86 1.47-.62.72-1.17 1.89-1.02 3.01 1.09.08 2.2-.55 2.87-1.36" />
          </svg>
        </span>
      );
    case 'Dell':
      return (
        <span className={`font-sans font-black tracking-[0.06em] text-[15px] leading-none ${color}`}>
          DELL
        </span>
      );
    case 'HP':
      return (
        <span
          className={`inline-flex items-center justify-center w-6 h-6 rounded-full bg-current text-[11px] font-black italic tracking-tighter ${color}`}
          aria-label="HP"
        >
          <span className="text-white -ml-0.5">hp</span>
        </span>
      );
    case 'Lenovo':
      return (
        <span className={`font-sans font-extrabold tracking-[-0.03em] text-[15px] leading-none ${color}`}>
          Lenovo
        </span>
      );
    case 'ASUS':
      return (
        <span className={`font-sans font-black tracking-[0.14em] text-[13px] leading-none ${color}`}>
          ASUS
        </span>
      );
    case 'Acer':
      return (
        <span className={`font-sans font-bold italic tracking-[-0.02em] text-[16px] leading-none ${color}`}>
          acer
        </span>
      );
    case 'MSI':
      return (
        <span className={`inline-flex items-center gap-1 font-sans font-black italic tracking-[0.06em] text-[14px] leading-none ${color}`}>
          <svg viewBox="0 0 20 20" className="w-4 h-4 fill-current" aria-hidden="true">
            <path d="M10 1.5L3 4.5v5.2c0 4.3 3 7.7 7 8.8 4-1.1 7-4.5 7-8.8V4.5L10 1.5zm0 2.3l4.8 2v3.8c0 3.1-2 5.6-4.8 6.6-2.8-1-4.8-3.5-4.8-6.6V5.8l4.8-2z" />
          </svg>
          <span>msi</span>
        </span>
      );
    case 'Samsung':
      return (
        <span className={`font-sans font-extrabold tracking-[0.1em] text-[12.5px] leading-none uppercase ${color}`}>
          SAMSUNG
        </span>
      );
  }
}

export function BrandMiniIcon({ brand }: { brand: LaptopBrand }) {
  switch (brand) {
    case 'Apple':
      return (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-[#121814] shrink-0" aria-hidden="true">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.68-.82 1.14-1.97 1.01-3.12-.98.04-2.16.65-2.86 1.47-.62.72-1.17 1.89-1.02 3.01 1.09.08 2.2-.55 2.87-1.36" />
        </svg>
      );
    case 'HP':
      return (
        <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#121814] text-white text-[8px] font-black italic shrink-0">
          hp
        </span>
      );
    case 'Dell':
      return (
        <span className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-[#121814] text-[#121814] text-[7px] font-black shrink-0">
          D
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center justify-center w-4 h-4 rounded-[4px] bg-[#121814] text-white text-[8px] font-bold uppercase shrink-0">
          {brand.charAt(0)}
        </span>
      );
  }
}
