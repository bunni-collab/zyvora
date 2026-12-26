import { ChangeEvent, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Plus,
  Save,
  Star,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../../lib/api';
import type {
  HeroBannerSlide,
  HomepageSectionConfig,
  Product,
  PromoBannerConfig,
  StoreSettings,
} from '../../types';

interface WebsiteCustomizerProps {
  token: string;
  settings: StoreSettings;
  products: Product[];
  onSettingsSaved: (next: StoreSettings) => void;
  onProductsChanged: () => Promise<void>;
  onCatalogMutated: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

type CustomizerSection = 'brand' | 'banners' | 'promo' | 'sections' | 'featured' | 'about';

export function WebsiteCustomizer({
  token,
  settings,
  products,
  onSettingsSaved,
  onProductsChanged,
  onCatalogMutated,
  onNotify,
}: WebsiteCustomizerProps) {
  const [panel, setPanel] = useState<CustomizerSection>('brand');
  const [draft, setDraft] = useState<StoreSettings>(() => ({
    ...settings,
    logoUrl: settings.logoUrl || '',
    announcementEnabled: settings.announcementEnabled !== false,
    announcementSecondary: settings.announcementSecondary || '',
    aboutHeadline: settings.aboutHeadline || '',
    aboutDescription: settings.aboutDescription || '',
    socialLinks: settings.socialLinks || {
      instagram: '',
      facebook: '',
      tiktok: '',
      youtube: '',
    },
    heroBanners: settings.heroBanners || [],
    promoBanner: settings.promoBanner || {
      enabled: true,
      kicker: 'Limited Time Offer',
      headlineWhite: 'Up to',
      headlineOrange: '40% Off',
      description: 'Signature collections & seasonal best sellers.',
      image: '/src/assets/images/zyvora_charger_dock_1798256661200.jpg',
      buttonLabel: 'Grab the Deal',
      buttonLink: '/deals',
      sideTag: 'More Style, Better Value',
    },
    homepageSections: settings.homepageSections || [],
  }));
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);

  const uploadImage = async (
    e: ChangeEvent<HTMLInputElement>,
    key: string,
    onDone: (url: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await api.adminUploadImage(token, dataUrl);
      onDone(res.url);
      onNotify('Image uploaded. Click Save Changes to publish.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.adminUpdateSettings(token, {
        logoUrl: draft.logoUrl || '',
        whatsappNumber: draft.whatsappNumber,
        ownerEmail: draft.ownerEmail,
        supportEmail: draft.supportEmail,
        freeShippingThresholdPkr: Number(draft.freeShippingThresholdPkr),
        shippingFeePkr: Number(draft.shippingFeePkr),
        announcementEnabled: draft.announcementEnabled !== false,
        announcementText: draft.announcementText,
        announcementSecondary: draft.announcementSecondary || '',
        cityLabel: draft.cityLabel,
        aboutHeadline: draft.aboutHeadline || '',
        aboutDescription: draft.aboutDescription || '',
        socialLinks: draft.socialLinks,
        heroBanners: draft.heroBanners,
        promoBanner: draft.promoBanner,
        homepageSections: draft.homepageSections,
      });
      onSettingsSaved(res.settings);
      setDraft(res.settings);
      onCatalogMutated();
      onNotify('Website customization published live!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save customization.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateBanner = (idx: number, patch: Partial<HeroBannerSlide>) => {
    setDraft((prev) => {
      const list = [...(prev.heroBanners || [])];
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, heroBanners: list };
    });
  };

  const addBanner = () => {
    const newSlide: HeroBannerSlide = {
      id: `hero-${Date.now()}`,
      kicker: 'Featured Collection',
      headlineWhite: 'Signature Style.',
      headlineOrange: 'Everyday Power.',
      description: 'Add your promotional message for this homepage banner.',
      image: '/src/assets/images/regenerated_image_1798260189494.png',
      primaryCtaLabel: 'Shop Now',
      primaryCtaLink: '/shop',
      secondaryCtaLabel: 'Explore Deals',
      secondaryCtaLink: '/deals',
      sideTag: 'ZYVORA Exclusive',
      enabled: true,
    };
    setDraft((prev) => ({
      ...prev,
      heroBanners: [...(prev.heroBanners || []), newSlide],
    }));
  };

  const moveBanner = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const list = [...(prev.heroBanners || [])];
      const next = idx + dir;
      if (next < 0 || next >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(next, 0, item);
      return { ...prev, heroBanners: list };
    });
  };

  const removeBanner = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      heroBanners: (prev.heroBanners || []).filter((_, i) => i !== idx),
    }));
  };

  const updatePromo = (patch: Partial<PromoBannerConfig>) => {
    setDraft((prev) => ({
      ...prev,
      promoBanner: {
        ...(prev.promoBanner || {
          enabled: true,
          kicker: '',
          headlineWhite: '',
          headlineOrange: '',
          description: '',
          image: '',
          buttonLabel: 'Grab the Deal',
          buttonLink: '/deals',
          sideTag: '',
        }),
        ...patch,
      },
    }));
  };

  const updateSection = (idx: number, patch: Partial<HomepageSectionConfig>) => {
    setDraft((prev) => {
      const list = [...(prev.homepageSections || [])];
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, homepageSections: list };
    });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const list = [...(prev.homepageSections || [])].sort((a, b) => a.sortOrder - b.sortOrder);
      const next = idx + dir;
      if (next < 0 || next >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(next, 0, item);
      return {
        ...prev,
        homepageSections: list.map((s, i) => ({ ...s, sortOrder: i + 1 })),
      };
    });
  };

  const handleToggleProductFlag = async (
    product: Product,
    flag: 'featured' | 'bestSeller',
  ) => {
    setTogglingProductId(`${product.id}-${flag}`);
    try {
      await api.adminUpdateProductFlags(token, product.id, {
        [flag]: !product[flag],
      });
      await onProductsChanged();
      onCatalogMutated();
      onNotify(
        `Updated "${product.name}" ${flag === 'featured' ? 'Featured' : 'Best Seller'} status.`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update product flag.', 'error');
    } finally {
      setTogglingProductId(null);
    }
  };

  const sortedSections = [...(draft.homepageSections || [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const promo = draft.promoBanner!;

  return (
    <div className="space-y-6">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0B0E14] text-white rounded-2xl p-5">
        <div>
          <h2 className="font-display text-lg font-bold">Website Customization</h2>
          <p className="text-xs text-[#A5AEBD] mt-0.5">
            Update your logo, announcement bar, hero slider, discount banner, homepage sections, and featured products.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-5 py-2.5 rounded-full bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors zyvora-cta-glow"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Publishing...' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Sub-navigation pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'brand', label: 'Logo & Announcement', icon: ImageIcon },
          { id: 'banners', label: 'Hero Banners', icon: LayoutTemplate },
          { id: 'promo', label: 'Promo Banner', icon: Tag },
          { id: 'sections', label: 'Homepage Sections', icon: Layers },
          { id: 'featured', label: 'Featured Products', icon: Star },
          { id: 'about', label: 'About & Socials', icon: ImageIcon },
        ].map((item) => {
          const Icon = item.icon;
          const active = panel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPanel(item.id as CustomizerSection)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FF7919] text-white'
                  : 'bg-white border border-[#E6E8EE] text-[#0B0E14] hover:border-[#FF7919]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* LOGO & ANNOUNCEMENT */}
      {panel === 'brand' && (
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-6 space-y-6">
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-[#0B0E14]">Website Logo</h3>
            <div className="flex flex-wrap items-center gap-5">
              <div className="h-16 min-w-[180px] px-4 rounded-xl bg-[#0B0E14] flex items-center justify-center border border-white/10">
                {draft.logoUrl ? (
                  <img
                    src={draft.logoUrl}
                    alt="Uploaded logo preview"
                    className="h-10 w-auto max-w-[150px] object-contain"
                  />
                ) : (
                  <span className="font-display text-lg font-extrabold tracking-[0.06em] text-white">
                    ZYV<span className="text-[#FF7919]">ORA</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-[#FF7919] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingKey === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => uploadImage(e, 'logo', (url) => setDraft((p) => ({ ...p, logoUrl: url })))}
                  />
                </label>
                {draft.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, logoUrl: '' }))}
                    className="px-4 py-2 rounded-xl border border-[#E6E8EE] text-xs font-semibold text-[#5B6472] hover:text-red-600 cursor-pointer"
                  >
                    Use Default ZYVORA Logo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-[#E6E8EE] pt-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-base font-bold text-[#0B0E14]">Top Orange Announcement Bar</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    announcementEnabled: p.announcementEnabled === false,
                  }))
                }
                className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  draft.announcementEnabled !== false
                    ? 'bg-[#FFF1E6] text-[#B84A00]'
                    : 'bg-[#F5F6F8] text-[#5B6472]'
                }`}
              >
                {draft.announcementEnabled !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{draft.announcementEnabled !== false ? 'Visible' : 'Hidden'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">Primary Announcement Text</label>
                <input
                  type="text"
                  value={draft.announcementText}
                  onChange={(e) => setDraft((p) => ({ ...p, announcementText: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:border-[#FF7919]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">Secondary Text (Optional)</label>
                <input
                  type="text"
                  value={draft.announcementSecondary || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, announcementSecondary: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:border-[#FF7919]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HERO BANNERS */}
      {panel === 'banners' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#5B6472]">
              Manage slides for your automatic homepage hero slider.
            </p>
            <button
              type="button"
              onClick={addBanner}
              className="px-4 py-2 rounded-xl bg-[#0B0E14] hover:bg-[#FF7919] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Banner Slide</span>
            </button>
          </div>

          {(draft.heroBanners || []).map((slide, idx) => (
            <div
              key={slide.id}
              className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EE] pb-3">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#0B0E14] text-[#FF7919] font-mono text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h4 className="font-display text-sm font-bold text-[#0B0E14]">
                    {slide.headlineWhite} {slide.headlineOrange}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Move slide up"
                    onClick={() => moveBanner(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg border border-[#E6E8EE] disabled:opacity-40 hover:border-[#FF7919] cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move slide down"
                    onClick={() => moveBanner(idx, 1)}
                    disabled={idx === (draft.heroBanners || []).length - 1}
                    className="p-1.5 rounded-lg border border-[#E6E8EE] disabled:opacity-40 hover:border-[#FF7919] cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBanner(idx, { enabled: !slide.enabled })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      slide.enabled
                        ? 'bg-[#FFF1E6] text-[#B84A00]'
                        : 'bg-[#F5F6F8] text-[#5B6472]'
                    }`}
                  >
                    {slide.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  {(draft.heroBanners || []).length > 1 && (
                    <button
                      type="button"
                      aria-label="Remove slide"
                      onClick={() => removeBanner(idx)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 space-y-2.5">
                  <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#0B0E14] border border-[#E6E8EE]">
                    {slide.image && (
                      <img
                        src={slide.image}
                        alt={slide.headlineWhite}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <label className="w-full py-2 px-3 rounded-xl bg-[#F5F6F8] hover:bg-[#FFF1E6] hover:text-[#B84A00] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer border border-[#E6E8EE]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingKey === `banner-${idx}` ? 'Uploading...' : 'Upload Banner Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        uploadImage(e, `banner-${idx}`, (url) => updateBanner(idx, { image: url }))
                      }
                    />
                  </label>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Small Kicker</label>
                    <input
                      type="text"
                      value={slide.kicker}
                      onChange={(e) => updateBanner(idx, { kicker: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Side Note</label>
                    <input
                      type="text"
                      value={slide.sideTag}
                      onChange={(e) => updateBanner(idx, { sideTag: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">White Headline</label>
                    <input
                      type="text"
                      value={slide.headlineWhite}
                      onChange={(e) => updateBanner(idx, { headlineWhite: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Orange Highlight</label>
                    <input
                      type="text"
                      value={slide.headlineOrange}
                      onChange={(e) => updateBanner(idx, { headlineOrange: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Description</label>
                    <textarea
                      rows={2}
                      value={slide.description}
                      onChange={(e) => updateBanner(idx, { description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm resize-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Primary Button Label</label>
                    <input
                      type="text"
                      value={slide.primaryCtaLabel}
                      onChange={(e) => updateBanner(idx, { primaryCtaLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Primary Button Link</label>
                    <input
                      type="text"
                      value={slide.primaryCtaLink}
                      onChange={(e) => updateBanner(idx, { primaryCtaLink: e.target.value })}
                      placeholder="/shop"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Secondary Button Label</label>
                    <input
                      type="text"
                      value={slide.secondaryCtaLabel}
                      onChange={(e) => updateBanner(idx, { secondaryCtaLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#5B6472]">Secondary Button Link</label>
                    <input
                      type="text"
                      value={slide.secondaryCtaLink}
                      onChange={(e) => updateBanner(idx, { secondaryCtaLink: e.target.value })}
                      placeholder="/deals"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PROMOTIONAL OFFER BANNER */}
      {panel === 'promo' && (
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0B0E14]">
              Mid-Page Promotional Discount Banner
            </h3>
            <button
              type="button"
              onClick={() => updatePromo({ enabled: !promo.enabled })}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                promo.enabled ? 'bg-[#FFF1E6] text-[#B84A00]' : 'bg-[#F5F6F8] text-[#5B6472]'
              }`}
            >
              {promo.enabled ? 'Visible on Homepage' : 'Hidden'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-3">
              <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#0B0E14] border border-[#E6E8EE]">
                {promo.image && (
                  <img src={promo.image} alt="Promo banner preview" className="w-full h-full object-cover" />
                )}
              </div>
              <label className="w-full py-2.5 px-3 rounded-xl bg-[#0B0E14] hover:bg-[#FF7919] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingKey === 'promo' ? 'Uploading...' : 'Upload Promo Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => uploadImage(e, 'promo', (url) => updatePromo({ image: url }))}
                />
              </label>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">Kicker Label</label>
                <input
                  type="text"
                  value={promo.kicker}
                  onChange={(e) => updatePromo({ kicker: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">Side Accent Text</label>
                <input
                  type="text"
                  value={promo.sideTag}
                  onChange={(e) => updatePromo({ sideTag: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">White Heading</label>
                <input
                  type="text"
                  value={promo.headlineWhite}
                  onChange={(e) => updatePromo({ headlineWhite: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">Orange Highlight</label>
                <input
                  type="text"
                  value={promo.headlineOrange}
                  onChange={(e) => updatePromo({ headlineOrange: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">Subtitle</label>
                <input
                  type="text"
                  value={promo.description}
                  onChange={(e) => updatePromo({ description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">Button Text</label>
                <input
                  type="text"
                  value={promo.buttonLabel}
                  onChange={(e) => updatePromo({ buttonLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#5B6472]">Button Link</label>
                <input
                  type="text"
                  value={promo.buttonLink}
                  onChange={(e) => updatePromo({ buttonLink: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E8EE] text-sm font-mono"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HOMEPAGE SECTIONS */}
      {panel === 'sections' && (
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B0E14]">
              Homepage Product Sections
            </h3>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Reorder, rename, or toggle which product showcases appear on your homepage.
            </p>
          </div>
          <div className="space-y-3">
            {sortedSections.map((sec, idx) => (
              <div
                key={sec.id}
                className="border border-[#E6E8EE] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <div className="md:col-span-4 space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wide text-[#8E98A8]">
                    {sec.id.replace('_', ' ')}
                  </label>
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => updateSection(idx, { title: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E6E8EE] text-sm font-semibold"
                  />
                </div>
                <div className="md:col-span-5 space-y-1">
                  <label className="text-[10px] font-semibold uppercase tracking-wide text-[#8E98A8]">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={sec.subtitle}
                    onChange={(e) => updateSection(idx, { subtitle: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E6E8EE] text-sm"
                  />
                </div>
                <div className="md:col-span-3 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    aria-label="Move section up"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-2 rounded-lg border border-[#E6E8EE] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move section down"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sortedSections.length - 1}
                    className="p-2 rounded-lg border border-[#E6E8EE] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSection(idx, { enabled: !sec.enabled })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      sec.enabled ? 'bg-[#FFF1E6] text-[#B84A00]' : 'bg-[#F5F6F8] text-[#5B6472]'
                    }`}
                  >
                    {sec.enabled ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FEATURED & BEST SELLER QUICK SELECT */}
      {panel === 'featured' && (
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B0E14]">
              Quick Select Featured &amp; Best Sellers
            </h3>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Changes save instantly and sync straight to your homepage showcases.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-[#E6E8EE] text-xs text-[#5B6472]">
                <tr>
                  <th className="py-2.5 text-left">Product</th>
                  <th className="py-2.5 text-left">Category</th>
                  <th className="py-2.5 text-right">Featured</th>
                  <th className="py-2.5 text-right">Best Seller</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8EE]">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-10 h-10 rounded-lg object-cover bg-[#F5F6F8] shrink-0"
                        />
                        <span className="font-medium text-[#0B0E14]">{product.name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-xs text-[#5B6472] capitalize">{product.category}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={togglingProductId === `${product.id}-featured`}
                        onClick={() => handleToggleProductFlag(product, 'featured')}
                        className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          product.featured
                            ? 'bg-[#FF7919] text-white'
                            : 'bg-[#F5F6F8] text-[#5B6472] hover:bg-[#FFF1E6]'
                        }`}
                      >
                        {product.featured ? 'Featured' : 'Set Featured'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={togglingProductId === `${product.id}-bestSeller`}
                        onClick={() => handleToggleProductFlag(product, 'bestSeller')}
                        className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          product.bestSeller
                            ? 'bg-[#0B0E14] text-white'
                            : 'bg-[#F5F6F8] text-[#5B6472] hover:bg-[#E6E8EE]'
                        }`}
                      >
                        {product.bestSeller ? 'Best Seller' : 'Mark Best'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABOUT & SOCIAL LINKS */}
      {panel === 'about' && (
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-6 space-y-5">
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold text-[#0B0E14]">About Us Page Copy</h3>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0B0E14]">Headline</label>
              <input
                type="text"
                value={draft.aboutHeadline || ''}
                onChange={(e) => setDraft((p) => ({ ...p, aboutHeadline: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0B0E14]">Story / Description</label>
              <textarea
                rows={4}
                value={draft.aboutDescription || ''}
                onChange={(e) => setDraft((p) => ({ ...p, aboutDescription: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm resize-none"
              />
            </div>
          </div>

          <div className="border-t border-[#E6E8EE] pt-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#0B0E14]">Social Media Links</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(['instagram', 'facebook', 'tiktok', 'youtube'] as const).map((key) => (
                <div key={key} className="space-y-1">
                  <label className="text-xs font-semibold text-[#0B0E14] capitalize">{key}</label>
                  <input
                    type="url"
                    value={draft.socialLinks?.[key] || ''}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        socialLinks: {
                          instagram: p.socialLinks?.instagram || '',
                          facebook: p.socialLinks?.facebook || '',
                          tiktok: p.socialLinks?.tiktok || '',
                          youtube: p.socialLinks?.youtube || '',
                          [key]: e.target.value,
                        },
                      }))
                    }
                    placeholder={`https://${key}.com/yourpage`}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
