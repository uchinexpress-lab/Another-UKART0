import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Users, ShoppingBag, ChevronRight } from 'lucide-react';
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
      } bg-white rounded-2xl overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.05)] cursor-pointer flex flex-col`}
    >
      {/* Fixed 115px Image Container so the full meal kit photo shows clearly */}
      <div className="relative h-[115px] w-full bg-[#F4F7F5] overflow-hidden shrink-0">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="cover"
            className="w-full h-full object-cover object-center"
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
        <span className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 backdrop-blur-md px-2 py-0.5 rounded-full shadow-2xs">
          <span className={`w-1.5 h-1.5 rounded-full ${stock.dot}`} />
          <span className={`text-[9px] font-bold ${stock.text}`}>
            {stock.label}
          </span>
        </span>
      </div>

      {/* Tight Card Body */}
      <div className="p-2.5">
        <h3 className="font-bold text-gray-900 text-[13px] leading-tight line-clamp-1">
          {pkg.name}
        </h3>

        {/* Price & Servings on One Compact Row */}
        <div className="flex items-center justify-between gap-1 mt-1 mb-2">
          <span className="text-[13.5px] font-extrabold text-[#1B7A43] leading-none">
            ₦{displayPrice.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[10px] text-gray-500 font-medium">
            <Users className="w-2.5 h-2.5 shrink-0 text-gray-400" />
            <span className="truncate">{pkg.serves || '4–6 servings'}</span>
          </span>
        </div>

        {/* Compact View Kit Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/package/${pkg.id}`);
          }}
          className="w-full h-7 rounded-full bg-[#EBF6EF] hover:bg-[#1B7A43] text-[#1B7A43] hover:text-white text-[11px] font-bold flex items-center justify-center gap-0.5 transition-colors active:scale-95"
        >
          View Kit <ChevronRight className="w-3.5 h-3.5 stroke-[2.2]" />
        </button>
      </div>
    </motion.div>
  );
}
