import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';

export default function FeaturedCategories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let mounted = true;
    base44.entities.Category.filter(
      { is_hidden: { $ne: true } },
      { sort: 'display_order', limit: 50 }
    )
      .then((res) => {
        if (mounted) setCategories(res.items || []);
      })
      .catch((err) => console.error('Failed to load categories:', err));
    return () => {
      mounted = false;
    };
  }, []);

  if (!categories.length) return null;

  return (
    <section className="px-4">
      <h2 className="text-base font-extrabold text-gray-900 tracking-tight mb-2.5">
        Shop by Category
      </h2>
      <div className="grid grid-cols-3 gap-2.5">
        {categories.map((cat) => {
          const slug =
            cat.slug ||
            cat.name
              ?.toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '');
          const imgSrc = cat.image_url || cat.image;

          return (
            <button
              key={cat.id || slug}
              type="button"
              onClick={() => navigate(`/shop/${slug}`)}
              className="bg-white rounded-2xl p-2.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] hover:shadow-[0_6px_18px_rgba(15,61,36,0.06)] flex flex-col items-center gap-1.5 active:scale-95 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-[#F4F7F5] overflow-hidden flex items-center justify-center shrink-0">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xl">{cat.icon || '🛒'}</span>
                )}
              </div>
              <div className="text-center w-full">
                <p className="text-[11px] font-bold text-gray-900 leading-tight line-clamp-1">
                  {cat.name}
                </p>
                {cat.subtitle && (
                  <p className="text-[9.5px] text-gray-400 leading-tight line-clamp-1 mt-0.5">
                    {cat.subtitle}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
