import { useState } from 'react';
import { Download, Eye, MessageCircle, Search, X } from 'lucide-react';
import { api } from '../../lib/api';
import { buildWhatsAppUrl, formatDateTime, formatPkr, formatShortDate } from '../../lib/format';
import type { CustomerRecord, Order } from '../../types';

interface CustomerManagerProps {
  token: string;
  customers: CustomerRecord[];
  onOpenOrder: (order: Order) => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

export function CustomerManager({
  token,
  customers,
  onOpenOrder,
  onNotify,
}: CustomerManagerProps) {
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState<CustomerRecord | null>(null);
  const [orderHistory, setOrderHistory] = useState<Order[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.id.toLowerCase().includes(q) ||
      c.fullName.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  const handleOpenCustomer = async (customer: CustomerRecord) => {
    setActiveCustomer(customer);
    setOrderHistory([]);
    setLoadingDetail(true);
    try {
      const res = await api.adminCustomerDetail(token, customer.id);
      setActiveCustomer(res.customer);
      setOrderHistory(res.orders);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load customer history.', 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await api.adminExportCustomersCsv(token);
      onNotify('Customers CSV exported.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7E8983] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, city, or Customer ID..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20"
          />
        </div>
        <button
          type="button"
          disabled={exporting || customers.length === 0}
          onClick={handleExport}
          className="px-4 py-2.5 rounded-xl border border-[#E6E8EE] bg-white hover:bg-[#F5F6F8] disabled:opacity-50 text-sm font-semibold text-[#0B0E14] inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4 text-[#FF7919]" />
          <span>{exporting ? 'Exporting...' : 'Export Customers CSV'}</span>
        </button>
      </div>

      <div className="bg-white border border-[#E6E8EE] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#5B6472]">
            No customer records yet. Every checkout automatically builds a persistent customer profile.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F5F6F8] text-left text-xs text-[#5B6472]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Customer</th>
                  <th className="px-5 py-3.5 font-medium">Contact</th>
                  <th className="px-5 py-3.5 font-medium">City</th>
                  <th className="px-5 py-3.5 font-medium">Orders</th>
                  <th className="px-5 py-3.5 font-medium">Total Spent</th>
                  <th className="px-5 py-3.5 font-medium">Last Order</th>
                  <th className="px-5 py-3.5 font-medium text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8EE]">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-[#FAFBFA]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0B0E14]">{customer.fullName}</p>
                      <p className="font-mono text-[11px] text-[#7E8983] tabular-nums">{customer.id}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-[#0B0E14] tabular-nums">{customer.phone}</p>
                      {customer.email && (
                        <p className="text-xs text-[#5B6472] truncate max-w-[180px]">{customer.email}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#5B6472]">{customer.city}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#0B0E14] tabular-nums">
                      {customer.totalOrders}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#FF7919] tabular-nums">
                      {formatPkr(customer.totalSpentPkr)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#5B6472] whitespace-nowrap">
                      {formatShortDate(customer.lastOrderAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenCustomer(customer)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7919] hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View History</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Full Details & Order History Modal */}
      {activeCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-2xl border border-[#E6E8EE] w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E6E8EE] pb-4">
              <div>
                <p className="font-mono text-xs text-[#FF7919] font-semibold">{activeCustomer.id}</p>
                <h2 className="font-display text-xl font-bold text-[#0B0E14]">
                  {activeCustomer.fullName}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={buildWhatsAppUrl(
                    activeCustomer.phone,
                    `Assalam o Alaikum ${activeCustomer.fullName}, reaching out from ZYVORA.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveCustomer(null)}
                  className="p-1.5 rounded-full hover:bg-[#F5F6F8] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#F5F6F8] rounded-xl p-4 text-sm">
              <div>
                <p className="text-xs text-[#5B6472]">Phone</p>
                <p className="font-semibold text-[#0B0E14] tabular-nums">{activeCustomer.phone}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6472]">Email</p>
                <p className="font-medium text-[#0B0E14] truncate">{activeCustomer.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6472]">Total Orders</p>
                <p className="font-bold text-[#0B0E14] tabular-nums">{activeCustomer.totalOrders}</p>
              </div>
              <div>
                <p className="text-xs text-[#5B6472]">Total Spent</p>
                <p className="font-bold text-[#FF7919] tabular-nums">
                  {formatPkr(activeCustomer.totalSpentPkr)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-4 pt-2 border-t border-[#E6E8EE]">
                <p className="text-xs text-[#5B6472]">Latest Delivery Address ({activeCustomer.city})</p>
                <p className="font-medium text-[#0B0E14] mt-0.5">{activeCustomer.address}</p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0B0E14]">Previous Order History</h3>
              {loadingDetail ? (
                <p className="text-sm text-[#5B6472] py-6 text-center">Loading order history...</p>
              ) : orderHistory.length === 0 ? (
                <p className="text-sm text-[#5B6472] py-4">No orders recorded.</p>
              ) : (
                <div className="space-y-3">
                  {orderHistory.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-[#E6E8EE] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#0B0E14]">{order.trackingNumber}</span>
                          <span className="text-[#7E8983]">· {order.id}</span>
                          <span className="text-[#5B6472]">· {formatDateTime(order.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-[#FF7919]">{order.status}</span>
                          <span className="text-[#5B6472]">Payment: {order.paymentStatus}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveCustomer(null);
                              onOpenOrder(order);
                            }}
                            className="font-semibold text-[#0B0E14] hover:text-[#FF7919] underline cursor-pointer"
                          >
                            Invoice / Details
                          </button>
                        </div>
                      </div>
                      <ul className="divide-y divide-[#F0F2F0]">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="py-2 flex items-center gap-3 text-xs">
                            <img
                              src={item.image}
                              alt={item.productName}
                              className="w-10 h-10 rounded-lg bg-[#F5F6F8] object-cover border border-[#E6E8EE]"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-[#0B0E14] truncate">{item.productName}</p>
                              <p className="text-[#5B6472]">
                                {item.selectedColor} · Qty {item.quantity} × {formatPkr(item.unitPricePkr)}
                              </p>
                            </div>
                            <span className="font-semibold tabular-nums">{formatPkr(item.lineTotalPkr)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex justify-between text-xs pt-2 border-t border-[#F0F2F0] text-[#5B6472]">
                        <span>
                          Delivery: {order.shippingPkr === 0 ? 'Free' : formatPkr(order.shippingPkr)}
                          {order.notes ? ` · Note: ${order.notes}` : ''}
                        </span>
                        <span className="font-bold text-[#0B0E14] tabular-nums">
                          Total: {formatPkr(order.totalPkr)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
