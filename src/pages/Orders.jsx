import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useCart } from '@/context/CartContext';
import { toast } from '@/components/ui/use-toast';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronRight,
  ShoppingBag,
  Truck,
  RotateCw,
  Bell,
} from 'lucide-react';
import PullToRefresh from '@/components/home/PullToRefresh';

const ACTIVE = ['new', 'processing', 'ready', 'on_the_way'];
const ACTIVE_STEP_INDEX = { new: 0, processing: 1, ready: 2, on_the_way: 3 };
const TABS = [
  { key: 'active', label: 'Active' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

function isStockUpOrder(order) {
  if (!order) return false;
  return Boolean(
    order.is_stock_up ||
      order.order_type === 'stock_up' ||
      order.plan_type === 'stock_up' ||
      order.stock_up_plan_id ||
      order.stockup_plan_id
  );
}

async function sendStockUpReadyEmail(order) {
  if (!order?.id) return;
  const payload = {
    type: 'stock_up_ready_for_delivery',
    event: 'stock_up_ready_for_delivery',
    orderId: order.id,
    orderNumber: order.order_number,
    customerEmail: order.customer_email,
    customerName: order.customer_name,
    deliveryWindow: '1–3 days',
    message:
      'Your Stock-Up order is ready for delivery and will be delivered within 1–3 days.',
  };

  try {
    if (typeof base44.functions?.invoke === 'function') {
      await base44.functions.invoke('orderNotifications', payload);
      return;
    }
  } catch {}

  try {
    await base44.auth._supabase.functions.invoke('orderNotifications', {
      body: payload,
    });
  } catch (err) {
    console.error('Stock-up email notification failed:', err);
  }
}

function formatDate(d) {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function StatusBadge({ status }) {
  if (status === 'awaiting_payment')
    return (
      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FFF3E0] text-[#E65100] flex items-center gap-1">
        <Clock className="w-3 h-3" /> Awaiting Payment
      </span>
    );
  if (status === 'delivered')
    return (
      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-secondary text-[#2E7D32] flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" /> Completed
      </span>
    );
  if (status === 'cancelled')
    return (
      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-600 flex items-center gap-1">
        <XCircle className="w-3 h-3" /> Cancelled
      </span>
    );
  return (
    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-secondary text-[#2E7D32] flex items-center gap-1">
      <Truck className="w-3 h-3" /> In Progress
    </span>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');
  const [payingId, setPayingId] = useState(null);
  const [deliveringId, setDeliveringId] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(true);
  const { addItems } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        const optedIn = Boolean(OneSignal.User?.PushSubscription?.optedIn);
        setPushSubscribed(optedIn);
      } catch {
        setPushSubscribed(false);
      }
    });
  }, []);

  const enableNotifications = () => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        await OneSignal.Notifications.requestPermission();
        if (userId) {
          await OneSignal.login(String(userId));
        }
        const optedIn = Boolean(OneSignal.User?.PushSubscription?.optedIn);
        setPushSubscribed(optedIn);
        if (optedIn) {
          toast({ title: 'Order notifications enabled!' });
        }
      } catch {
        toast({
          title: 'Notifications blocked',
          description: 'Please allow notifications in your browser or phone settings.',
        });
      }
    });
  };

  const payNow = async (e, order) => {
    e.preventDefault();
    e.stopPropagation();
    setPayingId(order.id);
    try {
      const callbackUrl = `${window.location.origin}/payment/callback`;
      const res = await base44.functions.invoke('process-paystack-payment', {
        action: 'initialize',
        orderId: order.id,
        callbackUrl,
      });
      if (res?.ok && res?.access_code) {
        const PAYSTACK_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';
        try {
          await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://' + 'js.paystack.co/v1/inline.js';
            s.onload = () => resolve();
            s.onerror = () => reject(new Error('Could not load Paystack'));
            document.head.appendChild(s);
          });
        } catch {}
        if (window.PaystackPop) {
          const handler = window.PaystackPop.setup({
            key: PAYSTACK_KEY,
            access_code: res.access_code,
            onClose: () => {
              setPayingId(null);
            },
            callback: (resp) => {
              const ref = resp.reference || res.reference;
              window.location.href = `${window.location.origin}/payment/callback?reference=${encodeURIComponent(ref)}`;
            },
          });
          handler.openIframe();
          return;
        }
      }
      if (res?.ok && res?.authorization_url) {
        window.location.href = res.authorization_url;
        return;
      }
      toast({ title: 'Could not start payment', description: res?.error || 'Please try again.' });
    } catch (err) {
      toast({ title: 'Could not start payment', description: err?.message || 'Please try again.' });
    }
    setPayingId(null);
  };

  const handleDeliverOrder = async (e, order) => {
    e.preventDefault();
    e.stopPropagation();
    if (!order?.id) return;
    setDeliveringId(order.id);
    try {
      await base44.entities.Order.update(order.id, {
        status: 'ready',
        estimated_delivery_window: '1–3 days',
      });
      await sendStockUpReadyEmail(order);
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? { ...item, status: 'ready', estimated_delivery_window: '1–3 days' }
            : item
        )
      );
      toast({
        title: 'Stock-Up ready for delivery',
        description: 'Customer notified that their order will be delivered in 1–3 days.',
      });
    } catch (err) {
      toast({
        title: 'Could not mark ready for delivery',
        description: err?.message || 'Please try again.',
      });
    } finally {
      setDeliveringId(null);
    }
  };

  const reorder = (e, order) => {
    e.preventDefault();
    e.stopPropagation();
    const cartItems = (order.items || []).map((it) => ({
      id: it.name,
      name: it.name,
      price: it.price || 0,
      quantity: it.quantity || 1,
      unit: it.unit || '',
    }));
    if (cartItems.length === 0) {
      toast({ title: 'No items to reorder' });
      return;
    }
    addItems(cartItems);
    toast({ title: `Added ${cartItems.length} item${cartItems.length > 1 ? 's' : ''} to cart` });
    navigate('/cart');
  };

  const loadOrders = async () => {
    try {
      const me = await base44.auth.me();
      const adminRole =
        me?.role === 'admin' || me?.user_role === 'admin' || Boolean(me?.is_admin);
      setIsAdmin(adminRole);

      if (me?.id) {
        setUserId(me.email || me.id);
        window.OneSignalDeferred = window.OneSignalDeferred || [];
        window.OneSignalDeferred.push(async function (OneSignal) {
          try {
            if (OneSignal.User?.PushSubscription?.optedIn) {
              await OneSignal.login(String(me.email || me.id));
            }
          } catch {}
        });
      }

      const result = adminRole
        ? await base44.entities.Order.list({ sort: '-created_date', limit: 100 })
        : await base44.entities.Order.filter(
            { customer_email: me?.email || '' },
            { sort: '-created_date', limit: 100 }
          );
      setOrders(result?.items || (Array.isArray(result) ? result : []));
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filtered = orders.filter((o) => {
    if (o.payment_status === 'Abandoned') return false;
    if (tab === 'active') return ACTIVE.includes(o.status);
    if (tab === 'delivered') return o.status === 'delivered';
    return o.status === 'cancelled';
  });

  return (
    <PullToRefresh onRefresh={loadOrders}>
      <div className="uk-page">
        {!pushSubscribed && (
          <div className="uk-card p-3.5 mb-4 flex items-center justify-between gap-3 border-retail/20 bg-primary/5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-retail/10 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-retail" />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-foreground">Get live order & rider updates</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Know the exact minute your market run arrives.
                </p>
              </div>
            </div>
            <button
              onClick={enableNotifications}
              className="shrink-0 bg-retail text-retail-foreground text-[11px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
            >
              Enable
            </button>
          </div>
        )}

        <div className="uk-tabs mb-4">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`uk-tab ${tab === t.key ? 'uk-tab-active' : ''}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14">
            <ShoppingBag className="w-9 h-9 text-muted-foreground/40 mx-auto mb-2.5" />
            <p className="uk-sub">No {tab} orders yet.</p>
            <Link
              to="/"
              className="inline-block mt-3.5 bg-retail text-retail-foreground text-[13px] font-bold px-5 py-2.5 rounded-lg"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((o) => {
              const isActive = ACTIVE.includes(o.status);
              const stockUp = isStockUpOrder(o);
              const stepIdx = ACTIVE_STEP_INDEX[o.status] ?? -1;
              const progressPct = stepIdx >= 0 ? ((stepIdx + 1) / 5) * 100 : 100;
              return (
                <div key={o.id} className="uk-card px-3.5 py-3">
                  <Link
                    to={isActive && o.payment_status === 'Paid' ? `/track?id=${o.id}` : `/orders/${o.id}`}
                    className="block active:opacity-70 transition-opacity"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-foreground truncate">{o.order_number}</p>
                        <p className="uk-list-sub">
                          {formatDate(o.created_date)} · {(o.items?.length || 0)} item
                          {(o.items?.length || 0) === 1 ? '' : 's'}
                          {stockUp ? ' · Stock-Up (1–3 days)' : ''}
                        </p>
                      </div>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="flex items-end justify-between gap-2 mt-2.5">
                      <div>
                        <p className="text-[15px] font-bold text-foreground">
                          ₦{(o.total || 0).toLocaleString()}
                        </p>
                        <p
                          className={`flex items-center gap-1 text-[11px] font-medium ${
                            o.payment_status === 'Paid'
                              ? 'text-retail'
                              : o.payment_status === 'Failed'
                              ? 'text-red-600'
                              : 'text-amber-600'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          Payment {o.payment_status === 'Paid' ? 'Successful' : o.payment_status || 'Pending'}
                        </p>
                      </div>
                      {isActive ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-retail pb-0.5">
                          Track Order <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      ) : (o.items?.length || 0) > 0 ? (
                        <button
                          onClick={(e) => reorder(e, o)}
                          className="flex items-center gap-1.5 border border-retail text-retail text-[11px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
                        >
                          <RotateCw className="w-3 h-3" /> Reorder
                        </button>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground pb-0.5">
                          Details <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    {isActive && o.payment_status === 'Paid' && (
                      <div className="mt-2.5">
                        <div className="h-1 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-retail transition-all duration-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </Link>
                  {isAdmin && isActive && (
                    <button
                      onClick={(e) => handleDeliverOrder(e, o)}
                      disabled={deliveringId === o.id}
                      className="w-full mt-2.5 h-9 rounded-lg border border-retail bg-secondary text-retail text-[12px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {deliveringId === o.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending 1–3 Day Notice…
                        </>
                      ) : (
                        <>
                          <Truck className="w-3.5 h-3.5" /> Deliver (1–3 Days Email)
                        </>
                      )}
                    </button>
                  )}
                  {o.payment_status !== 'Paid' && (
                    <button
                      onClick={(e) => payNow(e, o)}
                      disabled={payingId === o.id}
                      className="w-full mt-2.5 h-9 rounded-lg bg-retail text-retail-foreground text-[12px] font-bold disabled:opacity-50"
                    >
                      {payingId === o.id
                        ? 'Starting…'
                        : o.payment_status === 'Failed'
                        ? 'Retry Payment'
                        : 'Pay Now'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
