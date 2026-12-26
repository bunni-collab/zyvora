import { useState } from 'react';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatPkr, getDiscountPercent } from '../lib/format';

interface ProductCardProps {
  product: Product;
  onNavigate: (path: string) => void;
  onAddToCart: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
  onBuyNow?: (product: Product, colorName: string, colorHex: string, image: string, qty: number) => void;
  wishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  compact?: boolean;
}

export function ProductCard({
  product,
  onNavigate,
  onAddToCart,
  onBuyNow,
  wishlisted,
  onToggleWishlist,
  compact = false,
}: ProductCardProps) {
  const defaultVariant =
    product.variants.find((v) => v.colorName === product.defaultColor) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant?.id || '');
  const [imgFailed, setImgFailed] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  const activeImage = activeVariant?.image || product.images[0] || '';
  const activeColor = activeVariant?.colorName || product.defaultColor;
  const activeHex = activeVariant?.colorHex || '#111620';
  const availableStock = activeVariant ? Math.min(activeVariant.stock, product.stock) : product.stock;
  const discount = getDiscountPercent(product.pricePkr, product.compareAtPricePkr);
  const hasRealRating = product.reviewCount > 0 && product.rating > 0;

  const handleSelectColor = (variantId: string) => {
    setSelectedVariantId(variantId);
    setImgFailed(false);
  };

  return (
    <article className="group bg-white border border-[#E6E8EE] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-[#FF7919]/45 hover:shadow-[0_14px_32px_rgba(11,14,20,0.08)]">
      {/* Studio Image */}
      <div className="relative aspect-square bg-[#F6F7F9] overflow-hidden">
        {discount > 0 && (
          <span className="absolute top-2.5 left-2.5 z-10 text-[10px] font-bold text-white bg-[#FF7919] px-2 py-0.5 rounded-md tabular-nums">
            -{discount}%
          </span>
        )}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from saved' : 'Save item'}
          className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
        >
          <Heart
            className={`w-3.5 h-3.5 ${
              wishlisted ? 'fill-[#FF7919] text-[#FF7919]' : 'text-[#5B6472]'
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigate(`/product/${product.slug}`)}
          className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF7919]"
        >
          {!imgFailed && activeImage ? (
            <img
              src={activeImage}
              alt={`${product.name} in ${activeColor}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.06]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F2F3F7] to-[#E6E9F0] p-3 text-center">
              <span className="font-display text-xs font-semibold text-[#0B0E14]">
                {product.name}
              </span>
              <span className="text-[11px] text-[#5B6472] mt-0.5">{activeColor}</span>
            </div>
          )}
        </button>
      </div>

      {/* Product Body */}
      <div className={`${compact ? 'p-3' : 'p-3.5'} flex flex-col flex-1 gap-1.5`}>
        {product.variants.length > 1 && (
          <div className="flex items-center gap-1.5 mb-0.5" role="group" aria-label="Color options">
            {product.variants.slice(0, 5).map((variant) => {
              const isSelected = variant.id === activeVariant?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  title={variant.colorName}
                  aria-label={`Select color ${variant.colorName}`}
                  onClick={() => handleSelectColor(variant.id)}
                  className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                    isSelected
                      ? 'ring-2 ring-offset-1 ring-[#FF7919] scale-110'
                      : 'ring-1 ring-[#CFD4DE] hover:scale-105'
                  }`}
                  style={{ backgroundColor: variant.colorHex }}
                />
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate(`/product/${product.slug}`)}
          className="text-left font-display text-[13px] font-semibold text-[#0B0E14] leading-snug hover:text-[#FF7919] transition-colors line-clamp-2 min-h-[2.3em] cursor-pointer"
        >
          {product.name}
        </button>

        {hasRealRating && (
          <div className="flex items-center gap-1 text-[11px] text-[#5B6472]">
            <div className="flex items-center">
              {[1, 2, 3, 4, 5].map((starIdx) => (
                <Star
                  key={starIdx}
                  className={`w-3 h-3 ${
                    starIdx <= Math.round(product.rating)
                      ? 'fill-[#FF7919] text-[#FF7919]'
                      : 'fill-[#E2E5EC] text-[#E2E5EC]'
                  }`}
                />
              ))}
            </div>
            <span className="tabular-nums text-[#7C8594]">({product.reviewCount})</span>
          </div>
        )}

        <div className="mt-auto pt-1.5 flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
          <span className="font-display text-[14px] font-bold text-[#0B0E14] tabular-nums">
            {formatPkr(product.pricePkr)}
          </span>
          {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
            <span className="text-[11px] text-[#98A0AE] line-through tabular-nums">
              {formatPkr(product.compareAtPricePkr)}
            </span>
          )}
        </div>

        {/* Actions: Buy Now + Orange Cart Icon Button */}
        <div className="flex items-center gap-1.5 pt-1.5">
          {onBuyNow ? (
            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => onBuyNow(product, activeColor, activeHex, activeImage, 1)}
              className="flex-1 h-8 rounded-lg bg-[#0B0E14] hover:bg-[#1E2534] disabled:bg-[#CBD1DB] disabled:cursor-not-allowed text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {availableStock > 0 ? 'Buy Now' : 'Sold Out'}
            </button>
          ) : (
            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => onAddToCart(product, activeColor, activeHex, activeImage, 1)}
              className="flex-1 h-8 rounded-lg bg-[#0B0E14] hover:bg-[#FF7919] disabled:bg-[#CBD1DB] disabled:cursor-not-allowed text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {availableStock > 0 ? 'Add to Cart' : 'Sold Out'}
            </button>
          )}
          <button
            type="button"
            disabled={availableStock <= 0}
            aria-label={`Add ${product.name} to cart`}
            title="Add to cart"
            onClick={() => onAddToCart(product, activeColor, activeHex, activeImage, 1)}
            className="w-8 h-8 rounded-lg bg-[#FF7919] hover:bg-[#E5660D] disabled:bg-[#CBD1DB] disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
