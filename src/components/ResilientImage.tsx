import { useState } from 'react';
import { Laptop as LaptopIcon } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFF2ED] text-[#525B54] p-6 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <LaptopIcon className="w-8 h-8 stroke-[1.3] text-[#2D5A3D]/60 mb-2" />
        <span className="text-xs font-mono tracking-wide text-center text-[#525B54]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
