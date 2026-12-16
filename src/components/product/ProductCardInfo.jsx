import React from 'react';

export default function ProductCardInfo({
  product,
  priceInfo,
  originalPrice,
  comingSoon = false,
}) {
  return (
    <div
      data-product-info
      className="w-full h-[64px] shrink-0 grow-0 p-2 flex flex-col justify-between"
    >
      <h3
        data-product-name
        className="h-[26px] overflow-hidden text-[11px] font-bold text-gray-900 leading-[13px] line-clamp-2"
      >
        {product.name}
      </h3>

      <div data-product-price-area className="h-[22px] overflow-hidden flex flex-col justify-end">
        <span
          data-product-price
          className={`block font-extrabold ${
            comingSoon
              ? 'leading-none whitespace-nowrap text-[9.5px] text-gray-400'
              : priceInfo.isRange
              ? 'leading-[11px] whitespace-normal text-[9.5px] text-[#1E7E34]'
              : 'leading-none whitespace-nowrap text-[11px] text-[#1E7E34]'
          }`}
        >
          {comingSoon ? 'Coming Soon' : priceInfo.text}
        </span>

        {!comingSoon && !priceInfo.isRange && originalPrice > 0 && (
          <span className="block leading-none text-[8.5px] text-gray-400 line-through mt-0.5">
            ₦{originalPrice.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}
