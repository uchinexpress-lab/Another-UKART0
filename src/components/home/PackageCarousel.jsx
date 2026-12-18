import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import PackageCard from '@/components/package/PackageCard';

export default function PackageCarousel({ packages }) {
  const navigate = useNavigate();
  const essentials = (packages || []).filter(
    (p) => p.group !== 'meal_kits' && p.group !== 'livestock' && p.active !== false
  );
  if (!essentials.length) return null;

  return (
    <section>
      <div className="flex items-center justify-between px-4 mb-2">
        <div>
          <h2 className="text-base font-extrabold text-gray-900 tracking-tight">
            Foodstuff Packages
          </h2>
          <p className="text-[11px] text-gray-500">
            Curated bundles, ready in minutes
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/packages')}
          className="text-xs font-bold text-[#1E7E34] flex items-center gap-0.5 active:scale-95 transition-transform"
        >
          See All <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-1.5 px-4 scrollbar-hide snap-x">
        {essentials.map((pkg) => (
          <div key={pkg.id} className="snap-start">
            <PackageCard pkg={pkg} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function LivestockCarousel({ packages }) {
  const navigate = useNavigate();
  const livestock = (packages || []).filter(
    (p) => p.group === 'livestock' && p.active !== false
  );
  if (!livestock.length) return null;

  return (
    <section>
      <div className="flex items-center justify-between px-4 mb-2">
        <div>
          <h2 className="text-base font-extrabold text-gray-900 tracking-tight">
            Live Animals
          </h2>
          <p className="text-[11px] text-gray-500">
            Fresh live chickens, goats &amp; cows
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/packages#livestock')}
          className="text-xs font-bold text-[#1E7E34] flex items-center gap-0.5 active:scale-95 transition-transform"
        >
          See All <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-1.5 px-4 scrollbar-hide snap-x">
        {livestock.map((pkg) => {
          const price = pkg.starting_price ?? pkg.total_price ?? 0;
          const oldPrice = pkg.original_total ?? 0;
          return (
            <div
              key={pkg.id}
              onClick={() => navigate(`/package/${pkg.id}`)}
              className="snap-start w-32 flex-shrink-0 bg-white rounded-2xl overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.04)] hover:shadow-[0_6px_18px_rgba(15,61,36,0.07)] cursor-pointer flex flex-col active:scale-[0.98] transition-all"
            >
              <div className="relative w-full aspect-square bg-white flex items-center justify-center overflow-hidden">
                {pkg.image ? (
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-base font-bold text-[#1E7E34]/30">
                    {(pkg.name || '?').charAt(0)}
                  </span>
                )}
                {pkg.badge && (
                  <span className="absolute top-1.5 left-1.5 text-[8px] font-bold px-2 py-0.5 rounded-full bg-[#1E7E34] text-white leading-none shadow-2xs">
                    {pkg.badge}
                  </span>
                )}
              </div>
              <div className="p-2 flex-1 flex flex-col justify-between">
                <h3 className="font-bold text-[11px] text-gray-900 leading-tight line-clamp-2">
                  {pkg.name}
                </h3>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-[11px] font-extrabold text-[#1E7E34]">
                    ₦{price.toLocaleString()}
                  </span>
                  {oldPrice > price && (
                    <span className="text-[8.5px] text-gray-400 line-through">
                      ₦{oldPrice.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
