import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Check, Clock, Plus, ShoppingBag, Truck, PiggyBank } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import MealKitDetail from '@/components/package/MealKitDetail';
import { Image } from '@/components/ui/image';

export default function PackageDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Package.get(id).then((p) => {
      setPkg(p);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#2E7D32] rounded-full animate-spin" />
      </div>
    );
  }

  if (!pkg)
    return (
      <div className="p-8 text-center text-muted-foreground">Package not found</div>
    );

  if (pkg.group === 'meal_kits') {
    return <MealKitDetail pkg={pkg} />;
  }

  const isLivestock = pkg.group === 'livestock';
  const livestockDeliveryFee = Number(pkg.delivery_fee || 0);
  const totalPrice = pkg.total_price ?? pkg.starting_price ?? 0;
  const originalTotal = pkg.original_total ?? 0;
  const itemCount = pkg.item_count ?? pkg.items?.length ?? 0;
  const savings = originalTotal - totalPrice;

  const handleBuyOnce = () => {
    addItem({
      id: `package-${pkg.id}`,
      package_id: pkg.id,
      name: pkg.name,
      price: totalPrice,
      image: pkg.image,
      unit: isLivestock ? '1 live animal' : `${itemCount} items`,
      is_livestock: isLivestock,
      delivery_fee: isLivestock ? livestockDeliveryFee : 0,
    });
    navigate('/cart');
  };

  return (
    <div className="pb-32">
      <div className="h-56 bg-muted">
        <Image
          src={pkg.image}
          alt={pkg.name}
          className="w-full h-56"
          fittingType="contain"
        />
      </div>

      <div className="px-4 pt-3">
        <div className="flex items-center gap-2 mb-1.5">
          {pkg.badge && <span className="uk-meta-chip">{pkg.badge}</span>}
          {pkg.delivery_time && (
            <span className="flex items-center gap-1 uk-meta ml-auto">
              <Clock className="w-3 h-3" /> {pkg.delivery_time}
            </span>
          )}
        </div>

        <h1 className="text-[19px] font-bold text-foreground leading-snug">{pkg.name}</h1>
        {pkg.description && <p className="uk-sub mt-1">{pkg.description}</p>}

        <div className="flex items-center gap-2 mt-2.5">
          <span className="text-xl font-bold text-retail">
            ₦{totalPrice.toLocaleString()}
          </span>
          {originalTotal > totalPrice && (
            <span className="text-[12px] text-muted-foreground line-through">
              ₦{originalTotal.toLocaleString()}
            </span>
          )}
          {savings > 0 && <span className="uk-meta-chip">Save ₦{savings.toLocaleString()}</span>}
        </div>

        {isLivestock && (
          <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900 font-medium">
            <Truck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Dedicated Livestock Delivery Fee: <strong>₦{livestockDeliveryFee.toLocaleString()}</strong> (no delivery discount applies)
            </span>
          </div>
        )}
      </div>

      {pkg.items?.length > 0 && (
        <div className="px-4 mt-5">
          <p className="uk-section-label mb-2">
            What&apos;s included · {itemCount} items
          </p>
          <div className="uk-card divide-y divide-border overflow-hidden">
            {pkg.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Check className="w-3.5 h-3.5 text-retail shrink-0" strokeWidth={2.5} />
                  <span className="text-[13px] text-foreground truncate">{item.name}</span>
                </div>
                <span className="text-[12px] text-muted-foreground shrink-0 ml-2">
                  {item.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {pkg.addons?.length > 0 && (
        <div className="px-4 mt-5">
          <p className="uk-section-label mb-2">Suggested add-ons</p>
          <div className="uk-card divide-y divide-border overflow-hidden">
            {pkg.addons.map((addon, i) => (
              <div key={i} className="flex items-center justify-between px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{addon.name}</p>
                  <p className="text-[12px] font-bold text-retail">
                    ₦{(addon.price ?? 0).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() =>
                    addItem({
                      id: `addon-${pkg.id}-${i}`,
                      name: addon.name,
                      price: addon.price ?? 0,
                      image: pkg.image,
                      unit: '1 pack',
                    })
                  }
                  aria-label={`Add ${addon.name}`}
                  className="w-8 h-8 rounded-lg bg-retail flex items-center justify-center shrink-0 active:scale-90 transition-transform"
                >
                  <Plus className="w-4 h-4 text-retail-foreground" strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        className="uk-cta"
        style={{ bottom: 0, paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        {isLivestock ? (
          <button onClick={handleBuyOnce} className="uk-btn">
            <ShoppingBag className="w-4 h-4" /> Add to cart
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 w-full">
            <button
              type="button"
              onClick={handleBuyOnce}
              className="uk-btn text-xs px-3"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" /> Buy Once
            </button>
            <button
              type="button"
              onClick={() => navigate(`/stock-up/new/${pkg.id}`)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E8F5E9] text-[#1B5E20] border border-[#2E7D32]/30 text-xs font-bold py-3 px-3 active:scale-95 transition-transform"
            >
              <PiggyBank className="w-4 h-4 shrink-0" /> Pay Small-Small
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
