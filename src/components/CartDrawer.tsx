import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatPkr } from '../lib/format';
import type { CartItem, PublicStoreConfig } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  config: PublicStoreConfig;
  onClose: () => void;
  onUpdateQuantity: (productId: string, color: string, quantity: number) => void;
  onRemoveItem: (productId: string, color: string) => void;
  onNavigate: (path: string) => void;
}

export function CartDrawer({
  open,
  items,
  config,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPricePkr * item.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= config.freeShippingThresholdPkr ? 0 : config.shippingFeePkr;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, config.freeShippingThresholdPkr - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="absolute inset-0 bg-[#07090E]/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
        <div className="px-6 py-4 bg-[#0B0E14] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FF7919]" />
            <h2 className="font-display text-lg font-bold">Your Cart</h2>
            <span className="text-xs text-[#9AA4B2] tabular-nums">
              ({items.reduce((acc, i) => acc + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-[#C6CDD9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {subtotal > 0 && remainingForFree > 0 && (
          <div className="px-6 py-2.5 bg-[#FFF1E6] border-b border-[#FFD6B8] text-xs text-[#0B0E14]">
            Add <strong className="tabular-nums text-[#FF7919]">{formatPkr(remainingForFree)}</strong> more for free shipping.
          </div>
        )}
        {subtotal > 0 && remainingForFree === 0 && (
          <div className="px-6 py-2.5 bg-[#FFF1E6] border-b border-[#FFD6B8] text-xs font-medium text-[#B84A00]">
            You qualify for Free Delivery across Pakistan.
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#F5F6F8] flex items-center justify-center text-[#FF7919]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-base font-semibold text-[#0B0E14]">
                Your cart is empty
              </p>
              <p className="text-sm text-[#5B6472] max-w-xs">
                Explore the collection and add your favorite items.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('/shop');
                }}
                className="mt-2 px-5 py-2.5 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold cursor-pointer"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E6E8EE]">
              {items.map((item) => (
                <li key={`${item.productId}-${item.selectedColor}`} className="py-4 flex gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(`/product/${item.slug}`);
                    }}
                    className="w-20 h-20 rounded-xl bg-[#F5F6F8] overflow-hidden shrink-0 cursor-pointer border border-[#E6E8EE]"
                  >
                    <img
                      src={item.image}
                      alt={item.productName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate(`/product/${item.slug}`);
                        }}
                        className="text-left font-display text-sm font-semibold text-[#0B0E14] leading-snug line-clamp-1 hover:text-[#FF7919] cursor-pointer"
                      >
                        {item.productName}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.productName}`}
                        onClick={() => onRemoveItem(item.productId, item.selectedColor)}
                        className="text-[#8E98A8] hover:text-red-600 p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#5B6472] flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block ring-1 ring-black/10"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <span>{item.selectedColor}</span>
                    </p>
                    <div className="mt-auto pt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E6E8EE] rounded-lg">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            item.quantity > 1
                              ? onUpdateQuantity(item.productId, item.selectedColor, item.quantity - 1)
                              : onRemoveItem(item.productId, item.selectedColor)
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#0B0E14] hover:bg-[#F5F6F8] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            onUpdateQuantity(
                              item.productId,
                              item.selectedColor,
                              Math.min(item.maxStock || 50, item.quantity + 1),
                            )
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#0B0E14] hover:bg-[#F5F6F8] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-display text-sm font-bold text-[#0B0E14] tabular-nums">
                        {formatPkr(item.unitPricePkr * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E6E8EE] p-6 space-y-3 bg-[#F5F6F8]">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5B6472]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#0B0E14]">{formatPkr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5B6472]">
                <span>Shipping</span>
                <span className="tabular-nums font-medium text-[#FF7919]">
                  {shipping === 0 ? 'Free' : formatPkr(shipping)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E6E8EE] font-display text-base font-bold text-[#0B0E14]">
                <span>Total (COD)</span>
                <span className="tabular-nums">{formatPkr(total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('/checkout');
              }}
              className="w-full py-3 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold transition-colors cursor-pointer zyvora-cta-glow"
            >
              Proceed to Checkout
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('/cart');
              }}
              className="w-full py-2.5 rounded-full border border-[#0B0E14]/15 bg-white hover:bg-[#0B0E14] hover:text-white text-[#0B0E14] text-sm font-medium transition-colors cursor-pointer"
            >
              View Full Cart
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
