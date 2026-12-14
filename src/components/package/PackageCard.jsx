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
  const widthClass = className || 'w-56 flex-shrink-0';
  const displayPrice = pkg.starting_price ?? pkg.total_price ?? 0;
  const oldPrice = pkg.original_total ?? 0;
  const isLivestock = pkg.group === 'livestock';

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      onClick={() => navigate(`/package/${pkg.id}`)}
      className={`${widthClass} bg-card rounded-2xl border border-border overflow-hidden shadow-sm cursor-pointer flex flex-col`}
    >
      <div className="relative h-32 bg-gradient-to-br from-[#E8F5E9] to-[#F1F8F1] flex items-center justify-center overflow-hidden">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="contain"
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#2E9E44]">
            <Package className="w-8 h-8 opacity-40" />
            <span className="text-xl font-bold opacity-20 mt-0.5">
              {(pkg.name || '?').charAt(0)}
            </span>
          </div>
        )}
        {pkg.badge && (
          <span
            className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${
              badgeColors[pkg.badge] || 'bg-gray-100 text-gray-700'
            }`}
          >
            {pkg.badge}
          </span>
        )}
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-card-foreground text-sm leading-tight mb-0.5 line-clamp-1">
            {pkg.name}
          </h3>
          <p className="text-[11px] text-gray-500 mb-2 line-clamp-1">
            {pkg.description}
          </p>
          {isLivestock ? (
            <div className="flex items-center gap-1 mb-2.5 text-[11px] text-amber-700 font-medium">
              <Truck className="w-3 h-3 shrink-0" />
              <span>
                Delivery: ₦{Number(pkg.delivery_fee || 0).toLocaleString()}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 mb-2.5 text-[11px] text-gray-500">
              <Package className="w-3 h-3 shrink-0" />
              <span>{pkg.item_count ?? 0} items included</span>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-border/50 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-gray-400 block leading-none">
                {isLivestock ? 'Price' : 'Starting from'}
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-[#2E7D32]">
                  ₦{displayPrice.toLocaleString()}
                </span>
                {oldPrice > displayPrice && (
                  <span className="text-[11px] text-gray-400 line-through">
                    ₦{oldPrice.toLocaleString()}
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
              className="flex items-center gap-1 bg-[#2E7D32] text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-full hover:bg-[#1B5E20] transition-all active:scale-95"
            >
              View <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {!isLivestock && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/stock-up/new/${pkg.id}`);
              }}
              className="w-full flex items-center justify-center gap-1.5 bg-[#E8F5E9] text-[#1B5E20] border border-[#2E7D32]/25 text-[11px] font-bold py-1.5 rounded-xl hover:bg-[#C8E6C9] transition-all active:scale-95"
            >
              <PiggyBank className="w-3.5 h-3.5" />
              Pay Small-Small (Stock-Up)
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
