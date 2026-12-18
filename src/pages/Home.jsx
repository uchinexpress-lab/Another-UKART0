import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { usePageContent } from '@/lib/usePageContent';
import QuickCategories from '@/components/categories/QuickCategories';
import PromoBanner from '@/components/home/PromoBanner';
import PackageCarousel, { LivestockCarousel } from '@/components/home/PackageCarousel';
import FeaturedCategories from '@/components/home/FeaturedCategories';
import BestSellers from '@/components/home/BestSellers';
import WeeklyDeals from '@/components/home/WeeklyDeals';
import PopularMealKits from '@/components/home/PopularMealKits';
import MealKitBanner from '@/components/home/MealKitBanner';
import CustomerReviews from '@/components/home/CustomerReviews';
import InfiniteProductGrid from '@/components/home/InfiniteProductGrid';
import PullToRefresh from '@/components/home/PullToRefresh';
import { rankDailyWithPopularity, fetchPaidOrderCounts } from '@/lib/Merchandising';

export default function Home() {
  const { isSectionVisible } = usePageContent('home');
  const [packages, setPackages] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [weeklyDeals, setWeeklyDeals] = useState([]);
  const [explorePool, setExplorePool] = useState([]);
  const [paidOrderCounts, setPaidOrderCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = () =>
    Promise.all([
      base44.entities.Package.list(),
      base44.entities.Product.list(),
      base44.entities.Review.list(),
      base44.entities.HomepageSection.list(),
      fetchPaidOrderCounts(base44.entities.Order),
    ])
      .then(([pkgs, allProds, revs, hsections, orderCounts]) => {
        const prods = allProds.filter((p) => !p.is_hidden);
        const sMap = {};
        hsections.forEach((s) => {
          sMap[s.section] = s.product_ids || [];
        });
        const wdIds = sMap.weekly_deals || [];
        const wdProducts = wdIds
          .map((sid) => prods.find((p) => p.id === sid))
          .filter(Boolean);
        const finalWd =
          wdProducts.length > 0
            ? wdProducts
            : prods.filter((p) => p.is_weekly_deal);
        const mteIds = sMap.more_to_explore || [];
        const mteProducts = mteIds
          .map((sid) => prods.find((p) => p.id === sid))
          .filter(Boolean);
        const finalMte = mteProducts.length > 0 ? mteProducts : prods;
        setPackages(pkgs);
        setProducts(prods);
        setReviews(revs);
        setWeeklyDeals(finalWd);
        setExplorePool(finalMte);
        setPaidOrderCounts(orderCounts);
      })
      .catch((e) => {
        console.error('Failed to load home content:', e);
      })
      .finally(() => {
        setLoading(false);
      });

  useEffect(() => {
    loadData();
  }, []);

  const rankedWeeklyDeals = useMemo(
    () =>
      rankDailyWithPopularity(weeklyDeals, {
        scope: 'home-weekly-deals',
        orderCountMap: paidOrderCounts,
        popularityWeight: 0.25,
      }),
    [weeklyDeals, paidOrderCounts]
  );

  const moreToExplore = useMemo(
    () =>
      rankDailyWithPopularity(explorePool, {
        scope: 'home-more-to-explore',
        orderCountMap: paidOrderCounts,
        popularityWeight: 0.25,
      }),
    [explorePool, paidOrderCounts]
  );

  const bestSellers = useMemo(() => {
    const withOrders = products.filter(
      (p) => Number(paidOrderCounts[p.id] || 0) > 0
    );
    const pool =
      withOrders.length > 0
        ? withOrders
        : products.filter((p) => p.is_best_seller);

    return rankDailyWithPopularity(pool, {
      scope: 'home-best-sellers',
      orderCountMap: paidOrderCounts,
      popularityWeight: withOrders.length > 0 ? 0.85 : 0.25,
    }).slice(0, 10);
  }, [products, paidOrderCounts]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex justify-center items-center p-8">
        <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#1E7E34] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={loadData}>
      <div className="min-h-screen bg-[#F7F8FA] space-y-4 pt-2 pb-16">
        {isSectionVisible('categories', true) && (
          <div className="px-4">
            <QuickCategories />
          </div>
        )}
        {isSectionVisible('promo_banner', true) && (
          <div className="px-4">
            <PromoBanner />
          </div>
        )}
        {isSectionVisible('deals', true) && (
          <WeeklyDeals products={rankedWeeklyDeals} />
        )}
        <LivestockCarousel packages={packages} />
        {isSectionVisible('meal_kits', true) && <MealKitBanner />}
        {isSectionVisible('meal_kits', true) && (
          <PopularMealKits packages={packages} />
        )}
        <BestSellers products={bestSellers} />
        {isSectionVisible('packages', true) && (
          <PackageCarousel packages={packages} />
        )}
        {isSectionVisible('categories', true) && <FeaturedCategories />}
        {isSectionVisible('reviews', true) && (
          <CustomerReviews reviews={reviews} />
        )}
        <InfiniteProductGrid products={moreToExplore} />
      </div>
    </PullToRefresh>
  );
}
