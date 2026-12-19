import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function OrderSuccessHero({
  title = 'Order Completed',
  subtitle = 'Thank you for shopping with Ukart!',
  deliveryWindow = '',
}) {
  return (
    <div className="flex flex-col items-center text-center pt-1 pb-1">
      <div className="w-[72px] h-[72px] rounded-full bg-secondary flex items-center justify-center mb-3">
        <CheckCircle2 className="w-10 h-10 text-retail" strokeWidth={2.4} />
      </div>
      <h2 className="text-[19px] font-extrabold text-retail tracking-tight">
        {title}
      </h2>
      <p className="text-[13px] text-muted-foreground mt-1">{subtitle}</p>
      {deliveryWindow && (
        <span className="mt-2 inline-flex items-center rounded-full bg-[#EBF6EF] px-3 py-1 text-[11px] font-bold text-[#1B7A43]">
          Delivery: {deliveryWindow}
        </span>
      )}
    </div>
  );
}
