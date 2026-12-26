import { FormEvent, useState } from 'react';
import {
  ChevronDown,
  Facebook,
  Headphones,
  Instagram,
  Mail,
  MapPin,
  Menu,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { api } from '../lib/api';
import { buildWhatsAppUrl } from '../lib/format';
import type { Category, PublicStoreConfig } from '../types';

interface HeaderProps {
  currentPath: string;
  config: PublicStoreConfig;
  categories: Category[];
  cartCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
}

export function StoreHeader({
  currentPath,
  config,
  categories,
  cartCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onOpenCart,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  };

  const navLinkClass = (active: boolean) =>
    `relative py-1 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
      active ? 'text-[#FF7919]' : 'text-[#D6DCE6] hover:text-white'
    }`;

  const activeUnderline = (
    <span className="absolute left-0 right-0 -bottom-[6px] h-[2px] rounded-full bg-[#FF7919]" />
  );

  return (
    <div className="sticky top-0 z-30">
      {/* Thin vibrant orange announcement bar */}
      {config.announcementEnabled !== false && (
        <div className="bg-[#FF7919] text-white text-[11px] sm:text-xs font-medium">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-center gap-3 overflow-hidden">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{config.announcementText}</span>
            </span>
            {config.announcementSecondary && (
              <>
                <span className="hidden sm:inline text-white/60" aria-hidden="true">
                  |
                </span>
                <span className="hidden sm:inline truncate text-white/95">
                  {config.announcementSecondary}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sleek dark midnight navy navigation bar */}
      <header className="bg-[#0B0E14]/95 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="lg:hidden w-9 h-9 rounded-lg hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7919] rounded-lg"
            >
              <BrandMark light logoUrl={config.logoUrl} />
            </button>
          </div>

          {/* Zone 2: Clean single-line links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={navLinkClass(currentPath === '/')}
            >
              Home
              {currentPath === '/' && activeUnderline}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className={navLinkClass(currentPath === '/shop')}
            >
              Shop
              {currentPath === '/shop' && activeUnderline}
            </button>

            {categories.length > 0 && (
              <div
                className="relative"
                onMouseEnter={() => setCatMenuOpen(true)}
                onMouseLeave={() => setCatMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setCatMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 py-1 text-[13px] font-medium text-[#D6DCE6] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Categories</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {catMenuOpen && (
                  <div className="absolute left-0 top-full pt-3 w-60 z-40">
                    <div className="bg-[#111620] border border-white/10 rounded-xl shadow-2xl py-2 overflow-hidden">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setCatMenuOpen(false);
                            onNavigate(`/shop?category=${encodeURIComponent(cat.id)}`);
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#E4E8F0] hover:bg-white/[0.06] hover:text-[#FF7919] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                        >
                          <span className="truncate">{cat.name}</span>
                          {typeof cat.productCount === 'number' && (
                            <span className="text-[11px] text-[#8E98A8] tabular-nums">
                              {cat.productCount}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('/deals')}
              className={navLinkClass(currentPath === '/deals')}
            >
              Deals
              {currentPath === '/deals' && activeUnderline}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className={navLinkClass(currentPath === '/about')}
            >
              About Us
              {currentPath === '/about' && activeUnderline}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/support')}
              className={navLinkClass(currentPath === '/support')}
            >
              Contact
              {currentPath === '/support' && activeUnderline}
            </button>
          </nav>

          {/* Zone 3: Icons + Orange Shop Now CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-[#E4E8F0] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              {searchOpen ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[18px] h-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              aria-label="Account and admin portal"
              title="Account / Admin"
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-[#E4E8F0] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <User className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open shopping cart"
              className="relative w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-[#E4E8F0] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-[18px] h-[18px]" />
              <span className="absolute -top-0.5 -right-0.5 text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF7919] text-white inline-flex items-center justify-center tabular-nums ring-2 ring-[#0B0E14]">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 transition-all zyvora-cta-glow cursor-pointer ml-1"
            >
              Shop Now
            </button>
          </div>
        </div>

        {/* Sleek expandable search bar */}
        {searchOpen && (
          <div className="border-t border-white/[0.08] bg-[#0F131C] px-4 py-3 animate-fade-up">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E98A8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search smartwatches, earbuds, deals, or any category..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#171D2A] border border-white/10 text-white placeholder:text-[#8E98A8] text-sm focus:outline-none focus:border-[#FF7919]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/[0.08] bg-[#0B0E14] px-4 py-4 space-y-4">
            <form onSubmit={handleSearch} className="flex items-center relative">
              <Search className="w-4 h-4 text-[#8E98A8] absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151A25] border border-white/10 text-white placeholder:text-[#8E98A8] text-sm focus:outline-none focus:border-[#FF7919]"
              />
            </form>
            <div className="flex flex-col">
              {[
                { label: 'Home', path: '/' },
                { label: 'Shop', path: '/shop' },
                { label: 'Deals', path: '/deals' },
                { label: 'Track Order', path: '/track' },
                { label: 'About Us', path: '/about' },
                { label: 'Contact', path: '/support' },
              ].map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    onNavigate(item.path);
                    setMobileMenuOpen(false);
                  }}
                  className={`py-2.5 px-2 text-left text-sm font-medium border-b border-white/[0.06] last:border-b-0 cursor-pointer ${
                    currentPath === item.path ? 'text-[#FF7919]' : 'text-[#E4E8F0] hover:text-[#FF7919]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {categories.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold text-[#8E98A8] px-2">Categories</p>
                <div className="flex flex-wrap gap-2 px-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onNavigate(`/shop?category=${encodeURIComponent(cat.id)}`);
                        setMobileMenuOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.06] text-xs text-[#E4E8F0] hover:bg-[#FF7919] hover:text-white transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                onNavigate('/shop');
                setMobileMenuOpen(false);
              }}
              className="w-full py-2.5 rounded-full bg-[#FF7919] text-white text-sm font-semibold cursor-pointer"
            >
              Shop Now
            </button>
          </div>
        )}
      </header>
    </div>
  );
}

interface FooterProps {
  config: PublicStoreConfig;
  categories: Category[];
  onNavigate: (path: string) => void;
}

export function StoreFooter({ config, categories, onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('saving');
    setFeedback('');
    try {
      const res = await api.subscribeNewsletter(email.trim());
      setStatus('done');
      setFeedback(
        res.alreadySubscribed
          ? 'You are already subscribed to ZYVORA updates.'
          : 'Welcome! You will receive new drops and exclusive deals.',
      );
      setEmail('');
    } catch (err) {
      setStatus('error');
      setFeedback(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <div className="mt-16">
      {/* Dark Value Guarantee Strip mirroring reference footer band */}
      <section className="bg-[#0B0E14] border-t border-white/[0.06] text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-white/[0.08]">
          {[
            {
              icon: ShieldCheck,
              title: 'Genuine Quality',
              desc: 'Hand-checked products built for everyday reliability.',
            },
            {
              icon: Truck,
              title: 'Fast Delivery',
              desc: `Free across Pakistan above PKR ${config.freeShippingThresholdPkr.toLocaleString('en-PK')}.`,
            },
            {
              icon: RotateCcw,
              title: 'Easy Returns',
              desc: 'Hassle-free 7-day exchange & return policy.',
            },
            {
              icon: Headphones,
              title: 'Cash on Delivery',
              desc: 'Pay comfortably when your order arrives.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5 lg:px-6 first:lg:pl-0 last:lg:pr-0">
                <div className="w-10 h-10 rounded-xl bg-[#FF7919]/12 border border-[#FF7919]/25 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#FF7919]" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-[#9AA4B2] mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Newsletter Band */}
      <section className="bg-[#111620] border-y border-white/[0.06]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-7 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-11 h-11 rounded-xl bg-[#FF7919] text-white flex items-center justify-center shrink-0 zyvora-cta-glow">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white leading-tight">
                Stay Updated With ZYVORA
              </h3>
              <p className="text-xs sm:text-sm text-[#A5AEBD]">
                Get early access to fresh drops and exclusive discount offers.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 md:min-w-[430px]"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 px-4 py-2.5 rounded-full bg-[#1A2130] border border-white/10 text-sm text-white placeholder:text-[#8E98A8] focus:outline-none focus:border-[#FF7919]"
            />
            <button
              type="submit"
              disabled={status === 'saving'}
              className="px-6 py-2.5 rounded-full bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
            >
              {status === 'saving' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
        {feedback && (
          <p
            className={`text-xs text-center pb-4 ${
              status === 'error' ? 'text-red-400' : 'text-[#FF9E57]'
            }`}
          >
            {feedback}
          </p>
        )}
      </section>

      {/* Main Dark Footer */}
      <footer className="bg-[#07090E] text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-1 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7919] rounded-lg"
            >
              <BrandMark light logoUrl={config.logoUrl} />
            </button>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Modern essentials, signature tech, and curated everyday upgrades delivered nationwide across Pakistan with Cash on Delivery.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {config.socialLinks?.instagram && (
                <a
                  href={config.socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-[#FF7919] text-[#FF7919] hover:text-white flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {config.socialLinks?.facebook && (
                <a
                  href={config.socialLinks.facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-[#FF7919] text-[#FF7919] hover:text-white flex items-center justify-center transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {config.socialLinks?.youtube && (
                <a
                  href={config.socialLinks.youtube}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-[#FF7919] text-[#FF7919] hover:text-white flex items-center justify-center transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm text-[#9AA4B2]">
              <li>
                <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/shop')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  Shop All
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/deals')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  Special Deals
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/about')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  About Us
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">Categories</h4>
            <ul className="space-y-2.5 text-sm text-[#9AA4B2]">
              {categories.length === 0 ? (
                <li className="text-xs text-[#6F7988]">Managed from admin panel</li>
              ) : (
                categories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/shop?category=${encodeURIComponent(cat.id)}`)}
                      className="hover:text-[#FF7919] transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">Customer Care</h4>
            <ul className="space-y-2.5 text-sm text-[#9AA4B2]">
              <li>
                <button type="button" onClick={() => onNavigate('/track')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  Track Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/support')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  FAQs &amp; Support
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/support')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/support')} className="hover:text-[#FF7919] transition-colors cursor-pointer">
                  Returns &amp; Exchanges
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-4">Contact Us</h4>
            <ul className="space-y-3 text-sm text-[#9AA4B2]">
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#FF7919] shrink-0" />
                <a href={`mailto:${config.supportEmail}`} className="hover:text-white truncate">
                  {config.supportEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#FF7919] shrink-0" />
                <a
                  href={buildWhatsAppUrl(config.whatsappNumber, 'Hello ZYVORA! I need assistance.')}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white tabular-nums"
                >
                  +{config.whatsappNumber}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF7919] shrink-0 mt-0.5" />
                <span>{config.cityLabel}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.08]">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7F8A9A]">
            <p>© {new Date().getFullYear()} ZYVORA. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => onNavigate('/support')} className="hover:text-white cursor-pointer">
                Privacy &amp; Policies
              </button>
              <span aria-hidden="true">|</span>
              <button type="button" onClick={() => onNavigate('/track')} className="hover:text-white cursor-pointer">
                Order Tracking
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
