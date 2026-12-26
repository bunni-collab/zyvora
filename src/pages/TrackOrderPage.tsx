import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  Package,
  Search,
  Truck,
  XCircle,
  Clock,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatPkr, formatShortDate } from '../lib/format';
import type { Order, OrderStatus } from '../types';

type TrackedOrder = Omit<Order, 'id' | 'address' | 'phone' | 'ownerEmailStatus' | 'customerId'>;

interface TrackOrderPageProps {
  recentOrder: Order | null;
  initialTracking?: string;
  onNavigate: (path: string) => void;
}

const TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
];

export function TrackOrderPage({
  recentOrder,
  initialTracking = '',
  onNavigate,
}: TrackOrderPageProps) {
  const [trackingInput, setTrackingInput] = useState(
    initialTracking || recentOrder?.trackingNumber || '',
  );
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [foundOrder, setFoundOrder] = useState<TrackedOrder | null>(
    recentOrder && (!initialTracking || initialTracking === recentOrder.trackingNumber)
      ? {
          trackingNumber: recentOrder.trackingNumber,
          customerName: recentOrder.customerName,
          city: recentOrder.city,
          paymentMethod: recentOrder.paymentMethod,
          paymentStatus: recentOrder.paymentStatus,
          status: recentOrder.status,
          items: recentOrder.items,
          subtotalPkr: recentOrder.subtotalPkr,
          shippingPkr: recentOrder.shippingPkr,
          totalPkr: recentOrder.totalPkr,
          createdAt: recentOrder.createdAt,
          updatedAt: recentOrder.updatedAt,
        }
      : null,
  );
  const [copied, setCopied] = useState(false);

  const isConfirmationView =
    recentOrder && foundOrder?.trackingNumber === recentOrder.trackingNumber;

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.trackOrder(trackingInput.trim().toUpperCase(), phoneInput.trim());
      setFoundOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
      setFoundOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const activeStepIdx = foundOrder ? TIMELINE_STEPS.indexOf(foundOrder.status) : -1;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Confirmation Banner when arriving from Checkout */}
      {isConfirmationView && recentOrder && (
        <section className="rounded-3xl bg-[#0B0E14] text-white p-7 sm:p-10 space-y-4">
          <div className="inline-flex items-center gap-2 text-[#FF9E57] text-sm font-medium">
            <CheckCircle2 className="w-5 h-5" />
            <span>Order Confirmed</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            Thank you, {recentOrder.customerName}
          </h1>
          <p className="text-sm text-[#C6CDD9] max-w-xl">
            Your Cash on Delivery order has been saved securely. Our dispatch team will confirm your shipment shortly.
          </p>
          <div className="inline-flex flex-wrap items-center gap-3 pt-2">
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 font-mono text-base font-semibold tracking-wider tabular-nums">
              {recentOrder.trackingNumber}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(recentOrder.trackingNumber)}
              className="px-4 py-2.5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Tracking ID'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Lookup Form */}
      {!isConfirmationView && (
        <div className="space-y-2 border-b border-[#E6E8EE] pb-5">
          <p className="text-xs font-medium text-[#FF7919]">Live Shipment Status</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0E14]">
            Track Your Order
          </h1>
          <p className="text-sm text-[#5B6472]">
            Enter your ZYVORA tracking number and the phone number used during checkout.
          </p>
        </div>
      )}

      <section className="bg-[#F5F6F8] border border-[#E6E8EE] rounded-2xl p-6">
        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5 space-y-1.5">
            <label htmlFor="track-code" className="text-xs font-semibold text-[#0B0E14]">
              Tracking Number
            </label>
            <input
              id="track-code"
              type="text"
              required
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value.toUpperCase())}
              placeholder="ZYV-2026-XXXXXX"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E6E8EE] font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
            />
          </div>
          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="track-phone" className="text-xs font-semibold text-[#0B0E14]">
              Phone Number
            </label>
            <input
              id="track-phone"
              type="tel"
              required
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0300 1234567"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-3 py-2.5 px-5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track Order'}</span>
          </button>
        </form>
        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      </section>

      {/* Found Order Status & Receipt */}
      {foundOrder && (
        <section className="bg-white border border-[#E6E8EE] rounded-2xl p-6 sm:p-8 space-y-7 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E8EE] pb-5">
            <div>
              <p className="text-xs text-[#5B6472]">Tracking ID</p>
              <p className="font-mono text-lg font-bold text-[#0B0E14] tabular-nums">
                {foundOrder.trackingNumber}
              </p>
              <p className="text-xs text-[#5B6472] mt-0.5">
                Placed on {formatShortDate(foundOrder.createdAt)} · Destination: {foundOrder.city}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F5F6F8] border border-[#E6E8EE] text-sm font-semibold text-[#0B0E14]">
              {foundOrder.status === 'Cancelled' ? (
                <XCircle className="w-4 h-4 text-red-600" />
              ) : foundOrder.status === 'Shipped' ? (
                <Truck className="w-4 h-4 text-[#FF7919]" />
              ) : foundOrder.status === 'Delivered' ? (
                <CheckCircle2 className="w-4 h-4 text-[#FF7919]" />
              ) : foundOrder.status === 'Pending' ? (
                <Clock className="w-4 h-4 text-amber-600" />
              ) : (
                <Package className="w-4 h-4 text-[#FF7919]" />
              )}
              <span>{foundOrder.status}</span>
            </div>
          </div>

          {foundOrder.status !== 'Cancelled' ? (
            <div className="grid grid-cols-5 gap-2">
              {TIMELINE_STEPS.map((step, idx) => {
                const done = activeStepIdx >= idx;
                return (
                  <div key={step} className="space-y-2 text-center">
                    <div
                      className={`h-2 rounded-full transition-colors ${
                        done ? 'bg-[#FF7919]' : 'bg-[#E6E8EE]'
                      }`}
                    />
                    <span
                      className={`text-[11px] sm:text-xs block font-medium ${
                        done ? 'text-[#0B0E14]' : 'text-[#89948E]'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              This order was cancelled. Please contact support if you have questions.
            </div>
          )}

          {/* Items */}
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B0E14] mb-3">Ordered Items</h2>
            <ul className="divide-y divide-[#E6E8EE] border-y border-[#E6E8EE]">
              {foundOrder.items.map((item, idx) => (
                <li key={`${item.productId}-${idx}`} className="py-3.5 flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.productName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-lg bg-[#F5F6F8] object-cover border border-[#E6E8EE]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#0B0E14] truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-[#5B6472]">
                      Color: {item.selectedColor} · Qty: {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#0B0E14] tabular-nums">
                    {formatPkr(item.lineTotalPkr)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5 text-sm max-w-xs ml-auto">
            <div className="flex justify-between text-[#5B6472]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPkr(foundOrder.subtotalPkr)}</span>
            </div>
            <div className="flex justify-between text-[#5B6472]">
              <span>Shipping</span>
              <span className="tabular-nums text-[#FF7919]">
                {foundOrder.shippingPkr === 0 ? 'Free' : formatPkr(foundOrder.shippingPkr)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E6E8EE] font-display text-base font-bold text-[#0B0E14]">
              <span>Total (COD)</span>
              <span className="tabular-nums">{formatPkr(foundOrder.totalPkr)}</span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="px-5 py-2.5 rounded-xl bg-[#0B0E14] hover:bg-[#FF7919] text-white text-sm font-medium cursor-pointer"
            >
              Continue Shopping
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/support')}
              className="px-5 py-2.5 rounded-xl border border-[#E6E8EE] hover:bg-[#F5F6F8] text-[#0B0E14] text-sm font-medium cursor-pointer"
            >
              Need Help?
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
