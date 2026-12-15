import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Users, ShoppingBag, ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';

const STOCK_CFG = {
  in_stock: {
    label: 'In Stock',
    dot: 'bg-[#1B7A43]',
    text: 'text-[#1B7A43]',
  },
  low_stock: {
    label: 'Low Stock',
    dot: 'bg-amber-500',
    text: 'text-amber-700',
  },
  out_of_stock: {
    label: 'Out of Stock',
    dot: 'bg-red-500',
    text: 'text-red-600',
  },
};

export default function MealKitCard({ pkg, className }) {
  const navigate = useNavigate();
  const stock = STOCK_CFG[pkg.stock_status] || STOCK_CFG.in_stock;
  const displayPrice = pkg.total_price ?? pkg.starting_price ?? 0;

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      onClick={() => navigate(`/package/${pkg.id}`)}
      className={`${
        className || 'w-full'
      } bg-white rounded-3xl overflow-hidden shadow-[0_6px_24px_rgba(15,61,36,0.05)] cursor-pointer flex flex-col justify-between h-full transition-shadow hover:shadow-[0_8px_28px_rgba(15,61,36,0.08)]`}
    >
      {/* Top Crisp Image Container */}
      <div className="relative h-28 bg-[#F4F7F5] overflow-hidden">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="cover"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#EBF6EF]">
            <ShoppingBag className="w-7 h-7 text-[#1B7A43]/40" />
          </div>
        )}

        {/* Top-left Category Pill */}
        <span className="absolute top-2 left-2 bg-[#0F3D24]/85 backdrop-blur-md text-white text-[9px] font-semibold px-2 py-0.5 rounded-full">
          Meal Kit
        </span>

        {/* Top-right Stock Status Pill */}
        <span className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded-full shadow-xs">
          <span className={`w-1.5 h-1.5 rounded-full ${stock.dot}`} />
          <span className={`text-[9px] font-bold ${stock.text}`}>
            {stock.label}
          </span>
        </span>
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-[14px] leading-snug line-clamp-1">
            {pkg.name}
          </h3>

          {/* Clean Serving Size Tag */}
          <div className="mt-1.5 mb-3">
            <span className="inline-flex items-center gap-1 bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-semibold px-2 py-0.5 rounded-md">
              <Users className="w-3 h-3 shrink-0" />
              <span>{pkg.serves || 'Serves 4–6'}</span>
            </span>
          </div>
        </div>

        {/* Bottom Price & Circular Action Row */}
        <div className="flex items-end justify-between gap-1">
          <div>
            <span className="text-[10px] text-gray-400 block leading-none mb-1">
              Kit price
            </span>
            <span className="text-[15px] font-extrabold text-gray-900 leading-none block">
              ₦{displayPrice.toLocaleString()}
            </span>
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
            <ArrowRight className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
