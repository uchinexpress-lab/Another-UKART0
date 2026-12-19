import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { logStaffAction } from '@/lib/staffAudit';
import { canAccessPage } from '@/lib/staffRoles';
import { useAuth } from '@/lib/AuthContext';
import AssignRiderSheet from '@/components/admin/AssignRiderSheet';
import { notifyOrderStatusChanged, buildWhatsAppUrl, buildSmsUrl } from '@/lib/notifications';
import {
  Search, ChevronDown, ChevronUp, Bike, RefreshCw, Loader2,
  Mail, Phone, MapPin, PackageCheck, Utensils, ShoppingBag, Boxes, Truck,
} from 'lucide-react';
import SheetSelect from '@/components/SheetSelect';

const ALL_STATUSES = [
  { value: 'new', label: 'Order Placed' },
  { value: 'processing', label: 'Being Prepared' },
  { value: 'ready', label: 'Ready for Delivery' },
  { value: 'on_the_way', label: 'Delivering' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STOCKUP_PACKAGE_STATUSES = [
  { value: 'on_the_way', label: 'Delivering' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const ORDER_TYPE_OPTIONS = [
  { value: 'all', label: 'All Order Types' },
  { value: 'normal', label: 'Normal Orders' },
  { value: 'meal_kit', label: 'Meal Kits' },
  { value: 'package', label: 'Foodstuff Packages' },
  { value: 'stock_up', label: 'Stock-Up Orders' },
];

function isStockUpOrder(order) {
  if (!order) return false;
  return Boolean(
    order.is_stock_up ||
      order.order_type === 'stock_up' ||
      order.plan_type === 'stock_up' ||
      order.stock_up_plan_id ||
      order.stockup_plan_id ||
      String(order.order_number || '').toUpperCase().startsWith('UK-SU-')
  );
}

function cleanPackageTitle(rawName = '') {
  return String(rawName)
    .replace(/\s*\(Stock-Up[^)]*\)\s*/gi, '')
    .trim();
}

function getOrderClassification(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const stockUp = isStockUpOrder(order);

  const hasMealKit = items.some((it) => {
    const meta = `${it?.type || ''} ${it?.category || ''} ${it?.name || ''} ${it?.unit || ''}`.toLowerCase();
    return Boolean(
      it?.meal_kit_id ||
        it?.mealKitId ||
        it?.type === 'meal_kit' ||
        it?.category === 'meal_kit' ||
        meta.includes('meal kit') ||
        meta.includes('mealkit')
    );
  });

  const packageNames = [];
  let hasPackage = false;

  for (const it of items) {
    const meta = `${it?.type || ''} ${it?.category || ''} ${it?.name || ''} ${it?.unit || ''}`.toLowerCase();
    const isPkg = Boolean(
      it?.package_id ||
        it?.packageId ||
        it?.type === 'package' ||
        it?.category === 'package' ||
        meta.includes('package')
    );
    if (isPkg) {
      hasPackage = true;
      const cleaned = cleanPackageTitle(it?.name || '');
      if (cleaned && !packageNames.includes(cleaned)) {
        packageNames.push(cleaned);
      }
    }
  }

  return {
    stockUp,
    hasMealKit,
    hasPackage,
    isStockUpOrPackage: stockUp || hasPackage,
    packageNames,
  };
}

async function sendStatusEmailAutomatically(order, newStatus, isStockUpOrPackage) {
  if (!order?.id) return;

  const isDeliveringStockUp = newStatus === 'on_the_way' && isStockUpOrPackage;
  const payload = isDeliveringStockUp
    ? {
        type: 'stock_up_ready_for_delivery',
        event: 'stock_up_ready_for_delivery',
        orderId: order.id,
        orderNumber: order.order_number,
        customerEmail: order.customer_email,
        customerName: order.customer_name,
        status: newStatus,
        deliveryWindow: '1–3 days',
        message:
          'Your Stock-Up / Foodstuff Package order is now out for delivery within 1–3 days, and a delivery agent will call you soon.',
      }
    : {
        type: 'status',
        event: 'order_status_changed',
        orderId: order.id,
        orderNumber: order.order_number,
        customerEmail: order.customer_email,
        customerName: order.customer_name,
        status: newStatus,
        ...(isStockUpOrPackage ? { deliveryWindow: '1–3 days' } : {}),
      };

  try {
    await notifyOrderStatusChanged(order.id, newStatus);
  } catch {}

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
    console.error('Order status email notification failed:', err);
  }
}

export default function StaffOrders() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [specificPackage, setSpecificPackage] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [assignOrder, setAssignOrder] = useState(null);

  const canManage = canAccessPage(user, 'orders');

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Order.filter({}, { sort: '-created_date', limit: 100 });
      const paidRes = await base44.entities.Payment.filter(
        { status: 'paid' },
        { limit: 200, fields: ['order_id'] }
      ).catch(() => ({ items: [] }));
      const paidIds = new Set((paidRes.items || []).map((p) => p.order_id));
      setOrders(
        (res.items || []).map((o) => ({
          ...o,
          _paid: paidIds.has(o.id) || o.payment_status === 'Paid',
        }))
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (order, newStatus, isStockUpOrPackage = false) => {
    if (!order?.id) return;
    setUpdatingId(order.id);
    try {
      const updates = { status: newStatus };
      if (isStockUpOrPackage && newStatus === 'on_the_way') {
        updates.estimated_delivery_window = '1–3 days';
      }
      await base44.entities.Order.update(order.id, updates);
      await sendStatusEmailAutomatically(order, newStatus, isStockUpOrPackage);
      await logStaffAction('order_status_changed', {
        entity_type: 'Order',
        record_id: order.id,
        record_name: order.order_number,
        new_value: newStatus,
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: newStatus,
                ...(updates.estimated_delivery_window
                  ? { estimated_delivery_window: updates.estimated_delivery_window }
                  : {}),
              }
            : o
        )
      );
    } catch (e) {
      const reason =
        e?.response?.data?.error || e?.data?.error || e?.message || 'Please try again.';
      alert(`Failed to update order status — ${reason}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const packageOptions = useMemo(() => {
    const names = new Set();
    for (const o of orders) {
      const cls = getOrderClassification(o);
      cls.packageNames.forEach((n) => names.add(n));
    }
    return [
      { value: 'all', label: 'All Packages' },
      ...Array.from(names)
        .sort((a, b) => a.localeCompare(b))
        .map((name) => ({ value: name, label: name })),
    ];
  }, [orders]);

  const filtered = orders.filter((o) => {
    if (o.status === 'awaiting_payment') return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (paymentFilter !== 'all' && o.payment_status !== paymentFilter) return false;

    const cls = getOrderClassification(o);

    if (typeFilter === 'meal_kit' && !cls.hasMealKit) return false;
    if (typeFilter === 'package' && !cls.hasPackage) return false;
    if (typeFilter === 'stock_up' && !cls.stockUp) return false;
    if (typeFilter === 'normal' && (cls.hasMealKit || cls.hasPackage || cls.stockUp)) {
      return false;
    }

    if (specificPackage !== 'all' && !cls.packageNames.includes(specificPackage)) {
      return false;
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      const itemText = (o.items || []).map((i) => i?.name || '').join(' ');
      const hay =
        `${o.customer_name || ''} ${o.customer_email || ''} ${o.order_number || ''} ${o.customer_phone || ''} ${o.alternate_phone || ''} ${o.stock_up_plan_id || ''} ${itemText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500">{filtered.length} orders</p>
        </div>
        <button onClick={loadOrders} className="p-2 rounded-lg hover:bg-gray-100">
          <RefreshCw className="w-4 h-4 text-gray-600" />
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, phone, email, order #, or item"
            className="w-full pl-9 pr-3 h-9 text-sm rounded-lg border border-gray-200 outline-none focus:border-[#2E7D32]"
          />
        </div>

        <SheetSelect
          value={typeFilter}
          onChange={(val) => {
            setTypeFilter(val);
            if (val !== 'package') setSpecificPackage('all');
          }}
          title="Order type"
          triggerClassName="h-9 flex items-center justify-between text-sm rounded-lg border border-gray-200 px-3 bg-white"
          options={ORDER_TYPE_OPTIONS}
        />

        {(typeFilter === 'package' || specificPackage !== 'all') && (
          <SheetSelect
            value={specificPackage}
            onChange={setSpecificPackage}
            title="Specific package"
            triggerClassName="h-9 flex items-center justify-between text-sm rounded-lg border border-gray-200 px-3 bg-white"
            options={packageOptions}
          />
        )}

        <SheetSelect
          value={statusFilter}
          onChange={setStatusFilter}
          title="Order status"
          triggerClassName="h-9 flex items-center justify-between text-sm rounded-lg border border-gray-200 px-3 bg-white"
          options={[{ value: 'all', label: 'All Statuses' }, ...ALL_STATUSES]}
        />

        <SheetSelect
          value={paymentFilter}
          onChange={setPaymentFilter}
          title="Payment status"
          triggerClassName="h-9 flex items-center justify-between text-sm rounded-lg border border-gray-200 px-3 bg-white"
          options={[
            { value: 'all', label: 'All Payments' },
            { value: 'Paid', label: 'Paid' },
            { value: 'Pending', label: 'Awaiting Payment' },
            { value: 'Failed', label: 'Failed' },
            { value: 'Abandoned', label: 'Abandoned' },
          ]}
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-gray-400">No orders found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Order #</th>
                  <th className="text-left px-4 py-3 font-semibold">Customer</th>
                  <th className="text-left px-4 py-3 font-semibold">Total</th>
                  <th className="text-left px-4 py-3 font-semibold">Payment</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((o) => {
                  const cls = getOrderClassification(o);
                  const availableStatuses = cls.isStockUpOrPackage
                    ? STOCKUP_PACKAGE_STATUSES
                    : ALL_STATUSES;

                  return (
                    <React.Fragment key={o.id}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{o.order_number}</span>
                            {cls.hasMealKit && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                                <Utensils className="w-3 h-3" /> Meal Kit
                              </span>
                            )}
                            {cls.hasPackage && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                                <Boxes className="w-3 h-3" /> {cls.packageNames[0] || 'Package'}
                              </span>
                            )}
                            {cls.stockUp && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                <PackageCheck className="w-3 h-3" /> Stock-Up · 1–3 days
                              </span>
                            )}
                            {!cls.hasMealKit && !cls.hasPackage && !cls.stockUp && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                                <ShoppingBag className="w-3 h-3" /> Normal Order
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-gray-900">{o.customer_name}</p>
                          <p className="text-xs text-gray-500">{o.customer_email}</p>
                        </td>
                        <td className="px-4 py-3 font-medium">₦{(o.total || 0).toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              o.payment_status === 'Paid'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {o.payment_status || 'Pending'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs font-medium text-gray-700">
                            {ALL_STATUSES.find((s) => s.value === o.status)?.label || o.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">
                          {new Date(o.created_date).toLocaleDateString('en-NG')}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
                            className="p-1 rounded hover:bg-gray-100"
                          >
                            {expandedId === o.id ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {expandedId === o.id && (
                        <tr className="bg-gray-50">
                          <td colSpan={7} className="px-4 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-1.5 text-xs">
                                <p className="font-semibold text-gray-700 mb-1">Customer Info</p>
                                <p className="flex items-center gap-1.5 text-gray-600">
                                  <Mail className="w-3 h-3" /> {o.customer_email}
                                </p>
                                <p className="flex items-center gap-1.5 text-gray-600">
                                  <Phone className="w-3 h-3" /> {o.customer_phone}
                                </p>
                                {o.customer_phone && (
                                  <div className="flex items-center gap-2 pt-1">
                                    <a
                                      href={buildWhatsAppUrl(o)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2.5 py-1 rounded bg-[#25D366] text-white text-[11px] font-bold hover:opacity-90"
                                    >
                                      WhatsApp Update
                                    </a>
                                    <a
                                      href={buildSmsUrl(o)}
                                      className="px-2.5 py-1 rounded bg-gray-800 text-white text-[11px] font-bold hover:opacity-90"
                                    >
                                      SMS Fallback
                                    </a>
                                  </div>
                                )}
                                <p className="flex items-start gap-1.5 text-gray-600">
                                  <MapPin className="w-3 h-3 mt-0.5" /> {o.customer_address}
                                </p>
                                {cls.isStockUpOrPackage && (
                                  <p className="text-emerald-800 font-medium text-[11px]">
                                    Delivery Window: {o.estimated_delivery_window || '1–3 days'}
                                    {o.stock_up_plan_id ? ` · Plan #${o.stock_up_plan_id}` : ''}
                                  </p>
                                )}
                                {o.paystack_reference && (
                                  <p className="text-gray-500 text-[11px] break-all">
                                    Ref: {o.paystack_reference}
                                  </p>
                                )}
                                {o.payment_timestamp && o.payment_status === 'Paid' && (
                                  <p className="text-gray-500 text-[11px]">
                                    Paid: {new Date(o.payment_timestamp).toLocaleString('en-NG')}
                                    {o.payment_channel ? ` · ${o.payment_channel}` : ''}
                                  </p>
                                )}
                              </div>
                              <div className="text-xs">
                                <p className="font-semibold text-gray-700 mb-1">
                                  Items ({o.items?.length || 0})
                                </p>
                                <div className="space-y-0.5">
                                  {o.items?.map((it, i) => (
                                    <p key={i} className="text-gray-600">
                                      {it.quantity}× {it.name} — ₦
                                      {((it.price || 0) * (it.quantity || 1)).toLocaleString()}
                                    </p>
                                  ))}
                                </div>
                              </div>
                              <div className="space-y-2">
                                {canManage &&
                                  !['delivered', 'cancelled'].includes(o.status) &&
                                  o._paid && (
                                    <button
                                      onClick={() => setAssignOrder(o)}
                                      className="w-full h-8 rounded-lg bg-[#1B4332] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                                    >
                                      <Bike className="w-3.5 h-3.5" /> Assign Rider
                                    </button>
                                  )}
                                {canManage && (
                                  <div>
                                    <p className="text-xs font-semibold text-gray-700 mb-1.5">
                                      Update Status (Email Sent Automatically)
                                    </p>
                                    <div className="flex flex-wrap gap-1">
                                      {availableStatuses.map((s) => (
                                        <button
                                          key={s.value}
                                          onClick={() =>
                                            handleStatusChange(o, s.value, cls.isStockUpOrPackage)
                                          }
                                          disabled={updatingId === o.id || o.status === s.value}
                                          className={`inline-flex items-center gap-1 text-[10px] font-medium px-2.5 py-1 rounded border ${
                                            o.status === s.value
                                              ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                                              : 'bg-white text-gray-700 border-gray-200 hover:border-[#2E7D32]'
                                          } ${updatingId === o.id ? 'opacity-50' : ''}`}
                                        >
                                          {s.value === 'on_the_way' && (
                                            <Truck className="w-3 h-3" />
                                          )}
                                          {s.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AssignRiderSheet
        order={assignOrder}
        open={!!assignOrder}
        onClose={() => setAssignOrder(null)}
        onAssigned={loadOrders}
      />
    </div>
  );
}
