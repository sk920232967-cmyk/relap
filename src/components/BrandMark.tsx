import { BRAND_LOGO_IMAGE } from '../data/seedCatalog';

export function ReLapIconMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Circular renewal arrow forming the upper R loop */}
      <path
        d="M11 8H22.5C27.8 8 31.5 11.4 31.5 16.4C31.5 20.6 28.8 23.6 24.6 24.4L32.5 34H25.8L18.8 25.2H16V34H11V8ZM16 12.6V20.6H22C24.8 20.6 26.4 19 26.4 16.6C26.4 14.2 24.8 12.6 22 12.6H16Z"
        fill="currentColor"
      />
      {/* Crisp laptop base accent in forest sage */}
      <path d="M7.5 29.5H20.5L23.5 34H10.5L7.5 29.5Z" fill="#2E6B36" />
    </svg>
  );
}

export function ReLapBrandLockup({
  size = 'md',
  light = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
}) {
  const textColor = light ? 'text-[#F9FAF8]' : 'text-[#121814]';

  if (size === 'lg') {
    return (
      <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 ${textColor}`}>
        <img
          src={BRAND_LOGO_IMAGE}
          alt="ReLap brand logo"
          referrerPolicy="no-referrer"
          className={`w-10 h-10 object-contain ${light ? 'invert brightness-200' : 'mix-blend-multiply'}`}
        />
        <span className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          Re<span className="font-semibold">Lap</span>
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${textColor}`}>
      <ReLapIconMark
        className={
          size === 'sm'
            ? `w-6 h-6 ${light ? 'text-[#7CD880]' : 'text-[#2E6B36]'}`
            : `w-7 h-7 ${light ? 'text-[#7CD880]' : 'text-[#2E6B36]'}`
        }
      />
      <span
        className={`font-display font-extrabold tracking-[-0.02em] ${
          size === 'sm' ? 'text-[18px]' : 'text-xl'
        }`}
      >
        Re<span className="font-semibold">Lap</span>
      </span>
    </span>
  );
}

// Preserve backwards-compatible exports across components
export const KovaIconMark = ReLapIconMark;
export const KovaBrandLockup = ReLapBrandLockup;

export function downloadTransparentLogoPng() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Geometric ReLap R + renewal ring mark on transparent background
  ctx.fillStyle = '#2E6B36';
  ctx.beginPath();
  ctx.roundRect(280, 150, 110, 440, 12);
  ctx.fill();

  ctx.strokeStyle = '#2E6B36';
  ctx.lineWidth = 68;
  ctx.beginPath();
  ctx.arc(540, 310, 145, -Math.PI * 0.72, Math.PI * 0.65);
  ctx.stroke();

  // Diagonal R leg
  ctx.fillStyle = '#2E6B36';
  ctx.beginPath();
  ctx.moveTo(510, 420);
  ctx.lineTo(620, 420);
  ctx.lineTo(740, 590);
  ctx.lineTo(625, 590);
  ctx.closePath();
  ctx.fill();

  // Minimalist laptop silhouette overlay
  ctx.fillStyle = '#121814';
  ctx.beginPath();
  ctx.roundRect(285, 310, 270, 175, 14);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(310, 334, 220, 128, 6);
  ctx.fill();

  ctx.fillStyle = '#121814';
  ctx.beginPath();
  ctx.moveTo(285, 490);
  ctx.lineTo(555, 490);
  ctx.lineTo(655, 555);
  ctx.lineTo(385, 555);
  ctx.closePath();
  ctx.fill();

  // Bold ReLap Wordmark
  ctx.fillStyle = '#121814';
  ctx.font = '800 154px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ReLap', 512, 815);

  const link = document.createElement('a');
  link.download = 'relap-logo-transparent.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
