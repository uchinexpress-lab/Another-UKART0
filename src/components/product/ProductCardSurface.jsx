import React from 'react';
import { Heart, Plus } from 'lucide-react';
import ProductImageFrame from '@/components/product/ProductImageFrame';
import ProductCardInfo from '@/components/product/ProductCardInfo';

export default function ProductCardSurface({
  product,
  priceInfo,
  originalPrice,
  discount = 0,
  comingSoon = false,
  wished = false,
  onWishlist,
  onAdd,
  onImageClick,
  children,
}) {
  return (
    <div
      data-product-card
      data-product-id={product.id}
      className="w-full min-w-0 bg-white rounded-2xl overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.04)] flex flex-col transition-shadow hover:shadow-[0_6px_18px_rgba(15,61,36,0.07)]"
    >
      <ProductImageFrame product={product} onImageClick={onImageClick}>
        {comingSoon ? (
          <span className="absolute top-1.5 left-1.5 bg-gray-900/85 backdrop-blur-xs text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
            Soon
          </span>
        ) : (
          discount > 0 && (
            <span className="absolute top-1.5 left-1.5 bg-[#1E7E34] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              -{discount}%
            </span>
          )
        )}

        {onWishlist && (
          <button
            type="button"
            data-product-wishlist
            onClick={onWishlist}
            aria-label={`${wished ? 'Remove' : 'Save'} ${product.name} ${
              wished ? 'from' : 'to'
            } wishlist`}
            aria-pressed={wished}
            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-2xs active:scale-90 transition-transform"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                wished ? 'fill-[#1E7E34] text-[#1E7E34]' : 'text-gray-400'
              }`}
            />
          </button>
        )}

        {onAdd && (
          <button
            type="button"
            data-product-add
            onClick={onAdd}
            disabled={comingSoon}
            aria-label={`Add ${product.name}`}
            className="absolute right-1.5 bottom-1.5 w-7 h-7 rounded-full bg-[#1E7E34] hover:bg-[#176429] text-white flex items-center justify-center shadow-[0_3px_10px_rgba(30,126,52,0.28)] active:scale-90 transition-all disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          </button>
        )}
      </ProductImageFrame>

      <ProductCardInfo
        product={product}
        priceInfo={priceInfo}
        originalPrice={originalPrice}
        comingSoon={comingSoon}
      />
      {children}
    </div>
  );
}
