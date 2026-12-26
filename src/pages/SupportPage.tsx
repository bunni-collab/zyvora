import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { api } from '../lib/api';
import { buildWhatsAppUrl, formatPkr } from '../lib/format';
import type { PublicStoreConfig } from '../types';

interface SupportPageProps {
  config: PublicStoreConfig;
}

export function SupportPage({ config }: SupportPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState<number>(0);

  const faqs = [
    {
      q: 'How does Cash on Delivery (COD) work?',
      a: 'Place your order online without creating an account or entering card details. You pay the exact PKR total in cash when the courier delivers your parcel to your doorstep.',
    },
    {
      q: 'How long does delivery take across Pakistan?',
      a: `Orders to major cities (Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad) arrive within 2–3 business days. Other cities take 3–5 business days. Shipping is free above ${formatPkr(config.freeShippingThresholdPkr)}.`,
    },
    {
      q: 'How can I track my order status?',
      a: 'Immediately after placing your order you receive a unique tracking number (ZYV-YYYY-XXXXXX). Enter it with your checkout phone number on the Track Order page to see live updates from Pending to Delivered.',
    },
    {
      q: 'What is the warranty and return policy?',
      a: 'Every ZYVORA smartwatch, headphone, earbuds, and accessory includes a 12-month manufacturer warranty and a 7-day replacement window for manufacturing defects.',
    },
    {
      q: 'Can I cancel or change my color choice?',
      a: 'Message us on WhatsApp with your tracking number before your order status reaches Shipped and our team will update it right away.',
    },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.submitSupport({ name, phone, message });
      setSubmitted(true);
      setName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send support message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-14">
      <div className="border-b border-[#E6E8EE] pb-6 space-y-1">
        <p className="text-xs font-medium text-[#FF7919]">Customer Care</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B0E14]">
          How Can We Help?
        </h1>
        <p className="text-sm text-[#5B6472] max-w-xl">
          Reach the ZYVORA team directly on WhatsApp or submit a support inquiry below. Every message is logged directly into our support dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Support Form */}
        <section className="lg:col-span-7 bg-white border border-[#E6E8EE] rounded-2xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold text-[#0B0E14]">Send a Support Request</h2>

          {submitted ? (
            <div className="rounded-2xl bg-[#F5F6F8] border border-[#E6E8EE] p-8 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#FF7919] mx-auto" />
              <h3 className="font-display text-lg font-bold text-[#0B0E14]">Request Submitted</h3>
              <p className="text-sm text-[#5B6472] max-w-sm mx-auto">
                Thank you for contacting ZYVORA. A team member will reach out on your phone number shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#FF7919] text-white text-sm font-medium cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="support-name" className="text-xs font-semibold text-[#0B0E14]">
                    Your Name *
                  </label>
                  <input
                    id="support-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="support-phone" className="text-xs font-semibold text-[#0B0E14]">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    id="support-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="support-message" className="text-xs font-semibold text-[#0B0E14]">
                  Message *
                </label>
                <textarea
                  id="support-message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your tracking number or question..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919] resize-none"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Submit Message'}</span>
              </button>
            </form>
          )}
        </section>

        {/* Direct Contact Channels */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#0B0E14] text-white p-6 sm:p-7 space-y-4">
            <h2 className="font-display text-lg font-bold">Instant WhatsApp Support</h2>
            <p className="text-sm text-[#C6CDD9]">
              Chat directly with a ZYVORA specialist for order updates, product sizing, or warranty claims.
            </p>
            <a
              href={buildWhatsAppUrl(config.whatsappNumber, 'Assalam o Alaikum, I have a question about ZYVORA.')}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open WhatsApp (+{config.whatsappNumber})</span>
            </a>
          </div>

          <div className="rounded-2xl bg-[#F5F6F8] border border-[#E6E8EE] p-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B0E14]">
              <Mail className="w-4 h-4 text-[#FF7919]" />
              <span>Email Support</span>
            </div>
            <p className="text-sm text-[#5B6472]">{config.supportEmail}</p>
            <p className="text-xs text-[#7E8983]">Available Monday – Sunday, 9:00 AM to 10:00 PM PKT</p>
          </div>
        </aside>
      </div>

      {/* FAQ Accordion */}
      <section className="space-y-5 max-w-3xl">
        <h2 className="font-display text-2xl font-bold text-[#0B0E14]">Frequently Asked Questions</h2>
        <div className="divide-y divide-[#E6E8EE] border-y border-[#E6E8EE]">
          {faqs.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left font-display text-base font-semibold text-[#0B0E14] hover:text-[#FF7919] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#5B6472] shrink-0 transition-transform ${
                      open ? 'rotate-180 text-[#FF7919]' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="text-sm text-[#5B6472] leading-relaxed mt-3 pr-8">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
