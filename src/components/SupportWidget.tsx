import { FormEvent, useState } from 'react';
import { CheckCircle2, Headphones, MessageCircle, Send, X } from 'lucide-react';
import { api } from '../lib/api';
import { buildWhatsAppUrl } from '../lib/format';
import type { PublicStoreConfig } from '../types';

interface SupportWidgetProps {
  config: PublicStoreConfig;
  onNavigate: (path: string) => void;
}

export function SupportWidget({ config, onNavigate }: SupportWidgetProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.submitSupport({
        name: name.trim(),
        phone: phone.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Customer support"
          className="w-[calc(100vw-2.5rem)] sm:w-[360px] bg-white border border-[#E6E8EE] rounded-2xl shadow-2xl overflow-hidden animate-fade-up"
        >
          <div className="bg-[#0B0E14] text-white px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#FF7919] flex items-center justify-center">
                <Headphones className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold leading-tight">ZYVORA Support</h3>
                <p className="text-[11px] text-[#9AA4B2]">Typically responds quickly</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setSent(false);
              }}
              aria-label="Close support panel"
              className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-[#C6CDD9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <a
              href={buildWhatsAppUrl(
                config.whatsappNumber,
                'Hello ZYVORA Support, I have a question about my order or a product.',
              )}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-[#0B0E14] hover:bg-[#FF7919] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#FF7919] group-hover:text-white" />
              <span>Chat on WhatsApp</span>
            </a>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-[#E6E8EE]" />
              <span className="shrink mx-3 text-[11px] text-[#8E98A8]">or leave a message</span>
              <div className="flex-grow border-t border-[#E6E8EE]" />
            </div>

            {sent ? (
              <div className="py-5 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#FF7919] mx-auto" />
                <p className="font-display text-sm font-bold text-[#0B0E14]">Message received</p>
                <p className="text-xs text-[#5B6472]">Our team will reach out shortly.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-2 text-xs font-semibold text-[#FF7919] hover:underline cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E6E8EE] text-sm focus:outline-none focus:border-[#FF7919] focus:bg-white"
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone Number (e.g. 0300 1234567)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E6E8EE] text-sm focus:outline-none focus:border-[#FF7919] focus:bg-white"
                />
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E6E8EE] text-sm focus:outline-none focus:border-[#FF7919] focus:bg-white resize-none"
                />
                {error && <p className="text-xs text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('/support');
              }}
              className="w-full text-center text-xs font-medium text-[#5B6472] hover:text-[#FF7919] cursor-pointer"
            >
              View FAQs &amp; Track Order
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open customer support"
        className="h-12 px-4 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white shadow-xl flex items-center gap-2 text-sm font-semibold transition-all zyvora-cta-glow cursor-pointer"
      >
        {open ? <X className="w-5 h-5" /> : <Headphones className="w-5 h-5" />}
        <span className="hidden sm:inline">{open ? 'Close' : 'Support'}</span>
      </button>
    </div>
  );
}
