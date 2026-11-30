import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { notifyOrderStatusChanged } from '@/lib/notifications';
import SheetSelect from '@/components/SheetSelect';
import {
  Bike,
  Calendar,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import AssignRiderSheet from '@/components/admin/AssignRiderSheet';

const STATUSES = [
  { value: 'awaiting_payment', label: 'Awaiting Payment', color: 'bg-amber-100 text-amber-700' },
  { value: 'new', label: 'Order Placed', color: 'bg-muted text-gray-700' },
  { value: 'processing', label: 'Being Prepared', color: 'bg-amber-100 text-amber-700' },
  { value: 'ready', label: 'Ready for Delivery', color: 'bg-blue-100 text-blue-700' },
  { value: 'on_the_way', label: 'Out for Delivery', color: 'bg-purple-100 text-purple-700' },
  { value: 'delivered', label: 'Delivered', color: 'bg-green-100 text-green-700' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-700' },
];

function getRows(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data)) return response.data;
  return null;
}

function formatMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString('en-NG') : '0';
}

function StatusBadge({ status }) {
  const selectedStatus = STATUSES.find((item) => item.value === status);
  const statusInfo = selectedStatus || STATUSES[1];

  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusInfo.color}`}>
      {statusInfo.label}
    </span>
  );
}

function OrderCard({
  order,
  onStatusChange,
  updatingId,
  highlighted,
  onViewCustomer,
  onAssignRider,
}) {
  const [expanded, setExpanded] = useState(Boolean(highlighted));
  const [review, setReview] = useState(null);
  const [reviewLoaded, setReviewLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    if (expanded && order.status === 'delivered' && !reviewLoaded) {
      base44.entities.DeliveryReview
        .filter({ order_id: order.id })
        .then((response) => {
          const rows = getRows(response) || [];
          if (active) setReview(rows[0] || null);
        })
        .catch((error) => {
          console.error('Could not load delivery review:', error);
        })
        .finally(() => {
          if (active) setReviewLoaded(true);
        });
    }

    return () => {
      active = false;
    };
  }, [expanded, order.id, order.status, reviewLoaded]);

  const items = Array.isArray(order.items) ? order.items : [];
  const isTerminalStatus = ['delivered', 'cancelled'].includes(order.status);

  return (
    <div
      className={`rounded-2xl border bg-card p-4 ${
        highlighted
          ? 'border-[#2E7D32] ring-1 ring-[#2E7D32]/20'
          : 'border-border'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((current) => !current)}
        className="flex w-full items-center justify-between text-left"
      >
        <div className="min-w-0 text-left">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-foreground">
              {order.order_number || `Order ${order.id}`}
            </span>
            <StatusBadge status={order.status} />

            {order.payment_status === 'Paid' ? (
              <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                PAID
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                {(order.payment_status || 'PENDING').toUpperCase()}
              </span>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {order.customer_name || 'Customer'} · {items.length} items · ₦{formatMoney(order.total)}
          </p>
        </div>

        <span className="ml-3 text-xs text-muted-foreground">
          {expanded ? 'Close' : 'View'}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3 w-3" />
              {order.customer_email || 'No email'}
            </p>

            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Phone className="h-3 w-3" />
              {order.customer_phone || 'No phone number'}
            </p>

            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
              <span>
                {order.customer_address || 'No delivery address'}
                {order.landmark ? ` (Near ${order.landmark})` : ''}
              </span>
            </p>
          </div>

          {onViewCustomer && order.customer_email && (
            <button
              type="button"
              onClick={() => onViewCustomer(order.customer_email)}
              className="flex items-center gap-1 text-xs font-semibold text-[#2E7D32]"
            >
              View this customer's order history →
            </button>
          )}

          <div className="space-y-1 rounded-xl bg-muted/50 p-2">
            {items.length > 0 ? (
              items.map((item, index) => {
                const quantity = Number(item.quantity) || 1;
                const price = Number(item.price) || 0;

                return (
                  <div
                    key={`${item.id || item.name || 'item'}-${index}`}
                    className="flex justify-between gap-3 text-xs"
                  >
                    <span className="text-gray-700">
                      {quantity}x {item.name || 'Item'}
                    </span>

                    <span className="shrink-0 font-medium text-muted-foreground">
                      ₦{formatMoney(price * quantity)}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-muted-foreground">
                No item details available.
              </p>
            )}
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-bold text-[#2E7D32]">
              ₦{formatMoney(order.total)}
            </span>
          </div>

          <div className="space-y-1 rounded-xl bg-muted/50 p-2">
            <div className="flex justify-between gap-3 text-xs">
              <span className="text-muted-foreground">Payment</span>
              <span className="text-right font-medium text-foreground">
                {order.payment_status === 'Paid'
                  ? '✓ Paid · Paystack'
                  : order.payment_status || 'Pending'}
              </span>
            </div>

            {order.paystack_reference && (
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Reference</span>
                <span className="break-all text-right text-[10px] font-medium text-foreground">
                  {order.paystack_reference}
                </span>
              </div>
            )}

            {order.payment_channel && (
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Channel</span>
                <span className="font-medium capitalize text-foreground">
                  {order.payment_channel}
                </span>
              </div>
            )}

            {order.payment_timestamp && order.payment_status === 'Paid' && (
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Paid at</span>
                <span className="text-right font-medium text-foreground">
                  {new Date(order.payment_timestamp).toLocaleString('en-NG')}
                </span>
              </div>
            )}
          </div>

          {order.status === 'delivered' && (
            <div className="rounded-xl bg-primary/10 p-2.5">
              <p className="mb-1 text-xs font-semibold text-gray-600">
                Delivery Rating
              </p>

              {!reviewLoaded ? (
                <p className="text-xs text-gray-400">Loading…</p>
              ) : review ? (
                <>
                  <div className="mb-1 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3.5 w-3.5 ${
                          star <= Number(review.rating)
                            ? 'fill-[#FFB300] text-[#FFB300]'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}

                    <span className="ml-1 text-xs text-gray-600">
                      {review.rating}/5
                    </span>
                  </div>

                  {review.comment && (
                    <p className="text-xs italic text-gray-700">
                      "{review.comment}"
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-gray-400">
                  No rating submitted yet
                </p>
              )}
            </div>
          )}

          {!isTerminalStatus && order._paid && (
            <button
              type="button"
              onClick={() => onAssignRider(order)}
              className="mb-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] text-xs font-bold text-white transition-transform active:scale-[0.98]"
            >
              <Bike className="h-3.5 w-3.5" />
              Assign Rider
            </button>
          )}

          {!isTerminalStatus && !order._paid && (
            <p className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-amber-600">
              <Lock className="h-3 w-3" />
              Rider assignment requires confirmed payment
            </p>
          )}

          <div>
            <p className="mb-1.5 text-xs font-semibold text-gray-600">
              Update Status
            </p>

            <div className="flex flex-wrap gap-1.5">
              {STATUSES.filter(
                (status) => status.value !== 'awaiting_payment'
              ).map((status) => (
                <button
                  key={status.value}
                  type="button"
                  onClick={() => onStatusChange(order.id, status.value)}
                  disabled={
                    updatingId === order.id ||
                    order.status === status.value
                  }
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                    order.status === status.value
                      ? 'border-[#2E7D32] bg-[#2E7D32] text-white'
                      : 'border-gray-200 bg-card text-gray-700 hover:border-[#2E7D32]'
                  }`}
                >
                  {status.label}
                </button>
              ))}
            </div>

            {updatingId === order.id && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-gray-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Updating order status...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export default function AdminOrders() {
  const [searchParams] = useSearchParams();
  const highlightOrder = searchParams.get('order');

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [paymentWarning, setPaymentWarning] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [customerFilter, setCustomerFilter] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [assignOrder, setAssignOrder] = useState(null);

  // Check admin authentication
  useEffect(() => {
    let active = true;

    base44.auth.me()
      .then((currentUser) => {
        if (active) setUser(currentUser || null);
      })
      .catch((error) => {
        console.error('Admin authentication lookup failed:', error);

        if (active) {
          setLoadError(
            error?.message ||
              'Could not verify your admin session. Please sign in again.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setAuthChecked(true);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load orders independently from payment verification
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setPaymentWarning('');

    try {
      const orderResponse = await base44.entities.Order.list(
        '-created_date',
        100
      );

      const orderList = getRows(orderResponse);

      if (!orderList) {
        throw new Error(
          'The orders service returned an unexpected response.'
        );
      }

      // Display orders immediately, even if payment lookup fails.
      setOrders(
        orderList.map((order) => ({
          ...order,
          _paid: false,
        }))
      );

      // Payment verification is separate from order retrieval.
      try {
        const paymentResponse = await base44.entities.Payment.filter(
          { status: 'paid' },
          { limit: 200, fields: ['order_id'] }
        );

        const paymentList = getRows(paymentResponse) || [];

        const paidOrderIds = new Set(
          paymentList
            .map((payment) => payment.order_id)
            .filter(Boolean)
        );

        setOrders(
          orderList.map((order) => ({
            ...order,
            _paid: paidOrderIds.has(order.id),
          }))
        );
      } catch (paymentError) {
        console.error(
          'Admin payment verification lookup failed:',
          paymentError
        );

        setPaymentWarning(
          'Orders loaded, but payment verification is temporarily unavailable. Rider assignment remains locked until payment can be verified.'
        );
      }
    } catch (error) {
      console.error('Admin orders loading failed:', error);

      setLoadError(
        error?.message ||
          'Could not load orders. Please refresh and try again.'
      );

      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadOrders();
    } else if (authChecked) {
      setLoading(false);
    }
  }, [user, authChecked, loadOrders]);

  // Update order status and notify customer
  const handleStatusChange = async (orderId, newStatus) => {
    const previousOrders = orders;

    setUpdatingId(orderId);

    try {
      await notifyOrderStatusChanged(orderId, newStatus);

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );
    } catch (error) {
      console.error('Order status update failed:', error);

      setOrders(previousOrders);

      window.alert(
        error?.message ||
          'Failed to update order status. Please try again.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Authentication loading screen
  if (!authChecked && loading) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  // Missing admin session
  if (!user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <Lock className="mb-3 h-12 w-12 text-gray-300" />

        <h2 className="mb-1 text-lg font-bold text-foreground">
          Admin session unavailable
        </h2>

        <p className="mb-4 text-sm text-muted-foreground">
          {loadError || 'Please sign in again to manage orders.'}
        </p>

        <Link
          to="/"
          className="text-sm font-bold text-[#2E7D32]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  // Admin role verification
  if (user.role !== 'admin') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <Lock className="mb-3 h-12 w-12 text-gray-300" />

        <h2 className="mb-1 text-lg font-bold text-foreground">
          Admins Only
        </h2>

        <p className="mb-4 text-sm text-muted-foreground">
          You need an admin account to manage orders.
        </p>

        <Link
          to="/"
          className="text-sm font-bold text-[#2E7D32]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  // Customer-specific order filtering
  const visibleOrders = customerFilter
    ? orders.filter(
        (order) => order.customer_email === customerFilter
      )
    : orders;

  // Search, status, payment and date filters
  const filteredOrders = visibleOrders.filter((order) => {
    if (
      statusFilter !== 'all' &&
      order.status !== statusFilter
    ) {
      return false;
    }

    if (
      paymentFilter !== 'all' &&
      (order.payment_status || 'Pending') !== paymentFilter
    ) {
      return false;
    }

    if (dateFilter) {
      const createdDate = order.created_date
        ? new Date(order.created_date)
        : null;

      const orderDate =
        createdDate && !Number.isNaN(createdDate.getTime())
          ? createdDate.toISOString().slice(0, 10)
          : '';

      if (orderDate !== dateFilter) return false;
    }

    if (search.trim()) {
      const query = search.trim().toLowerCase();

      const searchableText = `
        ${order.customer_name || ''}
        ${order.customer_email || ''}
        ${order.order_number || ''}
      `.toLowerCase();

      if (!searchableText.includes(query)) return false;
    }

    return true;
  });

  const hasFilters = Boolean(
    search.trim() ||
      statusFilter !== 'all' ||
      paymentFilter !== 'all' ||
      dateFilter
  );

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPaymentFilter('all');
    setDateFilter('');
  };

  return (
    <div className="p-4 pb-10">

      {/* Customer order history filter */}
      {customerFilter && (
        <div className="mb-4 flex items-center justify-between rounded-2xl bg-primary/10 px-4 py-3">
          <div>
            <p className="text-sm font-bold text-[#2E7D32]">
              {customerFilter}
            </p>

            <p className="text-xs text-gray-600">
              {visibleOrders.length} order
              {visibleOrders.length !== 1 ? 's' : ''} · ₦
              {formatMoney(
                visibleOrders.reduce(
                  (sum, order) =>
                    sum + (Number(order.total) || 0),
                  0
                )
              )}{' '}
              spent
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCustomerFilter(null)}
            className="text-xs font-semibold text-[#2E7D32] underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Page heading */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link
            to="/profile"
            aria-label="Back to profile"
            className="-ml-1.5 rounded-full p-1.5 hover:bg-black/5"
          >
            <span className="sr-only">Back</span>
          </Link>

          <h1 className="text-xl font-bold text-foreground">
            Manage Orders
          </h1>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-50"
          title="Refresh orders"
        >
          <RefreshCw
            className={`h-4 w-4 text-muted-foreground ${
              loading ? 'animate-spin' : ''
            }`}
          />
        </button>
      </div>

      <p className="mb-4 text-xs text-muted-foreground">
        Tap an order to expand it and update its status. The customer is
        emailed automatically when the status changes.
      </p>

      {/* Order loading error */}
      {loadError && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <p className="mb-1 font-semibold">
            Orders could not be loaded
          </p>

          <p>{loadError}</p>

          <button
            type="button"
            onClick={loadOrders}
            className="mt-2 font-bold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Payment warning */}
      {paymentWarning && (
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          {paymentWarning}
        </div>
      )}

      {/* Search and filters */}
      <div className="mb-3 space-y-3 rounded-2xl border border-border bg-card p-3">

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email or order no."
            className="h-10 w-full rounded-xl border border-gray-200 pl-9 pr-3 text-sm outline-none focus:border-[#2E7D32]"
          />
        </div>

        <div className="flex flex-wrap gap-2">

          <SheetSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All statuses' },
              ...STATUSES,
            ]}
            placeholder="All statuses"
            title="Filter by status"
            triggerClassName="flex-1 min-w-[130px] h-10 flex items-center justify-between text-sm rounded-xl border border-gray-200 px-3 bg-card"
          />

          <SheetSelect
            value={paymentFilter}
            onChange={setPaymentFilter}
            options={[
              { value: 'all', label: 'All payments' },
              { value: 'Pending', label: 'Awaiting Payment' },
              { value: 'Paid', label: 'Paid' },
              { value: 'Failed', label: 'Failed' },
              { value: 'Abandoned', label: 'Abandoned' },
            ]}
            placeholder="All payments"
            title="Filter by payment"
            triggerClassName="flex-1 min-w-[130px] h-10 flex items-center justify-between text-sm rounded-xl border border-gray-200 px-3 bg-card"
          />

          <div className="relative min-w-[150px] flex-1">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <input
              type="date"
              value={dateFilter}
              onChange={(event) =>
                setDateFilter(event.target.value)
              }
              className="h-10 w-full rounded-xl border border-gray-200 pl-9 pr-2 text-sm outline-none focus:border-[#2E7D32]"
            />
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1 text-xs font-semibold text-[#2E7D32]"
          >
            <X className="h-3 w-3" />
            Clear filters
          </button>
        )}
      </div>

      {/* Order count */}
      <p className="mb-3 px-1 text-xs text-gray-400">
        {filteredOrders.length} order
        {filteredOrders.length !== 1 ? 's' : ''}
      </p>

      {/* Loading, empty state or orders */}
      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2E7D32]" />

          <p className="mt-2 text-sm text-gray-400">
            Loading orders…
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-gray-400">
            {loadError
              ? 'Orders are unavailable because the request failed.'
              : 'No orders match your filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onStatusChange={handleStatusChange}
              updatingId={updatingId}
              highlighted={
                highlightOrder === order.order_number
              }
              onViewCustomer={setCustomerFilter}
              onAssignRider={setAssignOrder}
            />
          ))}
        </div>
      )}

      {/* Rider assignment */}
      <AssignRiderSheet
        order={assignOrder}
        open={Boolean(assignOrder)}
        onClose={() => setAssignOrder(null)}
        onAssigned={loadOrders}
      />

    </div>
  );
}