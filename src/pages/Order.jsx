import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useCart } from '@/context/CartContext';
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Plus,
  Minus,
  Trash2,
  Loader2,
} from 'lucide-react';
import { Image } from '@/components/ui/image';

const ACTIVE = ['new', 'processing', 'ready', 'on_the_way'];
const TABS = [
  { key: 'cart', label: 'Cart' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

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
  if (status === 'delivered')
    return (
      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF6EF] text-[#1E7E34] flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" /> Completed
      </span>
    );
  if (status === 'cancelled')
    return (
      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 flex items-center gap-1">
        <XCircle className="w-3 h-3" /> Cancelled
      </span>
    );
  return (
    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 flex items-center gap-1">
      <Clock className="w-3 h-3" /> In Progress
    </span>
  );
}

export default function Order() {
  const [tab, setTab] = useState('cart');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { items, total, updateQuantity, removeItem, itemCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        const result = await base44.entities.Order.filter(
          { customer_email: me?.email || '' },
          { sort: '-created_date', limit: 100 }
        );
        setOrders(result.items || []);
      } catch {}
      setLoading(false);
    })();
  }, []);

  const ongoing = orders.filter((o) => ACTIVE.includes(o.status));
  const completed = orders.filter((o) => !ACTIVE.includes(o.status));
  const grandTotal = total;
  const renderOrderList = (list, emptyLabel) => {
    if (loading)
      return (
        <div className="flex justify-center py-14">
          <Loader2 className="w-6 h-6 animate-spin text-[#1E7E34]" />
        </div>
      );
    if (list.length === 0)
      return (
        <div className="bg-white rounded-2xl p-8 text-center shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
          <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto mb-2.5" />
          <p className="text-xs font-medium text-gray-500">{emptyLabel}</p>
          <Link
            to="/"
            className="inline-block mt-4 bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold px-5 py-2.5 rounded-full active:scale-95 transition-all"
          >
            Start Shopping
          </Link>
        </div>
      );
    return (
      <div className="space-y-2.5">
        {list.map((o) => (
          <Link
            key={o.id}
            to={`/orders/${o.id}`}
            className="block bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[13px] font-bold text-gray-900">
                {o.order_number}
              </span>
              <StatusBadge status={o.status} />
            </div>
            <p className="text-[11px] text-gray-400 mb-2">
              {formatDate(o.created_date)}
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <span className="text-[11px] text-gray-500 font-medium">
                {o.items?.length || 0} item{(o.items?.length || 0) > 1 ? 's' : ''}
              </span>
              <span className="flex items-center gap-0.5 font-extrabold text-[#1E7E34] text-[13px]">
                ₦{(o.total || 0).toLocaleString()}
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-40 max-w-md mx-auto">
      {/* Borderless Pill Category Tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4">
        {TABS.map((t) => {
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                isActive
                  ? 'bg-[#1E7E34] text-white shadow-[0_3px_10px_rgba(30,126,52,0.22)]'
                  : 'bg-[#ECEFED] text-gray-600 hover:bg-gray-200/80'
              }`}
            >
              {t.label}
              {t.key === 'cart' && itemCount > 0 ? ` (${itemCount})` : ''}
            </button>
          );
        })}
      </div>

      {/* Compact Cart Items List */}
      {tab === 'cart' &&
        (items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
            <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto mb-2.5" />
            <p className="text-xs font-medium text-gray-500">Your cart is empty.</p>
            <Link
              to="/"
              className="inline-block mt-4 bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold px-5 py-2.5 rounded-full active:scale-95 transition-all"
            >
              Add Items
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((i) => (
              <div
                key={i.id}
                className="bg-white rounded-2xl p-2.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex items-center gap-3"
              >
                {/* Compact Product Thumbnail */}
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F4F7F5] shrink-0">
                  <Image
                    src={i.image}
                    alt={i.name}
                    className="w-14 h-14 object-contain"
                    fittingType="contain"
                  />
                </div>

                {/* Title, Unit & Price */}
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] font-bold text-gray-900 leading-tight line-clamp-1">
                    {i.name}
                  </p>
                  <p className="text-[10.5px] text-gray-400 mt-0.5 truncate">
                    {i.unit || '1 pack'}
                  </p>
                  <p className="text-[13px] font-extrabold text-[#1E7E34] mt-1 leading-none">
                    ₦{(i.price * i.quantity).toLocaleString()}
                  </p>
                </div>

                {/* Right-Aligned Remove & Pill Stepper */}
                <div className="flex flex-col items-end justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => removeItem(i.id)}
                    aria-label="Remove item"
                    className="p-1 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center bg-[#F4F7F5] rounded-full p-0.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(i.id, i.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-6 h-6 rounded-full flex items-center justify-center text-gray-700 hover:bg-white transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-[11.5px] font-extrabold text-gray-900">
                      {i.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(i.id, i.quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-6 h-6 rounded-full bg-[#1E7E34] text-white flex items-center justify-center active:scale-90 transition-transform"
                    >
                      <Plus className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}

      {tab === 'ongoing' && renderOrderList(ongoing, 'No ongoing orders.')}
      {tab === 'completed' && renderOrderList(completed, 'No completed orders yet.')}

      {/* Sleek Sticky Checkout Dock */}
      {tab === 'cart' && items.length > 0 && (
        <div
          className="fixed left-0 right-0 max-w-md mx-auto px-4 pt-2.5 bg-white/95 backdrop-blur-md border-t border-gray-100 z-20"
          style={{
            bottom: 0,
            paddingBottom: 'calc(env(safe-area-inset-bottom) + 72px)',
          }}
        >
          <div className="flex items-center justify-between text-[11px] mb-2 px-1">
            <span className="text-gray-500 font-medium">
              {itemCount} {itemCount === 1 ? 'item' : 'items'} in cart
            </span>
            <span className="font-extrabold text-gray-900 text-xs">
              Total ₦{grandTotal.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full h-11 rounded-full bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold flex items-center justify-center shadow-[0_4px_14px_rgba(30,126,52,0.24)] active:scale-98 transition-all"
          >
            Checkout — ₦{grandTotal.toLocaleString()}
          </button>
        </div>
      )}
    </div>
  );
}
