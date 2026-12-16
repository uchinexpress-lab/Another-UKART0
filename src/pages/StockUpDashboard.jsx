import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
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
  CheckCircle2,
  Clock,
  Building2,
  Eye,
  EyeOff,
  ArrowRight,
  X,
} from 'lucide-react';

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';

export default function StockUpDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const historyRef = useRef(null);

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

  const [hideBalance, setHideBalance] = useState(() => {
    try {
      return localStorage.getItem('ukart_hide_balance') === '1';
    } catch {
      return false;
    }
  });

  const toggleBalance = () => {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ukart_hide_balance', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const loadData = useCallback(async () => {
    try {
      const me = await base44.auth.me();
      setUser(me);
      if (me?.id) {
        const [planRes, txRes] = await Promise.all([
          base44.entities.StockUpPlan.filter({ user_id: me.id }, { sort: '-created_at', limit: 50 }).catch(() => []),
          base44.entities.WalletTransaction.filter({ user_id: me.id }, { sort: '-created_at', limit: 30 }).catch(() => []),
        ]);
        const rawPlans = Array.isArray(planRes) ? planRes : planRes?.items || [];
        setPlans(rawPlans.filter((p) => Number(p.amount_paid || 0) > 0));
        setTransactions(Array.isArray(txRes) ? txRes : txRes?.items || []);
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Smooth-scroll to Wallet History when navigated from Profile -> Wallet History
  useEffect(() => {
    if (!loading && location.hash === '#history' && historyRef.current) {
      setTimeout(() => {
        historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [loading, location.hash]);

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
      <div className="min-h-screen bg-[#F7F8FA] flex justify-center items-center p-12">
        <Loader2 className="w-7 h-7 animate-spin text-[#1E7E34]" />
      </div>
    );
  }

  const walletBalance = Number(user?.wallet_balance || 0);

  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-24 space-y-4 max-w-md mx-auto">
      {/* Grocery Wallet & Virtual Account Card (Homepage Location Green) */}
      <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#1E7E34] to-[#289643] text-white p-4 shadow-[0_6px_20px_rgba(30,126,52,0.18)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] text-white/80 font-medium leading-none mb-1">
                Ukart Grocery Wallet
              </p>
              <div className="flex items-center gap-2">
                <p className="text-xl font-extrabold tracking-tight leading-none">
                  {hideBalance ? '••••••' : `₦${walletBalance.toLocaleString()}`}
                </p>
                <button
                  type="button"
                  onClick={toggleBalance}
                  aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                  className="p-1 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors"
                >
                  {hideBalance ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openTopUp(null, 2000)}
            className="flex items-center gap-1 bg-white hover:bg-gray-50 text-[#1E7E34] text-[11px] font-bold px-3 py-1.5 rounded-full shadow-xs active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-3 h-3 stroke-[2.5]" /> Add Money
          </button>
        </div>

        {user?.dva_account_number ? (
          <div className="bg-black/20 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-wider text-white/75 font-semibold">
                {user.dva_bank_name || 'Virtual Account'} • Auto-Credits Wallet
              </p>
              <p className="text-[13px] font-extrabold tracking-wider truncate mt-0.5">
                {user.dva_account_number}
              </p>
              <p className="text-[10.5px] text-white/80 truncate">{user.dva_account_name}</p>
            </div>
            <button
              type="button"
              onClick={copyAccount}
              className="shrink-0 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center active:scale-90 transition-all"
              title="Copy account number"
            >
              {copiedAcct ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGenerateDva}
            disabled={creatingDva}
            className="w-full bg-black/20 hover:bg-black/30 text-white text-[11px] font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <Building2 className="w-3.5 h-3.5" />
            {creatingDva ? 'Generating Account...' : 'Get Personal Bank Account Number'}
          </button>
        )}
      </div>

      {/* Active & Past Stock-Up Plans */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            My Stock-Up Plans
          </h2>
          <span className="text-[10.5px] font-semibold text-gray-400">
            {plans.length} active
          </span>
        </div>

        {plans.length === 0 ? (
          <div className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-[#EBF6EF] text-[#1E7E34] flex items-center justify-center shrink-0">
              <PiggyBank className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-bold text-gray-900 leading-tight">
                No active Stock-Up Plans
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                Lock bundle prices from ₦500/day on any package.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/packages')}
              className="inline-flex items-center gap-1 bg-[#EBF6EF] hover:bg-[#dceee2] text-[#1E7E34] text-[11px] font-bold px-3 py-1.5 rounded-full shrink-0 active:scale-95 transition-all"
            >
              Explore <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {plans.map((plan) => {
              const target = Number(plan.total_target || 0);
              const paid = Number(plan.amount_paid || 0);
              const remaining = Math.max(0, target - paid);
              const pct = target > 0 ? Math.min(100, Math.round((paid / target) * 100)) : 0;
              const isComplete =
                plan.status === 'completed' || plan.status === 'rounded_up' || pct >= 100;

              return (
                <div
                  key={plan.id}
                  className="bg-white rounded-2xl p-3.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[13.5px] font-bold text-gray-900">
                        {plan.package_name}
                      </h3>
                      <p className="text-[10.5px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-[#1E7E34]" /> Est. Delivery:{' '}
                        {plan.estimated_delivery_date}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isComplete
                          ? 'bg-[#EBF6EF] text-[#1E7E34]'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {plan.status === 'rounded_up'
                        ? 'Rounded Up'
                        : isComplete
                        ? 'Completed'
                        : `${pct}% Funded`}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-[#F4F7F5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1E7E34] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="font-bold text-[#1E7E34]">
                        ₦{paid.toLocaleString()} paid
                      </span>
                      <span className="text-gray-500">
                        Target: ₦{target.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {!isComplete && (
                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-[10.5px] font-medium text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(plan.auto_debit_enabled)}
                          onChange={() => toggleAutoDebit(plan)}
                          className="accent-[#1E7E34] rounded"
                        />
                        Auto-debit ₦{Number(plan.daily_debit_amount || 1000).toLocaleString()}/day
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          openTopUp(
                            plan.id,
                            Math.min(Number(plan.daily_debit_amount || 1000), remaining)
                          )
                        }
                        className="bg-[#1E7E34] hover:bg-[#176429] text-white text-[11px] font-bold px-3 py-1.5 rounded-full active:scale-95 transition-all"
                      >
                        Top Up
                      </button>
                    </div>
                  )}

                  {isComplete && plan.order_id && (
                    <Link
                      to={`/orders/${plan.order_id}`}
                      className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#1E7E34] bg-[#EBF6EF] py-2 rounded-xl"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> View Scheduled Delivery Order
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Wallet & Plan History */}
      <div id="history" ref={historyRef} className="space-y-2 scroll-mt-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Wallet History
          </h3>
          <span className="text-[10.5px] font-semibold text-gray-400">
            {transactions.length} transaction(s)
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl p-4 text-center text-xs text-gray-400 shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
            No wallet transactions yet.
          </div>
        ) : (
          <div className="bg-white rounded-2xl divide-y divide-gray-100/80 overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.03)]">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-gray-900 truncate">
                    {tx.description || tx.type}
                  </p>
                  <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(tx.created_at).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                </div>
                <span
                  className={`text-[12.5px] font-bold shrink-0 ${
                    Number(tx.amount) >= 0 ? 'text-[#1E7E34]' : 'text-gray-800'
                  }`}
                >
                  {Number(tx.amount) >= 0 ? '+' : ''}₦
                  {Number(tx.amount || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top-Up Modal */}
      {showTopUpModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handlePaystackTopUp}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-gray-900">
                {fundingPlanId ? 'Top Up Stock-Up Plan' : 'Fund Grocery Wallet'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTopUpModal(false)}
                className="w-7 h-7 rounded-full bg-[#F4F7F5] text-gray-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[500, 1000, 2500, 5000].map((amt) => (
                <button
                  type="button"
                  key={amt}
                  onClick={() => setTopUpAmount(amt)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    Number(topUpAmount) === amt
                      ? 'bg-[#1E7E34] text-white shadow-xs'
                      : 'bg-[#F4F7F5] text-gray-700 hover:bg-gray-200/70'
                  }`}
                >
                  ₦{amt.toLocaleString()}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                Amount (₦)
              </label>
              <input
                type="number"
                min={500}
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                className="w-full rounded-xl bg-[#F4F7F5] border-0 px-3 py-2.5 text-sm font-bold text-gray-900 focus:ring-2 focus:ring-[#1E7E34]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={processingPay}
              className="w-full h-11 rounded-full bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(30,126,52,0.24)] active:scale-98 transition-all"
            >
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
