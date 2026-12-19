import React, { useRef, useState } from 'react';

export function navigateToBannerLink(rawLink, navigate) {
  if (!rawLink) return;
  const value = String(rawLink).trim();
  if (!value) return;

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      const currentOrigin = window.location.origin.toLowerCase();
      const isSameSite =
        parsed.origin.toLowerCase() === currentOrigin ||
        parsed.hostname.toLowerCase() === 'ukartapp.com' ||
        parsed.hostname.toLowerCase() === 'www.ukartapp.com';

      if (isSameSite) {
        navigate(`${parsed.pathname}${parsed.search}${parsed.hash}`);
        return;
      }
    } catch {}

    window.location.assign(value);
    return;
  }

  if (/^(www\.)?ukartapp\.com(\/|$)/i.test(value)) {
    const cleaned = value.replace(/^(www\.)?ukartapp\.com/i, '') || '/';
    navigate(cleaned.startsWith('/') ? cleaned : `/${cleaned}`);
    return;
  }

  navigate(value.startsWith('/') ? value : `/${value}`);
}

export function PeekBannerCarousel({ banners = [], navigate }) {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeBanners = banners.filter((b) => b && b.active !== false);

  if (!activeBanners.length) return null;

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const slideWidth = el.clientWidth * 0.88;
    if (slideWidth > 0) {
      const idx = Math.round(el.scrollLeft / slideWidth);
      setActiveIndex(Math.max(0, Math.min(activeBanners.length - 1, idx)));
    }
  };

  return (
    <div className="w-full">
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scrollbar-hide px-4"
      >
        {activeBanners.map((banner, idx) => (
          <button
            key={banner.id || idx}
            type="button"
            onClick={() => navigateToBannerLink(banner.link, navigate)}
            className="snap-center shrink-0 w-[88%] h-32 sm:h-36 rounded-2xl overflow-hidden bg-[#F4F7F5] relative text-left active:scale-[0.99] transition-transform"
          >
            <img
              src={banner.image}
              alt={banner.name || 'Ukart promo banner'}
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>

      {activeBanners.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          {activeBanners.map((b, idx) => (
            <span
              key={b.id || idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIndex ? 'w-4 bg-[#1E7E34]' : 'w-1.5 bg-gray-300'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
