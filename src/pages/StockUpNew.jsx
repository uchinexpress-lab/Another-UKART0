import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getStockUpDeliveryFee } from '@/lib/stockUpDelivery';
import { toast } from '@/components/ui/use-toast';
import {
  ArrowLeft,
  ShieldCheck,
  Calendar,
  Truck,
  MapPin,
  Phone,
  Loader2,
  PiggyBank,
  Wallet,
} from 'lucide-react';

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';

function defaultDeliveryDate() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().split('T')[0];
}

function minDeliveryDate() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().split('T')[0];
}

function maxDeliveryDate() {
  const d = new Date();
  d.setDate(d.getDate() + 45);
  return d.toISOString().split('T')[0];
}

export default function StockUpNew() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pkg, setPkg] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [zone, setZone] = useState('island');
  const [dailyAmount, setDailyAmount] = useState(1000);
  const [firstDeposit, setFirstDeposit] = useState(1000);
  const [autoDebit, setAutoDebit] = useState(true);
  const [deliveryDate, setDeliveryDate] = useState(defaultDeliveryDate());
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [phone, setPhone] = useState('');
  const [useWalletForFirst, setUseWalletForFirst] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [pkgs, me] = await Promise.all([
          base44.entities.Package.list(),
          base44.auth.me().catch(() => null),
        ]);
        const found = (pkgs || []).find((p) => String(p.id) === String(id));
        setPkg(found || null);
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
      } catch {}
      setLoading(false);
    })();
  }, [id]);
  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="w-7 h-7 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="uk-page text-center py-12">
        <p className="text-sm text-muted-foreground mb-4">Package not found.</p>
        <Link to="/packages" className="uk-btn inline-block px-6">
          Browse Packages
        </Link>
      </div>
    );
  }

  const sizes = Array.isArray(pkg.sizes) && pkg.sizes.length > 0 ? pkg.sizes : null;
  const activeSize = sizes ? sizes[selectedSizeIdx] || sizes[0] : null;
  const packagePrice = Number(activeSize?.price ?? pkg.starting_price ?? pkg.total_price ?? 0);
  const deliveryFee = getStockUpDeliveryFee(packagePrice);
  const totalTarget = packagePrice + deliveryFee;
  const walletBalance = Number(user?.wallet_balance || 0);
  const estimatedDays = dailyAmount > 0 ? Math.ceil(totalTarget / dailyAmount) : 30;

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
      toast({ title: 'Minimum starting deposit is ₦500', variant: 'destructive' });
      return;
    }
    if (useWalletForFirst && walletBalance < Number(firstDeposit)) {
      toast({ title: 'Insufficient Grocery Wallet balance', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      const depositAmt = Math.min(Number(firstDeposit), totalTarget);

      // 1. Create the Stock-Up Plan in Supabase
      const createdPlan = await base44.entities.StockUpPlan.create({
        user_id: user.id,
        customer_email: user.email,
        customer_name: user.full_name || 'Ukart Customer',
        customer_phone: phone.trim(),
        package_id: String(pkg.id),
        package_name: pkg.name,
        package_image: pkg.image || '',
        size_label: activeSize?.label || activeSize?.name || '',
        package_price: packagePrice,
        delivery_zone: zone,
        delivery_fee: deliveryFee,
        total_target: totalTarget,
        amount_paid: useWalletForFirst ? depositAmt : 0,
        daily_debit_amount: Number(dailyAmount) || 1000,
        auto_debit_enabled: autoDebit,
        estimated_delivery_date: deliveryDate,
        delivery_address: address.trim(),
        landmark: landmark.trim(),
        status: 'active',
      });

      const planId = createdPlan?.id;

      // 2A. If paying first deposit from Grocery Wallet
      if (useWalletForFirst) {
        await base44.entities.User.update(user.id, {
          wallet_balance: walletBalance - depositAmt,
        });
        toast({ title: 'Stock-Up Plan started & price locked!' });
        navigate('/stock-up');
        return;
      }

      // 2B. Otherwise collect first deposit via Paystack popup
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
          navigate('/stock-up');
        },
        callback: async (resp) => {
          await base44.functions.invoke('stock-up-wallet', {
            action: 'verify',
            reference: resp.reference || initRes.reference,
            planId,
          });
          toast({ title: 'First deposit confirmed! Package price locked for 30 days.' });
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
    <form onSubmit={handleStartPlan} className="uk-page space-y-4 pb-10">
      <Link
        to="/packages"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Packages
      </Link>

      {/* Header Card */}
      <div className="uk-card p-4 space-y-2">
        <div className="flex items-center gap-2 text-[#2E7D32] text-xs font-bold">
          <PiggyBank className="w-4 h-4" />
          <span>UKART PAY SMALL-SMALL STOCK-UP</span>
        </div>
        <h1 className="uk-title text-lg">{pkg.name}</h1>
        <p className="text-xs text-muted-foreground">{pkg.description}</p>

        {sizes && (
          <div className="pt-2">
            <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1.5">
              Select Package Size
            </label>
            <div className="flex flex-wrap gap-2">
              {sizes.map((sz, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setSelectedSizeIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    selectedSizeIdx === idx
                      ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                      : 'bg-background text-foreground border-border'
                  }`}
                >
                  {sz.label || sz.name} • ₦{Number(sz.price || 0).toLocaleString()}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Upfront Price & Delivery Breakdown */}
      <div className="uk-card p-4 space-y-2 bg-[#F1F8F1]/60 border-[#2E7D32]/20">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Locked Package Price (30 Days)</span>
          <span className="font-bold text-foreground">₦{packagePrice.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-[#2E7D32]" /> Flat Delivery Fee (Upfront)
          </span>
          <span className="font-bold text-foreground">₦{deliveryFee.toLocaleString()}</span>
        </div>
        <div className="border-t border-border pt-2 flex justify-between items-center">
          <span className="text-xs font-bold text-foreground">Total Stock-Up Target</span>
          <span className="text-base font-extrabold text-[#2E7D32]">
            ₦{totalTarget.toLocaleString()}
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-1">
          <ShieldCheck className="w-4 h-4 text-[#2E7D32] shrink-0" />
          Price locked for 30 days + 15-day grace period. At Day 45, goods are delivered matching your paid balance.
        </p>
      </div>

      {/* Daily Auto-Debit & Starting Deposit */}
      <div className="uk-card p-4 space-y-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1.5">
            Daily Auto-Debit Pace (From Grocery Wallet)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[500, 1000, 2000, 5000].map((amt) => (
              <button
                type="button"
                key={amt}
                onClick={() => {
                  setDailyAmount(amt);
                  setFirstDeposit(amt);
                }}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  dailyAmount === amt
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                    : 'bg-background text-foreground border-border'
                }`}
              >
                ₦{amt.toLocaleString()}/day
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1.5">
            At ₦{dailyAmount.toLocaleString()}/day, you will complete this basket in ~{estimatedDays} days.
          </p>
        </div>

        <label className="flex items-center justify-between pt-1 cursor-pointer">
          <span className="text-xs font-semibold text-foreground">
            Auto-debit daily at 7:00 AM when wallet has funds
          </span>
          <input
            type="checkbox"
            checked={autoDebit}
            onChange={(e) => setAutoDebit(e.target.checked)}
            className="w-4 h-4 accent-[#2E7D32]"
          />
        </label>

        <div>
          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1">
            First Deposit Today (Min. ₦500)
          </label>
          <input
            type="number"
            min={500}
            max={totalTarget}
            value={firstDeposit}
            onChange={(e) => setFirstDeposit(Number(e.target.value))}
            className="uk-input"
            required
          />
        </div>

        {walletBalance >= 500 && (
          <label className="flex items-center justify-between bg-secondary/60 rounded-xl p-3 cursor-pointer">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-[#2E7D32]" />
              Pay first deposit from Wallet (₦{walletBalance.toLocaleString()})
            </span>
            <input
              type="checkbox"
              checked={useWalletForFirst}
              onChange={(e) => setUseWalletForFirst(e.target.checked)}
              className="w-4 h-4 accent-[#2E7D32]"
            />
          </label>
        )}
      </div>

      {/* Delivery Zone, Date & Address */}
      <div className="uk-card p-4 space-y-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1.5">
            Delivery Area
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'island', label: 'Lagos Island' },
              { key: 'mainland', label: 'Lagos Mainland' },
            ].map((z) => (
              <button
                type="button"
                key={z.key}
                onClick={() => setZone(z.key)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  zone === z.key
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                    : 'bg-background text-foreground border-border'
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1 mb-1">
            <Calendar className="w-3.5 h-3.5" /> Estimated Delivery Date
          </label>
          <input
            type="date"
            min={minDeliveryDate()}
            max={maxDeliveryDate()}
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            className="uk-input"
            required
          />
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1 mb-1">
            <MapPin className="w-3.5 h-3.5" /> Delivery Street Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 14 Adeola Odeku Street, VI or 12 Herbert Macaulay, Yaba"
            className="uk-input"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1">
            Nearest Landmark
          </label>
          <input
            type="text"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="e.g. Beside Zenith Bank"
            className="uk-input"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-muted-foreground flex items-center gap-1 mb-1">
            <Phone className="w-3.5 h-3.5" /> Phone Number
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 0803 123 4567"
            className="uk-input"
            required
          />
        </div>
      </div>

      <button type="submit" disabled={submitting} className="uk-btn">
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Starting Plan...
          </>
        ) : (
          <>Start Stock-Up Plan • Pay ₦{Number(firstDeposit || 0).toLocaleString()}</>
        )}
      </button>
    </form>
  );
}
