import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Truck, Shield, ChevronRight, FileText } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { usePageContent } from '@/lib/usePageContent';

const APP_VERSION = '1.0.0';
const LOGO_URL = '/ukart-logo.webp';

export default function About() {
  const { getField, isSectionVisible } = usePageContent('about');
  const title = getField('title', 'UKART');
  const subtitle = getField('subtitle', 'No Market Wahala');
  const description = getField(
    'description',
    'UKART is a household shopping platform making it easier for Nigerian households to access groceries and everyday essentials without the market wahala. We help customers access fresh groceries, food essentials and thoughtfully curated meal kits without the stress of visiting multiple markets or spending hours sourcing ingredients. From individual grocery purchases to ready-made grocery packages for students, busy professionals and families, Ukart makes it easier to shop according to your needs and budget. Ukart currently serves customers across selected locations in Lagos, Nigeria. Through our market-sourcing network, we work with vendors and local suppliers to source fresh produce, proteins, grains, tubers and other household food essentials. Our meal kits and grocery packages bring selected ingredients together, helping customers save time and simplify meal preparation. With convenient ordering and coordinated delivery, Ukart brings the market closer to your doorstep.'
  );
  const contactEmail = getField('contact_email', 'support@ukartapp.com');
  const contactAddress = getField('contact_address', 'Lagos, Nigeria');

  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-4 pb-24 space-y-3.5 max-w-md mx-auto">
      {isSectionVisible('hero', true) && (
        <div className="flex flex-col items-center text-center pt-1 pb-1">
          <div className="w-20 h-20 rounded-2xl bg-white shadow-[0_4px_18px_rgba(15,61,36,0.05)] p-2 flex items-center justify-center">
            <Image
              src={LOGO_URL}
              alt={title}
              fittingType="fit"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-lg font-extrabold text-gray-900 tracking-tight mt-2.5">
            {title}
          </h1>
          <p className="text-xs text-gray-500">{subtitle}</p>
          <span className="mt-2 text-[10.5px] font-bold text-[#1E7E34] bg-[#EBF6EF] px-2.5 py-0.5 rounded-full">
            Version {APP_VERSION}
          </span>
        </div>
      )}

      {/* About Story Card */}
      <div className="bg-white rounded-2xl p-4 shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
        <h2 className="text-xs font-extrabold text-gray-900 mb-1.5">
          About {title}
        </h2>
        <p className="text-xs text-gray-600 leading-relaxed">{description}</p>
      </div>

      {/* Company Information Card */}
      {isSectionVisible('contact', true) && (
        <div className="bg-white rounded-2xl p-4 shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
          <h2 className="text-xs font-extrabold text-gray-900 mb-2.5">
            Company Information
          </h2>
          <div className="divide-y divide-gray-100 text-xs">
            <div className="flex justify-between py-2 first:pt-0 last:pb-0">
              <span className="text-gray-400">Company</span>
              <span className="font-semibold text-gray-900">
                UKART Fresh Ventures
              </span>
            </div>
            <div className="flex justify-between py-2 first:pt-0 last:pb-0">
              <span className="text-gray-400">Location</span>
              <span className="font-semibold text-gray-900">
                {contactAddress}
              </span>
            </div>
            <div className="flex justify-between py-2 first:pt-0 last:pb-0">
              <span className="text-gray-400">Email</span>
              <span className="font-semibold text-gray-900">
                {contactEmail}
              </span>
            </div>
            <div className="flex justify-between py-2 first:pt-0 last:pb-0">
              <span className="text-gray-400">Version</span>
              <span className="font-semibold text-gray-900">
                {APP_VERSION}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3 Value Pillars */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { icon: Truck, label: 'Fast Delivery' },
          { icon: Shield, label: 'Quality Assured' },
          { icon: Leaf, label: 'Always Fresh' },
        ].map((f, i) => {
          const Icon = f.icon;
          return (
            <div
              key={i}
              className="bg-white rounded-2xl p-3 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex flex-col items-center text-center"
            >
              <span className="w-8 h-8 rounded-full bg-[#EBF6EF] text-[#1E7E34] flex items-center justify-center mb-1.5">
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-[10.5px] font-bold text-gray-700 leading-tight">
                {f.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legal Links Card (Replaces Redundant Accordions) */}
      <div>
        <h2 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 px-1">
          Legal
        </h2>
        <div className="bg-white rounded-2xl overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.03)] divide-y divide-gray-100">
          <Link
            to="/terms"
            className="px-3.5 py-3 flex items-center justify-between text-xs font-semibold text-gray-800 hover:bg-gray-50/70 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#EBF6EF] text-[#1E7E34] flex items-center justify-center shrink-0">
                <FileText className="w-3.5 h-3.5" />
              </span>
              Terms &amp; Conditions
            </span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </Link>

          <Link
            to="/privacy"
            className="px-3.5 py-3 flex items-center justify-between text-xs font-semibold text-gray-800 hover:bg-gray-50/70 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#EBF6EF] text-[#1E7E34] flex items-center justify-center shrink-0">
                <Shield className="w-3.5 h-3.5" />
              </span>
              Privacy Policy
            </span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </Link>
        </div>
      </div>

      <p className="text-center text-[11px] text-gray-400 pt-1">
        © 2026 UKART Fresh Ventures. All rights reserved.
      </p>
    </div>
  );
}
