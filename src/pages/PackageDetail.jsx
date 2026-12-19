import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import {
  Check,
  Clock,
  Plus,
  ShoppingBag,
  Truck,
  PiggyBank,
  X,
  Calendar,
  MapPin,
  Phone,
  Loader2,
  ShieldCheck,
  Wallet,
  ChevronDown,
  Star,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import MealKitDetail from '@/components/package/MealKitDetail';
import PackageReviewsSection from '@/components/reviews/PackageReviewsSection';
import VerifiedPackageReviewForm from '@/components/reviews/VerifiedPackageReviewForm';
import { Image } from '@/components/ui/image';
import { getStockUpDeliveryFee } from '@/lib/stockUpDelivery';
import { toast } from '@/components/ui/use-toast';

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';

function addDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function orderMatchesPackage(order, pkg) {
  if (!order || !pkg) return false;
  const targetId = String(pkg.id);
  const targetName = (pkg.name || '').trim().toLowerCase();
  if (String(order.package_id || '') === targetId) return true;
  const items = Array.isArray(order.items)
    ? order.items
    : Array.isArray(order.order_items)
    ? order.order_items
    : [];
  return items.some((item) => {
    const itemPkgId = String(item?.package_id || item?.product_id || item?.id || '');
    if (itemPkgId === targetId) return true;
    const itemName = (item?.name || item?.package_name || '').trim().toLowerCase();
    return Boolean(
      targetName && itemName && (itemName === targetName || itemName.startsWith(`${targetName} `))
    );
  });
}

export default function PackageDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [pkg, setPkg] = useState(null);
  const [user, setUser] = useState(null);
  const [eligibleOrder, setEligibleOrder] = useState(null);
  const [reviewRefreshKey, setReviewRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAllItems, setShowAllItems] = useState(false);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(null);
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const [imageLightboxOpen, setImageLightboxOpen] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [durationDays, setDurationDays] = useState(30);
  const [frequency, setFrequency] = useState('daily');
  const [zone, setZone] = useState('island');
  const [firstDeposit, setFirstDeposit] = useState(500);
  const [autoDebit, setAutoDebit] = useState(true);
  const [deliveryDate, setDeliveryDate] = useState(addDaysISO(30));
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [phone, setPhone] = useState('');
  const [useWalletForFirst, setUseWalletForFirst] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setSelectedVariantIndex(null);
    setActiveBannerIdx(0);
    setShowAllItems(false);
    setEligibleOrder(null);

    Promise.all([
      base44.entities.Package.get(id),
      base44.auth.me().catch(() => null),
    ]).then(async ([p, me]) => {
      if (!active) return;
      setPkg(p);
      setUser(me);
      if (me?.phone) setPhone(me.phone);
      const firstAddr = Array.isArray(me?.saved_addresses) ? me.saved_addresses[0] : null;
      if (firstAddr) {
        setAddress(firstAddr.address || '');
        setLandmark(firstAddr.landmark || '');
        if (firstAddr.zone === 'island' || firstAddr.zone === 'mainland') {
          setZone(firstAddr.zone);
        }
      }

      // Check if logged-in user has a delivered/completed order for this package
      if (me?.id && p?.id) {
        try {
          const { data: orders } = await base44.auth._supabase
            .from('orders')
            .select('*')
            .eq('user_id', me.id)
            .in('status', ['delivered', 'completed']);
          if (active && Array.isArray(orders)) {
            const matched = orders.find((ord) => orderMatchesPackage(ord, p));
            setEligibleOrder(matched || null);
          }
        } catch {
          // If your orders table/columns differ, we can adjust this query next
        }
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [id]);

  const variants = useMemo(() => {
    if (!pkg) return [];
    if (Array.isArray(pkg.variants) && pkg.variants.length > 0) return pkg.variants;
    if (Array.isArray(pkg.sizes) && pkg.sizes.length > 0) return pkg.sizes;
    return [];
  }, [pkg]);

  const chosenVariant =
    selectedVariantIndex != null ? variants[selectedVariantIndex] : null;

  const bannerImages = useMemo(() => {
    if (!pkg) return [];
    const rawList =
      Array.isArray(pkg.banner_images) && pkg.banner_images.length > 0
        ? pkg.banner_images
        : Array.isArray(pkg.images) && pkg.images.length > 0
        ? pkg.images
        : pkg.image
        ? [pkg.image]
        : [];
    const cleaned = rawList
      .map((item) => (typeof item === 'string' ? item : item?.url || ''))
      .filter(Boolean)
      .slice(0, 3);
    if (chosenVariant?.image && !cleaned.includes(chosenVariant.image)) {
      return [chosenVariant.image, ...cleaned].slice(0, 3);
    }
    return cleaned;
  }, [pkg, chosenVariant]);

  useEffect(() => {
    if (bannerImages.length <= 1) return;
    const timer = setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % bannerImages.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [bannerImages]);

  const totalPrice =
    chosenVariant?.price ?? pkg?.total_price ?? pkg?.starting_price ?? 0;
  const deliveryFee = getStockUpDeliveryFee(totalPrice);
  const totalTarget = totalPrice + deliveryFee;
  const requestedDays = durationDays;
  const maxAllowedDays =
    totalTarget > 0 ? Math.max(1, Math.floor(totalTarget / 500)) : requestedDays;
  const effectiveDays = Math.min(requestedDays, maxAllowedDays);
  const wasTimeReduced = effectiveDays < requestedDays;
  const totalDays = Math.max(1, effectiveDays);
  const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));

  const suggestedFirstPayment = useMemo(() => {
    if (totalTarget <= 0) return 500;
    const periods = frequency === 'weekly' ? totalWeeks : totalDays;
    const evenShare = Math.floor(totalTarget / periods);
    return Math.min(Math.max(500, evenShare), totalTarget);
  }, [totalTarget, frequency, totalWeeks, totalDays]);

  useEffect(() => {
    setDeliveryDate(addDaysISO(effectiveDays));
  }, [effectiveDays]);

  useEffect(() => {
    setFirstDeposit(suggestedFirstPayment);
  }, [suggestedFirstPayment]);

  const safeFirstDeposit = Math.min(
    Math.max(500, Number(firstDeposit) || 500),
    totalTarget
  );
  const remainingAfterFirst = Math.max(0, totalTarget - safeFirstDeposit);
  const remainingDays = Math.max(1, totalDays - 1);
  const remainingWeeks = Math.max(1, totalWeeks - 1);
  const splitCount = frequency === 'weekly' ? remainingWeeks : remainingDays;
  const splitUnitLabel = frequency === 'weekly' ? 'week' : 'day';
  const splitAmount =
    remainingAfterFirst === 0
      ? 0
      : Math.max(1, Math.round(remainingAfterFirst / splitCount));
  const dailyDebitForPlan =
    remainingAfterFirst === 0
      ? 0
      : Math.max(500, Math.ceil(remainingAfterFirst / remainingDays));

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex justify-center items-center p-8">
        <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#1B7A43] rounded-full animate-spin" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] p-8 text-center text-sm text-gray-500">
        Package not found
      </div>
    );
  }

  if (pkg.group === 'meal_kits') {
    return <MealKitDetail pkg={pkg} />;
  }

  const isLivestock = pkg.group === 'livestock';
  const livestockDeliveryFee = Number(pkg.delivery_fee || 0);
  const originalTotal = chosenVariant?.original_price ?? pkg.original_total ?? 0;
  const allItems = pkg.items || [];
  const itemCount = pkg.item_count ?? allItems.length;
  const savings = originalTotal - totalPrice;
  const discountPct =
    originalTotal > totalPrice && originalTotal > 0
      ? Math.round(((originalTotal - totalPrice) / originalTotal) * 100)
      : 0;
  const walletBalance = Number(user?.wallet_balance || 0);
  const visibleItems = showAllItems ? allItems : allItems.slice(0, 6);
  const currentHeroImage =
    bannerImages[activeBannerIdx] || chosenVariant?.image || pkg.image;
  const displayName = chosenVariant?.label
    ? `${pkg.name} — ${chosenVariant.label}`
    : pkg.name;

  const handleBuyOnce = () => {
    addItem({
      id: `package-${pkg.id}${chosenVariant?.label ? `-${chosenVariant.label}` : ''}`,
      package_id: pkg.id,
      variant_label: chosenVariant?.label || '',
      name: displayName,
      price: totalPrice,
      image: currentHeroImage,
      unit: isLivestock
        ? '1 live animal'
        : chosenVariant?.unit || `${itemCount} items`,
      is_livestock: isLivestock,
      delivery_fee: isLivestock ? livestockDeliveryFee : 0,
    });
    navigate('/cart');
  };

  const handleStartPlan = async (e) => {
    e.preventDefault();
    if (!user?.id) {
      toast({ title: 'Please sign in to start a Stock-Up Plan' });
      navigate('/profile');
      return;
    }
    if (!address.trim() || !phone.trim()) {
      toast({
        title: 'Please enter your delivery address and phone number',
        variant: 'destructive',
      });
      return;
    }
    if (safeFirstDeposit < 500) {
      toast({ title: 'Minimum deposit is ₦500', variant: 'destructive' });
      return;
    }
    if (useWalletForFirst && walletBalance < safeFirstDeposit) {
      toast({ title: 'Insufficient Grocery Wallet balance', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const depositAmt = safeFirstDeposit;
    const lockUntil = new Date();
    lockUntil.setDate(lockUntil.getDate() + effectiveDays);
    const graceUntil = new Date();
    graceUntil.setDate(graceUntil.getDate() + effectiveDays + 15);
    const planPayload = {
      user_id: user.id,
      customer_email: user.email,
      customer_name: user.full_name || 'Ukart Customer',
      customer_phone: phone.trim(),
      package_id: String(pkg.id),
      package_name: pkg.name,
      package_image: currentHeroImage || '',
      size_label: chosenVariant?.label || '',
      package_price: totalPrice,
      delivery_zone: zone,
      delivery_fee: deliveryFee,
      total_target: totalTarget,
      daily_debit_amount: dailyDebitForPlan,
      auto_debit_enabled: autoDebit,
      estimated_delivery_date: deliveryDate,
      delivery_address: address.trim(),
      landmark: landmark.trim(),
      price_lock_until: lockUntil.toISOString(),
      grace_until: graceUntil.toISOString(),
    };
    try {
      if (useWalletForFirst) {
        const walletRes = await base44.functions.invoke('stock-up-wallet', {
          action: 'pay_first_deposit',
          amount: depositAmt,
          planData: planPayload,
        });
        if (!walletRes?.ok) {
          throw new Error(walletRes?.error || 'Could not debit Grocery Wallet');
        }
        if (depositAmt >= totalTarget) {
          await base44.auth._supabase.rpc('run_daily_stock_up_autodebit').catch(() => {});
        }
        toast({ title: 'Stock-Up Plan started & price locked!' });
        setSubmitting(false);
        setShowPlanModal(false);
        navigate('/stock-up');
        return;
      }
      const initRes = await base44.functions.invoke('stock-up-wallet', {
        action: 'initialize',
        amount: depositAmt,
        email: user.email,
        planData: planPayload,
        callbackUrl: `${window.location.origin}/stock-up`,
      });
      if (!initRes?.ok || !initRes?.access_code) {
        throw new Error(initRes?.error || 'Could not start Paystack payment');
      }
      if (!window.PaystackPop) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://' + 'js.paystack.co/v1/inline.js';
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Could not load Paystack'));
          document.head.appendChild(s);
        });
      }
      const handler = window.PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: user.email,
        amount: Math.round(depositAmt * 100),
        ref: initRes.reference,
        access_code: initRes.access_code,
        onClose: function () {
          setSubmitting(false);
          toast({ title: 'Payment cancelled. No plan was started.' });
        },
        callback: function (resp) {
          base44.functions
            .invoke('stock-up-wallet', {
              action: 'verify',
              reference: resp.reference || initRes.reference,
              planData: planPayload,
            })
            .then(async (verifyRes) => {
              if (!verifyRes?.ok) {
                throw new Error(verifyRes?.error || 'Payment could not be verified');
              }
              if (!verifyRes?.plan_id) {
                await base44.entities.StockUpPlan.create({
                  ...planPayload,
                  amount_paid: depositAmt,
                  status: 'active',
                });
              }
              toast({ title: 'First deposit confirmed! Package price locked.' });
              setSubmitting(false);
              setShowPlanModal(false);
              navigate('/stock-up');
            })
            .catch((err) => {
              setSubmitting(false);
              toast({
                title: 'Verification failed',
                description:
                  err?.message || 'Please contact support with your payment reference.',
                variant: 'destructive',
              });
            });
        },
      });
      handler.openIframe();
    } catch (err) {
      setSubmitting(false);
      toast({
        title: 'Could not start plan',
        description: err?.message || 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-24">
      {/* Banner Stage (Up to 3 Admin Banner Images) */}
      <div className="w-full bg-white border-b border-gray-100">
        <div className="relative w-full h-56 bg-[#EEF3EF] overflow-hidden">
          <button
            type="button"
            onClick={() => currentHeroImage && setImageLightboxOpen(true)}
            className="w-full h-full flex items-center justify-center focus:outline-none"
          >
            <Image
              src={currentHeroImage}
              alt={displayName}
              className="w-full h-full object-cover"
              fittingType="cover"
            />
          </button>
          {bannerImages.length > 1 && (
            <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-10">
              {bannerImages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveBannerIdx(idx)}
                  aria-label={`Banner ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    activeBannerIdx === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
        {/* Price + Deal Strip */}
        <div className="px-3.5 pt-2.5 pb-2">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[22px] font-black text-[#111827] tracking-tight leading-none">
              ₦{totalPrice.toLocaleString()}
            </span>
            {originalTotal > totalPrice && (
              <span className="text-xs text-gray-400 line-through">
                ₦{originalTotal.toLocaleString()}
              </span>
            )}
            {discountPct > 0 && (
              <span className="border border-[#E8382C] text-[#E8382C] text-[10px] font-bold px-1.5 py-0.5 rounded-[4px] leading-none">
                -{discountPct}%
              </span>
            )}
            {savings > 0 && (
              <span className="ml-auto bg-[#EBF6EF] text-[#1B7A43] text-[10.5px] font-extrabold px-2 py-0.5 rounded-[4px]">
                Save ₦{savings.toLocaleString()}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex items-start justify-between gap-2">
            <h1 className="text-[15px] font-bold text-gray-900 leading-snug">
              {displayName}
            </h1>
            {pkg.delivery_time && (
              <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 shrink-0 font-medium">
                <Clock className="w-3 h-3 text-[#1B7A43]" /> {pkg.delivery_time}
              </span>
            )}
          </div>
          {pkg.description && (
            <p className="text-xs text-gray-500 mt-0.5 leading-snug">
              {pkg.description}
            </p>
          )}
        </div>
        {/* Single-Row Assurance Strip */}
        <div className="px-3.5 py-2 bg-[#F4F9F6] border-t border-[#E1EFE6] flex items-center justify-between text-[11px] font-semibold text-[#1B7A43]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Freshness check
          </span>
          <span className="inline-flex items-center gap-1">
            <Star className="w-3 h-3 fill-[#1B7A43] text-[#1B7A43] shrink-0" /> Verified buyers
          </span>
          <span>Safe delivery</span>
        </div>
        {/* Variant Selector */}
        {variants.length > 0 && (
          <div className="px-3.5 py-2.5 border-t border-gray-100">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-gray-700">Option</span>
              {chosenVariant?.label && (
                <span className="text-[11px] font-bold text-[#1B7A43]">
                  {chosenVariant.label}
                </span>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {variants.map((v, idx) => {
                const isSelected = selectedVariantIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setSelectedVariantIndex(isSelected ? null : idx)
                    }
                    className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                      isSelected
                        ? 'border-[#1B7A43] bg-[#EBF6EF] text-[#1B7A43]'
                        : 'border-gray-200 bg-white text-gray-700'
                    }`}
                  >
                    {v.label || `Option ${idx + 1}`}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {/* Livestock Fee Strip */}
        {isLivestock && (
          <div className="px-3.5 py-2 bg-amber-50 border-t border-amber-200/70 flex items-center gap-2 text-xs text-amber-900 font-medium">
            <Truck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Livestock Delivery Fee:{' '}
              <strong>₦{livestockDeliveryFee.toLocaleString()}</strong>
            </span>
          </div>
        )}
      </div>
      {/* Compact 2-Column Included Items Grid */}
      {allItems.length > 0 && (
        <div className="mt-2 bg-white border-y border-gray-100 px-3.5 py-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              What&apos;s Included
            </span>
            <span className="text-[11px] font-bold text-[#1B7A43]">
              {itemCount} items
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {visibleItems.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F7F9F8] border border-gray-100 min-w-0"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Check
                    className="w-3 h-3 text-[#1B7A43] shrink-0"
                    strokeWidth={3}
                  />
                  <span className="text-xs font-medium text-gray-800 truncate">
                    {item.name}
                  </span>
                </div>
                {item.quantity && (
                  <span className="text-[10px] font-bold text-gray-500 shrink-0">
                    {item.quantity}
                  </span>
                )}
              </div>
            ))}
          </div>
          {allItems.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllItems((v) => !v)}
              className="w-full mt-2 py-1.5 rounded-lg text-xs font-bold text-[#1B7A43] bg-[#F4F7F5] flex items-center justify-center gap-1"
            >
              {showAllItems ? 'Show less' : `See all ${allItems.length} items`}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showAllItems ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>
      )}
      {/* Optional Add-ons */}
      {pkg.addons?.length > 0 && (
        <div className="mt-2 bg-white border-y border-gray-100 px-3.5 py-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 mb-2">
            Add-ons
          </p>
          <div className="divide-y divide-gray-100">
            {pkg.addons.map((addon, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-800 truncate">{addon.name}</p>
                  <p className="text-[11px] font-bold text-[#1B7A43]">
                    ₦{(addon.price ?? 0).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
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
                  className="w-7 h-7 rounded-full bg-[#1B7A43] text-white flex items-center justify-center shrink-0 active:scale-90 transition-transform"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Verified Foodstuff Reviews + Form */}
      {!isLivestock && (
        <>
          <VerifiedPackageReviewForm
            packageType="foodstuff_package"
            packageId={pkg.id}
            packageName={pkg.name}
            variantLabel={chosenVariant?.label || ''}
            eligibleOrderId={eligibleOrder?.id || null}
            eligibleOrder={eligibleOrder}
            onSuccess={() => setReviewRefreshKey((k) => k + 1)}
          />
          <PackageReviewsSection
            packageType="foodstuff_package"
            packageId={pkg.id}
            packageName={pkg.name}
            refreshKey={reviewRefreshKey}
          />
        </>
      )}
      {/* Permanent Sticky Bottom Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 px-3.5 py-2 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="max-w-md mx-auto flex items-center gap-2">
          {isLivestock ? (
            <button
              type="button"
              onClick={handleBuyOnce}
              className="w-full h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-98 transition-all"
            >
              <ShoppingBag className="w-4 h-4" /> Order Now • ₦{totalPrice.toLocaleString()}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowPlanModal(true)}
                className="flex-1 h-11 rounded-full bg-[#EBF6EF] hover:bg-[#dceee2] text-[#1B7A43] text-xs font-extrabold flex flex-col items-center justify-center leading-tight active:scale-98 transition-all px-2"
              >
                <span className="flex items-center gap-1">
                  <PiggyBank className="w-3.5 h-3.5 shrink-0" /> Pay Small-Small
                </span>
                <span className="text-[10px] font-bold opacity-85">
                  From ₦{suggestedFirstPayment.toLocaleString()}/
                  {frequency === 'weekly' ? 'wk' : 'day'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleBuyOnce}
                className="flex-1 h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-extrabold flex flex-col items-center justify-center leading-tight active:scale-98 transition-all px-2"
              >
                <span className="flex items-center gap-1">
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" /> Order Now
                </span>
                <span className="text-[10px] font-bold opacity-95">
                  ₦{totalPrice.toLocaleString()}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
      {/* Fullscreen Image Viewer */}
      {imageLightboxOpen && currentHeroImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setImageLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setImageLightboxOpen(false)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={currentHeroImage}
            alt={displayName}
            className="max-h-[85vh] max-w-full object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      {/* Pay Small-Small Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleStartPlan}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-1">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#1B7A43]">
                  <PiggyBank className="w-3.5 h-3.5" /> Pay Small-Small
                </span>
                <h3 className="text-base font-extrabold text-gray-900 leading-tight mt-0.5">
                  {displayName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="w-8 h-8 rounded-full bg-[#F4F7F5] hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                1. Plan Duration (Max 2 Months • Min ₦500/day)
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-[#F4F7F5] p-1 rounded-2xl">
                {[
                  { days: 14, label: '2 Weeks (14d)' },
                  { days: 30, label: '1 Month (30d)' },
                  { days: 60, label: '2 Months (60d)' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.days}
                    onClick={() => setDurationDays(opt.days)}
                    className={`py-2 rounded-xl text-[11px] font-bold transition-all ${
                      durationDays === opt.days
                        ? 'bg-[#1B7A43] text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {wasTimeReduced && (
                <p className="text-[10px] text-amber-800 bg-amber-50 rounded-xl px-3 py-1.5 mt-1.5">
                  Adjusted to <strong>{effectiveDays} days</strong> so your daily split stays at least{' '}
                  <strong>₦500/day</strong> with zero extra days.
                </p>
              )}
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                2. Payment Schedule
              </label>
              <div className="grid grid-cols-2 gap-1.5 bg-[#F4F7F5] p-1 rounded-2xl">
                {[
                  { key: 'daily', label: `Daily (${totalDays} days)` },
                  { key: 'weekly', label: `Weekly (${totalWeeks} wks)` },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.key}
                    onClick={() => setFrequency(opt.key)}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      frequency === opt.key
                        ? 'bg-[#1B7A43] text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-[#EBF6EF] p-3.5 space-y-2">
              <div className="text-center">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#1B7A43]">
                  First Payment Today
                </p>
                <p className="text-xl font-black text-[#0F3D24] leading-tight mt-0.5">
                  ₦{safeFirstDeposit.toLocaleString()}
                </p>
                {remainingAfterFirst > 0 ? (
                  <p className="text-xs font-bold text-[#1B7A43] mt-0.5">
                    Then ₦{splitAmount.toLocaleString()} / {splitUnitLabel} ({splitCount}{' '}
                    {splitUnitLabel}
                    {splitCount > 1 ? 's' : ''} left)
                  </p>
                ) : (
                  <p className="text-xs font-extrabold text-[#1B7A43] mt-0.5">
                    Paid in full today!
                  </p>
                )}
              </div>
              <div className="bg-white/80 rounded-xl p-2.5 space-y-1 text-[11px]">
                <div className="flex justify-between text-gray-600">
                  <span>Bundle Price</span>
                  <span className="font-semibold text-gray-900">
                    ₦{totalPrice.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Stock-Up Delivery Fee</span>
                  <span className="font-semibold text-gray-900">
                    {deliveryFee > 0 ? `₦${deliveryFee.toLocaleString()}` : 'FREE'}
                  </span>
                </div>
                <div className="flex justify-between text-gray-800 font-bold pt-1 border-t border-gray-200/70">
                  <span>Total Target (incl. Delivery)</span>
                  <span>₦{totalTarget.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[#1B7A43] font-bold">
                  <span>Remaining after ₦{safeFirstDeposit.toLocaleString()} today</span>
                  <span>₦{remainingAfterFirst.toLocaleString()}</span>
                </div>
              </div>
              <p className="text-[10px] text-[#0F3D24]/80 flex items-center justify-center gap-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1B7A43] shrink-0" />
                Price locked {effectiveDays} days • Delivers on {deliveryDate} (even if paid early)
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Pay Today (Min ₦500)
                </label>
                <input
                  type="number"
                  min={500}
                  max={totalTarget}
                  value={firstDeposit}
                  onChange={(e) => setFirstDeposit(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#F4F7F5] border-0 px-3 py-2.5 text-xs font-bold text-gray-900 focus:ring-2 focus:ring-[#1B7A43]"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Delivery Area
                </label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full rounded-xl bg-[#F4F7F5] border-0 px-3 py-2.5 text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-[#1B7A43]"
                >
                  <option value="island">Lagos Island</option>
                  <option value="mainland">Lagos Mainland</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3 text-[#1B7A43]" /> Scheduled Delivery
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  readOnly
                  className="w-full rounded-xl bg-[#F4F7F5] border-0 px-3 py-2.5 text-xs font-semibold text-gray-700 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1 mb-1">
                  <Phone className="w-3 h-3 text-[#1B7A43]" /> Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 123 4567"
                  className="w-full rounded-xl bg-[#F4F7F5] border-0 px-3 py-2.5 text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-[#1B7A43]"
                  required
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1 mb-1">
                <MapPin className="w-3 h-3 text-[#1B7A43]" /> Delivery Address & Landmark
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address & nearest landmark"
                className="w-full rounded-xl bg-[#F4F7F5] border-0 px-3 py-2.5 text-xs font-medium text-gray-900 focus:ring-2 focus:ring-[#1B7A43]"
                required
              />
            </div>
            {remainingAfterFirst > 0 && (
              <label className="flex items-center justify-between bg-[#F4F7F5] rounded-xl px-3 py-2.5 text-[11px] font-semibold text-gray-800 cursor-pointer">
                <span>
                  Auto-debit ₦{dailyDebitForPlan.toLocaleString()}/day from Grocery Wallet
                </span>
                <input
                  type="checkbox"
                  checked={autoDebit}
                  onChange={(e) => setAutoDebit(e.target.checked)}
                  className="w-4 h-4 accent-[#1B7A43] rounded"
                />
              </label>
            )}
            {walletBalance >= 500 && (
              <label className="flex items-center justify-between bg-[#EBF6EF] rounded-xl px-3 py-2.5 text-[11px] font-bold text-[#0F3D24] cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-[#1B7A43]" />
                  Use Wallet (₦{walletBalance.toLocaleString()})
                </span>
                <input
                  type="checkbox"
                  checked={useWalletForFirst}
                  onChange={(e) => setUseWalletForFirst(e.target.checked)}
                  className="w-4 h-4 accent-[#1B7A43] rounded"
                />
              </label>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(27,122,67,0.25)] active:scale-98 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Starting Plan...
                </>
              ) : (
                <>Start Plan • Pay ₦{safeFirstDeposit.toLocaleString()} Today</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
