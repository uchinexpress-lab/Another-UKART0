import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { Image } from '@/components/ui/image';

export default function ProductImageFrame({ product, onImageClick, children }) {
  const image = product.image ? (
    <Image
      src={product.image}
      alt={product.name}
      fittingType="fill"
      className="w-full h-full object-cover object-center rounded-2xl"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center rounded-2xl">
      <ShoppingBag className="w-7 h-7 text-[#1E7E34]/35" />
    </div>
  );

  return (
    <div
      data-product-image-frame
      className="relative w-full aspect-square shrink-0 grow-0 bg-white rounded-t-2xl"
    >
      <div className="w-full h-full p-1.5 flex items-center justify-center overflow-hidden rounded-2xl">
        {onImageClick ? (
          <button
            type="button"
            onClick={onImageClick}
            aria-label={`Browse ${product.name}`}
            className="w-full h-full flex items-center justify-center p-0 rounded-2xl overflow-hidden"
          >
            {image}
          </button>
        ) : (
          image
        )}
      </div>
      {children}
    </div>
  );
}
