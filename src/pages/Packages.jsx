import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Star, Camera, ChevronRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { usePageContent } from '@/lib/usePageContent';
import PackageCard from '@/components/package/PackageCard';
import MealKitCard from '@/components/package/MealKitCard';
import PullToRefresh from '@/components/home/PullToRefresh';

export default function Packages() {
  const location = useLocation();
  const navigate = useNavigate();
  const { getField } = usePageContent('packages');
  const [packages, setPackages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('essentials');

  const title = getField('title', 'Foodstuff Packages');
  const subtitle = getField('subtitle', 'Save more with our curated foodstuff bundles');

  const loadData = async () => {
    try {
      const [pkgs, revRes] = await Promise.all([
        base44.entities.Package.list(),
        base44.auth._supabase
          .from('package_reviews')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(30),
      ]);
      setPackages(Array.isArray(pkgs) ? pkgs : []);
      setReviews(Array.isArray(revRes?.data) ? revRes.data : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (location.hash === '#meal-kits') setTab('meal_kits');
    else if (location.hash === '#livestock') setTab('livestock');
  }, [location.hash]);

  const activeReviewType = tab === 'meal_kits' ? 'meal_kit' : 'foodstuff_package';

  const tabReviews = useMemo(
    () => reviews.filter((r) => r.package_type === activeReviewType),
    [reviews, activeReviewType]
  );

  const reviewSummary = useMemo(() => {
    if (!tabReviews.length) return { avg: null, count: 0, photos: [] };
    const sum = tabReviews.reduce((s, r) => s + Number(r.rating || 0), 0);
    const photos = [];
    tabReviews.forEach((r) => {
      if (Array.isArray(r.photo_urls)) {
        r.photo_urls.forEach((url) => {
          if (url && photos.length < 6) photos.push({ url, pkgId: r.package_id });
        });
      }
    });
    return {
      avg: (sum / tabReviews.length).toFixed(1),
      count: tabReviews.length,
      photos,
    };
  }, [tabReviews]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex justify-center items-center p-8">
        <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#1B7A43] rounded-full animate-spin" />
      </div>
    );
  }

  const sellable = packages.filter((p) => p.active !== false);
  const essentials = sellable.filter((p) => p.group !== 'meal_kits' && p.group !== 'livestock');
  const mealKits = sellable.filter((p) => p.group === 'meal_kits');
  const livestock = sellable.filter((p) => p.group === 'livestock');

  const tabs = [
    { id: 'essentials', label: 'Foodstuff' },
    { id: 'meal_kits', label: 'Meal Kits' },
    { id: 'livestock', label: 'Live Animals' },
  ];

  return (
    <PullToRefresh onRefresh={loadData}>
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

        {/* Customer Reviews & Photos Strip (Foodstuff & Meal Kits only) */}
        {tab !== 'livestock' && (
          <div className="mt-6 bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                <span className="text-xs font-extrabold text-gray-900">
                  {tab === 'meal_kits' ? 'Meal Kit Reviews' : 'Foodstuff Reviews'}
                </span>
                {reviewSummary.avg && (
                  <span className="text-[11px] font-bold text-[#1B7A43] bg-[#EBF6EF] px-2 py-0.5 rounded-full">
                    {reviewSummary.avg} ★ ({reviewSummary.count})
                  </span>
                )}
              </div>
              <span className="text-[11px] text-gray-400 flex items-center gap-0.5">
                Tap a package to view <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>

            {reviewSummary.photos.length > 0 ? (
              <div className="flex gap-2 overflow-x-auto scrollbar-hide pt-0.5">
                {reviewSummary.photos.map((photo, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => photo.pkgId && navigate(`/package/${photo.pkgId}`)}
                    className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 relative"
                  >
                    <img
                      src={photo.url}
                      alt="Customer foodstuff delivery"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#1B7A43] shrink-0" />
                Delivered orders prompt buyers to rate and upload photos of what they received.
              </p>
            )}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
