import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AddressAutocomplete from '@/components/checkout/AddressAutocomplete';
import { useCart } from '@/context/CartContext';
import { base44 } from '@/api/base44Client';
import {
  Clock,
  MapPin,
  Navigation,
  Phone,
  Loader2,
  ShoppingBag,
  Tag,
  History,
  X,
  CreditCard,
  Lock,
  Truck,
  Wallet,
} from 'lucide-react';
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
    'ajah',
    'lekki',
    'victoria island',
    'ikoyi',
    'chevron',
    'vgc',
    'victoria garden city',
    'sangotedo',
    'abraham adesanya',
    'ikate',
    'oniru',
    'eti-osa',
    'etiosa',
  ];
  const mainlandAreas = [
    'yaba',
    'surulere',
    'ikeja',
    'maryland',
    'gbagada',
    'ikorodu',
    'festac',
    'isolo',
    'egbeda',
    'agege',
    'oshodi',
    'mushin',
    'ketu',
    'ogudu',
    'magodo',
  ];
  if (islandAreas.some((area) => text.includes(area))) return 'island';
  if (mainlandAreas.some((area) => text.includes(area))) return 'mainland';
  return null;
}

function extractItemWeightKg(item) {
  if (Number(item.weight_kg) > 0) return Number(item.weight_kg);
  const label = `${item.name || ''} ${item.unit || ''} ${item.size_label || ''} ${
    item.variant_label || ''
  }`.toLowerCase();
  const kgMatch = label.match(/(\d+(?:\.\d+)?)\s*kg\b/);
  if (kgMatch) return parseFloat(kgMatch[1]);
  const literMatch = label.match(/(\d+(?:\.\d+)?)\s*(?:l|ltr|litres?|liters?)\b/);
  if (literMatch) return parseFloat(literMatch[1]);
  const gramMatch = label.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (gramMatch) return parseFloat(gramMatch[1]) / 1000;
  return 1;
}

function extractDetectedName(userObj) {
  if (!userObj) return '';
  return (
    userObj.full_name ||
    userObj.name ||
    userObj.display_name ||
    userObj.user_metadata?.full_name ||
    userObj.user_metadata?.name ||
    ''
  ).trim();
}

async function sendOrderCreatedEmail(orderId) {
  if (!orderId) return;
  try {
    if (typeof base44.functions?.invoke === 'function') {
      await base44.functions.invoke('orderNotifications', {
        type: 'created',
        orderId,
      });
      return;
    }
  } catch {}
  try {
    await base44.auth._supabase.functions.invoke('orderNotifications', {
      body: { type: 'created', orderId },
    });
  } catch (notifyErr) {
    console.error('Order notification failed:', notifyErr);
  }
}

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const { location: selectedLocation } = useLocation();
  const addressBoxRef = useRef(null);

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

  const closeAddressDropdown = () => {
    const root = addressBoxRef.current;
    if (!root) return;
    const active = document.activeElement;
    if (active && root.contains(active) && active.tagName === 'INPUT') {
      active.blur();
    }
    const dropdownCandidates = root.querySelectorAll(
      '[role="listbox"], ul, .pac-container, [data-suggestions], [class*="dropdown"], [class*="suggestions"], [class*="popover"]'
    );
    dropdownCandidates.forEach((el) => {
      if (el instanceof HTMLElement) {
        el.style.display = 'none';
      }
    });
    requestAnimationFrame(() => {
      dropdownCandidates.forEach((el) => {
        if (el instanceof HTMLElement) {
          el.style.display = '';
        }
      });
    });
  };

  useEffect(() => {
    const onDocMouseDown = (e) => {
      if (addressBoxRef.current && !addressBoxRef.current.contains(e.target)) {
        const dropdownCandidates = addressBoxRef.current.querySelectorAll(
          '[role="listbox"], ul, [data-suggestions], [class*="dropdown"], [class*="suggestions"]'
        );
        dropdownCandidates.forEach((el) => {
          if (el instanceof HTMLElement) {
            el.style.display = 'none';
          }
        });
        requestAnimationFrame(() => {
          dropdownCandidates.forEach((el) => {
            if (el instanceof HTMLElement) {
              el.style.display = '';
            }
          });
        });
      }
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  const handleAddressChange = (nextAddress) => {
    setAddress(nextAddress);
    setCoords({ lat: null, lng: null });
  };

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (!me?.id) return;
        const detectedName = extractDetectedName(me);
        if (detectedName) setName((prev) => prev || detectedName);
        if (me?.phone) setPhone((prev) => prev || me.phone);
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
        const detectedName = extractDetectedName(me);
        if (detectedName) setName((prev) => prev || detectedName);
        if (me?.phone) setPhone((prev) => prev || me.phone);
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
            name: a.full_name || detectedName,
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
  const firstOrderDiscount = firstOrderEligible ? promoSettings?.first_order_discount || 500 : 0;
  const voucherDiscount = voucher
    ? voucher.discount_type === 'fixed_amount'
      ? Math.min(voucher.discount_amount || 0, total)
      : Math.round((total * (voucher.discount_percent || 0)) / 100)
    : 0;
  const appliedDiscount = Math.min(
    referralDiscount + voucherDiscount + firstOrderDiscount,
    total
  );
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
  const displayDiscountPercent = Math.round(deliveryDiscountPercent);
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
    phone.trim() &&
    isValidNigerianPhone(phone) &&
    address.trim() &&
    landmark.trim() &&
    !placing;

  const hasFoodstuffPackage = items.some(
    (i) =>
      !i.is_livestock &&
      (Boolean(i.package_id) ||
        String(i.id || '').startsWith('package-') ||
        i.group === 'foodstuff_packages' ||
        i.category === 'foodstuff_package')
  );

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
    if (a.name) setName(a.name);
    if (a.phone) setPhone(a.phone);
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
      const resolvedCustomerName =
        name.trim() || extractDetectedName(me) || me.email?.split('@')[0] || 'Ukart Customer';
      const rawEmail = String(me.email || '').trim();
      const cleanPhone = String(phone || '').replace(/\D/g, '') || 'customer';
      const validCustomerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
        ? rawEmail
        : `${cleanPhone}@ukartapp.com`;

      const orderItems = items.map((i) => {
        const packageId =
          i.package_id ||
          (String(i.id).startsWith('mealkit-') ? String(i.id).slice(8).split('-')[0] : '');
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

      if (payableTotal <= 0 && walletApplied > 0) {
        const orderNumber = 'UK-' + Math.random().toString(36).substring(2, 8).toUpperCase();
        const { data: walletOrderRes, error: walletOrderErr } = await base44.auth._supabase.rpc(
          'create_wallet_order',
          {
            p_user_id: me.id,
            p_amount: walletApplied,
            p_order_number: orderNumber,
            p_items: orderItems,
            p_subtotal: total,
            p_delivery_fee: deliveryFee,
            p_service_fee: serviceFee,
            p_discount: appliedDiscount,
            p_voucher_code: voucher ? voucher.code : null,
            p_total: grandTotal,
            p_customer_name: resolvedCustomerName,
            p_customer_email: validCustomerEmail,
            p_customer_phone: phone,
            p_alternate_phone: altPhone,
            p_customer_address: address,
            p_landmark: landmark,
            p_delivery_zone: zone,
            p_delivery_lat: coords.lat,
            p_delivery_lng: coords.lng,
          }
        );
        if (walletOrderErr || !walletOrderRes?.ok || !walletOrderRes?.orderId) {
          throw new Error(
            walletOrderRes?.error ||
              walletOrderErr?.message ||
              'Could not place Grocery Wallet order'
          );
        }
        await sendOrderCreatedEmail(walletOrderRes.orderId);
        clearCart();
        toast({ title: 'Order placed using your Ukart Grocery Wallet!' });
        navigate(`/orders/${walletOrderRes.orderId}/payment-success`);
        return;
      }

      const checkoutData = {
        items: orderItems,
        subtotal: total,
        delivery_fee: deliveryFee,
        service_fee: serviceFee,
        discount: appliedDiscount,
        wallet_applied: walletApplied,
        voucher_code: voucher ? voucher.code : null,
        voucher_id: voucher ? voucher.id : null,
        total: payableTotal,
        order_total: grandTotal,
        customer_name: resolvedCustomerName,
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
        throw new Error(
          'Could not load the Paystack payment popup. Please check your connection and try again.'
        );
      }
      await new Promise((resolve) => {
        const handler = window.PaystackPop.setup({
          key: PAYSTACK_PUBLIC_KEY,
          email: validCustomerEmail,
          amount: Math.round(payableTotal * 100),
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
            window.location.href = `${
              window.location.origin
            }/payment/callback?reference=${encodeURIComponent(ref)}`;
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
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-[#EBF6EF] flex items-center justify-center mb-3">
          <ShoppingBag className="w-7 h-7 text-[#1E7E34]" />
        </div>
        <h2 className="text-base font-extrabold text-gray-900 mb-1">Your cart is empty</h2>
        <p className="text-xs text-gray-500 mb-4">Add items before checking out</p>
        <Link
          to="/"
          className="bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold px-6 py-2.5 rounded-full active:scale-95 transition-all"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  const fieldClass =
    'w-full h-10 rounded-xl bg-[#F4F7F5] border-0 px-3 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-[#1E7E34] focus:outline-none transition-all';
  const labelClass =
    'text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1 mb-1';

  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-16 space-y-3.5 max-w-md mx-auto">
      {!meetsMinimumOrder && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200/80">
          <p className="text-xs font-bold text-amber-900">Minimum order: ₦5,000</p>
          <p className="text-[11px] text-amber-800 mt-0.5">
            Add ₦{(MINIMUM_ORDER - total).toLocaleString()} more to continue.
          </p>
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="text-[11px] font-bold text-amber-900 underline mt-1.5"
          >
            Return to cart
          </button>
        </div>
      )}

      {/* Compact Cart Summary Strip */}
      <div className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-gray-500">
            {items.reduce((s, i) => s + i.quantity, 0)} items
          </span>
          <span className="font-extrabold text-[#1E7E34] text-sm">
            ₦{grandTotal.toLocaleString()}
          </span>
        </div>
        {firstOrderDiscount > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#1E7E34] font-semibold mb-1.5">
            <Tag className="w-3 h-3" /> First order −₦{firstOrderDiscount.toLocaleString()} applied
          </div>
        )}
        {referralDiscount > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#1E7E34] font-semibold mb-1.5">
            <Tag className="w-3 h-3" /> Referral reward −₦
            {Math.min(referralDiscount, total).toLocaleString()} applied
          </div>
        )}
        {voucherDiscount > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-[#1E7E34] font-semibold mb-1.5">
            <Tag className="w-3 h-3" /> Voucher {voucher.code} −₦
            {voucherDiscount.toLocaleString()} applied
          </div>
        )}
        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pt-0.5">
          {items.map((i) => (
            <img
              key={i.id}
              src={i.image}
              alt={i.name}
              className="w-9 h-9 rounded-xl bg-[#F4F7F5] object-contain shrink-0"
            />
          ))}
        </div>
      </div>

      {/* 1. Delivery Address */}
      <div className="space-y-2.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-1">
          1. Delivery Address
        </p>
        {savedAddresses.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold text-gray-500 flex items-center gap-1 mb-1.5 px-1">
              <History className="w-3 h-3 text-[#1E7E34]" /> Use a saved address
            </p>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
              {savedAddresses.map((a) => (
                <button
                  type="button"
                  key={a.id || a.address}
                  onClick={() => applySaved(a)}
                  className="shrink-0 text-left text-[11px] bg-white rounded-2xl p-2.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] w-40 active:scale-95 transition-transform"
                >
                  {a.label && (
                    <span className="text-[9px] font-bold text-[#1E7E34] bg-[#EBF6EF] px-2 py-0.5 rounded-full mb-1 inline-block">
                      {a.label}
                    </span>
                  )}
                  <span className="font-bold text-gray-900 block line-clamp-1">{a.name}</span>
                  <span className="text-gray-400 text-[10px] line-clamp-1 mt-0.5">
                    {a.address}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Detected Delivery Zone Card */}
        <div className="bg-white rounded-2xl p-3 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#EBF6EF] text-[#1E7E34] flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold text-gray-900">
              {hasFoodstuffPackage
                ? 'Foodstuff Package (1–3 Days)'
                : zone === 'mainland'
                ? 'Lagos Mainland (Next-Day)'
                : 'Lagos Island (Express)'}
            </p>
            <p className="text-[10.5px] text-gray-400">
              Delivery area detected from your address
            </p>
          </div>
        </div>

        {/* Compact Form Card */}
        <div className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] space-y-3">
          <div
            ref={addressBoxRef}
            onClick={(e) => {
              const target = e.target;
              if (
                target instanceof HTMLElement &&
                target.closest(
                  '[role="option"], li, button[data-suggestion], [class*="suggestion"], [class*="option"]'
                )
              ) {
                closeAddressDropdown();
              }
            }}
          >
            <label className={labelClass}>
              <MapPin className="w-3 h-3 text-[#1E7E34]" /> House Address
            </label>
            <AddressAutocomplete
              value={address}
              onChange={handleAddressChange}
              onResolved={(d) => {
                const resolvedAddr = d?.address || address;
                if (resolvedAddr) setAddress(resolvedAddr);
                const addressZone = classifyAddressZone(resolvedAddr);
                if (addressZone) setZone(addressZone);
                else if (d?.zone === 'island' || d?.zone === 'mainland') setZone(d.zone);
                if (d?.lat != null && d?.lng != null) {
                  setCoords({ lat: d.lat, lng: d.lng });
                }
                closeAddressDropdown();
              }}
              placeholder="Start typing your street or estate"
              className={fieldClass}
            />
            <p className="text-[10px] text-gray-400 mt-1">
              Pick the suggestion so we find your exact street, then add your house or flat number.
            </p>
          </div>

          <div>
            <label className={labelClass}>
              <Navigation className="w-3 h-3 text-[#1E7E34]" /> Landmark
            </label>
            <input
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. opposite Total filling station"
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelClass}>
                <Phone className="w-3 h-3 text-[#1E7E34]" /> Phone Number
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0803 123 4567"
                inputMode="tel"
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                <Phone className="w-3 h-3 text-[#1E7E34]" /> Alt. Phone
              </label>
              <input
                value={altPhone}
                onChange={(e) => setAltPhone(e.target.value)}
                placeholder="Optional"
                inputMode="tel"
                className={fieldClass}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Payment */}
      <div className="space-y-2.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-1">
          2. Payment
        </p>
        <div className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] space-y-2.5">
          {walletBalance > 0 && (
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#EBF6EF] cursor-pointer">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white text-[#1E7E34] flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">
                    Use Ukart Grocery Wallet
                  </p>
                  <p className="text-[10.5px] text-[#1E7E34] font-bold">
                    ₦{walletBalance.toLocaleString()} available
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={useWallet}
                onChange={(e) => setUseWallet(e.target.checked)}
                className="w-4 h-4 accent-[#1E7E34] rounded"
              />
            </label>
          )}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F4F7F5]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white text-[#1E7E34] flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {payableTotal <= 0
                    ? 'Covered by Grocery Wallet'
                    : 'Pay Online (Paystack)'}
                </p>
                <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                  <Lock className="w-2.5 h-2.5" /> Secured by Paystack
                </p>
              </div>
            </div>
            <div className="w-4 h-4 rounded-full border-2 border-[#1E7E34] flex items-center justify-center shrink-0">
              <div className="w-2 h-2 rounded-full bg-[#1E7E34]" />
            </div>
          </div>
        </div>
      </div>

      {/* Voucher / Promo Code */}
      <div className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
        <label className={labelClass}>
          <Tag className="w-3 h-3 text-[#1E7E34]" /> Voucher / Promo Code
        </label>
        {voucher ? (
          <div className="flex items-center justify-between bg-[#EBF6EF] rounded-xl px-3 py-2">
            <span className="text-xs font-bold text-[#1E7E34]">
              {voucher.code} (
              {voucher.discount_type === 'fixed_amount'
                ? `₦${(voucher.discount_amount || 0).toLocaleString()} off`
                : `${voucher.discount_percent}% off`}
              )
            </span>
            <button
              type="button"
              onClick={() => {
                setVoucher(null);
                setVoucherCode('');
              }}
              className="text-[#1E7E34] p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
              placeholder="Enter code"
              className={`${fieldClass} flex-1`}
            />
            <button
              type="button"
              onClick={applyVoucher}
              className="h-10 px-4 rounded-full bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold active:scale-95 transition-all shrink-0"
            >
              Apply
            </button>
          </div>
        )}
        {voucherError && (
          <p className="text-[11px] text-red-500 mt-1.5">{voucherError}</p>
        )}
      </div>

      {/* Order Summary */}
      <div className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] space-y-2">
        <p className="text-xs font-extrabold text-gray-900 mb-1">Order Summary</p>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Subtotal</span>
          <span className="text-gray-900 font-semibold">₦{total.toLocaleString()}</span>
        </div>
        {livestockItems.length > 0 && regularItems.length > 0 ? (
          <>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">
                Grocery delivery {heavyLoadFee > 0 ? '(incl. heavy load)' : ''}
                {deliveryDiscount > 0 && (
                  <span className="block text-[10.5px] font-bold text-[#1E7E34]">
                    {displayDiscountPercent}% splash discount
                  </span>
                )}
              </span>
              <span className="text-right">
                {deliveryDiscount > 0 && (
                  <span className="block text-[10.5px] text-gray-400 line-through">
                    ₦{regularDeliveryBase.toLocaleString()}
                  </span>
                )}
                <span className="text-gray-900 font-semibold">
                  {baseRegularDelivery === 0
                    ? 'Free'
                    : `₦${baseRegularDelivery.toLocaleString()}`}
                </span>
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Live animal delivery</span>
              <span className="text-gray-900 font-semibold">
                ₦{livestockDeliveryFee.toLocaleString()}
              </span>
            </div>
          </>
        ) : (
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">
              Delivery fee {heavyLoadFee > 0 ? '(incl. heavy load)' : ''}
              {deliveryDiscount > 0 && (
                <span className="block text-[10.5px] font-bold text-[#1E7E34]">
                  {displayDiscountPercent}% splash discount
                </span>
              )}
            </span>
            <span className="text-right">
              {deliveryDiscount > 0 && (
                <span className="block text-[10.5px] text-gray-400 line-through">
                  ₦{deliveryBase.toLocaleString()}
                </span>
              )}
              <span className="text-gray-900 font-semibold">
                {deliveryFee === 0 ? 'Free' : `₦${deliveryFee.toLocaleString()}`}
              </span>
            </span>
          </div>
        )}
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Service fee</span>
          <span className="text-gray-900 font-semibold">
            ₦{serviceFee.toLocaleString()}
          </span>
        </div>
        {firstOrderDiscount > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">First Order Discount</span>
            <span className="text-[#1E7E34] font-bold">
              −₦{firstOrderDiscount.toLocaleString()}
            </span>
          </div>
        )}
        {referralDiscount + voucherDiscount > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">
              Discount {voucher ? `(${voucher.code})` : ''}
            </span>
            <span className="text-[#1E7E34] font-bold">
              −₦{(referralDiscount + voucherDiscount).toLocaleString()}
            </span>
          </div>
        )}
        {walletApplied > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-[#1E7E34] font-semibold">Grocery Wallet Applied</span>
            <span className="text-[#1E7E34] font-bold">
              −₦{walletApplied.toLocaleString()}
            </span>
          </div>
        )}
        <div className="border-t border-gray-100 pt-2 flex justify-between items-center">
          <span className="text-xs font-extrabold text-gray-900">
            {walletApplied > 0 ? 'Amount to Pay' : 'Total'}
          </span>
          <span className="text-base font-extrabold text-[#1E7E34]">
            ₦{payableTotal.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Delivery Timing Notice */}
      <div className="bg-white rounded-2xl p-3 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex items-start gap-2.5">
        <Clock className="w-4 h-4 text-[#1E7E34] shrink-0 mt-0.5" />
        <p className="text-[11px] font-medium text-gray-600 leading-relaxed">
          {hasFoodstuffPackage
            ? 'Foodstuff Package Delivery (1–3 Days): Delivered within 1–3 days across both Lagos Island and Lagos Mainland.'
            : zone === 'mainland'
            ? 'Lagos Mainland Next-Day Delivery: Orders placed today are batched and delivered tomorrow between 10am – 4pm.'
            : 'Lagos Island Express: Delivered in minutes (orders placed from 5pm will be delivered the next day).'}
        </p>
      </div>

      {/* Primary Pill Pay CTA */}
      <div className="pt-1">
        <button
          type="button"
          onClick={placeOrder}
          disabled={!canPlace}
          className="w-full h-11 rounded-full bg-[#1E7E34] hover:bg-[#176429] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(30,126,52,0.24)] active:scale-98 transition-all"
        >
          {placing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Placing order...
            </>
          ) : payableTotal <= 0 ? (
            <>Pay ₦{grandTotal.toLocaleString()} with Grocery Wallet</>
          ) : walletApplied > 0 ? (
            <>
              Pay ₦{payableTotal.toLocaleString()} (₦{walletApplied.toLocaleString()} Wallet Applied)
            </>
          ) : (
            <>Pay ₦{grandTotal.toLocaleString()}</>
          )}
        </button>
      </div>
    </div>
  );
}
