import { useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CollectionSection } from './components/CollectionSection';
import type { CollectionFilters } from './components/CollectionSection';
import {
  BrandExplorerSection,
  ContactSection,
  Footer,
  SpotlightSection,
  WhyAndAboutSection,
} from './components/EditorialSections';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductDetailView } from './components/ProductDetailView';
import { LAUNCH_CATALOG_LAPTOPS } from './data/seedCatalog';
import { subscribePublishedLaptops } from './services/laptopService';
import type { Laptop, LaptopBrand } from './types/laptop';

const DEFAULT_FILTERS: CollectionFilters = {
  brand: 'All',
  priceRange: 'All',
  ram: 'All',
  storage: 'All',
  processor: 'All',
  condition: 'All',
  sort: 'recent',
};

function getRouteFromPath(pathname: string): {
  view: 'storefront' | 'detail' | 'admin';
  laptopId: string | null;
} {
  if (pathname === '/admin') {
    return { view: 'admin', laptopId: null };
  }
  const match = pathname.match(/^\/laptop\/([a-zA-Z0-9_-]+)$/);
  if (match) {
    return { view: 'detail', laptopId: match[1] };
  }
  return { view: 'storefront', laptopId: null };
}

export default function App() {
  const initialRoute =
    typeof window !== 'undefined'
      ? getRouteFromPath(window.location.pathname)
      : { view: 'storefront' as const, laptopId: null };

  const [view, setView] = useState<'storefront' | 'detail' | 'admin'>(initialRoute.view);
  const [routeLaptopId, setRouteLaptopId] = useState<string | null>(initialRoute.laptopId);

  const [firestoreLaptops, setFirestoreLaptops] = useState<Laptop[]>([]);
  const [loadingLaptops, setLoadingLaptops] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedLaptopSnapshot, setSelectedLaptopSnapshot] = useState<Laptop | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<CollectionFilters>(DEFAULT_FILTERS);

  useEffect(() => {
    const unsubscribe = subscribePublishedLaptops(
      (rows) => {
        setFirestoreLaptops(rows);
        setLoadingLaptops(false);
        setLoadError(null);
      },
      (err) => {
        setLoadError(err.message);
        setLoadingLaptops(false);
      }
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = getRouteFromPath(window.location.pathname);
      setView(next.view);
      setRouteLaptopId(next.laptopId);
      if (next.view !== 'detail') {
        setSelectedLaptopSnapshot(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Use live Firestore catalog once any listing is published; fall back cleanly to curated launch showcase on an empty database
  const publicLaptops = useMemo(() => {
    if (firestoreLaptops.length > 0) return firestoreLaptops;
    return LAUNCH_CATALOG_LAPTOPS;
  }, [firestoreLaptops]);

  const selectedLaptop = useMemo(() => {
    const targetId = selectedLaptopSnapshot?.id || routeLaptopId;
    if (!targetId) return null;
    return (
      firestoreLaptops.find((l) => l.id === targetId) ||
      publicLaptops.find((l) => l.id === targetId) ||
      selectedLaptopSnapshot ||
      null
    );
  }, [selectedLaptopSnapshot, routeLaptopId, firestoreLaptops, publicLaptops]);

  const relatedLaptops = useMemo(() => {
    if (!selectedLaptop) return [];
    return publicLaptops
      .filter((l) => l.id !== selectedLaptop.id)
      .sort((a, b) => Number(b.brand === selectedLaptop.brand) - Number(a.brand === selectedLaptop.brand))
      .slice(0, 3);
  }, [selectedLaptop, publicLaptops]);

  const scrollToSection = (sectionId?: string) => {
    if (!sectionId || sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleNavigateHome = (sectionId?: string) => {
    setView('storefront');
    setSelectedLaptopSnapshot(null);
    setRouteLaptopId(null);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setTimeout(() => scrollToSection(sectionId), 40);
  };

  const handleOpenAdmin = () => {
    setView('admin');
    setSelectedLaptopSnapshot(null);
    setRouteLaptopId(null);
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLaptop = (laptop: Laptop) => {
    setSelectedLaptopSnapshot(laptop);
    setRouteLaptopId(laptop.id);
    setView('detail');
    const nextPath = `/laptop/${laptop.id}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectBrandFromExplorer = (brand: LaptopBrand) => {
    setFilters((prev) => ({ ...prev, brand }));
    setView('storefront');
    setSelectedLaptopSnapshot(null);
    setRouteLaptopId(null);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setTimeout(() => scrollToSection('collection'), 40);
  };

  const handleHeroBrandSelect = (brand: LaptopBrand | 'All') => {
    setFilters((prev) => ({ ...prev, brand }));
    if (view !== 'storefront') {
      setView('storefront');
      setSelectedLaptopSnapshot(null);
      setRouteLaptopId(null);
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', '/');
      }
      setTimeout(() => scrollToSection('top'), 40);
    }
  };

  if (view === 'admin') {
    return (
      <div className="min-h-screen bg-[#EAF0E6] text-[#121814]">
        <AdminDashboard
          onBackToStorefront={() => handleNavigateHome('top')}
          onPreviewLaptop={handleSelectLaptop}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#121814]">
      <Header
        activeView={view}
        activeBrand={filters.brand}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNavigateHome={handleNavigateHome}
        onSelectBrand={handleHeroBrandSelect}
        onOpenAdmin={handleOpenAdmin}
      />

      <main className="flex-1">
        {view === 'detail' && selectedLaptop ? (
          <ProductDetailView
            laptop={selectedLaptop}
            relatedLaptops={relatedLaptops}
            onBack={() => handleNavigateHome('collection')}
            onSelectLaptop={handleSelectLaptop}
          />
        ) : (
          <>
            <HeroSection
              laptops={publicLaptops}
              activeBrandFilter={filters.brand}
              onExploreCollection={() => scrollToSection('collection')}
              onBrandSelect={handleHeroBrandSelect}
              onSelectLaptop={handleSelectLaptop}
            />

            <CollectionSection
              laptops={publicLaptops}
              loading={loadingLaptops && publicLaptops.length === 0}
              error={loadError}
              searchQuery={searchQuery}
              filters={filters}
              onFiltersChange={setFilters}
              onClearSearch={() => setSearchQuery('')}
              onSelectLaptop={handleSelectLaptop}
              onNavigateAbout={() => scrollToSection('about')}
            />

            <SpotlightSection
              laptops={publicLaptops}
              onSelectLaptop={handleSelectLaptop}
            />

            <BrandExplorerSection
              laptops={publicLaptops}
              onSelectBrand={handleSelectBrandFromExplorer}
            />

            <WhyAndAboutSection />

            <ContactSection />
          </>
        )}
      </main>

      <Footer onNavigateHome={handleNavigateHome} onOpenAdmin={handleOpenAdmin} />
    </div>
  );
}
