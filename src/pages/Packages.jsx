import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { usePageContent } from '@/lib/usePageContent';
import PackageCard from '@/components/package/PackageCard';
import MealKitCard from '@/components/package/MealKitCard';
import PullToRefresh from '@/components/home/PullToRefresh';

export default function Packages() {
  const location = useLocation();
  const { getField } = usePageContent('packages');
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('essentials');

  const title = getField('title', 'Grocery Packages');
  const subtitle = getField('subtitle', 'Curated bundles for every lifestyle');

  const loadPackages = async () => {
    try {
      const pkgs = await base44.entities.Package.list();
      setPackages(pkgs);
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
      <div className="flex justify-center p-8">
        <div className="w-7 h-7 border-4 border-gray-200 border-t-[#2E7D32] rounded-full animate-spin" />
      </div>
    );
  }

  const sellable = packages.filter((p) => p.active !== false);
  const essentials = sellable.filter((p) => p.group !== 'meal_kits' && p.group !== 'livestock');
  const mealKits = sellable.filter((p) => p.group === 'meal_kits');
  const livestock = sellable.filter((p) => p.group === 'livestock');

  return (
    <PullToRefresh onRefresh={loadPackages}>
      <div className="uk-page">
        <h1 className="text-lg font-bold text-foreground leading-tight mb-0.5">{title}</h1>
        <p className="text-xs text-muted-foreground mb-3">{subtitle}</p>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-3.5 -mx-1 px-1">
          <button
            onClick={() => setTab('essentials')}
            className={`uk-chip ${tab === 'essentials' ? 'uk-chip-active' : ''}`}
          >
            Essentials
          </button>
          <button
            onClick={() => setTab('meal_kits')}
            className={`uk-chip ${tab === 'meal_kits' ? 'uk-chip-active' : ''}`}
          >
            Meal Kits
          </button>
          <button
            onClick={() => setTab('livestock')}
            className={`uk-chip ${tab === 'livestock' ? 'uk-chip-active' : ''}`}
          >
            Live Animals
          </button>
        </div>

        {tab === 'essentials' && (
          <div className="grid grid-cols-2 gap-2.5">
            {essentials.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} className="w-full" />
            ))}
          </div>
        )}

        {tab === 'meal_kits' && (
          <div className="grid grid-cols-2 gap-2.5">
            {mealKits.map((pkg) => (
              <MealKitCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}

        {tab === 'livestock' && (
          <div className="grid grid-cols-2 gap-2.5">
            {livestock.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} className="w-full" />
            ))}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
