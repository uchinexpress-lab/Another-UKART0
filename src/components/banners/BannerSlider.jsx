import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { BANNER_LOCATIONS } from '@/lib/bannerConfig';

function openBannerTarget(rawLink, navigate) {
  if (!rawLink) return;
  const value = String(rawLink).trim();
  if (!value) return;

  // 1. Full http/https URL (supports paid ad tracking & UTMs)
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

  // 2. Domain pasted without https:// (e.g. ukartapp.com/packages)
  if (/^(www\.)?ukartapp\.com(\/|$)/i.test(value)) {
    const cleaned = value.replace(/^(www\.)?ukartapp\.com/i, '') || '/';
    navigate(cleaned.startsWith('/') ? cleaned : `/${cleaned}`);
    return;
  }

  // 3. Relative path (e.g. /packages or packages)
  navigate(value.startsWith('/') ? value : `/${value}`);
}

function BannerOverlay({ banner, onCtaClick }) {
  const hasOverlay =
    banner.show_overlay ||
    banner.heading ||
    banner.badge_text ||
    banner.cta_text;
  if (!hasOverlay) return null;
  return (
    <>
      {banner.show_overlay && (
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background:
              'linear-gradient(135deg, rgba(27,94,32,0.55) 0%, rgba(46,125,50,0.30) 100%)',
          }}
        />
      )}
      <div className="relative p-4 h-full flex flex-col justify-center">
        {banner.badge_text && (
          <span className="inline-block bg-white/25 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-full mb-1.5 tracking-wide w-fit">
            {banner.badge_text}
          </span>
        )}
        {banner.heading && (
          <h2 className="text-xl font-bold text-white leading-tight tracking-tight drop-shadow-md">
            {banner.heading}
          </h2>
        )}
        {banner.subheading && (
          <p className="text-xs text-white/95 mt-1 mb-2.5 max-w-[210px] font-medium drop-shadow-sm">
            {banner.subheading}
          </p>
        )}
        {banner.cta_text && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCtaClick();
            }}
            className="inline-flex items-center gap-1.5 bg-white text-[#2E7D32] text-xs font-bold px-4 py-1.5 rounded-full hover:bg-gray-50 active:scale-95 transition-all w-fit shadow-md"
          >
            {banner.cta_text} <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </>
  );
}

export default function BannerSlider({
  location,
  className = '',
  rounded = 'rounded-2xl',
  aspectRatio: frameAspectRatio,
  children,
}) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();
  const touchRef = useRef({ x: 0, y: 0, swiped: false });

  useEffect(() => {
    let mounted = true;
    base44.entities.Banner.list()
      .then((all) => {
        if (!mounted) return;
        const filtered = all
          .filter((b) => b.location === location && b.active)
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        setBanners(filtered);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [location]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const first = banners[0];
    if (!first.auto_slide) return;
    const duration = (first.slide_duration || 5) * 1000;
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % banners.length);
    }, duration);
    return () => clearInterval(timer);
  }, [banners, current]);

  if (loading) return null;
  if (banners.length === 0) return children;

  const config = BANNER_LOCATIONS[location];
  // Slightly slimmer default aspect ratio
  const aspectRatio = frameAspectRatio ?? config?.aspectRatio ?? 16 / 6.2;
  const hasMultiple = banners.length > 1;

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY, swiped: false };
  };

  const handleTouchEnd = (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    touchRef.current.swiped = true;
    setCurrent((c) =>
      dx < 0
        ? (c + 1) % banners.length
        : (c - 1 + banners.length) % banners.length
    );
  };

  const handleClick = (banner, idx) => {
    if (touchRef.current.swiped) {
      touchRef.current.swiped = false;
      return;
    }
    // If user taps a peeking side banner, slide to it first
    if (hasMultiple && idx !== current) {
      setCurrent(idx);
      return;
    }
    if (banner.link) {
      openBannerTarget(banner.link, navigate);
    }
  };

  const getBgStyle = (banner) => ({
    backgroundImage: `url(${banner.image})`,
    backgroundSize:
      banner.zoom > 1
        ? `${banner.zoom * 100}%`
        : banner.fit_mode === 'contain'
        ? 'contain'
        : 'cover',
    backgroundPosition: `${banner.pos_x || 50}% ${banner.pos_y || 50}%`,
    backgroundRepeat: 'no-repeat',
  });

  // Slide width is 86% when multiple banners exist so neighbors peek on both sides
  const slideWidth = hasMultiple ? 86 : 100;
  const sideOffset = hasMultiple ? (100 - slideWidth) / 2 : 0;

  return (
    <div className={`relative ${className}`}>
      <div
        className="overflow-hidden"
        style={{ touchAction: 'pan-y' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{
            transform: `translateX(${sideOffset - current * slideWidth}%)`,
          }}
        >
          {banners.map((banner, idx) => (
            <div
              key={banner.id}
              className="flex-shrink-0 px-1"
              style={{ width: `${slideWidth}%` }}
            >
              <div
                className={`relative w-full ${rounded} overflow-hidden bg-gray-50 cursor-pointer`}
                style={{ aspectRatio }}
                onClick={() => handleClick(banner, idx)}
                role={banner.link ? 'button' : undefined}
              >
                <div className="absolute inset-0" style={getBgStyle(banner)} />
                <BannerOverlay
                  banner={banner}
                  onCtaClick={() =>
                    openBannerTarget(banner.link || '/categories', navigate)
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {hasMultiple && (
        <div className="flex justify-center gap-1.5 mt-2">
          {banners.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrent(idx);
              }}
              className={`h-1.5 rounded-full transition-all ${
                idx === current ? 'w-5 bg-[#1E7E34]' : 'w-1.5 bg-gray-300'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
