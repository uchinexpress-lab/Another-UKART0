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
  const [showAllItems, setShowAllItems] = useState(false);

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
  const visibleItems = showAllItems ? pkg.items || [] : (pkg.items || []).slice(0, 4);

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
    <div className="pb-28">
      {/* Compact Image Header */}
      <div className="h-36 bg-muted">
        <Image
          src={pkg.image}
          alt={pkg.name}
          className="w-full h-36"
          fittingType="contain"
        />
      </div>

      <div className="px-4 pt-2.5">
        <div className="flex items-center gap-2 mb-1">
          {pkg.badge && <span className="uk-meta-chip">{pkg.badge}</span>}
          {pkg.delivery_time && (
            <span className="flex items-center gap-1 uk-meta ml-auto">
              <Clock className="w-3 h-3" /> {pkg.delivery_time}
            </span>
          )}
        </div>

        <h1 className="text-[16px] font-bold text-foreground leading-snug">{pkg.name}</h1>
        {pkg.description && <p className="text-xs text-muted-foreground mt-0.5">{pkg.description}</p>}

        <div className="flex items-center gap-2 mt-2">
          <span className="text-base font-bold text-retail">
            ₦{totalPrice.toLocaleString()}
          </span>
          {originalTotal > totalPrice && (
            <span className="text-[11px] text-muted-foreground line-through">
              ₦{originalTotal.toLocaleString()}
            </span>
          )}
          {savings > 0 && <span className="uk-meta-chip">Save ₦{savings.toLocaleString()}</span>}
        </div>

        {isLivestock && (
          <div className="mt-2.5 p-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-[11px] text-amber-900 font-medium">
            <Truck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              Dedicated Livestock Delivery Fee: <strong>₦{livestockDeliveryFee.toLocaleString()}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Compact Collapsible Ingredients Table */}
      {pkg.items?.length > 0 && (
        <div className="px-4 mt-3.5">
          <p className="uk-section-label mb-1.5">
            What&apos;s included · {itemCount} items
          </p>
          <div className="uk-card divide-y divide-border overflow-hidden">
            {visibleItems.map((item, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Check className="w-3 h-3 text-retail shrink-0" strokeWidth={2.5} />
                  <span className="text-xs text-foreground truncate">{item.name}</span>
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0 ml-2">
                  {item.quantity}
                </span>
              </div>
            ))}
            {pkg.items.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllItems((v) => !v)}
                className="w-full py-1.5 text-[11px] font-bold text-[#2E7D32] flex items-center justify-center gap-1 bg-muted/30"
              >
                {showAllItems ? 'Show less' : `Show all ${pkg.items.length} items`}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAllItems ? 'rotate-180' : ''}`} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compact Add-ons */}
      {pkg.addons?.length > 0 && (
        <div className="px-4 mt-3.5">
          <p className="uk-section-label mb-1.5">Suggested add-ons</p>
          <div className="uk-card divide-y divide-border overflow-hidden">
            {pkg.addons.map((addon, i) => (
              <div key={i} className="flex items-center justify-between px-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{addon.name}</p>
                  <p className="text-[11px] font-bold text-retail">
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
                  className="w-7 h-7 rounded-lg bg-retail flex items-center justify-center shrink-0 active:scale-90 transition-transform"
                >
                  <Plus className="w-3.5 h-3.5 text-retail-foreground" strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Sticky Action Bar */}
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
      {/* Inline Pay Small-Small Slide-Up Drawer */}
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

            {/* 1. Duration (1 or 2 Months, auto-capped so daily >= ₦500) */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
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
                        ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                        : 'bg-background text-foreground border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {wasTimeReduced && (
                <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 mt-1.5">
                  Adjusted to <strong>{effectiveDays} days</strong> so your daily split stays at least <strong>₦500/day</strong> with zero extra days.
                </p>
              )}
            </div>

            {/* 2. Daily or Weekly Split on Remaining Balance */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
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
                        ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                        : 'bg-background text-foreground border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Exact Remaining Balance Split Highlight */}
            <div className="rounded-xl bg-[#E8F5E9] border border-[#2E7D32]/25 p-2.5 text-center space-y-0.5">
              {remainingAfterFirst > 0 ? (
                <p className="text-base font-extrabold text-[#2E7D32]">
                  ₦{splitAmount.toLocaleString()}{' '}
                  <span className="text-[11px] font-bold">
                    / {frequency === 'weekly' ? 'week' : 'day'} ({splitCount} left)
                  </span>
                </p>
              ) : (
                <p className="text-sm font-extrabold text-[#2E7D32]">
                  Paid in full today!
                </p>
              )}
              <p className="text-[11px] text-gray-700">
                Total ₦{totalTarget.toLocaleString()} − First Deposit ₦{safeFirstDeposit.toLocaleString()} = <strong>₦{remainingAfterFirst.toLocaleString()} remaining</strong>
              </p>
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#2E7D32]" />
                Price locked {effectiveDays} days • Delivers 1–3 days after completion
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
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

            {remainingAfterFirst > 0 && (
              <label className="flex items-center justify-between text-[11px] font-medium text-foreground cursor-pointer">
                <span>Auto-debit ₦{dailyDebitForPlan.toLocaleString()}/day from Grocery Wallet</span>
                <input
                  type="checkbox"
                  checked={autoDebit}
                  onChange={(e) => setAutoDebit(e.target.checked)}
                  className="accent-[#2E7D32]"
                />
              </label>
            )}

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
                <>Start Plan • Pay ₦{safeFirstDeposit.toLocaleString()}</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
