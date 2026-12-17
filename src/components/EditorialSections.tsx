import { useState } from 'react';
import { ArrowUpRight, Check, Download, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BRAND_LOGO_IMAGE } from '../data/seedCatalog';
import { submitBuyerInquiry } from '../services/laptopService';
import { LAPTOP_BRANDS } from '../types/laptop';
import type { Laptop, LaptopBrand } from '../types/laptop';
import { downloadTransparentLogoPng, KovaBrandLockup } from './BrandMark';
import { LaptopCard } from './LaptopCard';

interface SpotlightSectionProps {
  laptops: Laptop[];
  onSelectLaptop: (laptop: Laptop) => void;
}

export function SpotlightSection({ laptops, onSelectLaptop }: SpotlightSectionProps) {
  const [tab, setTab] = useState<'featured' | 'recent'>('featured');

  const featuredList = laptops.filter((l) => l.featured).slice(0, 3);
  const recentList = [...laptops]
    .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
    .slice(0, 3);

  const displayed = tab === 'featured' && featuredList.length > 0 ? featuredList : recentList;

  if (displayed.length === 0) return null;

  return (
    <section id="spotlight" className="bg-[#EFF2ED]/70 border-y border-[#E1E6DF]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-mono tracking-wider text-[#2D5A3D] uppercase mb-2">
              Curated Highlights
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#141915] font-normal">
              {tab === 'featured' ? 'Featured Deals' : 'Recently Added'}
            </h2>
          </div>

          {/* Functional Segmented Tab Switch */}
          <div className="inline-flex bg-white border border-[#E1E6DF] p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTab('featured')}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'featured'
                  ? 'bg-[#141915] text-white'
                  : 'text-[#525B54] hover:text-[#141915]'
              }`}
            >
              Featured Deals
            </button>
            <button
              type="button"
              onClick={() => setTab('recent')}
              className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === 'recent'
                  ? 'bg-[#141915] text-white'
                  : 'text-[#525B54] hover:text-[#141915]'
              }`}
            >
              Recently Added
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayed.map((laptop) => (
            <LaptopCard key={laptop.id} laptop={laptop} onSelect={onSelectLaptop} />
          ))}
        </div>
      </div>
    </section>
  );
}

interface BrandExplorerProps {
  laptops: Laptop[];
  onSelectBrand: (brand: LaptopBrand) => void;
}

const BRAND_DESCRIPTORS: Record<LaptopBrand, string> = {
  Apple: 'MacBook Pro & Air',
  Dell: 'XPS & Precision',
  HP: 'Spectre & EliteBook',
  Lenovo: 'ThinkPad X1 & Yoga',
  ASUS: 'Zenbook & ProArt',
  Acer: 'Swift OLED Series',
  MSI: 'Prestige Studio',
  Samsung: 'Galaxy Book Pro',
};

export function BrandExplorerSection({ laptops, onSelectBrand }: BrandExplorerProps) {
  return (
    <section id="brands" className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-mono tracking-wider text-[#2D5A3D] uppercase mb-2">
            Manufacturers
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl text-[#141915] font-normal">
            Explore by Brand
          </h2>
        </div>
        <p className="text-sm text-[#525B54] max-w-md">
          Every manufacturer line is graded against factory thermal, display colorimetry, and battery cycle standards.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 border-t border-l border-[#E1E6DF]">
        {LAPTOP_BRANDS.map((brand) => {
          const count = laptops.filter((l) => l.brand === brand).length;
          return (
            <button
              key={brand}
              type="button"
              onClick={() => onSelectBrand(brand)}
              className="group bg-white hover:bg-[#EFF2ED]/70 border-r border-b border-[#E1E6DF] p-6 sm:p-8 text-left transition-colors flex flex-col justify-between min-h-[140px]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-editorial text-xl sm:text-2xl text-[#141915] group-hover:text-[#2D5A3D] transition-colors">
                  {brand}
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#525B54] group-hover:text-[#141915] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>

              <div className="mt-6 flex items-baseline justify-between gap-2 text-xs font-mono text-[#525B54]">
                <span className="truncate">{BRAND_DESCRIPTORS[brand]}</span>
                <span className="tabular-nums text-[#141915] shrink-0">{count} listed</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function WhyAndAboutSection() {
  const pillars = [
    {
      index: '01.',
      title: '62-Point Bench Certification',
      detail:
        'Each chassis undergoes thermal load stress testing, SSD SMART verification, port diagnostics, and display uniformity inspection before photographing.',
    },
    {
      index: '02.',
      title: 'Verified Battery Longevity',
      detail:
        'We publish exact battery capacity percentages and cycle counts on every listing—never vague refurbished tiers or hidden cell wear.',
    },
    {
      index: '03.',
      title: 'Up to 12-Month Studio Warranty',
      detail:
        'Hardware coverage backed directly by our technicians with rapid swap or bench repair turnaround, zero third-party call centers.',
    },
    {
      index: '04.',
      title: 'Direct Concierge Access',
      detail:
        'Message the exact specialist who inspected your laptop via WhatsApp for live serial verification, extra angles, or pickup scheduling.',
    },
  ];

  const paletteSwatches = [
    { name: 'Sage Canvas', hex: '#DCE4D9' },
    { name: 'Alabaster Paper', hex: '#F9FAF8' },
    { name: 'Studio Forest', hex: '#2D5A3D' },
    { name: 'Obsidian Ink', hex: '#141915' },
  ];

  return (
    <section id="about" className="bg-white border-y border-[#E1E6DF]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24 space-y-20">
        {/* Why Buy From Us */}
        <div>
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono tracking-wider text-[#2D5A3D] uppercase mb-2">
              Our Standard
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#141915] font-normal">
              Why Buy From ReLap
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {pillars.map((item) => (
              <div key={item.index} className="pt-5 border-t border-[#141915]/20 space-y-3">
                <p className="font-mono text-xs text-[#2D5A3D]">{item.index}</p>
                <h3 className="font-editorial text-xl text-[#141915]">{item.title}</h3>
                <p className="text-sm text-[#525B54] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* About Us & Brand Identity System */}
        <div className="pt-16 border-t border-[#E1E6DF] grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-mono tracking-wider text-[#2D5A3D] uppercase">
              About ReLap
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#141915] font-normal leading-tight">
              Extending the life of flagship hardware without compromising craft.
            </h2>
            <p className="text-sm sm:text-base text-[#3B443D] leading-relaxed">
              Modern flagship laptops are milled from aerospace aluminum and built to perform for
              five to seven years—yet corporate refresh cycles retire them after eighteen months.
              ReLap sources lightly used studio and enterprise machines, restores them to crisp
              acoustic and thermal baselines, and photographs every unit individually so you see
              the exact laptop arriving at your desk.
            </p>
            <div className="pt-2 grid grid-cols-3 gap-6 border-t border-[#EFF2ED]">
              <div>
                <p className="font-mono text-2xl font-semibold text-[#141915] tabular-nums">62</p>
                <p className="text-xs text-[#525B54] mt-1">Hardware inspection checks</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-[#141915] tabular-nums">35%</p>
                <p className="text-xs text-[#525B54] mt-1">Average savings vs. retail</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-[#141915] tabular-nums">12 mo</p>
                <p className="text-xs text-[#525B54] mt-1">Certified bench warranty</p>
              </div>
            </div>
          </div>

          {/* ReLap Brand Identity Plate & Downloadable Brand Assets */}
          <div className="lg:col-span-5 bg-[#DCE4D9]/55 border border-[#D2DDD0] rounded-[12px] p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-mono tracking-wider uppercase text-[#2C352E]">
                ReLap Brand Identity
              </p>
              <div className="flex items-center gap-3">
                <a
                  href="/favicon.svg"
                  download="relap-favicon.svg"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#141915] hover:text-[#2D5A3D] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG Icon</span>
                </a>
                <button
                  type="button"
                  onClick={downloadTransparentLogoPng}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#141915] hover:text-[#2D5A3D] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Transparent PNG</span>
                </button>
              </div>
            </div>

            <div className="bg-white/85 border border-[#D2DDD0] rounded-[10px] p-8 flex items-center justify-center">
              <img
                src={BRAND_LOGO_IMAGE}
                alt="ReLap official geometric logo"
                referrerPolicy="no-referrer"
                className="w-44 h-44 object-contain mix-blend-multiply"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {paletteSwatches.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => void navigator.clipboard?.writeText(swatch.hex)}
                  title={`Copy ${swatch.name} (${swatch.hex})`}
                  className="space-y-1.5 text-left group"
                >
                  <div
                    className="h-9 border border-[#141915]/10 group-hover:scale-[1.03] transition-transform"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <p className="text-[10px] font-mono text-[#2C352E] leading-tight">
                    {swatch.hex}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactSection() {
  const { user, signInWithGoogle } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generalWhatsappUrl = `https://wa.me/919992369151?text=${encodeURIComponent(
    'Hello ReLap Concierge, I am looking for a certified refurbished laptop and would love your recommendation.'
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitted(false);

    if (!user) {
      setError('Please sign in with Google to submit your inquiry to our database, or message us directly on WhatsApp.');
      return;
    }

    setSubmitting(true);
    try {
      await submitBuyerInquiry({
        senderUid: user.uid,
        senderName: name || user.displayName || 'Visitor',
        senderEmail: email || user.email || '',
        senderPhone: phone,
        laptopTitle: 'General Concierge Request',
        message,
      });
      setSubmitted(true);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-mono tracking-wider text-[#2D5A3D] uppercase mb-2">
              Hardware Concierge
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#141915] font-normal">
              Speak directly with our technicians.
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#525B54] leading-relaxed">
            Looking for a specific RAM configuration, bulk studio order, or serial-number inspection
            report? Reach our team immediately via WhatsApp or leave a detailed message.
          </p>

          <div className="pt-4 border-t border-[#E1E6DF] space-y-3 text-sm text-[#141915]">
            <p>
              <span className="font-mono text-xs text-[#525B54] block">Direct WhatsApp Desk</span>
              +91 99923 69151
            </p>
            <p>
              <span className="font-mono text-xs text-[#525B54] block">Concierge Email</span>
              ravi23111996@gmail.com
            </p>
            <p>
              <span className="font-mono text-xs text-[#525B54] block">Store Address</span>
              Sector 23, NIT Faridabad, Haryana
            </p>
            <p>
              <span className="font-mono text-xs text-[#525B54] block">Studio Hours</span>
              Monday – Saturday, 10:00 – 20:00 IST
            </p>
          </div>

          <a
            href={generalWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#2D5A3D] text-white text-sm font-medium hover:bg-[#224730] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Start WhatsApp Conversation</span>
          </a>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E1E6DF] p-6 sm:p-10">
          {submitted ? (
            <div className="py-8 space-y-4">
              <div className="w-10 h-10 bg-[#EFF2ED] flex items-center justify-center text-[#2D5A3D]">
                <Check className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-2xl text-[#141915]">
                Your inquiry has been received
              </h3>
              <p className="text-sm text-[#525B54]">
                Our specialist team has logged your note in the ReLap studio desk and will respond within two business hours.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-mono uppercase tracking-wider text-[#141915] underline underline-offset-4"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {!user && (
                <div className="p-4 bg-[#EFF2ED] border border-[#D4DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#2C352E]">
                    Sign in with Google to save inquiries directly to our studio desk.
                  </p>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="px-4 py-2 bg-[#141915] text-white text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    Sign in with Google
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="block text-xs font-medium text-[#141915]">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full border border-[#E1E6DF] px-3.5 py-2.5 text-sm text-[#141915] focus:outline-none focus:border-[#141915]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-xs font-medium text-[#141915]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@studio.com"
                    className="w-full border border-[#E1E6DF] px-3.5 py-2.5 text-sm text-[#141915] focus:outline-none focus:border-[#141915]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-phone" className="block text-xs font-medium text-[#141915]">
                  WhatsApp or Phone (Optional)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 99923 69151"
                  className="w-full border border-[#E1E6DF] px-3.5 py-2.5 text-sm text-[#141915] focus:outline-none focus:border-[#141915]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="block text-xs font-medium text-[#141915]">
                  How can we help?
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us the workload, brand, RAM/storage specs, or budget you have in mind..."
                  className="w-full border border-[#E1E6DF] px-3.5 py-2.5 text-sm text-[#141915] focus:outline-none focus:border-[#141915]"
                />
              </div>

              {error && <p className="text-xs text-[#8B3A3A]">{error}</p>}

              <button
                type="submit"
                disabled={submitting || !user}
                className="px-7 py-3.5 bg-[#141915] text-white text-sm font-medium hover:bg-[#2D5A3D] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

interface FooterProps {
  onNavigateHome: (sectionId?: string) => void;
  onOpenAdmin: () => void;
}

export function Footer({ onNavigateHome, onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-[#141915] text-[#DCE4D9]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <KovaBrandLockup size="md" light />
            <p className="text-sm text-[#DCE4D9]/70 max-w-sm leading-relaxed">
              Pre-loved, re-powered flagship laptops inspected by hardware engineers and sold with complete transparency.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-mono tracking-wider uppercase text-[#DCE4D9]/50">
              Marketplace
            </p>
            <ul className="space-y-2 text-sm text-[#DCE4D9]/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('collection')}
                  className="hover:text-white transition-colors"
                >
                  Shop Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('spotlight')}
                  className="hover:text-white transition-colors"
                >
                  New Arrivals &amp; Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('brands')}
                  className="hover:text-white transition-colors"
                >
                  Explore by Brand
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('about')}
                  className="hover:text-white transition-colors"
                >
                  About ReLap
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-mono tracking-wider uppercase text-[#DCE4D9]/50">
              Connect
            </p>
            <ul className="space-y-2 text-sm text-[#DCE4D9]/80">
              <li>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  X / Twitter
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  YouTube
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-mono tracking-wider uppercase text-[#DCE4D9]/50">
              Operations
            </p>
            <ul className="space-y-2 text-sm text-[#DCE4D9]/80">
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-white transition-colors"
                >
                  Admin Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('contact')}
                  className="hover:text-white transition-colors"
                >
                  Concierge Support
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#DCE4D9]/55">
          <p>© {new Date().getFullYear()} ReLap Certified Computing. All rights reserved.</p>
          <p>Sector 23, NIT Faridabad, Haryana</p>
        </div>
      </div>
    </footer>
  );
}
