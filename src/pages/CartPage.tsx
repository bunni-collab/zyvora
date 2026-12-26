import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatPkr } from '../lib/format';
import type { CartItem, PublicStoreConfig } from '../types';

interface CartPageProps {
  items: CartItem[];
  config: PublicStoreConfig;
  onUpdateQuantity: (productId: string, color: string, quantity: number) => void;
  onRemoveItem: (productId: string, color: string) => void;
  onNavigate: (path: string) => void;
}

export function CartPage({
  items,
  config,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}: CartPageProps) {
  const subtotal = items.reduce((s, item) => s + item.unitPricePkr * item.quantity, 0);
  const freeRemaining = Math.max(0, config.freeShippingThresholdPkr - subtotal);
  const shipping = subtotal === 0 || freeRemaining === 0 ? 0 : config.shippingFeePkr;
  const total = subtotal + shipping;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#E6E8EE] pb-5">
        <p className="text-xs font-medium text-[#FF7919] mb-1">Cash on Delivery</p>
        <h1 className="font-display text-3xl font-bold text-[#0B0E14]">Shopping Cart</h1>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-[#E6E8EE] bg-[#F5F6F8] py-20 px-6 text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-[#FF7919] mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#0B0E14]">Your cart is empty</h2>
          <p className="text-sm text-[#5B6472] max-w-sm mx-auto">
            Browse our latest smartwatches, wireless headphones, earbuds, and charging accessories.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/shop')}
            className="px-6 py-3 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E6E8EE] rounded-2xl divide-y divide-[#E6E8EE]">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.selectedColor}`}
                className="p-5 flex flex-col sm:flex-row sm:items-center gap-5"
              >
                <img
                  src={item.image}
                  alt={item.productName}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-xl bg-[#F5F6F8] object-cover shrink-0 border border-[#E6E8EE]"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/product/${item.slug}`)}
                    className="font-display text-base font-semibold text-[#0B0E14] hover:text-[#FF7919] text-left cursor-pointer"
                  >
                    {item.productName}
                  </button>
                  <p className="text-xs text-[#5B6472] flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-black/15"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span>Color: {item.selectedColor}</span>
                  </p>
                  <p className="text-sm font-medium text-[#0B0E14] tabular-nums">
                    {formatPkr(item.unitPricePkr)} each
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-[#E6E8EE] rounded-xl">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() =>
                        onUpdateQuantity(
                          item.productId,
                          item.selectedColor,
                          Math.max(1, item.quantity - 1),
                        )
                      }
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#F5F6F8] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-bold tabular-nums">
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
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#F5F6F8] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <span className="font-display text-base font-bold text-[#0B0E14] tabular-nums min-w-[96px] text-right">
                    {formatPkr(item.unitPricePkr * item.quantity)}
                  </span>

                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => onRemoveItem(item.productId, item.selectedColor)}
                    className="p-2 text-[#7E8983] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-[#F5F6F8] border border-[#E6E8EE] rounded-2xl p-6 space-y-5 lg:sticky lg:top-28">
            <h2 className="font-display text-lg font-bold text-[#0B0E14]">Order Summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#5B6472]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#0B0E14] tabular-nums">
                  {formatPkr(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5B6472]">
                <span>Delivery Charges</span>
                <span className="font-semibold text-[#FF7919] tabular-nums">
                  {shipping === 0 ? 'Free' : formatPkr(shipping)}
                </span>
              </div>
              {freeRemaining > 0 && (
                <p className="text-xs text-[#5B6472]">
                  Add {formatPkr(freeRemaining)} more for free delivery.
                </p>
              )}
              <div className="flex justify-between pt-3 border-t border-[#D8DFDB] font-display text-lg font-bold text-[#0B0E14]">
                <span>Total (COD)</span>
                <span className="tabular-nums">{formatPkr(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/checkout')}
              className="w-full py-3.5 px-5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="w-full py-2.5 text-sm font-medium text-[#5B6472] hover:text-[#0B0E14] cursor-pointer"
            >
              Continue Shopping
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}
