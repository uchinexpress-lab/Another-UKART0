import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { usePageContent } from '@/lib/usePageContent';
import PackageCard from '@/components/package/PackageCard';
import MealKitCard from '@/components/package/MealKitCard';
import PullToRefresh from '@/components/home/PullToRefresh';

function normalizeFoodstuffLabel(value, fallback) {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  return raw.replace(/\bgrocery\b/gi, 'Foodstuff');
}

export default function Packages() {
  const location = useLocation();
  const { getField } = usePageContent('packages');
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('essentials');

  const title = normalizeFoodstuffLabel(
    getField('title', 'Foodstuff Packages'),
    'Foodstuff Packages'
  );
  const subtitle = normalizeFoodstuffLabel(
    getField('subtitle', 'Save more with our curated foodstuff bundles'),
    'Save more with our curated foodstuff bundles'
  );

  const loadPackages = async () => {
    try {
      const pkgs = await base44.entities.Package.list();
      setPackages(Array.isArray(pkgs) ? pkgs : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadPackages();
  }, []);

  useEffect(() => {
    if (location.hash === '#meal-kits') setTab('meal_kits');
    else if (location.hash === '#livestock') setTab('livestock');
  }, [location.hash]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex justify-center items-center p-8">
        <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#1B7A43] rounded-full animate-spin" />
      </div>
    );
  }

  const sellable = packages.filter((p) => p.active !== false);
  const essentials = sellable.filter(
    (p) => p.group !== 'meal_kits' && p.group !== 'livestock'
  );
  const mealKits = sellable.filter((p) => p.group === 'meal_kits');
  const livestock = sellable.filter((p) => p.group === 'livestock');

  const tabs = [
    { id: 'essentials', label: 'Foodstuff' },
    { id: 'meal_kits', label: 'Meal Kits' },
    { id: 'livestock', label: 'Live Animals' },
  ];

  return (
    <PullToRefresh onRefresh={loadPackages}>
      <div className="min-h-screen bg-[#F7F8FA] px-4 pt-4 pb-24">
        {/* Clean Header */}
        <div className="mb-4">
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Borderless Pill Category Tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-5">
          {tabs.map((item) => {
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 ${
                  isActive
                    ? 'bg-[#1B7A43] text-white shadow-[0_4px_12px_rgba(27,122,67,0.22)]'
                    : 'bg-[#ECEFED] text-gray-600 hover:bg-gray-200/80'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Package Grids */}
        {tab === 'essentials' && (
          <div className="grid grid-cols-2 gap-3.5">
            {essentials.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} className="w-full" />
            ))}
          </div>
        )}

        {tab === 'meal_kits' && (
          <div className="grid grid-cols-2 gap-3.5">
            {mealKits.map((pkg) => (
              <MealKitCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}

        {tab === 'livestock' && (
          <div className="grid grid-cols-2 gap-3.5">
            {livestock.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} className="w-full" />
            ))}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
