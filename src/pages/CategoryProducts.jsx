import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { fetchPaidOrderCounts } from '@/lib/Merchandising';
import ProductCard from '@/components/product/ProductCard';
import KitProductCard from '@/components/package/KitProductCard';

const SORT_OPTIONS = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'popular', label: 'Most Purchased' },
  { key: 'price_asc', label: 'Lowest Price' },
  { key: 'price_desc', label: 'Highest Price' },
  { key: 'newest', label: 'Newest' },
];

export default function CategoryProducts() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const kitId = searchParams.get('kit');
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState(null);
  const [paidOrderCounts, setPaidOrderCounts] = useState({});
  const [sortBy, setSortBy] = useState('recommended');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      base44.entities.Category.get(id),
      base44.entities.Product.list(),
      fetchPaidOrderCounts(base44.entities.Order).catch(() => ({})),
    ])
      .then(([cat, prods, orderCounts]) => {
        setCategory(cat);
        setPaidOrderCounts(orderCounts || {});
        setProducts(
          prods.filter(
            (p) =>
              !p.is_hidden &&
              (p.category_id === id ||
                (p.category_ids && p.category_ids.includes(id)))
          )
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  const sortedProducts = useMemo(() => {
    const list = [...products];
    const getPrice = (p) =>
      Number(p.sale_price || p.discount_price || p.price || 0);

    switch (sortBy) {
      case 'popular':
        return list.sort(
          (a, b) =>
            Number(paidOrderCounts[b.id] || 0) -
            Number(paidOrderCounts[a.id] || 0)
        );
      case 'price_asc':
        return list.sort((a, b) => getPrice(a) - getPrice(b));
      case 'price_desc':
        return list.sort((a, b) => getPrice(b) - getPrice(a));
      case 'newest':
        return list.sort(
          (a, b) =>
            new Date(b.created_date || b.created_at || 0) -
            new Date(a.created_date || a.created_at || 0)
        );
      default:
        return list;
    }
  }, [products, sortBy, paidOrderCounts]);

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#2E7D32] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="uk-page">
      <h1 className="uk-title mb-1">
        {category?.icon} {category?.name}
      </h1>
      {kitId ? (
        <p className="text-sm font-semibold text-retail mb-3">
          Choose a product to add to your meal kit
        </p>
      ) : (
        <p className="uk-sub mb-3">{products.length} products</p>
      )}

      {products.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-3 mb-1">
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSortBy(opt.key)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                  active
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32] shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {sortedProducts.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">
          No products in this category yet
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {sortedProducts.map((p) =>
            kitId ? (
              <KitProductCard
                key={p.id}
                product={p}
                kitId={kitId}
                categoryName={category?.name}
              />
            ) : (
              <ProductCard key={p.id} product={p} />
            )
          )}
        </div>
      )}
    </div>
  );
}
