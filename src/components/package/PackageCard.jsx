import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { Image } from '@/components/ui/image';

const badgeColors = {
  'Budget Friendly': 'bg-blue-100 text-blue-700',
  'Time Saver': 'bg-amber-100 text-amber-700',
  'Best Value': 'bg-[#2E7D32] text-white'
};

export default function PackageCard({ pkg, className }) {
  const navigate = useNavigate();
  const widthClass = className || 'w-72 flex-shrink-0';
  const displayPrice = pkg.starting_price ?? pkg.total_price ?? 0;

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`${widthClass} bg-card rounded-3xl border border-border overflow-hidden shadow-sm`}>

      <div className="relative h-40 bg-gradient-to-br from-[#E8F5E9] to-[#F1F8F1]">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="fill"
            className="w-full h-full"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-[#2E9E44]">
            <Package className="w-10 h-10 opacity-40" />
            <span className="text-2xl font-bold opacity-20 mt-1">
              {(pkg.name || '?').charAt(0)}
            </span>
          </div>
        )}
        {pkg.badge &&
        <span
          className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${
          badgeColors[pkg.badge] || 'bg-gray-100 text-gray-700'}`
          }>

            {pkg.badge}
          </span>
        }
      </div>
      <div className="p-4">
        <h3 className="font-bold text-card-foreground text-base leading-tight mb-1">{pkg.name}</h3>
        <p className="text-xs text-gray-500 mb-3 line-clamp-2">{pkg.description}</p>
        <div className="flex items-center gap-1.5 mb-3 text-xs text-gray-500">
          <Package className="w-3.5 h-3.5" />
          <span>{pkg.item_count ?? 0} items included</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] text-gray-400 block">Starting from</span>
            <div className="text-lg font-bold text-[#2E7D32]">
              ₦{displayPrice.toLocaleString()}
            </div>
          </div>
          <button
            onClick={() => navigate(`/package/${pkg.id}`)}
            className="flex items-center gap-1 bg-[#2E7D32] text-white text-xs font-semibold px-3 py-2 rounded-full hover:bg-[#1B5E20] transition-all active:scale-95">

            View Package <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
