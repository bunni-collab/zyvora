import { MessageCircle, Printer, X } from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { buildWhatsAppUrl, formatDateTime, formatPkr } from '../../lib/format';
import {
  ORDER_STATUS_LIST,
  PAYMENT_STATUS_LIST,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from '../../types';

interface OrderInvoiceModalProps {
  order: Order;
  onClose: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onUpdatePaymentStatus: (orderId: string, paymentStatus: PaymentStatus) => void;
}

export function OrderInvoiceModal({
  order,
  onClose,
  onUpdateOrderStatus,
  onUpdatePaymentStatus,
}: OrderInvoiceModalProps) {
  const whatsappMessage = [
    `Assalam o Alaikum ${order.customerName}!`,
    `Your ZYVORA order update:`,
    `Tracking #: ${order.trackingNumber}`,
    `Status: ${order.status}`,
    `Items: ${order.items.map((i) => `${i.productName} (${i.selectedColor}) x${i.quantity}`).join(', ')}`,
    `Total (COD): ${formatPkr(order.totalPkr)}`,
    `Delivery Address: ${order.address}, ${order.city}`,
  ].join('\n');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/50 backdrop-blur-[2px]">
      <div className="zyvora-invoice-print bg-white rounded-2xl border border-[#E6E8EE] w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl">
        {/* Top Action Bar (hidden when printing) */}
        <div className="zyvora-no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EE] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildWhatsAppUrl(order.phone, whatsappMessage)}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Customer</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl border border-[#E6E8EE] hover:bg-[#F5F6F8] text-[#0B0E14] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="p-1.5 rounded-full hover:bg-[#F5F6F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <BrandMark />
            <p className="text-xs text-[#5B6472] mt-2">Official Cash on Delivery Invoice</p>
          </div>
          <div className="text-right text-xs space-y-1">
            <p className="font-mono text-sm font-bold text-[#0B0E14]">{order.trackingNumber}</p>
            <p className="font-mono text-[#5B6472]">Order ID: {order.id}</p>
            <p className="text-[#5B6472]">{formatDateTime(order.createdAt)}</p>
          </div>
        </div>

        {/* Customer Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F6F8] border border-[#E6E8EE] rounded-xl p-4 text-sm">
          <div className="space-y-1">
            <p className="text-[11px] text-[#5B6472]">Customer Full Name</p>
            <p className="font-semibold text-[#0B0E14]">{order.customerName}</p>
            <p className="font-mono text-[11px] text-[#7E8983]">Customer ID: {order.customerId || '—'}</p>
          </div>
          <div className="space-y-1">
            <p className="text-[11px] text-[#5B6472]">Contact Details</p>
            <p className="font-semibold text-[#0B0E14] tabular-nums">{order.phone}</p>
            <p className="text-xs text-[#5B6472]">{order.email || 'No email provided'}</p>
          </div>
          <div className="sm:col-span-2 pt-2 border-t border-[#E6E8EE]">
            <p className="text-[11px] text-[#5B6472]">Complete Delivery Address ({order.city})</p>
            <p className="font-medium text-[#0B0E14] mt-0.5">{order.address}</p>
          </div>
          {order.notes && (
            <div className="sm:col-span-2">
              <p className="text-[11px] text-[#5B6472]">Customer Notes</p>
              <p className="text-[#3F4A45] text-xs mt-0.5">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Ordered Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F5F6F8] text-left text-xs text-[#5B6472]">
              <tr>
                <th className="px-3 py-2.5 font-medium">Product</th>
                <th className="px-3 py-2.5 font-medium">Variation</th>
                <th className="px-3 py-2.5 font-medium text-center">Qty</th>
                <th className="px-3 py-2.5 font-medium text-right">Unit Price</th>
                <th className="px-3 py-2.5 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E8EE]">
              {order.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="w-11 h-11 rounded-lg bg-[#F5F6F8] object-cover border border-[#E6E8EE] shrink-0"
                      />
                      <span className="font-semibold text-[#0B0E14]">{item.productName}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-[#5B6472]">{item.selectedColor}</td>
                  <td className="px-3 py-3 text-center tabular-nums font-medium">{item.quantity}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#5B6472]">
                    {formatPkr(item.unitPricePkr)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums font-semibold text-[#0B0E14]">
                    {formatPkr(item.lineTotalPkr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[#E6E8EE] pt-4">
          <div className="zyvora-no-print flex flex-wrap gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#5B6472] block">Order Status</label>
              <select
                value={order.status}
                onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                className="px-3 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold cursor-pointer"
              >
                {ORDER_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#5B6472] block">Payment Status</label>
              <select
                value={order.paymentStatus}
                onChange={(e) => onUpdatePaymentStatus(order.id, e.target.value as PaymentStatus)}
                className="px-3 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold cursor-pointer"
              >
                {PAYMENT_STATUS_LIST.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-sm space-y-1 min-w-[220px]">
            <div className="flex justify-between text-[#5B6472]">
              <span>Payment Method</span>
              <span className="font-semibold text-[#0B0E14]">{order.paymentMethod} ({order.paymentStatus})</span>
            </div>
            <div className="flex justify-between text-[#5B6472]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPkr(order.subtotalPkr)}</span>
            </div>
            <div className="flex justify-between text-[#5B6472]">
              <span>Delivery Charges</span>
              <span className="tabular-nums text-[#FF7919]">
                {order.shippingPkr === 0 ? 'Free' : formatPkr(order.shippingPkr)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E6E8EE] font-display text-lg font-bold text-[#FF7919]">
              <span>Total Amount</span>
              <span className="tabular-nums">{formatPkr(order.totalPkr)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
