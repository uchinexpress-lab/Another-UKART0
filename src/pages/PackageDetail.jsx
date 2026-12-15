import React, { useState, useEffect } from 'react';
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
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import MealKitDetail from '@/components/package/MealKitDetail';
import { Image } from '@/components/ui/image';
import { getStockUpDeliveryFee } from '@/lib/stockUpDelivery';
import { toast } from '@/components/ui/use-toast';

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';

function addDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function PackageDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [pkg, setPkg] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAllItems, setShowAllItems] = useState(true);

  // Pay Small-Small Drawer State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [durationMonths, setDurationMonths] = useState(1);
  const [frequency, setFrequency] = useState('daily');
  const [zone, setZone] = useState('island');
  const [firstDeposit, setFirstDeposit] = useState(500);
  const [autoDebit, setAutoDebit] = useState(true);
  const [deliveryDate, setDeliveryDate] = useState(addDaysISO(32));
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [phone, setPhone] = useState('');
  const [useWalletForFirst, setUseWalletForFirst] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      base44.entities.Package.get(id),
      base44.auth.me().catch(() => null),
    ]).then(([p, me]) => {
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
      setLoading(false);
    });
  }, [id]);
  const totalPrice = pkg?.total_price ?? pkg?.starting_price ?? 0;
  const deliveryFee = getStockUpDeliveryFee(totalPrice);
  const totalTarget = totalPrice + deliveryFee;

  // Enforce >= ₦500/day rule: automatically reduce max days if totalTarget / 500 < selected days
  const requestedDays = durationMonths === 2 ? 60 : 30;
  const maxAllowedDays = totalTarget > 0 ? Math.max(1, Math.floor(totalTarget / 500)) : 30;
  const effectiveDays = Math.min(requestedDays, maxAllowedDays);
  const wasTimeReduced = effectiveDays < requestedDays;

  // Calculate split strictly on the remaining balance after today's first deposit
  const safeFirstDeposit = Math.min(Math.max(500, Number(firstDeposit) || 500), totalTarget);
  const remainingAfterFirst = Math.max(0, totalTarget - safeFirstDeposit);
  const remainingDays = Math.max(1, effectiveDays - 1);
  const remainingWeeks = Math.max(1, Math.ceil(remainingDays / 7));
  const splitCount = frequency === 'weekly' ? remainingWeeks : remainingDays;
  const splitAmount =
    remainingAfterFirst === 0
      ? 0
      : Math.max(500, Math.ceil(remainingAfterFirst / splitCount));
  const dailyDebitForPlan =
    remainingAfterFirst === 0
      ? 0
      : Math.max(500, Math.ceil(remainingAfterFirst / remainingDays));

  useEffect(() => {
    setDeliveryDate(addDaysISO(effectiveDays + 2));
  }, [effectiveDays]);

  useEffect(() => {
    if (totalTarget > 0 && effectiveDays > 0) {
      const initialSuggested = Math.max(500, Math.ceil(totalTarget / effectiveDays));
      setFirstDeposit(Math.min(initialSuggested, totalTarget));
    }
  }, [totalTarget, effectiveDays]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex justify-center items-center p-8">
        <div className="w-7 h-7 border-[3px] border-gray-200 border-t-[#1B7A43] rounded-full animate-spin" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] p-8 text-center text-sm text-gray-500">
        Package not found
      </div>
    );
  }

  if (pkg.group === 'meal_kits') {
    return <MealKitDetail pkg={pkg} />;
  }

  const isLivestock = pkg.group === 'livestock';
  const livestockDeliveryFee = Number(pkg.delivery_fee || 0);
  const originalTotal = pkg.original_total ?? 0;
  const itemCount = pkg.item_count ?? pkg.items?.length ?? 0;
  const savings = originalTotal - totalPrice;
  const walletBalance = Number(user?.wallet_balance || 0);
  const visibleItems = showAllItems ? pkg.items || [] : (pkg.items || []).slice(0, 6);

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

  const handleStartPlan = async (e) => {
    e.preventDefault();
    if (!user?.id) {
      toast({ title: 'Please sign in to start a Stock-Up Plan' });
      navigate('/profile');
      return;
    }
    if (!address.trim() || !phone.trim()) {
      toast({ title: 'Please enter your delivery address and phone number', variant: 'destructive' });
      return;
    }
    if (Number(firstDeposit) < 500) {
      toast({ title: 'Minimum deposit is ₦500', variant: 'destructive' });
      return;
    }
    if (useWalletForFirst && walletBalance < Number(firstDeposit)) {
      toast({ title: 'Insufficient Grocery Wallet balance', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      const depositAmt = Math.min(Number(firstDeposit), totalTarget);
      const lockUntil = new Date();
      lockUntil.setDate(lockUntil.getDate() + effectiveDays);
      const graceUntil = new Date();
      graceUntil.setDate(graceUntil.getDate() + effectiveDays + 15);
      const createdPlan = await base44.entities.StockUpPlan.create({
        user_id: user.id,
        customer_email: user.email,
        customer_name: user.full_name || 'Ukart Customer',
        customer_phone: phone.trim(),
        package_id: String(pkg.id),
        package_name: pkg.name,
        package_image: pkg.image || '',
        size_label: '',
        package_price: totalPrice,
        delivery_zone: zone,
        delivery_fee: deliveryFee,
        total_target: totalTarget,
        amount_paid: useWalletForFirst ? depositAmt : 0,
        daily_debit_amount: dailyDebitForPlan,
        auto_debit_enabled: autoDebit,
        estimated_delivery_date: deliveryDate,
        delivery_address: address.trim(),
        landmark: landmark.trim(),
        price_lock_until: lockUntil.toISOString(),
        grace_until: graceUntil.toISOString(),
        status: 'active',
      });
      const planId = createdPlan?.id;
      if (useWalletForFirst) {
        await base44.entities.User.update(user.id, {
          wallet_balance: walletBalance - depositAmt,
        });
        if (depositAmt >= totalTarget) {
          await base44.auth._supabase.rpc('run_daily_stock_up_autodebit');
        }
        toast({ title: 'Stock-Up Plan started & price locked!' });
        setShowPlanModal(false);
        navigate('/stock-up');
        return;
      }
      const initRes = await base44.functions.invoke('stock-up-wallet', {
        action: 'initialize',
        amount: depositAmt,
        email: user.email,
        planId,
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
          setShowPlanModal(false);
          navigate('/stock-up');
        },
        callback: function (resp) {
          base44.functions
            .invoke('stock-up-wallet', {
              action: 'verify',
              reference: resp.reference || initRes.reference,
              planId,
            })
            .catch(() => {})
            .finally(() => {
              toast({ title: 'First deposit confirmed! Package price locked.' });
              setShowPlanModal(false);
              navigate('/stock-up');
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
    <div className="min-h-screen bg-[#F7F8FA] pb-28">
      {/* Full-View Hero Image Stage */}
      <div className="relative h-52 bg-gradient-to-b from-[#EBF4EE] to-[#F4F7F5] px-4 pt-3 pb-7 flex items-center justify-center">
        <Image
          src={pkg.image}
          alt={pkg.name}
          className="w-full h-full object-contain drop-shadow-sm"
          fittingType="contain"
        />
      </div>

      {/* Curved White Main Sheet Overlapping Hero */}
      <div className="-mt-5 relative z-10 bg-white rounded-t-3xl px-4 pt-5 pb-4 shadow-[0_-4px_20px_rgba(15,61,36,0.04)]">
        {/* Top Meta Row */}
        <div className="flex items-center gap-2 mb-2">
          {pkg.badge ? (
            <span className="bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              {pkg.badge}
            </span>
          ) : (
            <span className="bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              Curated Bundle
            </span>
          )}
          {pkg.delivery_time && (
            <span className="flex items-center gap-1 text-[11px] text-gray-500 ml-auto font-medium">
              <Clock className="w-3.5 h-3.5 text-[#1B7A43]" /> {pkg.delivery_time}
            </span>
          )}
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-[19px] font-extrabold text-gray-900 leading-snug tracking-tight">
          {pkg.name}
        </h1>
        {pkg.description && (
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            {pkg.description}
          </p>
        )}

        {/* Price & Savings Row */}
        <div className="flex items-center gap-2.5 mt-3 pt-3 border-t border-gray-100">
          <span className="text-xl font-extrabold text-gray-900">
            ₦{totalPrice.toLocaleString()}
          </span>
          {originalTotal > totalPrice && (
            <span className="text-xs text-gray-400 line-through">
              ₦{originalTotal.toLocaleString()}
            </span>
          )}
          {savings > 0 && (
            <span className="ml-auto bg-[#EBF6EF] text-[#1B7A43] text-[11px] font-bold px-2.5 py-1 rounded-full">
              Save ₦{savings.toLocaleString()}
            </span>
          )}
        </div>

        {/* Livestock Delivery Notice */}
        {isLivestock && (
          <div className="mt-3 p-3 rounded-2xl bg-amber-50/80 border border-amber-200/70 flex items-center gap-2.5 text-xs text-amber-900 font-medium">
            <Truck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Dedicated Livestock Delivery Fee:{' '}
              <strong>₦{livestockDeliveryFee.toLocaleString()}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Included Items Card */}
      {pkg.items?.length > 0 && (
        <div className="px-4 mt-3">
          <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)]">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                What&apos;s Included
              </p>
              <span className="text-[11px] font-bold text-[#1B7A43] bg-[#EBF6EF] px-2 py-0.5 rounded-full">
                {itemCount} items
              </span>
            </div>

            <div className="divide-y divide-gray-100">
              {visibleItems.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2 first:pt-0.5 last:pb-0.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-4 h-4 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 text-[#1B7A43]" strokeWidth={3} />
                    </span>
                    <span className="text-[13px] font-medium text-gray-800 truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-gray-600 bg-[#F4F6F5] px-2 py-0.5 rounded-md shrink-0 ml-2">
                    {item.quantity}
                  </span>
                </div>
              ))}
            </div>

            {pkg.items.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllItems((v) => !v)}
                className="w-full mt-2.5 py-2 rounded-xl text-xs font-bold text-[#1B7A43] bg-[#F4F7F5] hover:bg-[#EBF6EF] flex items-center justify-center gap-1 transition-colors"
              >
                {showAllItems ? 'Show fewer items' : `Show all ${pkg.items.length} items`}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    showAllItems ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pay Small-Small Value Highlight Card (Fills Lower Space Purposefully) */}
      {!isLivestock && (
        <div className="px-4 mt-3">
          <div
            onClick={() => setShowPlanModal(true)}
            className="bg-gradient-to-br from-[#0F3D24] to-[#1B7A43] rounded-2xl p-4 text-white shadow-[0_6px_20px_rgba(15,61,36,0.14)] cursor-pointer active:scale-[0.99] transition-transform"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1 bg-white/15 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full mb-1.5">
                  <Sparkles className="w-3 h-3" /> Price-Lock Installments
                </div>
                <h3 className="text-sm font-extrabold leading-snug">
                  Lock this price from ₦{dailyDebitForPlan.toLocaleString()}/day
                </h3>
                <p className="text-[11px] text-white/80 mt-0.5 leading-relaxed">
                  Start with ₦{safeFirstDeposit.toLocaleString()} today. Your bundle price stays protected against market inflation for {effectiveDays} days.
                </p>
              </div>
              <span className="w-8 h-8 rounded-full bg-white text-[#0F3D24] flex items-center justify-center shrink-0 mt-1">
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Optional Add-ons */}
      {pkg.addons?.length > 0 && (
        <div className="px-4 mt-3">
          <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
              Suggested Add-ons
            </p>
            <div className="divide-y divide-gray-100">
              {pkg.addons.map((addon, i) => (
                <div key={i} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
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
        </div>
      )}

      {/* Clean Sticky Bottom Action Bar */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-100 px-4 pt-2.5"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        <div className="max-w-md mx-auto">
          {isLivestock ? (
            <button
              type="button"
              onClick={handleBuyOnce}
              className="w-full h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(27,122,67,0.25)] active:scale-98 transition-all"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Cart • ₦{totalPrice.toLocaleString()}
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 w-full">
              <button
                type="button"
                onClick={handleBuyOnce}
                className="h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(27,122,67,0.22)] active:scale-95 transition-all"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" /> Buy Once
              </button>
              <button
                type="button"
                onClick={() => setShowPlanModal(true)}
                className="h-11 rounded-full bg-[#EBF6EF] hover:bg-[#dceee2] text-[#1B7A43] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <PiggyBank className="w-4 h-4 shrink-0" /> Pay Small-Small
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Inline Pay Small-Small Slide-Up Drawer */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <form
            onSubmit={handleStartPlan}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-4 space-y-3 border-t sm:border border-gray-100 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[#1B7A43]">
                <PiggyBank className="w-4 h-4" />
                <h3 className="text-sm font-bold text-gray-900">
                  Pay Small-Small • {pkg.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="p-1.5 rounded-full bg-gray-100 text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Duration */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                1. Plan Duration (Max 2 Months • Min ₦500/day)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { months: 1, label: '1 Month (30 Days)' },
                  { months: 2, label: '2 Months (60 Days)' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.months}
                    onClick={() => setDurationMonths(opt.months)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      durationMonths === opt.months
                        ? 'bg-[#1B7A43] text-white border-[#1B7A43]'
                        : 'bg-gray-50 text-gray-800 border-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {wasTimeReduced && (
                <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 mt-1.5">
                  Adjusted to <strong>{effectiveDays} days</strong> so your daily split stays at least{' '}
                  <strong>₦500/day</strong> with zero extra days.
                </p>
              )}
            </div>

            {/* 2. Daily or Weekly Split */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                2. Remaining Balance Split
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'daily', label: `Daily (${remainingDays} days left)` },
                  { key: 'weekly', label: `Weekly (${remainingWeeks} wks left)` },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.key}
                    onClick={() => setFrequency(opt.key)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      frequency === opt.key
                        ? 'bg-[#1B7A43] text-white border-[#1B7A43]'
                        : 'bg-gray-50 text-gray-800 border-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Exact Remaining Balance Split Highlight */}
            <div className="rounded-xl bg-[#EBF6EF] p-2.5 text-center space-y-0.5">
              {remainingAfterFirst > 0 ? (
                <p className="text-base font-extrabold text-[#1B7A43]">
                  ₦{splitAmount.toLocaleString()}{' '}
                  <span className="text-[11px] font-bold">
                    / {frequency === 'weekly' ? 'week' : 'day'} ({splitCount} left)
                  </span>
                </p>
              ) : (
                <p className="text-sm font-extrabold text-[#1B7A43]">Paid in full today!</p>
              )}
              <p className="text-[11px] text-gray-700">
                Total ₦{totalTarget.toLocaleString()} − First Deposit ₦
                {safeFirstDeposit.toLocaleString()} ={' '}
                <strong>₦{remainingAfterFirst.toLocaleString()} remaining</strong>
              </p>
              <p className="text-[10px] text-gray-500 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#1B7A43]" />
                Price locked {effectiveDays} days • Delivers 1–3 days after completion
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                  First Deposit (Min ₦500)
                </label>
                <input
                  type="number"
                  min={500}
                  max={totalTarget}
                  value={firstDeposit}
                  onChange={(e) => setFirstDeposit(Number(e.target.value))}
                  className="uk-input py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                  Delivery Area
                </label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="uk-input py-2 text-xs"
                >
                  <option value="island">Lagos Island</option>
                  <option value="mainland">Lagos Mainland</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3" /> Est. Delivery (1–3d after)
                </label>
                <input
                  type="date"
                  min={addDaysISO(1)}
                  max={addDaysISO(effectiveDays + 15)}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="uk-input py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1 mb-1">
                  <Phone className="w-3 h-3" /> Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 123 4567"
                  className="uk-input py-2 text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1 mb-1">
                <MapPin className="w-3 h-3" /> Delivery Address & Landmark
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address & nearest landmark"
                className="uk-input py-2 text-xs"
                required
              />
            </div>

            {remainingAfterFirst > 0 && (
              <label className="flex items-center justify-between text-[11px] font-medium text-gray-800 cursor-pointer">
                <span>
                  Auto-debit ₦{dailyDebitForPlan.toLocaleString()}/day from Grocery Wallet
                </span>
                <input
                  type="checkbox"
                  checked={autoDebit}
                  onChange={(e) => setAutoDebit(e.target.checked)}
                  className="accent-[#1B7A43]"
                />
              </label>
            )}

            {walletBalance >= 500 && (
              <label className="flex items-center justify-between bg-[#F4F7F5] rounded-xl p-2 text-[11px] font-semibold cursor-pointer">
                <span className="flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-[#1B7A43]" />
                  Use Wallet (₦{walletBalance.toLocaleString()})
                </span>
                <input
                  type="checkbox"
                  checked={useWalletForFirst}
                  onChange={(e) => setUseWalletForFirst(e.target.checked)}
                  className="accent-[#1B7A43]"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Starting Plan...
                </>
              ) : (
                <>Start Plan • Pay ₦{safeFirstDeposit.toLocaleString()}</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
