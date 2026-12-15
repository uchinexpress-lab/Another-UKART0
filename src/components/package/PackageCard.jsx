
import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Package, Truck, PiggyBank } from 'lucide-react';
import { Image } from '@/components/ui/image';

const badgeColors = {
  'Budget Friendly': 'bg-blue-100 text-blue-700',
  'Time Saver': 'bg-amber-100 text-amber-700',
  'Best Value': 'bg-[#2E7D32] text-white'
};

export default function PackageCard({ pkg, className }) {
  const navigate = useNavigate();
  const widthClass = className || 'w-52 flex-shrink-0';
  const displayPrice = pkg.starting_price ?? pkg.total_price ?? 0;
  const oldPrice = pkg.original_total ?? 0;
  const isLivestock = pkg.group === 'livestock';

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      onClick={() => navigate(`/package/${pkg.id}`)}
      className={`${widthClass} bg-card rounded-xl border border-border overflow-hidden shadow-sm cursor-pointer flex flex-col`}
    >
      {/* Compact image */}
      <div className="relative h-[76px] bg-gradient-to-br from-[#E8F5E9] to-[#F1F8F1] flex items-center justify-center overflow-hidden">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="contain"
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#2E9E44]">
            <Package className="w-6 h-6 opacity-40" />
          </div>
        )}

        {pkg.badge && (
          <span className={`absolute top-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded-full ${
            badgeColors[pkg.badge] || 'bg-gray-100 text-gray-700'
          }`}>
            {pkg.badge}
          </span>
        )}
      </div>

      {/* Compact card information */}
      <div className="p-2 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-card-foreground text-[12px] leading-tight mb-0.5 line-clamp-1">
            {pkg.name}
          </h3>

          <p className="text-[10px] text-gray-500 mb-1 line-clamp-1">
            {pkg.description}
          </p>

          {isLivestock ? (
            <div className="flex items-center gap-1 mb-1.5 text-[9px] text-amber-700 font-medium">
              <Truck className="w-3 h-3 shrink-0" />
              <span>Delivery: ₦{Number(pkg.delivery_fee || 0).toLocaleString()}</span>
            </div>
          ) : (
            <div className="space-y-1 mb-1.5">
              <div className="flex items-center gap-1 text-[9px] text-gray-500">
                <Package className="w-3 h-3 shrink-0" />
                <span>{pkg.item_count ?? 0} items included</span>
              </div>

              <div className="flex items-center gap-1 text-[9px] font-semibold text-[#2E7D32]">
                <PiggyBank className="w-3 h-3 shrink-0" />
                <span>Pay Small-Small available</span>
              </div>
            </div>
          )}
        </div>

        {/* Compact pricing and action */}
        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-border/50">
          <div className="min-w-0">
            <span className="text-[8px] text-gray-400 block leading-none">
              {isLivestock ? 'Price' : 'Starting from'}
            </span>

            <div className="flex flex-wrap items-baseline gap-1 mt-0.5">
              <span className="text-[12px] font-bold text-[#2E7D32]">
                ₦{Number(displayPrice).toLocaleString()}
              </span>

              {oldPrice > displayPrice && (
                <span className="text-[9px] text-gray-400 line-through">
                  ₦{Number(oldPrice).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/package/${pkg.id}`);
            }}
            className="flex items-center gap-1 shrink-0 bg-[#2E7D32] text-white text-[9px] font-semibold px-2 py-1.5 rounded-full hover:bg-[#1B5E20] transition-all active:scale-95"
          >
            View <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
