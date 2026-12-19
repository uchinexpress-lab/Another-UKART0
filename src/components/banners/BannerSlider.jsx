import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { BANNER_LOCATIONS } from '@/lib/bannerConfig';

const WHATSAPP_NUMBER = '234906738517'; // Replace with your Ukart WhatsApp number (no + or spaces)
const WHATSAPP_DISPLAY = '+234 906 738 4517'; // Replace with how you want it shown
const WHATSAPP_TEXT = encodeURIComponent(
  'Hi Ukart! I would like to place an order or make an inquiry.'
);
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_TEXT}`;

function openBannerTarget(rawLink, navigate) {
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

function WhatsAppMarquee() {
  const message = `Prefer to order or make inquiries on WhatsApp? Tap here to chat with Ukart: ${WHATSAPP_DISPLAY}`;

  return (
    <>
      <style>{`
        @keyframes ukart-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .ukart-marquee-track {
          display: flex;
          width: max-content;
          animation: ukart-marquee 20s linear infinite;
        }
        .ukart-marquee-track:hover {
          animation-play-state: paused;
        }
      `}</style>
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 flex items-center gap-2 bg-[#E8F5E9] border border-[#2E7D32]/20 text-[#1B5E20] rounded-full px-3 py-1.5 overflow-hidden"
      >
        <MessageCircle className="w-3.5 h-3.5 flex-shrink-0 text-[#2E7D32]" />
        <div className="overflow-hidden flex-1">
          <div className="ukart-marquee-track text-[11px] font-semibold whitespace-nowrap">
            <span className="pr-10">{message}</span>
            <span className="pr-10" aria-hidden="true">
              {message}
            </span>
          </div>
        </div>
      </a>
    </>
  );
}

export default function BannerSlider({
  location,
  className = '',
  rounded = 'rounded-2xl',
  aspectRatio: frameAspectRatio,
  showWhatsappMarquee = true,
  children,
}) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  // Start at index 1 because index 0 is the cloned last banner
  const [trackIndex, setTrackIndex] = useState(1);
  const [animate, setAnimate] = useState(true);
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
        setTrackIndex(filtered.length > 1 ? 1 : 0);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [location]);

  const hasMultiple = banners.length > 1;
  const extendedBanners = hasMultiple
    ? [banners[banners.length - 1], ...banners, banners[0]]
    : banners;

  // Real active dot index (0 .. banners.length - 1)
  const activeDot = hasMultiple
    ? (trackIndex - 1 + banners.length) % banners.length
    : 0;

  // Auto-slide
  useEffect(() => {
    if (!hasMultiple) return;
    const first = banners[0];
    if (!first.auto_slide) return;
    const duration = (first.slide_duration || 5) * 1000;
    const timer = setInterval(() => {
      setAnimate(true);
      setTrackIndex((i) => i + 1);
    }, duration);
    return () => clearInterval(timer);
  }, [banners, hasMultiple, trackIndex]);

  // Snap invisibly when reaching cloned edge slides
  const handleTransitionEnd = () => {
    if (!hasMultiple) return;
    if (trackIndex === 0) {
      setAnimate(false);
      setTrackIndex(banners.length);
    } else if (trackIndex === banners.length + 1) {
      setAnimate(false);
      setTrackIndex(1);
    }
  };

  // Re-enable animation on the next frame after an invisible snap
  useEffect(() => {
    if (!animate) {
      const id = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(id);
    }
  }, [animate]);

  if (loading) return null;
  if (banners.length === 0) {
    return (
      <>
        {children}
        {showWhatsappMarquee && location === 'home' && <WhatsAppMarquee />}
      </>
    );
  }

  const config = BANNER_LOCATIONS[location];
  const aspectRatio = frameAspectRatio ?? config?.aspectRatio ?? 16 / 6.2;

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY, swiped: false };
  };

  const handleTouchEnd = (e) => {
    if (!hasMultiple) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    touchRef.current.swiped = true;
    setAnimate(true);
    setTrackIndex((i) => (dx < 0 ? i + 1 : i - 1));
  };

  const handleClick = (banner, idx) => {
    if (touchRef.current.swiped) {
      touchRef.current.swiped = false;
      return;
    }
    if (hasMultiple && idx !== trackIndex) {
      setAnimate(true);
      setTrackIndex(idx);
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
          onTransitionEnd={handleTransitionEnd}
          className={`flex ${
            animate ? 'transition-transform duration-500 ease-out' : ''
          }`}
          style={{
            transform: `translateX(${sideOffset - trackIndex * slideWidth}%)`,
          }}
        >
          {extendedBanners.map((banner, idx) => (
            <div
              key={`${banner.id}-${idx}`}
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
                setAnimate(true);
                setTrackIndex(idx + 1);
              }}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeDot ? 'w-5 bg-[#1E7E34]' : 'w-1.5 bg-gray-300'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}

      {showWhatsappMarquee && location === 'home' && <WhatsAppMarquee />}
    </div>
  );
}
