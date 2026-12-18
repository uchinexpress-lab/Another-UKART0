import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import ProductCard from '@/components/product/ProductCard';
import { getBroadCategory } from '@/lib/broadCategories';
import { rankDailyWithPopularity, fetchPaidOrderCounts } from '@/lib/Merchandising';

const slugify = (val) =>
  String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export default function Shop() {
  const { slug } = useParams();
  const [resolvedCategory, setResolvedCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [paidOrderCounts, setPaidOrderCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([
      base44.entities.Category.list(),
      base44.entities.Product.list(),
      fetchPaidOrderCounts(base44.entities.Order),
    ])
      .then(([cats, prods, orderCounts]) => {
        if (!mounted) return;
        setPaidOrderCounts(orderCounts);

        const target = slugify(slug);
        const broad = getBroadCategory(slug);

        const matchedCats = cats.filter((c) => {
          const cSlug = slugify(c.slug);
          const cNameSlug = slugify(c.name);
          if (broad?.slugs?.includes(c.slug) || broad?.slugs?.includes(cSlug)) return true;
          return c.id === slug || cSlug === target || cNameSlug === target;
        });

        if (!broad && matchedCats.length === 0) {
          setResolvedCategory(null);
          setProducts([]);
          setLoading(false);
          return;
        }

        const primaryDbCat = matchedCats[0];
        setResolvedCategory({
          name: broad?.name || primaryDbCat?.name || slug,
        });

        const ids = new Set(matchedCats.map((c) => c.id));
        setProducts(
          prods.filter(
            (p) =>
              !p.is_hidden &&
              (ids.has(p.category_id) ||
                (Array.isArray(p.category_ids) && p.category_ids.some((id) => ids.has(id))))
          )
        );
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const rankedProducts = useMemo(
    () =>
      rankDailyWithPopularity(products, {
        scope: `category:${slugify(slug)}`,
        orderCountMap: paidOrderCounts,
        popularityWeight: 0.25,
      }),
    [products, slug, paidOrderCounts]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex justify-center items-center p-8">
        <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#1E7E34] rounded-full animate-spin" />
      </div>
    );
  }

  if (!resolvedCategory) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] p-8 text-center text-xs text-gray-500">
        Category not found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-20 max-w-md mx-auto">
      <h1 className="text-base font-extrabold text-gray-900 tracking-tight mb-3">
        {resolvedCategory.name}
      </h1>

      {rankedProducts.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-xs text-gray-400 shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
          No products in this category yet
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {rankedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
