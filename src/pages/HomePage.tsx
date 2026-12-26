import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  Truck,
  Wallet,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import type { Category, HomepageSectionConfig, Product, PublicStoreConfig } from '../types';

interface HomePageProps {
  categories: Category[];
  products: Product[];
  config: PublicStoreConfig;
  loading: boolean;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onNavigate: (path: string) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
  onBuyNow: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
}

export function HomePage({
  categories,
  products,
  config,
  loading,
  wishlist,
  onToggleWishlist,
  onNavigate,
  onAddToCart,
  onBuyNow,
}: HomePageProps) {
  const slides = useMemo(() => {
    const active = (config.heroBanners || []).filter((s) => s.enabled !== false);
    if (active.length > 0) return active;
    return [
      {
        id: 'fallback-hero',
        kicker: 'Premium Collection',
        headlineWhite: 'Better Gear.',
        headlineOrange: 'Bigger Possibilities.',
        description:
          'Curated everyday essentials, precision audio, and signature tech upgrades delivered across Pakistan.',
        image: '/src/assets/images/regenerated_image_1798260189494.png',
        primaryCtaLabel: 'Shop Now',
        primaryCtaLink: '/shop',
        secondaryCtaLabel: 'Explore Deals',
        secondaryCtaLink: '/deals',
        sideTag: 'Elevated Everyday Living',
        enabled: true,
      },
    ];
  }, [config.heroBanners]);

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  useEffect(() => {
    if (activeSlideIdx >= slides.length) setActiveSlideIdx(0);
  }, [slides.length, activeSlideIdx]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[activeSlideIdx] || slides[0];

  const handleLink = (link: string) => {
    if (!link) return;
    if (link.startsWith('http://') || link.startsWith('https://')) {
      window.location.href = link;
      return;
    }
    onNavigate(link);
  };

  // Compute product sets for each dynamic homepage section
  const sections = useMemo(() => {
    const configured: HomepageSectionConfig[] =
      config.homepageSections && config.homepageSections.length > 0
        ? [...config.homepageSections].sort((a, b) => a.sortOrder - b.sortOrder)
        : [
            { id: 'top_picks', title: 'Top Picks for You', subtitle: 'Handpicked favorites loved by customers across Pakistan.', enabled: true, sortOrder: 1 },
            { id: 'best_sellers', title: 'Best Sellers', subtitle: 'Our highest-demand essentials.', enabled: true, sortOrder: 2 },
            { id: 'new_arrivals', title: 'New Arrivals', subtitle: 'Fresh releases added to the catalog.', enabled: true, sortOrder: 3 },
            { id: 'featured', title: 'Featured Products', subtitle: 'Curated spotlight selections.', enabled: true, sortOrder: 4 },
            { id: 'special_deals', title: 'Special Deals', subtitle: 'Limited-stock discounted picks.', enabled: true, sortOrder: 5 },
          ];
    return configured.filter((s) => s.enabled !== false);
  }, [config.homepageSections]);

  const getProductsForSection = (id: HomepageSectionConfig['id']): { items: Product[]; viewAllLink: string } => {
    switch (id) {
      case 'best_sellers': {
        const list = products.filter((p) => p.bestSeller);
        return { items: (list.length > 0 ? list : products).slice(0, 6), viewAllLink: '/shop?sort=best-sellers' };
      }
      case 'new_arrivals': {
        const list = [...products].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        return { items: list.slice(0, 6), viewAllLink: '/shop?sort=newest' };
      }
      case 'featured': {
        const list = products.filter((p) => p.featured);
        return { items: (list.length > 0 ? list : products).slice(0, 6), viewAllLink: '/shop?sort=featured' };
      }
      case 'special_deals': {
        const list = products.filter(
          (p) => p.compareAtPricePkr && p.compareAtPricePkr > p.pricePkr,
        );
        return {
          items: [...(list.length > 0 ? list : products)].sort(
            (a, b) =>
              ((b.compareAtPricePkr || b.pricePkr) - b.pricePkr) -
              ((a.compareAtPricePkr || a.pricePkr) - a.pricePkr),
          ).slice(0, 6),
          viewAllLink: '/deals',
        };
      }
      case 'top_picks':
      default: {
        const list = [...products].sort((a, b) => b.rating * b.reviewCount - a.rating * a.reviewCount);
        return { items: list.slice(0, 6), viewAllLink: '/shop' };
      }
    }
  };

  const promo = config.promoBanner;

  return (
    <main className="bg-white">
      {/* 1. CINEMATIC DARK BLACK & ORANGE HERO SLIDER */}
      <section className="relative overflow-hidden zyvora-hero-bg text-white">
        {/* Decorative diagonal orange neon light beams */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[18%] w-[620px] h-[2px] zyvora-beam rotate-[-38deg] opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[22%] -right-24 w-[480px] h-[2px] zyvora-beam rotate-[34deg] opacity-65"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-[44%] w-[420px] h-[1.5px] zyvora-beam rotate-[-24deg] opacity-40"
        />

        <div className="relative max-w-[1380px] mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Copy Column */}
            <div key={activeSlide.id} className="lg:col-span-6 space-y-5 animate-fade-up z-10">
              {activeSlide.kicker && (
                <p className="text-xs sm:text-[13px] font-semibold tracking-[0.14em] uppercase text-[#FF7919]">
                  {activeSlide.kicker}
                </p>
              )}

              <h1 className="font-display text-[clamp(2.3rem,5vw,4.15rem)] font-extrabold leading-[1.06] tracking-[-0.02em] text-balance">
                <span className="block text-white">{activeSlide.headlineWhite}</span>
                {activeSlide.headlineOrange && (
                  <span className="block text-[#FF7919] mt-1">{activeSlide.headlineOrange}</span>
                )}
              </h1>

              {activeSlide.description && (
                <p className="text-sm sm:text-base text-[#C6CDD9] leading-relaxed max-w-lg">
                  {activeSlide.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {activeSlide.primaryCtaLabel && (
                  <button
                    type="button"
                    onClick={() => handleLink(activeSlide.primaryCtaLink || '/shop')}
                    className="group px-7 py-3.5 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-all zyvora-cta-glow cursor-pointer"
                  >
                    <span>{activeSlide.primaryCtaLabel}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                )}
                {activeSlide.secondaryCtaLabel && (
                  <button
                    type="button"
                    onClick={() => handleLink(activeSlide.secondaryCtaLink || '/deals')}
                    className="px-6 py-3.5 rounded-full border border-white/25 hover:border-[#FF7919] bg-white/[0.04] hover:bg-[#FF7919]/10 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{activeSlide.secondaryCtaLabel}</span>
                  </button>
                )}
              </div>

              <p className="pt-2 text-xs text-[#9FA9BA] flex flex-wrap items-center gap-2">
                <span className="font-semibold text-white">Cash on Delivery</span>
                <span aria-hidden="true" className="text-[#FF7919]">·</span>
                <span>Fast Dispatch Across Pakistan</span>
                <span aria-hidden="true" className="text-[#FF7919]">·</span>
                <span>Genuine Quality Assured</span>
              </p>
            </div>

            {/* Right Product Showcase on Glowing Orange Platform */}
            <div className="lg:col-span-6 relative flex flex-col items-center justify-center">
              {activeSlide.sideTag && (
                <p className="hidden xl:block absolute top-2 right-2 text-xs font-medium italic text-white/75 tracking-wide text-right max-w-[140px]">
                  {activeSlide.sideTag}
                </p>
              )}

              <div className="relative w-full max-w-[520px] pt-2 pb-10 flex flex-col items-center">
                {/* Ambient orange backdrop halo */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-10 top-6 bottom-12 rounded-full bg-[#FF7919]/25 blur-3xl pointer-events-none"
                />

                {/* Product image container */}
                <div className="relative z-10 w-[88%] aspect-[4/3] sm:aspect-[16/11] rounded-2xl overflow-hidden shadow-[0_24px_55px_rgba(0,0,0,0.65)] ring-1 ring-white/10 animate-float-slow">
                  <img
                    src={activeSlide.image}
                    alt={`${activeSlide.headlineWhite} ${activeSlide.headlineOrange}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#07090E]/55 via-transparent to-transparent pointer-events-none"
                  />
                </div>

                {/* Glowing orange circular platform */}
                <div
                  aria-hidden="true"
                  className="relative -mt-6 w-[96%] h-14 sm:h-16 rounded-[100%] zyvora-platform-ring"
                />
                <div
                  aria-hidden="true"
                  className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[78%] h-6 rounded-full bg-[#FF7919]/35 blur-2xl pointer-events-none"
                />
              </div>
            </div>
          </div>

          {/* Slider Controls */}
          {slides.length > 1 && (
            <div className="mt-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`View banner ${idx + 1}`}
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeSlideIdx
                        ? 'w-9 bg-[#FF7919]'
                        : 'w-4 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() => setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                  className="w-9 h-9 rounded-full border border-white/15 hover:border-[#FF7919] bg-white/[0.04] hover:bg-[#FF7919] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setActiveSlideIdx((prev) => (prev + 1) % slides.length)}
                  className="w-9 h-9 rounded-full border border-white/15 hover:border-[#FF7919] bg-white/[0.04] hover:bg-[#FF7919] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. DARK TRUST FEATURES BAR */}
      <section className="bg-[#0D1119] border-t border-white/[0.07] text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 lg:divide-x divide-white/[0.09]">
          {[
            { icon: ShieldCheck, title: 'Premium Quality', sub: 'Curated & Quality Checked' },
            { icon: Truck, title: 'Fast Delivery Across Pakistan', sub: 'Reliable Nationwide Courier' },
            { icon: RotateCcw, title: 'Easy Returns', sub: '7-Day Hassle-Free Exchange' },
            { icon: Wallet, title: 'Cash on Delivery', sub: 'Pay Securely At Doorstep' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3 lg:justify-center lg:px-5"
              >
                <Icon className="w-7 h-7 text-[#FF7919] shrink-0 stroke-[1.75]" />
                <div className="min-w-0">
                  <p className="font-display text-xs sm:text-[13px] font-semibold text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#98A3B5] truncate">{item.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. SHOP BY CATEGORY (6 cols desktop / 2 cols mobile) */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-4">
            <span className="w-10 sm:w-14 h-[2px] rounded-full bg-[#FF7919]" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-[32px] font-bold text-[#0B0E14]">
              Shop by Category
            </h2>
            <span className="w-10 sm:w-14 h-[2px] rounded-full bg-[#FF7919]" aria-hidden="true" />
          </div>
          <p className="text-sm text-[#5B6472]">
            Explore curated collections built around everyday living.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 rounded-xl bg-[#F3F4F7] animate-pulse" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="text-center text-sm text-[#5B6472] py-8">
            No active categories yet. Add categories inside the admin panel.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate(`/shop?category=${encodeURIComponent(cat.id)}`)}
                className="group bg-white border border-[#E6E8EE] rounded-xl p-3 flex flex-col items-center text-center transition-all duration-200 hover:-translate-y-1 hover:border-[#FF7919]/60 hover:shadow-[0_14px_28px_rgba(11,14,20,0.08)] cursor-pointer"
              >
                <div className="w-full aspect-square rounded-lg bg-[#F6F7F9] overflow-hidden mb-3">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <h3 className="font-display text-sm font-semibold text-[#0B0E14] line-clamp-1 group-hover:text-[#FF7919] transition-colors">
                  {cat.name}
                </h3>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#FF7919]">
                  Shop Now
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. WIDE BLACK & ORANGE PROMOTIONAL OFFER BANNER */}
      {promo && promo.enabled !== false && (
        <section className="max-w-[1380px] mx-auto px-4 sm:px-6 pb-12">
          <div className="relative rounded-2xl overflow-hidden zyvora-hero-bg px-6 sm:px-12 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_22px_50px_rgba(7,9,14,0.22)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 right-[28%] w-[440px] h-[2px] zyvora-beam rotate-[-35deg] opacity-75"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 right-[4%] w-[360px] h-[2px] zyvora-beam rotate-[30deg] opacity-55"
            />

            <div className="lg:col-span-6 space-y-4 z-10">
              {promo.kicker && (
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FF7919]">
                  {promo.kicker}
                </p>
              )}
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.08] text-white">
                {promo.headlineWhite}{' '}
                <span className="text-[#FF7919]">{promo.headlineOrange}</span>
              </h2>
              {promo.description && (
                <p className="text-sm sm:text-base text-[#C6CDD9] max-w-md">
                  {promo.description}
                </p>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleLink(promo.buttonLink || '/deals')}
                  className="group px-6 py-3 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-all zyvora-cta-glow cursor-pointer"
                >
                  <span>{promo.buttonLabel || 'Grab the Deal'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative flex items-center justify-center">
              {promo.sideTag && (
                <p className="hidden xl:block absolute top-0 right-0 text-xs italic text-white/75 text-right max-w-[130px]">
                  {promo.sideTag}
                </p>
              )}
              <div className="relative w-full max-w-[440px]">
                <div className="relative z-10 aspect-[16/10] rounded-xl overflow-hidden ring-1 ring-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.55)]">
                  <img
                    src={promo.image}
                    alt={`${promo.headlineWhite} ${promo.headlineOrange}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="-mt-4 mx-auto w-[92%] h-10 rounded-[100%] zyvora-platform-ring"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. DYNAMIC PRODUCT SECTIONS (6 cards/row desktop, 2 mobile) */}
      <div className="space-y-14 pb-6">
        {sections.map((section, idx) => {
          const { items, viewAllLink } = getProductsForSection(section.id);
          const bgBand = idx % 2 === 1 ? 'bg-[#F5F6F8] py-12' : 'bg-white py-4';
          return (
            <section key={section.id} className={bgBand}>
              <div className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#0B0E14]">
                        {section.title}
                      </h2>
                      <span className="w-10 h-[2px] rounded-full bg-[#FF7919]" aria-hidden="true" />
                    </div>
                    {section.subtitle && (
                      <p className="text-sm text-[#5B6472]">{section.subtitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(viewAllLink)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#FF7919]/45 hover:bg-[#FF7919] text-[#FF7919] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-72 rounded-xl bg-[#EEF0F4] animate-pulse" />
                    ))}
                  </div>
                ) : items.length === 0 ? (
                  <p className="text-sm text-[#5B6472]">No products available yet.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {items.map((product) => (
                      <ProductCard
                        key={`${section.id}-${product.id}`}
                        product={product}
                        compact
                        wishlisted={wishlist.includes(product.id)}
                        onToggleWishlist={onToggleWishlist}
                        onNavigate={onNavigate}
                        onAddToCart={onAddToCart}
                        onBuyNow={onBuyNow}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
