import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AddressAutocomplete from '@/components/checkout/AddressAutocomplete';
import AddressPickerMap from '@/components/delivery/AddressPickerMap';
import { useCart } from '@/context/CartContext';
import { base44 } from '@/api/base44Client';
import { Clock, MapPin, Navigation, Phone, User, Loader2, ShoppingBag, Tag, History, X, CreditCard, Lock, Truck, Wallet } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import { getServiceFee } from '@/lib/fees';
import {
  getDeliveryFee,
  getDeliveryBase,
  getDeliveryDiscountPercent,
  resolveDeliverySettings,
} from '@/lib/delivery';
import { useLocation } from '@/context/LocationContext';
import { isValidNigerianPhone } from '@/lib/phoneValidation';

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';
let paystackScriptPromise = null;

function loadPaystackScript() {
  if (paystackScriptPromise) return paystackScriptPromise;
  if (window.PaystackPop) return Promise.resolve();
  paystackScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://' + 'js.paystack.co/v1/inline.js';
    script.onload = () => resolve();
    script.onerror = () => {
      paystackScriptPromise = null;
      reject(new Error('Could not load Paystack payment script'));
    };
    document.head.appendChild(script);
  });
  return paystackScriptPromise;
}

const REWARD_AMOUNT = 550;
const MINIMUM_ORDER = 5000;

function classifyAddressZone(address) {
  const text = (address || '').toLowerCase();
  const islandAreas = [
    'ajah', 'lekki', 'victoria island', 'ikoyi', 'chevron', 'vgc',
    'victoria garden city', 'sangotedo', 'abraham adesanya',
    'ikate', 'oniru', 'eti-osa', 'etiosa'
  ];
  const mainlandAreas = [
    'yaba', 'surulere', 'ikeja', 'maryland', 'gbagada', 'ikorodu',
    'festac', 'isolo', 'egbeda', 'agege', 'oshodi', 'mushin',
    'ketu', 'ogudu', 'magodo'
  ];
  if (islandAreas.some((area) => text.includes(area))) return 'island';
  if (mainlandAreas.some((area) => text.includes(area))) return 'mainland';
  return null;
}

function extractItemWeightKg(item) {
  if (Number(item.weight_kg) > 0) return Number(item.weight_kg);
  const label = `${item.name || ''} ${item.unit || ''} ${item.size_label || ''} ${item.variant_label || ''}`.toLowerCase();
  const kgMatch = label.match(/(\d+(?:\.\d+)?)\s*kg\b/);
  if (kgMatch) return parseFloat(kgMatch[1]);
  const literMatch = label.match(/(\d+(?:\.\d+)?)\s*(?:l|ltr|litres?|liters?)\b/);
  if (literMatch) return parseFloat(literMatch[1]);
  const gramMatch = label.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (gramMatch) return parseFloat(gramMatch[1]) / 1000;
  return 1;
}

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const { location: selectedLocation } = useLocation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [landmark, setLandmark] = useState('');
  const [zone, setZone] = useState(selectedLocation?.zone || 'island');
  const [placing, setPlacing] = useState(false);
  const [referralDiscount, setReferralDiscount] = useState(0);
  const [rewardRef, setRewardRef] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucher, setVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [promoSettings, setPromoSettings] = useState(null);
  const [isFirstOrder, setIsFirstOrder] = useState(false);
  const [deliverySettings, setDeliverySettings] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);

  useEffect(() => {
    if (selectedLocation?.zone === 'island' || selectedLocation?.zone === 'mainland') {
      setZone(selectedLocation.zone);
    }
  }, [selectedLocation?.zone]);

  const handleAddressChange = (nextAddress) => {
    setAddress(nextAddress);
    setCoords({ lat: null, lng: null });
  };
  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (!me?.id) return;
        const asReferred = await base44.entities.Referral.filter({
          referred_user_id: me.id,
          status: 'first_order_placed',
          referred_rewarded: false,
        });
        if (asReferred.length > 0) {
          setReferralDiscount(asReferred[0].reward_amount || REWARD_AMOUNT);
          setRewardRef({ id: asReferred[0].id, type: 'referred' });
          return;
        }
        const asReferrer = await base44.entities.Referral.filter({
          referrer_id: me.id,
          status: 'first_order_placed',
          referrer_rewarded: false,
        });
        if (asReferrer.length > 0) {
          setReferralDiscount(asReferrer[0].reward_amount || REWARD_AMOUNT);
          setRewardRef({ id: asReferrer[0].id, type: 'referrer' });
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const promoRes = await base44.entities.PromotionSetting.filter({}, { limit: 1 });
        setPromoSettings(promoRes.items?.[0] || null);
      } catch {}
      try {
        const deliveryRes = await base44.entities.DeliverySetting.filter({}, { limit: 1 });
        setDeliverySettings(deliveryRes.items?.[0] || null);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (!me?.id) return;
        setWalletBalance(Number(me?.wallet_balance || 0));
        if (me.email) {
          const paidRes = await base44.entities.Order.filter({
            customer_email: me.email,
            payment_status: 'Paid',
          });
          const paidList = Array.isArray(paidRes) ? paidRes : paidRes?.items || [];
          setIsFirstOrder(paidList.length === 0);
        } else {
          setIsFirstOrder(true);
        }
        const profileAddrs = Array.isArray(me?.saved_addresses) ? me.saved_addresses : [];
        setSavedAddresses(
          profileAddrs.map((a) => ({
            id: a.id,
            label: a.label,
            name: a.full_name,
            phone: a.phone,
            address: a.address,
            landmark: a.landmark,
            lat: a.lat ?? null,
            lng: a.lng ?? null,
            zone: a.zone || null,
          }))
        );
      } catch {}
    })();
  }, []);

  const firstOrderEligible = isFirstOrder && promoSettings?.first_order_enabled !== false;
  const firstOrderDiscount = firstOrderEligible ? (promoSettings?.first_order_discount || 500) : 0;
  const voucherDiscount = voucher
    ? voucher.discount_type === 'fixed_amount'
      ? Math.min(voucher.discount_amount || 0, total)
      : Math.round((total * (voucher.discount_percent || 0)) / 100)
    : 0;
  const appliedDiscount = Math.min(referralDiscount + voucherDiscount + firstOrderDiscount, total);

  const livestockItems = items.filter((i) => i.is_livestock);
  const regularItems = items.filter((i) => !i.is_livestock);
  const regularSubtotal = regularItems.reduce(
    (sum, i) => sum + Number(i.price || 0) * (i.quantity || 1),
    0
  );
  const regularWeightKg = regularItems.reduce(
    (sum, i) => sum + extractItemWeightKg(i) * (i.quantity || 1),
    0
  );
  const heavyLoadFee =
    regularItems.length === 0
      ? 0
      : regularWeightKg > 40
      ? 1500
      : regularWeightKg > 15
      ? 500
      : 0;
  const deliveryDiscountPercent =
    regularItems.length > 0
      ? getDeliveryDiscountPercent({ subtotal: regularSubtotal, isFirstOrder }, deliverySettings)
      : 0;
  const feeSettings = resolveDeliverySettings(deliverySettings);
  const regularDeliveryBase =
    regularItems.length > 0
      ? getDeliveryBase(regularSubtotal, zone, feeSettings) + heavyLoadFee
      : 0;
  const baseRegularDelivery =
    regularItems.length > 0
      ? Math.round(regularDeliveryBase * (1 - deliveryDiscountPercent / 100))
      : 0;
  const livestockDeliveryFee = livestockItems.reduce(
    (sum, i) => sum + Number(i.delivery_fee || 0) * (i.quantity || 1),
    0
  );
  const deliveryFee = baseRegularDelivery + livestockDeliveryFee;
  const deliveryBase = regularDeliveryBase + livestockDeliveryFee;
  const deliveryDiscount = regularDeliveryBase - baseRegularDelivery;
  const serviceFee = getServiceFee(total);
  const grandTotal = total - appliedDiscount + deliveryFee + serviceFee;
  const walletApplied = useWallet ? Math.min(walletBalance, grandTotal) : 0;
  const payableTotal = Math.max(0, grandTotal - walletApplied);
  const meetsMinimumOrder = total >= MINIMUM_ORDER;
  const canPlace =
    meetsMinimumOrder &&
    name.trim() &&
    phone.trim() &&
    isValidNigerianPhone(phone) &&
    address.trim() &&
    landmark.trim() &&
    !placing;
  const applyVoucher = async () => {
    setVoucherError('');
    if (!voucherCode.trim()) return;
    try {
      const res = await base44.functions.invoke('validateVoucher', {
        code: voucherCode.trim(),
      });
      if (!res.data?.valid) {
        setVoucherError(res.data?.error || 'Invalid or expired voucher code');
        return;
      }
      setVoucher(res.data);
    } catch {
      setVoucherError('Could not validate voucher');
    }
  };

  const applySaved = (a) => {
    setName(a.name || '');
    setPhone(a.phone || '');
    setAltPhone('');
    setAddress(a.address || '');
    setCoords({ lat: a.lat ?? null, lng: a.lng ?? null });
    const savedZone = a.zone || classifyAddressZone(a.address);
    if (savedZone) setZone(savedZone);
    setLandmark(a.landmark || '');
  };

  const placeOrder = async () => {
    if (total < MINIMUM_ORDER) {
      alert('Ukart requires a minimum order of ₦5,000. Please add more items to your cart.');
      navigate('/cart');
      return;
    }
    if (!canPlace) return;
    setPlacing(true);
    try {
      const me = await base44.auth.me();
      if (!me?.id) {
        throw new Error('Please sign in to place an order.');
      }
      const rawEmail = String(me.email || '').trim();
      const cleanPhone = String(phone || '').replace(/\D/g, '') || 'customer';
      const validCustomerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
        ? rawEmail
        : `${cleanPhone}@ukartapp.com`;

      const orderItems = items.map((i) => {
        const packageId =
          i.package_id || (String(i.id).startsWith('mealkit-') ? String(i.id).slice(8).split('-')[0] : '');
        return {
          product_id: packageId ? '' : i.product_id || (i.id || '').split('__')[0],
          package_id: packageId || '',
          name: i.name || '',
          price: i.price || 0,
          unit: i.variant_label || i.details || i.size_label || '',
          variant_label: packageId ? '' : i.variant_label || i.details || '',
          size_label: i.size_label || '',
          protein_names: i.protein_names || [],
          selections: i.selections || [],
          quantity: i.quantity,
          addons_total: i.addons_total || 0,
          addon_ids: packageId
            ? i.addon_ids || []
            : (i.addons || []).map((a) => a.id),
          image: i.image || '',
        };
      });

      // Deduct wallet balance first if customer toggled "Use Ukart Grocery Wallet"
      if (walletApplied > 0) {
        const { data: spendRes, error: spendErr } = await base44.auth._supabase.rpc(
          'spend_wallet_for_order',
          {
            p_user_id: me.id,
            p_amount: walletApplied,
            p_description: 'Grocery order checkout payment',
          }
        );
        if (spendErr || !spendRes?.ok) {
          throw new Error(spendRes?.error || spendErr?.message || 'Could not apply Grocery Wallet');
        }
      }

      // Case A: Grocery Wallet covered 100% of the order -> create Paid order directly
      if (payableTotal <= 0) {
        const orderNumber = 'UK-' + Math.random().toString(36).substring(2, 8).toUpperCase();
        const createdOrder = await base44.entities.Order.create({
          order_number: orderNumber,
          items: orderItems,
          subtotal: total,
          delivery_fee: deliveryFee,
          service_fee: serviceFee,
          discount: appliedDiscount,
          voucher_code: voucher ? voucher.code : null,
          total: grandTotal,
          customer_name: name,
          customer_email: validCustomerEmail,
          customer_phone: phone,
          alternate_phone: altPhone,
          customer_address: address,
          landmark,
          delivery_zone: zone,
          delivery_lat: coords.lat,
          delivery_lng: coords.lng,
          status: 'new',
          payment_status: 'Paid',
          created_date: new Date().toISOString(),
        });
        clearCart();
        toast({ title: 'Order placed using your Ukart Grocery Wallet!' });
        navigate(`/orders/${createdOrder.id}/payment-success`);
        return;
      }

      // Case B: Remaining balance paid via Paystack
      const checkoutData = {
        items: orderItems,
        subtotal: total,
        delivery_fee: deliveryFee,
        service_fee: serviceFee,
        discount: appliedDiscount + walletApplied,
        voucher_code: voucher ? voucher.code : null,
        voucher_id: voucher ? voucher.id : null,
        total: payableTotal,
        customer_name: name,
        customer_email: validCustomerEmail,
        customer_phone: phone,
        alternate_phone: altPhone,
        customer_address: address,
        landmark,
        delivery_zone: zone,
        delivery_lat: coords.lat,
        delivery_lng: coords.lng,
        is_first_order: isFirstOrder,
        first_order_discount: firstOrderDiscount,
        referral_id: rewardRef ? rewardRef.id : null,
        referral_type: rewardRef ? rewardRef.type : null,
      };

      const callbackUrl = `${window.location.origin}/payment/callback`;
      const res = await base44.functions.invoke('process-paystack-payment', {
        action: 'initialize',
        checkoutData,
        callbackUrl,
      });
      if (!res?.ok || !res?.access_code) {
        throw new Error(res?.error || 'Could not start Paystack payment');
      }
      try {
        await loadPaystackScript();
      } catch {
        throw new Error('Could not load the Paystack payment popup. Please check your connection and try again.');
      }
      await new Promise((resolve) => {
        const handler = window.PaystackPop.setup({
          key: PAYSTACK_PUBLIC_KEY,
          email: validCustomerEmail,
          amount: Math.round(payableTotal * 100),
          ref: res.reference,
          access_code: res.access_code,
          onClose: () => {
            setPlacing(false);
            try {
              base44.functions.invoke('process-paystack-payment', {
                action: 'abandon',
                reference: res.reference,
              });
            } catch {}
            resolve({ closed: true });
          },
          callback: (paystackResponse) => {
            const ref = paystackResponse.reference || res.reference;
            window.location.href = `${window.location.origin}/payment/callback?reference=${encodeURIComponent(ref)}`;
            resolve({ closed: false });
          },
        });
        handler.openIframe();
      });
    } catch (e) {
      setPlacing(false);
      const msg = e?.message || 'Could not start payment. Please try again.';
      alert(msg);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[60vh]">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <ShoppingBag className="w-10 h-10 text-retail" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-1">Your cart is empty</h2>
        <p className="text-sm text-muted-foreground mb-4">Add items before checking out</p>
        <Link to="/" className="bg-retail text-white text-sm font-bold px-6 py-3 rounded-full">
          Start Shopping
        </Link>
      </div>
    );
  }

  const fieldClass = 'uk-input';
  const labelClass =
    'text-[11px] font-bold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5 mb-1.5';

  return (
    <div className="p-4 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="uk-title">Checkout</h2>
      </div>

      {!meetsMinimumOrder && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-sm font-semibold text-amber-900">Minimum order: ₦5,000</p>
          <p className="text-xs text-amber-800 mt-1">
            Add ₦{(MINIMUM_ORDER - total).toLocaleString()} more to continue.
          </p>
          <button
            onClick={() => navigate('/cart')}
            className="text-xs font-bold text-amber-900 underline mt-2"
          >
            Return to cart
          </button>
        </div>
      )}

      {/* Cart summary */}
      <div className="uk-card p-3.5 mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-muted-foreground">
            {items.reduce((s, i) => s + i.quantity, 0)} items
          </span>
          <span className="font-bold text-retail">₦{grandTotal.toLocaleString()}</span>
        </div>
        {firstOrderDiscount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-retail font-medium mb-2">
            <Tag className="w-3.5 h-3.5" /> First order −₦{firstOrderDiscount.toLocaleString()} applied
          </div>
        )}
        {referralDiscount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-retail font-medium mb-2">
            <Tag className="w-3.5 h-3.5" /> Referral reward −₦{Math.min(referralDiscount, total).toLocaleString()} applied
          </div>
        )}
        {voucherDiscount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-retail font-medium mb-2">
            <Tag className="w-3.5 h-3.5" /> Voucher {voucher.code} −₦{voucherDiscount.toLocaleString()} applied
          </div>
        )}
        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
          {items.map((i) => (
            <img
              key={i.id}
              src={i.image}
              alt={i.name}
              className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
            />
          ))}
        </div>
      </div>

      {/* 1. Delivery address */}
      <p className="uk-section-label mb-2">1. Delivery address</p>
      {savedAddresses.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 mb-2">
            <History className="w-3.5 h-3.5" /> Use a saved address
          </p>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {savedAddresses.map((a) => (
              <button
                key={a.id || a.address}
                onClick={() => applySaved(a)}
                className="flex-shrink-0 text-left text-xs bg-card border border-border rounded-xl px-3 py-2 w-44 active:scale-95 transition-transform"
              >
                {a.label && (
                  <span className="text-[10px] font-bold text-[#2E7D32] bg-[#2E7D32]/10 px-1.5 py-0.5 rounded-full mb-0.5 inline-block">
                    {a.label}
                  </span>
                )}
                <span className="font-semibold text-foreground block line-clamp-1">{a.name}</span>
                <span className="text-muted-foreground line-clamp-2">{a.address}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="uk-card p-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="uk-icon-btn">
            <Truck className="w-[18px] h-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-foreground">
              {zone === 'mainland' ? 'Lagos Mainland (Next-Day)' : 'Lagos Island (Express)'}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Delivery area detected from your address
            </p>
          </div>
        </div>
      </div>

      <div className="uk-card p-4 space-y-4">
        <div>
          <label className={labelClass}>
            <User className="w-3.5 h-3.5" /> Full Name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Adaeze Okafor"
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            <MapPin className="w-3.5 h-3.5" /> House Address
          </label>
          <AddressAutocomplete
            value={address}
            onChange={handleAddressChange}
            onResolved={(d) => {
              const addressZone = classifyAddressZone(d?.address);
              if (addressZone) setZone(addressZone);
              else if (d?.zone === 'island' || d?.zone === 'mainland') setZone(d.zone);
              if (d?.lat != null && d?.lng != null) {
                setCoords({ lat: d.lat, lng: d.lng });
              }
            }}
            placeholder="Start typing your street or estate"
            className={fieldClass}
          />
          <p className="text-[11px] text-muted-foreground mt-1.5">
            Pick the suggestion so we find your exact street, then add your house or flat number.
          </p>
          <div className="mt-3">
            <AddressPickerMap
              onConfirmLocation={({ address: pickedAddress, lat, lng, zone: detectedZone }) => {
                if (pickedAddress) setAddress(pickedAddress);
                const addressZone = classifyAddressZone(pickedAddress);
                if (addressZone) setZone(addressZone);
                else if (detectedZone === 'island' || detectedZone === 'mainland') setZone(detectedZone);
                setCoords({ lat, lng });
              }}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>
            <Navigation className="w-3.5 h-3.5" /> Landmark
          </label>
          <input
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="e.g. opposite Total filling station"
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            <Phone className="w-3.5 h-3.5" /> Phone Number
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 0803 123 4567"
            inputMode="tel"
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            <Phone className="w-3.5 h-3.5" /> Alternative Phone
          </label>
          <input
            value={altPhone}
            onChange={(e) => setAltPhone(e.target.value)}
            placeholder="Optional — another number we can reach you on"
            inputMode="tel"
            className={fieldClass}
          />
        </div>
      </div>

      {/* 2. Payment */}
      <p className="uk-section-label mb-2 mt-5">2. Payment</p>
      <div className="uk-card p-4 mb-4 space-y-3">
        <p className="text-sm font-bold text-foreground">Payment Method</p>

        {walletBalance > 0 && (
          <label className="flex items-center justify-between p-3 rounded-xl border border-[#2E7D32]/30 bg-[#E8F5E9]/70 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <div className="uk-icon-btn">
                <Wallet className="w-[18px] h-[18px]" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-foreground">
                  Use Ukart Grocery Wallet
                </p>
                <p className="text-[11px] text-[#1B5E20] font-semibold">
                  ₦{walletBalance.toLocaleString()} available
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={useWallet}
              onChange={(e) => setUseWallet(e.target.checked)}
              className="w-4 h-4 accent-[#2E7D32]"
            />
          </label>
        )}

        <div className="uk-radio-card uk-radio-card-active">
          <div className="uk-icon-btn">
            <CreditCard className="w-[18px] h-[18px]" />
          </div>
          <div className="flex-1">
            <p className="text-[13px] font-bold text-foreground">
              {payableTotal <= 0 ? 'Covered by Grocery Wallet' : 'Pay Online (Paystack)'}
            </p>
          </div>
          <div className="w-5 h-5 rounded-full border-2 border-retail flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full bg-retail" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Lock className="w-3 h-3" /> Secured by Paystack
        </div>
      </div>

      {/* Voucher / Promo code */}
      <div className="uk-card p-4 mb-4">
        <label className={labelClass}>
          <Tag className="w-3.5 h-3.5" /> Voucher / Promo Code
        </label>
        {voucher ? (
          <div className="flex items-center justify-between bg-primary/10 rounded-xl px-3 py-2.5">
            <span className="text-sm font-semibold text-retail">
              {voucher.code} (
              {voucher.discount_type === 'fixed_amount'
                ? `₦${(voucher.discount_amount || 0).toLocaleString()} off`
                : `${voucher.discount_percent}% off`}
              )
            </span>
            <button
              onClick={() => {
                setVoucher(null);
                setVoucherCode('');
              }}
              className="text-retail"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
              placeholder="Enter code"
              className="uk-input flex-1"
            />
            <button
              onClick={applyVoucher}
              className="px-4 rounded-xl bg-retail text-white text-sm font-semibold"
            >
              Apply
            </button>
          </div>
        )}
        {voucherError && <p className="text-xs text-red-500 mt-1.5">{voucherError}</p>}
      </div>

      {/* Order summary */}
      <div className="uk-card p-4 space-y-2">
        <p className="text-sm font-bold text-foreground mb-1">Order Summary</p>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="text-foreground font-medium">₦{total.toLocaleString()}</span>
        </div>
        {livestockItems.length > 0 && regularItems.length > 0 ? (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Grocery delivery {heavyLoadFee > 0 ? '(incl. heavy load)' : ''}
                {deliveryDiscount > 0 && (
                  <span className="block text-[11px] font-semibold text-retail">
                    {deliveryDiscountPercent}% splash discount
                  </span>
                )}
              </span>
              <span className="text-right">
                {deliveryDiscount > 0 && (
                  <span className="block text-[12px] text-muted-foreground line-through">
                    ₦{regularDeliveryBase.toLocaleString()}
                  </span>
                )}
                <span className="text-foreground font-medium">
                  {baseRegularDelivery === 0 ? 'Free' : `₦${baseRegularDelivery.toLocaleString()}`}
                </span>
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Live animal delivery</span>
              <span className="text-foreground font-medium">
                ₦{livestockDeliveryFee.toLocaleString()}
              </span>
            </div>
          </>
        ) : (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Delivery fee {heavyLoadFee > 0 ? '(incl. heavy load)' : ''}
              {deliveryDiscount > 0 && (
                <span className="block text-[11px] font-semibold text-retail">
                  {deliveryDiscountPercent}% splash discount
                </span>
              )}
            </span>
            <span className="text-right">
              {deliveryDiscount > 0 && (
                <span className="block text-[12px] text-muted-foreground line-through">
                  ₦{deliveryBase.toLocaleString()}
                </span>
              )}
              <span className="text-foreground font-semibold">
                {deliveryFee === 0 ? 'Free' : `₦${deliveryFee.toLocaleString()}`}
              </span>
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Service fee</span>
          <span className="text-foreground font-medium">₦{serviceFee.toLocaleString()}</span>
        </div>
        {firstOrderDiscount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">First Order Discount</span>
            <span className="text-retail font-semibold">−₦{firstOrderDiscount.toLocaleString()}</span>
          </div>
        )}
        {referralDiscount + voucherDiscount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Discount {voucher ? `(${voucher.code})` : ''}
            </span>
            <span className="text-retail font-semibold">
              −₦{(referralDiscount + voucherDiscount).toLocaleString()}
            </span>
          </div>
        )}
        {walletApplied > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-[#1B5E20] font-medium">Grocery Wallet Applied</span>
            <span className="text-[#1B5E20] font-semibold">
              −₦{walletApplied.toLocaleString()}
            </span>
          </div>
        )}
        <div className="border-t border-border pt-2 flex justify-between">
          <span className="text-sm font-bold text-foreground">
            {walletApplied > 0 ? 'Amount to Pay' : 'Total'}
          </span>
          <span className="text-lg font-bold text-retail">₦{payableTotal.toLocaleString()}</span>
        </div>
      </div>

      {/* Zone-aware delivery timing notice */}
      <div className="uk-card p-3.5 mt-4 flex items-start gap-2.5">
        <Clock className="w-4 h-4 text-retail shrink-0 mt-0.5" />
        <p className="text-[12px] font-medium text-foreground">
          {zone === 'mainland'
            ? 'Lagos Mainland Next-Day Delivery: Orders placed today are batched and delivered tomorrow between 10am – 4pm.'
            : 'Lagos Island Express: Delivered in minutes (orders placed from 5pm will be delivered the next day).'}
        </p>
      </div>

      {/* Pay button — last on the page */}
      <div className="mt-3">
        <button onClick={placeOrder} disabled={!canPlace} className="uk-btn">
          {placing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Placing order...
            </>
          ) : payableTotal <= 0 ? (
            <>Pay ₦{grandTotal.toLocaleString()} with Grocery Wallet</>
          ) : walletApplied > 0 ? (
            <>Pay ₦{payableTotal.toLocaleString()} (₦{walletApplied.toLocaleString()} Wallet Applied)</>
          ) : (
            <>Pay ₦{grandTotal.toLocaleString()}</>
          )}
        </button>
      </div>
    </div>
  );
}
