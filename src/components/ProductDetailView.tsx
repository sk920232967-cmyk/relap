import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildWhatsappUrl, calculateDiscountPercentage, formatINR } from '../lib/validation';
import { submitBuyerInquiry } from '../services/laptopService';
import type { Laptop } from '../types/laptop';
import { LaptopCard } from './LaptopCard';
import { ResilientImage } from './ResilientImage';

interface ProductDetailViewProps {
  laptop: Laptop;
  relatedLaptops: Laptop[];
  onBack: () => void;
  onSelectLaptop: (laptop: Laptop) => void;
}

export function ProductDetailView({
  laptop,
  relatedLaptops,
  onBack,
  onSelectLaptop,
}: ProductDetailViewProps) {
  const { user, signInWithGoogle } = useAuth();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const [buyerName, setBuyerName] = useState(user?.displayName || '');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerMessage, setBuyerMessage] = useState(
    `Hello, I would like more details about the ${laptop.brand} ${laptop.model} (${formatINR(laptop.price)}).`
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const images = laptop.images.length > 0 ? laptop.images : [''];
  const currentImg = images[activeImageIdx] || images[0];
  const discount = calculateDiscountPercentage(laptop.price, laptop.originalPrice);
  const whatsappUrl = buildWhatsappUrl(
    laptop.sellerWhatsapp,
    laptop.brand,
    laptop.model,
    laptop.price
  );

  const mailtoUrl = `mailto:${encodeURIComponent(
    laptop.sellerEmail
  )}?subject=${encodeURIComponent(
    `Inquiry: ${laptop.brand} ${laptop.model}`
  )}&body=${encodeURIComponent(buyerMessage)}`;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const specRows = [
    { label: 'Brand', value: laptop.brand },
    { label: 'Processor', value: laptop.processor },
    { label: 'Generation', value: laptop.generation },
    { label: 'Memory (RAM)', value: laptop.ram },
    { label: 'Storage', value: laptop.storage },
    { label: 'Display', value: laptop.displaySize },
    { label: 'Battery Condition', value: laptop.batteryCondition },
    { label: 'Physical Grade', value: laptop.condition },
    { label: 'Warranty', value: laptop.warranty },
    { label: 'Inspection Studio', value: laptop.sellerLocation },
  ];

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);

    if (!user) {
      setSubmitError('Sign in with Google to save your inquiry directly to the seller dashboard, or use WhatsApp / Email below.');
      return;
    }

    setSubmitting(true);
    try {
      await submitBuyerInquiry({
        senderUid: user.uid,
        senderName: buyerName || user.displayName || 'ReLap Buyer',
        senderEmail: buyerEmail || user.email || '',
        senderPhone: buyerPhone,
        laptopId: laptop.isPreviewSeed ? '' : laptop.id,
        laptopTitle: `${laptop.brand} ${laptop.model}`,
        message: buyerMessage,
      });
      setSubmitSuccess(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F9FAF8] min-h-screen pb-20 lg:pb-0">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
        {/* Back Breadcrumb & Share Action */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-mono tracking-wider uppercase text-[#525B54] hover:text-[#141915] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Collection</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#525B54] hover:text-[#141915] transition-colors"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2D5A3D]" />
                <span className="text-[#2D5A3D]">Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" />
                <span>Copy Listing Link</span>
              </>
            )}
          </button>
        </div>

        {/* Contiguous Two-Column Editorial PDP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Sticky Photo Gallery */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
            <div className="relative group bg-[#EEF1EC] border border-[#E1E6DF] rounded-[10px] aspect-[4/3] overflow-hidden">
              <ResilientImage
                src={currentImg}
                alt={`${laptop.brand} ${laptop.model} photo ${activeImageIdx + 1}`}
                fallbackTitle={`${laptop.brand} ${laptop.model}`}
                className="w-full h-full object-cover cursor-zoom-in"
              />

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute top-3 right-3 w-9 h-9 bg-white/90 border border-[#E1E6DF] flex items-center justify-center text-[#141915] hover:bg-white transition-colors"
                aria-label="Inspect photo full screen"
                title="Inspect full screen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1))
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 border border-[#E1E6DF] flex items-center justify-center text-[#141915] hover:bg-white transition-colors"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 border border-[#E1E6DF] flex items-center justify-center text-[#141915] hover:bg-white transition-colors"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-[4/3] rounded-[10px] bg-[#EEF1EC] overflow-hidden border transition-colors ${
                      idx === activeImageIdx
                        ? 'border-[#141915]'
                        : 'border-[#E1E6DF] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={imgUrl}
                      alt={`${laptop.model} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Editorial Description Block */}
            <div className="pt-8 border-t border-[#E1E6DF] space-y-3">
              <h2 className="font-editorial text-xl text-[#141915]">
                Studio Bench Report &amp; Overview
              </h2>
              <p className="text-sm sm:text-[15px] text-[#3B443D] leading-relaxed whitespace-pre-line">
                {laptop.description}
              </p>
            </div>
          </div>

          {/* Right Contiguous Purchase & Specification Module */}
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-white border border-[#E1E6DF] rounded-[10px] p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono tracking-wider uppercase text-[#525B54]">
                  <span className="text-[#141915] font-semibold">{laptop.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{laptop.condition} Condition</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      laptop.availability === 'Available' ? 'text-[#2D5A3D]' : 'text-[#8B3A3A]'
                    }
                  >
                    {laptop.availability}
                  </span>
                </div>

                <h1 className="font-editorial text-3xl sm:text-4xl text-[#141915] font-normal leading-tight">
                  {laptop.model}
                </h1>
              </div>

              {/* Price Block */}
              <div className="pb-6 border-b border-[#E1E6DF]">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-3xl font-semibold text-[#141915] tabular-nums">
                    {formatINR(laptop.price)}
                  </span>
                  {laptop.originalPrice > laptop.price && (
                    <span className="font-mono text-base text-[#525B54]/70 line-through tabular-nums">
                      {formatINR(laptop.originalPrice)}
                    </span>
                  )}
                </div>
                {discount && (
                  <p className="mt-1 text-xs font-mono text-[#2D5A3D] tabular-nums">
                    Save {formatINR(laptop.originalPrice - laptop.price)} ({discount}% below retail)
                  </p>
                )}
              </div>

              {/* Primary Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#2D5A3D] text-white text-sm font-medium hover:bg-[#224730] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Now</span>
                </a>

                <button
                  type="button"
                  onClick={() => setContactOpen((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#141915] text-white text-sm font-medium hover:bg-[#2C352E] transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" />
                  <span>Contact Seller</span>
                </button>
              </div>

              {/* Direct Seller Contact Drawer */}
              {contactOpen && (
                <div className="pt-5 border-t border-[#E1E6DF] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#141915]">
                      Send Direct Inquiry
                    </h3>
                    <a
                      href={mailtoUrl}
                      className="text-xs font-mono text-[#2D5A3D] underline underline-offset-4"
                    >
                      Open in Email App
                    </a>
                  </div>

                  {submitSuccess ? (
                    <div className="p-4 bg-[#EFF2ED] border border-[#C9D4C5] text-sm text-[#141915] flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#2D5A3D] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Inquiry delivered to ReLap Concierge</p>
                        <p className="text-xs text-[#525B54] mt-1">
                          Our hardware specialist will reply to {buyerEmail || user?.email} shortly.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleInquirySubmit} className="space-y-3">
                      {!user && (
                        <div className="p-3 bg-[#EFF2ED] text-xs text-[#2C352E] flex items-center justify-between gap-3">
                          <span>Sign in with Google to submit a tracked inquiry.</span>
                          <button
                            type="button"
                            onClick={signInWithGoogle}
                            className="px-3 py-1.5 bg-[#141915] text-white font-medium whitespace-nowrap shrink-0"
                          >
                            Sign In
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          placeholder="Your name"
                          className="w-full border border-[#E1E6DF] px-3 py-2 text-xs text-[#141915] focus:outline-none focus:border-[#141915]"
                        />
                        <input
                          type="email"
                          required
                          value={buyerEmail}
                          onChange={(e) => setBuyerEmail(e.target.value)}
                          placeholder="Your email"
                          className="w-full border border-[#E1E6DF] px-3 py-2 text-xs text-[#141915] focus:outline-none focus:border-[#141915]"
                        />
                      </div>

                      <input
                        type="tel"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="Phone or WhatsApp (optional)"
                        className="w-full border border-[#E1E6DF] px-3 py-2 text-xs text-[#141915] focus:outline-none focus:border-[#141915]"
                      />

                      <textarea
                        rows={3}
                        required
                        value={buyerMessage}
                        onChange={(e) => setBuyerMessage(e.target.value)}
                        className="w-full border border-[#E1E6DF] px-3 py-2 text-xs text-[#141915] focus:outline-none focus:border-[#141915]"
                      />

                      {submitError && (
                        <p className="text-xs text-[#8B3A3A]">{submitError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || !user}
                        className="w-full py-2.5 bg-[#141915] text-white text-xs font-semibold hover:bg-[#2D5A3D] disabled:opacity-50 transition-colors"
                      >
                        {submitting ? 'Sending Inquiry...' : 'Submit Inquiry to Seller'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Warranty & Seller Info */}
              <div className="pt-5 border-t border-[#E1E6DF] space-y-2.5 text-xs text-[#525B54]">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#2D5A3D] shrink-0 mt-0.5" />
                  <span>{laptop.warranty}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#525B54] shrink-0 mt-0.5" />
                  <span>
                    Inspected at {laptop.sellerLocation} · Direct Seller: {laptop.sellerEmail} · WhatsApp +{laptop.sellerWhatsapp}
                  </span>
                </div>
              </div>
            </div>

            {/* Structured Specifications Sheet */}
            <div className="bg-white border border-[#E1E6DF] rounded-[10px] p-6 sm:p-8">
              <h2 className="font-editorial text-xl text-[#141915] mb-5">
                Technical Specifications
              </h2>
              <dl className="divide-y divide-[#EFF2ED]">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="py-3 grid grid-cols-12 gap-3 text-xs sm:text-sm"
                  >
                    <dt className="col-span-5 text-[#525B54] font-medium">{row.label}</dt>
                    <dd className="col-span-7 text-[#141915] font-mono text-xs sm:text-[13px] text-right tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {/* Related Machines */}
        {relatedLaptops.length > 0 && (
          <div className="mt-20 pt-12 border-t border-[#E1E6DF]">
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#141915] mb-8">
              More Certified Machines
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {relatedLaptops.slice(0, 3).map((item) => (
                <LaptopCard
                  key={item.id}
                  laptop={item}
                  onSelect={(next) => {
                    setActiveImageIdx(0);
                    setContactOpen(false);
                    setSubmitSuccess(false);
                    setBuyerMessage(
                      `Hello, I would like more details about the ${next.brand} ${next.model} (${formatINR(next.price)}).`
                    );
                    onSelectLaptop(next);
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Slim Mobile Bottom Action Bar (<= 56px height) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E1E6DF] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-mono text-[#525B54] truncate">{laptop.brand}</p>
          <p className="font-mono text-sm font-semibold text-[#141915] tabular-nums">
            {formatINR(laptop.price)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setContactOpen(true);
              window.scrollTo({ top: 360, behavior: 'smooth' });
            }}
            className="px-3.5 py-2 border border-[#141915] text-[#141915] text-xs font-medium whitespace-nowrap"
          >
            Contact
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2D5A3D] text-white text-xs font-medium whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Full-Screen Studio Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#141915]/92 flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Full screen photo viewer"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 w-11 h-11 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            aria-label="Close photo viewer"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1))
                }
                className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1))
                }
                className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="max-w-5xl w-full space-y-3 text-center">
            <div className="bg-[#EEF1EC] overflow-hidden max-h-[80vh] flex items-center justify-center">
              <ResilientImage
                src={currentImg}
                alt={`${laptop.brand} ${laptop.model} zoomed view`}
                className="max-h-[80vh] w-auto object-contain"
              />
            </div>
            <p className="text-xs font-mono text-[#DCE4D9]/80">
              {laptop.brand} {laptop.model} · Photo {activeImageIdx + 1} of {images.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
