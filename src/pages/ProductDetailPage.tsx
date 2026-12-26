import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { formatPkr, getDiscountPercent } from '../lib/format';
import type { Product, PublicStoreConfig } from '../types';

interface ProductDetailPageProps {
  product: Product | undefined;
  allProducts: Product[];
  config: PublicStoreConfig;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onNavigate: (path: string) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
  onBuyNow: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
}

export function ProductDetailPage({
  product,
  allProducts,
  config,
  wishlist,
  onToggleWishlist,
  onNavigate,
  onAddToCart,
  onBuyNow,
}: ProductDetailPageProps) {
  const defaultVariant =
    product?.variants.find((v) => v.colorName === product.defaultColor) || product?.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant?.id || '');
  const [activeImage, setActiveImage] = useState(defaultVariant?.image || product?.images[0] || '');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!product) return;
    const def =
      product.variants.find((v) => v.colorName === product.defaultColor) || product.variants[0];
    setSelectedVariantId(def?.id || '');
    setActiveImage(def?.image || product.images[0] || '');
    setQuantity(1);
  }, [product?.id]);

  if (!product) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0B0E14]">Product not found</h1>
        <p className="text-sm text-[#5B6472]">This item may have been removed from the catalog.</p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="px-6 py-2.5 rounded-xl bg-[#FF7919] text-white text-sm font-medium hover:bg-[#E5660D] cursor-pointer"
        >
          Back to Shop
        </button>
      </main>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  const activeColor = activeVariant?.colorName || product.defaultColor;
  const activeHex = activeVariant?.colorHex || '#181C1A';
  const availableStock = activeVariant ? Math.min(activeVariant.stock, product.stock) : product.stock;
  const discount = getDiscountPercent(product.pricePkr, product.compareAtPricePkr);

  const gallery = Array.from(
    new Set([
      ...product.images,
      ...product.variants.map((v) => v.image),
    ].filter(Boolean)),
  );

  const related = allProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleColorPick = (variantId: string) => {
    setSelectedVariantId(variantId);
    const chosen = product.variants.find((v) => v.id === variantId);
    if (chosen?.image) {
      setActiveImage(chosen.image);
    }
    setQuantity(1);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
      <button
        type="button"
        onClick={() => onNavigate('/shop')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5B6472] hover:text-[#0B0E14] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Shop</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sticky Gallery */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-28">
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-[#F5F6F8] border border-[#E6E8EE]">
            {discount > 0 && (
              <span className="absolute top-4 left-4 z-10 text-xs font-semibold text-white bg-[#FF7919] px-3 py-1 rounded-full tabular-nums">
                Save {discount}%
              </span>
            )}
            <img
              src={activeImage || product.images[0]}
              alt={`${product.name} in ${activeColor}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`aspect-square rounded-xl overflow-hidden bg-[#F5F6F8] border-2 transition-all cursor-pointer ${
                    activeImage === imgUrl
                      ? 'border-[#FF7919]'
                      : 'border-transparent hover:border-[#CFD5E0]'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[#E6E8EE] pb-6">
            <p className="text-xs font-medium text-[#FF7919] capitalize">{product.category}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0E14] leading-tight">
              {product.name}
            </h1>
            <div className="flex items-center gap-2 text-sm text-[#5B6472] pt-1">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold text-[#0B0E14] tabular-nums">
                  {product.rating.toFixed(1)}
                </span>
              </div>
              <span className="tabular-nums">({product.reviewCount} reviews)</span>
              <span aria-hidden="true">·</span>
              <span className={availableStock > 0 ? 'text-[#FF7919] font-medium' : 'text-red-600 font-medium'}>
                {availableStock > 0 ? `${availableStock} in stock` : 'Out of stock'}
              </span>
            </div>

            <div className="flex items-baseline gap-3 pt-3">
              <span className="font-display text-3xl font-bold text-[#0B0E14] tabular-nums">
                {formatPkr(product.pricePkr)}
              </span>
              {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
                <span className="text-base text-[#7E8983] line-through tabular-nums">
                  {formatPkr(product.compareAtPricePkr)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#4A5550] leading-relaxed">
            {product.description}
          </p>

          {/* Color Variations */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0B0E14]">
                Color: <span className="font-normal text-[#5B6472]">{activeColor}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((variant) => {
                const selected = variant.id === activeVariant?.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => handleColorPick(variant.id)}
                    className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-sm transition-all cursor-pointer ${
                      selected
                        ? 'border-[#FF7919] bg-[#FF7919]/5 text-[#0B0E14] font-semibold'
                        : 'border-[#E6E8EE] bg-white text-[#4A5550] hover:border-[#0B0E14]/40'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: variant.colorHex }}
                    >
                      {selected && (
                        <Check
                          className={`w-2.5 h-2.5 ${
                            variant.colorHex.toLowerCase().startsWith('#e') ||
                            variant.colorHex.toLowerCase().startsWith('#f') ||
                            variant.colorHex.toLowerCase().startsWith('#c') ||
                            variant.colorHex.toLowerCase().startsWith('#d')
                              ? 'text-[#0B0E14]'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </span>
                    <span>{variant.colorName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <div className="inline-flex items-center border border-[#E6E8EE] rounded-xl bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#0B0E14] hover:bg-[#F5F6F8] rounded-l-xl cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#0B0E14] hover:bg-[#F5F6F8] rounded-r-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="text-sm text-[#5B6472] tabular-nums">
                Subtotal: <strong className="text-[#0B0E14]">{formatPkr(product.pricePkr * quantity)}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={availableStock <= 0}
                onClick={() => onAddToCart(product, activeColor, activeHex, activeImage || product.images[0], quantity)}
                className="py-3.5 px-6 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:bg-[#B8C4BD] disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={availableStock <= 0}
                onClick={() => onBuyNow(product, activeColor, activeHex, activeImage || product.images[0], quantity)}
                className="py-3.5 px-6 rounded-xl bg-[#0B0E14] hover:bg-[#1A2130] disabled:bg-[#B8C4BD] disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Buy Now (COD)</span>
              </button>
            </div>
          </div>

          {/* Delivery Assurance */}
          <div className="rounded-2xl bg-[#F5F6F8] border border-[#E6E8EE] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#3F4A45]">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#FF7919] shrink-0" />
              <span>
                Free delivery over {formatPkr(config.freeShippingThresholdPkr)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#FF7919] shrink-0" />
              <span>Cash on Delivery &amp; 12-month warranty</span>
            </div>
          </div>

          {/* Specs */}
          {product.specs.length > 0 && (
            <div className="pt-2">
              <h2 className="font-display text-sm font-bold text-[#0B0E14] mb-3">
                Key Specifications
              </h2>
              <dl className="divide-y divide-[#E6E8EE] border-y border-[#E6E8EE]">
                {product.specs.map((spec) => (
                  <div key={spec.label} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <dt className="text-[#5B6472]">{spec.label}</dt>
                    <dd className="font-medium text-[#0B0E14] text-right">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#E6E8EE]">
          <h2 className="font-display text-2xl font-bold text-[#0B0E14]">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onNavigate={onNavigate}
                onAddToCart={onAddToCart}
                wishlisted={wishlist.includes(p.id)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
