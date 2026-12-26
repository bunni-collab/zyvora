import { useState } from 'react';

interface BrandMarkProps {
  light?: boolean;
  logoUrl?: string;
}

export function BrandMark({ light = true, logoUrl }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (logoUrl && !imgFailed) {
    return (
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
        <img
          src={logoUrl}
          alt="ZYVORA"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-9 w-auto max-w-[160px] object-contain"
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="9"
          fill={light ? '#0B0E14' : '#0B0E14'}
          stroke="#FF7919"
          strokeWidth="2.2"
        />
        <path
          d="M10.5 11.5H25.5L13.5 24.5H25.5"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="11.5" r="2.2" fill="#FF7919" />
      </svg>
      <span
        className={`font-display text-[20px] font-extrabold tracking-[0.06em] leading-none ${
          light ? 'text-white' : 'text-[#0B0E14]'
        }`}
      >
        ZYV<span className="text-[#FF7919]">ORA</span>
      </span>
    </span>
  );
}
