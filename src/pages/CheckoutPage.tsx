import { FormEvent, useState } from 'react';
import { ArrowLeft, Banknote, CheckCircle2, Lock, ShieldCheck, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { formatPkr } from '../lib/format';
import type { CartItem, Order, PublicStoreConfig } from '../types';

interface CheckoutPageProps {
  items: CartItem[];
  config: PublicStoreConfig;
  onNavigate: (path: string) => void;
  onOrderPlaced: (order: Order) => void;
}

const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Gujranwala',
  'Sialkot',
  'Hyderabad',
  'Bahawalpur',
  'Sargodha',
  'Abbottabad',
  'Other City',
];

export function CheckoutPage({
  items,
  config,
  onNavigate,
  onOrderPlaced,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Lahore');
  const [customCity, setCustomCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = items.reduce((sum, i) => sum + i.unitPricePkr * i.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= config.freeShippingThresholdPkr ? 0 : config.shippingFeePkr;
  const total = subtotal + shipping;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const resolvedCity = city === 'Other City' ? customCity.trim() : city;
    if (!resolvedCity) {
      setError('Please enter your delivery city.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city: resolvedCity,
        address: address.trim(),
        notes: notes.trim(),
        items: items.map((item) => ({
          productId: item.productId,
          selectedColor: item.selectedColor,
          quantity: item.quantity,
        })),
      });
      onOrderPlaced(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0B0E14]">Your cart is empty</h1>
        <p className="text-sm text-[#5B6472]">
          Add a product before proceeding to Cash on Delivery checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/shop')}
          className="px-6 py-3 rounded-xl bg-[#FF7919] text-white text-sm font-semibold hover:bg-[#E5660D] cursor-pointer"
        >
          Shop Products
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[#E6E8EE] pb-5">
        <button
          type="button"
          onClick={() => onNavigate('/cart')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6472] hover:text-[#0B0E14] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Cart</span>
        </button>
        <h1 className="font-display text-3xl font-bold text-[#0B0E14]">Checkout</h1>
        <p className="text-sm text-[#5B6472]">
          No account required. Complete your delivery details to place your Cash on Delivery order.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Customer Shipping Form */}
        <div className="lg:col-span-7 bg-white border border-[#E6E8EE] rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-lg font-bold text-[#0B0E14]">Delivery Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="checkout-name" className="text-xs font-semibold text-[#0B0E14]">
                Full Name *
              </label>
              <input
                id="checkout-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ali Raza"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkout-phone" className="text-xs font-semibold text-[#0B0E14]">
                Phone Number *
              </label>
              <input
                id="checkout-phone"
                type="tel"
                required
                minLength={7}
                maxLength={25}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0300 1234567"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="checkout-email" className="text-xs font-semibold text-[#0B0E14]">
                Email Address (Optional)
              </label>
              <input
                id="checkout-email"
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. ali@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkout-city" className="text-xs font-semibold text-[#0B0E14]">
                City *
              </label>
              <select
                id="checkout-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {city === 'Other City' && (
            <div className="space-y-1.5">
              <label htmlFor="checkout-custom-city" className="text-xs font-semibold text-[#0B0E14]">
                Enter City Name *
              </label>
              <input
                id="checkout-custom-city"
                type="text"
                required
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                placeholder="Your city"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="checkout-address" className="text-xs font-semibold text-[#0B0E14]">
              Complete Delivery Address *
            </label>
            <textarea
              id="checkout-address"
              required
              minLength={8}
              maxLength={500}
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Flat #, Street, Block / Sector, nearby landmark"
              className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919] resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="checkout-notes" className="text-xs font-semibold text-[#0B0E14]">
              Order Notes (Optional)
            </label>
            <input
              id="checkout-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred delivery window or instructions"
              className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
            />
          </div>

          {/* Payment Method */}
          <div className="pt-4 border-t border-[#E6E8EE] space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B0E14]">Payment Method</h2>
            <div className="rounded-xl border-2 border-[#FF7919] bg-[#FF7919]/5 p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF7919] text-white flex items-center justify-center shrink-0">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B0E14]">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#5B6472]">
                    Pay in cash when your parcel arrives at your doorstep.
                  </p>
                </div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-[#FF7919] shrink-0" />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting ? 'Confirming Order...' : `Place COD Order · ${formatPkr(total)}`}</span>
          </button>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5 bg-[#F5F6F8] border border-[#E6E8EE] rounded-2xl p-6 space-y-5 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-bold text-[#0B0E14]">Order Summary</h2>
          <ul className="divide-y divide-[#DFE5E1]">
            {items.map((item) => (
              <li
                key={`${item.productId}-${item.selectedColor}`}
                className="py-3.5 flex items-center gap-3.5"
              >
                <img
                  src={item.image}
                  alt={item.productName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl bg-white object-cover border border-[#E6E8EE] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#0B0E14] truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Color: {item.selectedColor} · Qty: <span className="tabular-nums">{item.quantity}</span>
                  </p>
                </div>
                <span className="text-sm font-bold text-[#0B0E14] tabular-nums shrink-0">
                  {formatPkr(item.unitPricePkr * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 pt-3 border-t border-[#D8DFDB] text-sm">
            <div className="flex justify-between text-[#5B6472]">
              <span>Subtotal</span>
              <span className="font-medium text-[#0B0E14] tabular-nums">{formatPkr(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5B6472]">
              <span>Shipping</span>
              <span className="font-medium text-[#FF7919] tabular-nums">
                {shipping === 0 ? 'Free' : formatPkr(shipping)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#D8DFDB] font-display text-lg font-bold text-[#0B0E14]">
              <span>Total Amount (COD)</span>
              <span className="tabular-nums">{formatPkr(total)}</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 text-xs text-[#4A5550]">
            <p className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF7919] shrink-0" />
              <span>Estimated delivery: 2–4 business days nationwide</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FF7919] shrink-0" />
              <span>Prices &amp; inventory verified securely on checkout</span>
            </p>
          </div>
        </aside>
      </form>
    </main>
  );
}
