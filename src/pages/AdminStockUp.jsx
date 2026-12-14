import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';
import {
  ArrowLeft,
  PiggyBank,
  Calendar,
  MapPin,
  Phone,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Package,
} from 'lucide-react';

export default function AdminStockUp() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('active'); // 'active' | 'completed' | 'all'
  const [runningCron, setRunningCron] = useState(false);

  const loadPlans = useCallback(async () => {
    try {
      const list = await base44.entities.StockUpPlan.list('-created_at', 200);
      const valid = (Array.isArray(list) ? list : []).filter(
        (p) => Number(p.amount_paid || 0) > 0
      );
      setPlans(valid);
    } catch (err) {
      toast({
        title: 'Could not load Stock-Up plans',
        description: err?.message || 'Check admin permissions',
        variant: 'destructive',
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleRunAutoDebit = async () => {
    setRunningCron(true);
    try {
      const { error } = await base44.auth._supabase.rpc('run_daily_stock_up_autodebit');
      if (error) throw error;
      toast({ title: 'Daily auto-debit & 45-day grace roundup check completed!' });
      await loadPlans();
    } catch (err) {
      toast({
        title: 'Could not run auto-debit',
        description: err?.message || 'Please try again',
        variant: 'destructive',
      });
    }
    setRunningCron(false);
  };
  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="w-7 h-7 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  const activePlans = plans.filter((p) => p.status === 'active');
  const completedPlans = plans.filter(
    (p) => p.status === 'completed' || p.status === 'rounded_up'
  );
  const totalCollected = plans.reduce((s, p) => s + Number(p.amount_paid || 0), 0);

  const visiblePlans =
    filter === 'active'
      ? activePlans
      : filter === 'completed'
      ? completedPlans
      : plans;

  return (
    <div className="uk-page space-y-4 pb-12">
      <div className="flex items-center justify-between">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Profile
        </Link>

        <button
          type="button"
          onClick={handleRunAutoDebit}
          disabled={runningCron}
          className="inline-flex items-center gap-1.5 bg-[#2E7D32] text-white text-xs font-bold px-3 py-1.5 rounded-xl active:scale-95 transition-transform disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${runningCron ? 'animate-spin' : ''}`} />
          {runningCron ? 'Running...' : 'Run Auto-Debit Now'}
        </button>
      </div>

      <div>
        <h1 className="uk-title text-lg">Stock-Up Plans (Pay Small-Small)</h1>
        <p className="text-xs text-muted-foreground">
          Monitor customer installment plans, collected funds, and upcoming deliveries.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="uk-card p-3">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Active</p>
          <p className="text-lg font-extrabold text-foreground mt-0.5">{activePlans.length}</p>
        </div>
        <div className="uk-card p-3">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Completed</p>
          <p className="text-lg font-extrabold text-[#2E7D32] mt-0.5">{completedPlans.length}</p>
        </div>
        <div className="uk-card p-3">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Collected</p>
          <p className="text-sm font-extrabold text-[#2E7D32] mt-1">
            ₦{totalCollected.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {[
          { key: 'active', label: `Active (${activePlans.length})` },
          { key: 'completed', label: `Completed (${completedPlans.length})` },
          { key: 'all', label: `All (${plans.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`uk-chip ${filter === t.key ? 'uk-chip-active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Plan Cards */}
      {visiblePlans.length === 0 ? (
        <div className="uk-card p-8 text-center space-y-2">
          <PiggyBank className="w-8 h-8 text-[#2E7D32] mx-auto opacity-70" />
          <p className="text-sm font-bold text-foreground">No plans in this category</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePlans.map((plan) => {
            const target = Number(plan.total_target || 0);
            const paid = Number(plan.amount_paid || 0);
            const pct = target > 0 ? Math.min(100, Math.round((paid / target) * 100)) : 0;
            const isComplete =
              plan.status === 'completed' || plan.status === 'rounded_up' || pct >= 100;

            return (
              <div key={plan.id} className="uk-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground truncate">
                      {plan.customer_name || plan.customer_email}
                    </p>
                    <p className="text-[11px] font-semibold text-[#2E7D32] flex items-center gap-1 mt-0.5">
                      <Package className="w-3 h-3 shrink-0" /> {plan.package_name}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase shrink-0 ${
                      isComplete
                        ? 'bg-green-100 text-[#2E7D32]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {plan.status === 'rounded_up'
                      ? 'Rounded Up'
                      : isComplete
                      ? 'Completed'
                      : `${pct}%`}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2E7D32]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="font-bold text-[#2E7D32]">
                      ₦{paid.toLocaleString()} paid
                    </span>
                    <span className="text-muted-foreground">
                      Target: ₦{target.toLocaleString()} (₦{Number(plan.daily_debit_amount || 0).toLocaleString()}/day)
                    </span>
                  </div>
                </div>

                {/* Delivery & Contact Details */}
                <div className="pt-2 border-t border-border space-y-1 text-[11px] text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 shrink-0 text-foreground" />
                    <span>
                      Est. Delivery: <strong className="text-foreground">{plan.estimated_delivery_date}</strong> ({plan.delivery_zone === 'mainland' ? 'Mainland' : 'Island'})
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 shrink-0 text-foreground" />
                    <span className="truncate">
                      {plan.delivery_address} {plan.landmark ? `(${plan.landmark})` : ''}
                    </span>
                  </p>
                  {plan.customer_phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 shrink-0 text-foreground" />
                      <a href={`tel:${plan.customer_phone}`} className="text-[#2E7D32] font-semibold">
                        {plan.customer_phone}
                      </a>
                    </p>
                  )}
                </div>

                {isComplete && plan.order_id && (
                  <Link
                    to="/admin/orders"
                    className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#2E7D32] bg-[#E8F5E9] py-2 rounded-xl"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> View in Manage Orders
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
