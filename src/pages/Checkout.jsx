import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AddressAutocomplete from '@/components/checkout/AddressAutocomplete';
import AddressPickerMap from '@/components/delivery/AddressPickerMap';
import { useCart } from '@/context/CartContext';
import { base44 } from '@/api/base44Client';
import { Clock, MapPin, Navigation, Phone, User, Loader2, ShoppingBag, Tag, History, X, CreditCard, Lock, Truck } from 'lucide-react';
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
    script.src = 'https://paystack.co';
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
  const [zone, setZone] = useState(selectedLocation?.zone || 'mainland');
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

  // Split regular groceries from live animals so each calculates delivery accurately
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

  // Heavy-load surcharge for regular groceries based on total weight (in kg)
  const heavyLoadFee =
    regularItems.length === 0
      ? 0
      : regularWeightKg > 40
      ? 3500
      : regularWeightKg > 15
      ? 1000
      : 0;

  const baseRegularDelivery =
    regularItems.length > 0
      ? getDeliveryFee({
          subtotal: regularSubtotal,
          zone,
          isFirstOrder,
          settings: deliverySettings,
        }) + heavyLoadFee
      : 0;

  const livestockDeliveryFee = livestockItems.reduce(
    (sum, i) => sum + Number(i.delivery_fee || 0) * (i.quantity || 1),
    0
  );

  const deliveryFee = baseRegularDelivery + livestockDeliveryFee;
  const deliveryDiscountPercent =
    regularItems.length > 0
      ? getDeliveryDiscountPercent({ subtotal: regularSubtotal, isFirstOrder }, deliverySettings)
      : 0;
  const feeSettings = resolveDeliverySettings(deliverySettings);
  const regularDeliveryBase =
    regularItems.length > 0
      ? getDeliveryBase(regularSubtotal, zone, feeSettings) + heavyLoadFee
      : 0;
  const deliveryBase = regularDeliveryBase + livestockDeliveryFee;
  const deliveryDiscount = regularDeliveryBase - baseRegularDelivery;

  const serviceFee = getServiceFee(total);
  const grandTotal = total - appliedDiscount + deliveryFee + serviceFee;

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

      const checkoutData = {
        items: orderItems,
        subtotal: total,
        delivery_fee: deliveryFee,
        service_fee: serviceFee,
        discount: appliedDiscount,
        voucher_code: voucher ? voucher.code : null,
        voucher_id: voucher ? voucher.id : null,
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
        is_first_order: isFirstOrder,
        first_order_discount: firstOrderDiscount,
        referral_id: rewardRef ? rewardRef.id : null,
        referral_type: rewardRef ? rewardRef.type : null,
      };
