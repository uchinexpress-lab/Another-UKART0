import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { Image } from '@/components/ui/image';

const badgeColors = {
  'Budget Friendly': 'bg-white/90 text-blue-700 backdrop-blur-sm',
  'Time Saver': 'bg-white/90 text-amber-700 backdrop-blur-sm',
  'Best Value': 'bg-[#1B7A43] text-white'
};

export default function PackageCard({ pkg, className }) {
  const navigate = useNavigate();
    const widthClass = className || 'w-44 flex-shrink-0';
  const displayPrice = pkg.starting_price ?? pkg.total_price ?? 0;
  const oldPrice = pkg.original_total ?? 0;
  const isLivestock = pkg.group === 'livestock';

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      onClick={() => navigate(`/package/${pkg.id}`)}
      className={`${widthClass} bg-white rounded-2xl overflow-hidden shadow-[0_4px_18px_rgba(15,61,36,0.05)] cursor-pointer flex flex-col transition-shadow hover:shadow-[0_6px_22px_rgba(15,61,36,0.08)]`}
    >
      {/* Top Image Container */}
      <div className="relative h-28 bg-[#F4F7F5] flex items-center justify-center overflow-hidden">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="cover"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#1B7A43]">
            <Package className="w-7 h-7 opacity-35" />
            <span className="text-lg font-bold opacity-20 mt-0.5">
              {(pkg.name || '?').charAt(0)}
            </span>
          </div>
        )}

        {/* Top-left Promo Badge (if present) */}
        {pkg.badge && (
          <span
            className={`absolute top-2 left-2 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs ${
              badgeColors[pkg.badge] || 'bg-white/90 text-gray-800 backdrop-blur-sm'
            }`}
          >
            {pkg.badge}
          </span>
        )}

        {/* Top-right Floating Item Count Pill */}
        {!isLivestock && (
          <span className="absolute top-2 right-2 bg-[#0F3D24]/80 backdrop-blur-md text-white text-[9px] font-medium px-2 py-0.5 rounded-full">
            {pkg.item_count ?? 0} items
          </span>
        )}
      </div>

      {/* Compact Card Content */}
      <div className="p-3">
        <h3 className="font-bold text-gray-900 text-[13.5px] leading-snug line-clamp-1">
          {pkg.name}
        </h3>

        {/* Compact Status Tag */}
        <div className="mt-1 mb-2.5">
          {isLivestock ? (
            <span className="inline-block bg-amber-50 text-amber-800 text-[10px] font-medium px-2 py-0.5 rounded-md">
              Delivery: ₦{Number(pkg.delivery_fee || 0).toLocaleString()}
            </span>
          ) : (
            <span className="inline-block bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-semibold px-2 py-0.5 rounded-md">
              Pay Small-Small
            </span>
          )}
        </div>

        {/* Bottom Price & Circular Action Row */}
        <div className="flex items-center justify-between gap-1">
          <div>
            <span className="text-[9.5px] text-gray-400 block leading-none mb-0.5">
              {isLivestock ? 'Price' : 'Starting from'}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[14px] font-extrabold text-gray-900 leading-none">
                ₦{displayPrice.toLocaleString()}
              </span>
              {oldPrice > displayPrice && (
                <span className="text-[10px] text-gray-400 line-through">
                  ₦{oldPrice.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label={`View ${pkg.name}`}
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/package/${pkg.id}`);
            }}
            className="w-8 h-8 rounded-full bg-[#1B7A43] text-white flex items-center justify-center shrink-0 hover:bg-[#0F3D24] transition-colors active:scale-90 shadow-xs"
          >
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.2]" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
