import { ArrowRight, RotateCcw, ShieldCheck, Truck, Wallet } from 'lucide-react';
import type { PublicStoreConfig } from '../types';

interface AboutPageProps {
  config: PublicStoreConfig;
  onNavigate: (path: string) => void;
}

export function AboutPage({ config, onNavigate }: AboutPageProps) {
  return (
    <main>
      <section className="relative overflow-hidden zyvora-hero-bg text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-[15%] w-[500px] h-[2px] zyvora-beam rotate-[-32deg] opacity-70"
        />
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FF7919]">
              About ZYVORA
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight">
              {config.aboutHeadline || 'Elevated essentials crafted for modern living.'}
            </h1>
            <p className="text-sm sm:text-base text-[#C6CDD9] leading-relaxed max-w-2xl">
              {config.aboutDescription ||
                'ZYVORA curates dependable, design-forward products across custom categories — delivered to your doorstep with Cash on Delivery and responsive support.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/shop')}
                className="px-7 py-3 rounded-full bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center gap-2 zyvora-cta-glow cursor-pointer transition-all"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/support')}
                className="px-6 py-3 rounded-full border border-white/25 hover:border-[#FF7919] text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                Contact Our Team
              </button>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden ring-1 ring-white/15 shadow-2xl">
              <img
                src="/src/assets/images/regenerated_image_1798260189494.png"
                alt="ZYVORA signature collection"
                referrerPolicy="no-referrer"
                className="w-full h-72 sm:h-80 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Curated Standards',
              desc: 'Every product listed on ZYVORA is inspected for finish, durability, and real everyday utility.',
            },
            {
              icon: Truck,
              title: 'Nationwide Delivery',
              desc: `Fast, tracked courier dispatch covering ${config.cityLabel}.`,
            },
            {
              icon: Wallet,
              title: 'Cash on Delivery',
              desc: 'Order directly as a guest with zero upfront card requirement.',
            },
            {
              icon: RotateCcw,
              title: 'Clear Support',
              desc: 'Reach our team anytime by WhatsApp or the in-store support form for exchanges and tracking.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#F5F6F8] border border-[#E6E8EE] rounded-2xl p-6 space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[#0B0E14] text-[#FF7919] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display text-base font-bold text-[#0B0E14]">{item.title}</h2>
                <p className="text-sm text-[#5B6472] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
