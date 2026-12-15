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

  // Pay Small-Small Drawer State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [durationMonths, setDurationMonths] = useState(1);
  const [frequency, setFrequency] = useState('daily');
  const [zone, setZone] = useState('island');
  const [firstDeposit, setFirstDeposit] = useState(1000);
  const [autoDebit, setAutoDebit] = useState(true);
  const [deliveryDate, setDeliveryDate] = useState(addDaysISO(30));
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
  const totalDays = durationMonths === 2 ? 60 : 30;
  const totalInstallments = frequency === 'weekly' ? (durationMonths === 2 ? 8 : 4) : totalDays;
  const splitAmount = totalTarget > 0 ? Math.max(500, Math.ceil(totalTarget / totalInstallments)) : 1000;
  const dailyEquivalent = frequency === 'weekly' ? Math.ceil(splitAmount / 7) : splitAmount;

  useEffect(() => {
    if (splitAmount >= 500) setFirstDeposit(splitAmount);
  }, [splitAmount]);

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="w-7 h-7 border-4 border-gray-200 border-t-[#2E7D32] rounded-full animate-spin" />
      </div>
    );
  }

  if (!pkg) {
    return <div className="p-8 text-center text-sm text-muted-foreground">Package not found</div>;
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
      lockUntil.setDate(lockUntil.getDate() + totalDays);
      const graceUntil = new Date();
      graceUntil.setDate(graceUntil.getDate() + totalDays + 15);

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
        daily_debit_amount: dailyEquivalent,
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
        onClose: () => {
          setSubmitting(false);
          setShowPlanModal(false);
          navigate('/stock-up');
        },
        callback: async (resp) => {
          await base44.functions.invoke('stock-up-wallet', {
            action: 'verify',
            reference: resp.reference || initRes.reference,
            planId,
          });
          toast({ title: 'First deposit confirmed! Package price locked.' });
          setShowPlanModal(false);
          navigate('/stock-up');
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
    <div className="pb-28 bg-background">
      {/* Package image */}
      <div className="relative h-44 sm:h-56 overflow-hidden bg-[#E8F5E9]">
        <Image
          src={pkg.image}
          alt={pkg.name}
          className="w-full h-full"
          fittingType="cover"
        />
        {pkg.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#1B5E20] shadow-sm">
            {pkg.badge}
          </span>
        )}
      </div>

      <div className="px-4 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground leading-tight">{pkg.name}</h1>
            {pkg.description && (
              <p className="mt-1 text-sm leading-snug text-muted-foreground">{pkg.description}</p>
            )}
          </div>
          {pkg.delivery_time && (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
              <Clock className="h-3.5 w-3.5" /> {pkg.delivery_time}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F8F1] px-3 py-1.5 text-xs font-semibold text-[#256D2B]">
            <ShoppingBag className="h-3.5 w-3.5" /> {itemCount} items included
          </span>
          {!isLivestock && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F8F1] px-3 py-1.5 text-xs font-semibold text-[#256D2B]">
              <PiggyBank className="h-3.5 w-3.5" /> Pay Small-Small available
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#D9EEDB] bg-[#F0F8F0] px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold text-[#477B4A]">Package price</p>
            <p className="text-2xl font-extrabold tracking-tight text-[#23752B]">₦{totalPrice.toLocaleString()}</p>
          </div>
          {savings > 0 && (
            <span className="rounded-full bg-[#DDF1DE] px-3 py-2 text-xs font-bold text-[#23752B]">
              Save ₦{savings.toLocaleString()}
            </span>
          )}
        </div>

        {isLivestock && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            <Truck className="h-4 w-4 shrink-0 text-amber-700" />
            <span>Dedicated Livestock Delivery Fee: <strong>₦{livestockDeliveryFee.toLocaleString()}</strong></span>
          </div>
        )}
      </div>

      {/* Package items: text-only rows */}
      {pkg.items?.length > 0 && (
        <section className="px-4 mt-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-foreground">What&apos;s Included</h2>
            <span className="text-xs font-semibold text-muted-foreground">{itemCount} items</span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm divide-y divide-border/70">
            {pkg.items.map((item, i) => (
              <div key={item.id || `${item.name}-${i}`} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E8F5E9]">
                    <Check className="h-3.5 w-3.5 text-[#2E7D32]" strokeWidth={2.8} />
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">{item.name}</span>
                </div>
                {item.quantity && (
                  <span className="shrink-0 rounded-full bg-[#F1F8F1] px-2.5 py-1 text-xs font-bold text-[#256D2B]">
                    {item.quantity}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional add-ons */}
      {pkg.addons?.length > 0 && (
        <section className="px-4 mt-4">
          <div className="mb-2">
            <h2 className="text-base font-extrabold text-foreground">
              Add-Ons <span className="text-xs font-medium text-muted-foreground">(Optional)</span>
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Complete your package with these extras.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#DDEEDD] bg-[#F6FBF6] divide-y divide-[#E3F0E3]">
            {pkg.addons.map((addon, i) => (
              <div key={i} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{addon.name}</p>
                  <p className="text-xs font-bold text-[#2E7D32]">₦{(addon.price ?? 0).toLocaleString()}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addItem({
                    id: `addon-${pkg.id}-${i}`,
                    name: addon.name,
                    price: addon.price ?? 0,
                    image: pkg.image,
                    unit: '1 pack',
                  })}
                  aria-label={`Add ${addon.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2E7D32] text-white active:scale-90 transition-transform"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom sticky action bar */}
      <div
        className="uk-cta"
        style={{ bottom: 0, paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}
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
              onClick={() => setShowPlanModal(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E8F5E9] text-[#1B5E20] border border-[#2E7D32]/30 text-xs font-bold py-2.5 px-3 active:scale-95 transition-transform"
            >
              <PiggyBank className="w-4 h-4 shrink-0" /> Pay Small-Small
            </button>
          </div>
        )}
      </div>

      {/* Pay Small-Small drawer */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <form
            onSubmit={handleStartPlan}
            className="bg-card w-full max-w-md rounded-t-3xl sm:rounded-2xl p-4 space-y-3 border-t sm:border border-border max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[#2E7D32]">
                <PiggyBank className="w-4 h-4" />
                <h3 className="text-sm font-bold text-foreground">Pay Small-Small • {pkg.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="p-1 rounded-full bg-muted text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                1. Plan Duration (Max 2 Months)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { months: 1, label: '1 Month (30 Days)' },
                  { months: 2, label: '2 Months (60 Days)' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.months}
                    onClick={() => {
                      setDurationMonths(opt.months);
                      setDeliveryDate(addDaysISO(opt.months === 2 ? 60 : 30));
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      durationMonths === opt.months
                        ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                        : 'bg-background text-foreground border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                2. Payment Split
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'daily', label: `Daily (${totalDays} days)` },
                  { key: 'weekly', label: `Weekly (${durationMonths * 4} weeks)` },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.key}
                    onClick={() => setFrequency(opt.key)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      frequency === opt.key
                        ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                        : 'bg-background text-foreground border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#E8F5E9] border border-[#2E7D32]/25 p-2.5 text-center space-y-0.5">
              <p className="text-base font-extrabold text-[#2E7D32]">
                ₦{splitAmount.toLocaleString()}{' '}
                <span className="text-[11px] font-bold">
                  / {frequency === 'weekly' ? 'week' : 'day'}
                </span>
              </p>
              <p className="text-[11px] text-gray-700">
                Package ₦{totalPrice.toLocaleString()} + Delivery ₦{deliveryFee.toLocaleString()} = <strong>₦{totalTarget.toLocaleString()}</strong>
              </p>
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#2E7D32]" />
                Price locked {totalDays} days + 15-day grace roundup
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                  First Deposit (₦)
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
                <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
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
                <label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1 mb-1">
                  <Calendar className="w-3 h-3" /> Est. Delivery
                </label>
                <input
                  type="date"
                  min={addDaysISO(7)}
                  max={addDaysISO(totalDays + 15)}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="uk-input py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1 mb-1">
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
              <label className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1 mb-1">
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

            <label className="flex items-center justify-between text-[11px] font-medium text-foreground cursor-pointer">
              <span>Auto-debit ₦{dailyEquivalent.toLocaleString()}/day from Grocery Wallet</span>
              <input
                type="checkbox"
                checked={autoDebit}
                onChange={(e) => setAutoDebit(e.target.checked)}
                className="accent-[#2E7D32]"
              />
            </label>

            {walletBalance >= 500 && (
              <label className="flex items-center justify-between bg-secondary/60 rounded-xl p-2 text-[11px] font-semibold cursor-pointer">
                <span className="flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-[#2E7D32]" />
                  Use Wallet (₦{walletBalance.toLocaleString()})
                </span>
                <input
                  type="checkbox"
                  checked={useWalletForFirst}
                  onChange={(e) => setUseWalletForFirst(e.target.checked)}
                  className="accent-[#2E7D32]"
                />
              </label>
            )}

            <button type="submit" disabled={submitting} className="uk-btn py-2.5 text-xs">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Starting Plan...
                </>
              ) : (
                <>Start Plan • Pay ₦{Number(firstDeposit || 0).toLocaleString()}</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}