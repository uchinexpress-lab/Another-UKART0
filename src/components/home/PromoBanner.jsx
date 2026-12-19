import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePageContent } from '@/lib/usePageContent';
import BannerSlider from '@/components/banners/BannerSlider';

const DEFAULT_IMAGE =
  'https://images.pexels.com/photos/33624058/pexels-photo-33624058.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

export function openBannerTarget(rawLink, navigate) {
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

export default function PromoBanner() {
  const navigate = useNavigate();
  const { getField } = usePageContent('home');

  const image = getField('promo_banner_image', DEFAULT_IMAGE);
  const badge = getField('promo_banner_badge', 'Delivering Across Lagos');
  const title = getField('promo_banner_title', 'NO MARKET WAHALA.');
  const subtitle = getField(
    'promo_banner_subtitle',
    'Fresh groceries delivered across Lagos with fast, reliable delivery.'
  );
  const cta = getField('promo_banner_cta', 'Shop Now');
  const ctaLink = getField('promo_banner_cta_link', '/categories');

  return (
    <BannerSlider location="home" rounded="rounded-3xl">
      <div className="relative rounded-3xl overflow-hidden h-40">
        <img
          src={image}
          alt="Fresh grocery shelf"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div
          className="absolute inset-0 opacity-40"
          style={{
            background:
              'linear-gradient(135deg, rgba(27,94,32,0.55) 0%, rgba(46,125,50,0.30) 100%)',
          }}
        />

        <div className="relative p-4 h-full flex flex-col justify-center opacity-100">
          <span className="inline-block bg-white/25 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-full mb-1.5 tracking-wide w-fit">
            {badge}
          </span>
          <h2 className="text-xl font-bold text-white leading-tight tracking-tight drop-shadow-md">
            {title}
          </h2>
          <p className="text-xs text-white/95 mt-1 mb-2.5 max-w-[210px] font-medium drop-shadow-sm">
            {subtitle}
          </p>
          <button
            type="button"
            onClick={() => openBannerTarget(ctaLink, navigate)}
            className="inline-flex items-center gap-1.5 bg-white text-[#2E7D32] text-xs font-bold px-4 py-1.5 rounded-full hover:bg-gray-50 active:scale-95 transition-all w-fit shadow-md"
          >
            {cta} <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </BannerSlider>
  );
}
