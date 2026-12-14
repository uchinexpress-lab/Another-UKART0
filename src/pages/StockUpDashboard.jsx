import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';
import {
  Wallet,
  PiggyBank,
  Plus,
  Copy,
  Check,
  Calendar,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Building2,
} from 'lucide-react';

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';

export default function StockUpDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [plans, setPlans] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [copiedAcct, setCopiedAcct] = useState(false);
  const [creatingDva, setCreatingDva] = useState(false);
  const [fundingPlanId, setFundingPlanId] = useState(null);
  const [topUpAmount, setTopUpAmount] = useState(1000);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [processingPay, setProcessingPay] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const me = await base44.auth.me();
      setUser(me);
      if (me?.id) {
        const [planRes, txRes] = await Promise.all([
          base44.entities.StockUpPlan.filter({ user_id: me.id }, { sort: '-created_at', limit: 50 }).catch(() => []),
          base44.entities.WalletTransaction.filter({ user_id: me.id }, { sort: '-created_at', limit: 20 }).catch(() => []),
        ]);
        const rawPlans = Array.isArray(planRes) ? planRes : planRes?.items || [];
        // Only show plans that have at least one confirmed payment
        setPlans(rawPlans.filter((p) => Number(p.amount_paid || 0) > 0));
        setTransactions(Array.isArray(txRes) ? txRes : txRes?.items || []);
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const copyAccount = () => {
    if (!user?.dva_account_number) return;
    navigator.clipboard.writeText(user.dva_account_number);
    setCopiedAcct(true);
    toast({ title: 'Virtual account number copied!' });
    setTimeout(() => setCopiedAcct(false), 2000);
  };

  const handleGenerateDva = async () => {
    setCreatingDva(true);
    try {
      const res = await base44.functions.invoke('stock-up-wallet', {
        action: 'create_dva',
        email: user?.email,
        phone: user?.phone,
      });
      if (res?.ok && res?.account_number) {
        toast({ title: 'Personal virtual account generated!' });
        await loadData();
      } else {
        toast({
          title: 'Virtual account pending',
          description: res?.message || 'You can still fund instantly via Paystack below.',
        });
      }
       } catch (err) {
      toast({
        title: 'Virtual account notice',
        description: err?.message || 'Could not generate account right now.',
        variant: 'destructive',
      });
    }
    setCreatingDva(false);
  };

  const openTopUp = (planId = null, suggested = 1000) => {
    setFundingPlanId(planId);
    setTopUpAmount(suggested);
    setShowTopUpModal(true);
  };

  const handlePaystackTopUp = async (e) => {
    e.preventDefault();
    const amt = Number(topUpAmount || 0);
    if (amt < 500) {
      toast({ title: 'Minimum top-up is ₦500', variant: 'destructive' });
      return;
    }
    setProcessingPay(true);
    try {
      const initRes = await base44.functions.invoke('stock-up-wallet', {
        action: 'initialize',
        amount: amt,
        email: user?.email,
        planId: fundingPlanId,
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
        email: user?.email,
        amount: Math.round(amt * 100),
        ref: initRes.reference,
        access_code: initRes.access_code,
        onClose: function () {
          setProcessingPay(false);
        },
        callback: function (resp) {
          base44.functions
            .invoke('stock-up-wallet', {
              action: 'verify',
              reference: resp.reference || initRes.reference,
              planId: fundingPlanId,
            })
            .catch(() => {})
            .finally(() => {
              setProcessingPay(false);
              setShowTopUpModal(false);
              toast({
                title: fundingPlanId
                  ? `₦${amt.toLocaleString()} added to your Stock-Up Plan!`
                  : `₦${amt.toLocaleString()} added to your Grocery Wallet!`,
              });
              loadData();
            });
        },
      });
      handler.openIframe();
    } catch (err) {
      setProcessingPay(false);
      toast({
        title: 'Payment failed',
        description: err?.message || 'Please try again.',
        variant: 'destructive',
      });
    }
  };

  const toggleAutoDebit = async (plan) => {
    try {
      await base44.entities.StockUpPlan.update(plan.id, {
        auto_debit_enabled: !plan.auto_debit_enabled,
      });
      toast({
        title: !plan.auto_debit_enabled ? 'Daily 7:00 AM auto-debit enabled' : 'Auto-debit paused',
      });
      await loadData();
    } catch {}
  };
  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="w-7 h-7 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  const walletBalance = Number(user?.wallet_balance || 0);

  return (
    <div className="uk-page space-y-5 pb-12">
      <div className="flex items-center justify-between">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <ArrowLeft className="w-4 h-4" /> Profile
        </Link>
        <Link
          to="/packages"
          className="text-xs font-bold text-[#2E7D32] hover:underline"
        >
          + New Stock-Up Plan
        </Link>
      </div>

      {/* Grocery Wallet & Virtual Account Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] text-white p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] text-white/80 font-medium flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5" /> Ukart Grocery Wallet
            </p>
            <p className="text-2xl font-extrabold tracking-tight mt-0.5">
              ₦{walletBalance.toLocaleString()}
            </p>
          </div>
          <button
            onClick={() => openTopUp(null, 2000)}
            className="flex items-center gap-1 bg-white text-[#1B5E20] text-xs font-bold px-3.5 py-2 rounded-xl active:scale-95 transition-transform"
          >
            <Plus className="w-3.5 h-3.5" /> Add Money
          </button>
        </div>

        {user?.dva_account_number ? (
          <div className="bg-black/20 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                {user.dva_bank_name || 'Virtual Account'} • Auto-Credits Wallet
              </p>
              <p className="text-sm font-bold tracking-wider truncate">
                {user.dva_account_number}
              </p>
              <p className="text-[11px] text-white/80 truncate">{user.dva_account_name}</p>
            </div>
            <button
              onClick={copyAccount}
              className="shrink-0 bg-white/15 hover:bg-white/25 p-2 rounded-lg"
            >
              {copiedAcct ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        ) : (
          <button
            onClick={handleGenerateDva}
            disabled={creatingDva}
            className="w-full bg-black/20 hover:bg-black/30 text-white text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5"
          >
            <Building2 className="w-3.5 h-3.5" />
            {creatingDva ? 'Generating Account...' : 'Get Personal Bank Account Number'}
          </button>
        )}
      </div>

      {/* Active & Past Stock-Up Plans (Only plans with >= 1 payment appear here) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="uk-title text-base">My Stock-Up Plans</h2>
          <span className="text-xs text-muted-foreground">{plans.length} plan(s)</span>
        </div>

        {plans.length === 0 ? (
          <div className="uk-card p-6 text-center space-y-2.5">
            <PiggyBank className="w-9 h-9 text-[#2E7D32] mx-auto opacity-80" />
            <p className="text-sm font-bold text-foreground">No active Stock-Up Plans yet</p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              Lock in today’s grocery package price and make your first deposit from ₦500 to start your plan.
            </p>
            <button
              onClick={() => navigate('/packages')}
              className="uk-btn mt-2"
            >
              Choose a Grocery Package
            </button>
          </div>
        ) : (
          plans.map((plan) => {
            const target = Number(plan.total_target || 0);
            const paid = Number(plan.amount_paid || 0);
            const remaining = Math.max(0, target - paid);
            const pct = target > 0 ? Math.min(100, Math.round((paid / target) * 100)) : 0;
            const isComplete = plan.status === 'completed' || plan.status === 'rounded_up' || pct >= 100;

            return (
              <div key={plan.id} className="uk-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{plan.package_name}</h3>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" /> Est. Delivery: {plan.estimated_delivery_date}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      isComplete
                        ? 'bg-green-100 text-[#2E7D32]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {plan.status === 'rounded_up' ? 'Rounded Up' : isComplete ? 'Completed' : `${pct}% Funded`}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2E7D32] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[#2E7D32]">₦{paid.toLocaleString()} paid</span>
                    <span className="text-muted-foreground">Target: ₦{target.toLocaleString()}</span>
                  </div>
                </div>

                {!isComplete && (
                  <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.auto_debit_enabled)}
                        onChange={() => toggleAutoDebit(plan)}
                        className="accent-[#2E7D32]"
                      />
                      Auto-debit ₦{Number(plan.daily_debit_amount || 1000).toLocaleString()}/day
                    </label>
                    <button
                      onClick={() => openTopUp(plan.id, Math.min(Number(plan.daily_debit_amount || 1000), remaining))}
                      className="bg-[#2E7D32] text-white text-xs font-bold px-3.5 py-1.5 rounded-xl active:scale-95 transition-transform"
                    >
                      Top Up Now
                    </button>
                  </div>
                )}

                {isComplete && plan.order_id && (
                  <Link
                    to={`/orders/${plan.order_id}`}
                    className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#2E7D32] bg-[#E8F5E9] py-2 rounded-xl"
                  >
                    <CheckCircle2 className="w-4 h-4" /> View Scheduled Delivery Order
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>
      {/* Recent Wallet & Plan Activity */}
      {transactions.length > 0 && (
        <div className="space-y-2">
          <h3 className="uk-section-label px-1">Recent Wallet Activity</h3>
          <div className="uk-card divide-y divide-border overflow-hidden">
            {transactions.map((tx) => (
              <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {tx.description || tx.type}
                  </p>
                  <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(tx.created_at).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold ${
                    Number(tx.amount) >= 0 ? 'text-[#2E7D32]' : 'text-foreground'
                  }`}
                >
                  {Number(tx.amount) >= 0 ? '+' : ''}₦{Number(tx.amount || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top-Up Modal */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handlePaystackTopUp}
            className="bg-card w-full max-w-md rounded-2xl p-5 space-y-4 border border-border"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">
                {fundingPlanId ? 'Top Up Stock-Up Plan' : 'Fund Grocery Wallet'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTopUpModal(false)}
                className="text-xs text-muted-foreground font-semibold"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[500, 1000, 2500, 5000].map((amt) => (
                <button
                  type="button"
                  key={amt}
                  onClick={() => setTopUpAmount(amt)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    Number(topUpAmount) === amt
                      ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                      : 'bg-background text-foreground border-border'
                  }`}
                >
                  ₦{amt.toLocaleString()}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-muted-foreground mb-1">
                Amount (₦)
              </label>
              <input
                type="number"
                min={500}
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                className="uk-input"
                required
              />
            </div>

            <button type="submit" disabled={processingPay} className="uk-btn">
              {processingPay ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Opening Paystack...
                </>
              ) : (
                <>Pay ₦{Number(topUpAmount || 0).toLocaleString()} Now</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
