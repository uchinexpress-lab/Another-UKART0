import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { useSmartBack } from '@/lib/navigation';

const UKART_LOGO_URL = '/ukart-logo.webp';

export default function AuthShell({
  showBack = false,
  icon: Icon,
  title,
  subtitle,
  children,
  footer,
}) {
  const goBack = useSmartBack('/');

  return (
    <div className="min-h-screen bg-white flex flex-col justify-center max-w-md mx-auto px-6 py-10 relative">
      {/* Optional Back Button */}
      {showBack && (
        <button
          type="button"
          onClick={goBack}
          aria-label="Back"
          style={{ top: 'calc(env(safe-area-inset-top) + 16px)' }}
          className="absolute left-5 w-10 h-10 rounded-full bg-[#F4F7F5] hover:bg-gray-200/70 flex items-center justify-center text-gray-800 active:scale-90 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      )}

      {/* Centered Minimal Brand Emblem + Heading */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white shadow-[0_6px_22px_rgba(15,61,36,0.09)] border border-gray-100 mb-5 flex items-center justify-center">
          {Icon ? (
            <Icon className="w-6 h-6 text-[#1B7A43]" strokeWidth={2.2} />
          ) : (
            <Image
              src={UKART_LOGO_URL}
              alt="Ukart"
              fittingType="contain"
              className="w-full h-full object-contain"
            />
          )}
        </div>

        {title && (
          <h1 className="text-[24px] font-extrabold text-gray-900 tracking-tight leading-tight">
            {title}
          </h1>
        )}
        {subtitle && (
          <p className="text-[13px] text-gray-500 mt-1.5 max-w-[270px] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* Form Area */}
      <div className="w-full">
        {children}
        {footer && <div className="mt-6">{footer}</div>}
      </div>
    </div>
  );
}
