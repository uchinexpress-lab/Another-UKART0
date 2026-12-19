import React, { useState } from 'react';
import { Wallet, Search, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { toast } from '@/components/ui/use-toast';

const ACCESS_PIN = '1845';

export default function AdminWalletCredit() {
  const { user: adminUser } = useAuth();

  // PIN gate state
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Customer lookup & top-up state
  const [lookupInput, setLookupInput] = useState('');
  const [targetCustomer, setTargetCustomer] = useState(null);
  const [searching, setSearching] = useState(false);
  const [amountToAdd, setAmountToAdd] = useState('');
  const [note, setNote] = useState('Early buyer package test & photo proof');
  const [submitting, setSubmitting] = useState(false);
  const [lastCreditSummary, setLastCreditSummary] = useState(null);

  const handlePinUnlock = (e) => {
    e.preventDefault();
    if (pinInput.trim() === ACCESS_PIN) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Invalid access code. Try again.');
    }
  };

  const handleFindCustomer = async (e) => {
    e.preventDefault();
    const query = lookupInput.trim();
    if (!query) return;

    setSearching(true);
    setTargetCustomer(null);
    setLastCreditSummary(null);

    try {
      const supabase = base44.auth._supabase;
      const isEmail = query.includes('@');

      let builder = supabase.from('users').select('*');
      builder = isEmail
        ? builder.ilike('email', query)
        : builder.eq('id', query);

      const { data, error } = await builder.limit(1).maybeSingle();
      if (error) throw error;

      if (!data) {
        toast({
          title: 'Customer not found',
          description: 'Make sure your friend has signed up for an account first.',
          variant: 'destructive',
        });
      } else {
        setTargetCustomer(data);
      }
    } catch (err) {
      toast({
        title: 'Lookup failed',
        description: err?.message || 'Could not find that customer account.',
        variant: 'destructive',
      });
    } finally {
      setSearching(false);
    }
  };

  const handleAddFunds = async (e) => {
    e.preventDefault();
    if (!targetCustomer?.id) return;

    const numericAmount = Number(amountToAdd);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast({
        title: 'Enter a valid amount',
        description: 'Amount must be greater than ₦0.',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = base44.auth._supabase;
      const currentBalance = Number(targetCustomer.wallet_balance || 0);
      const nextBalance = currentBalance + numericAmount;

      const { data: updatedUser, error: updateError } = await supabase
        .from('users')
        .update({ wallet_balance: nextBalance })
        .eq('id', targetCustomer.id)
        .select()
        .single();

      if (updateError) throw updateError;

      // Optional audit log if `wallet_transactions` table exists
      try {
        await supabase.from('wallet_transactions').insert([
          {
            user_id: targetCustomer.id,
            amount: numericAmount,
            balance_after: nextBalance,
            type: 'promo_tester_credit',
            note: note.trim() || 'Tester credit',
            created_by: adminUser?.id || null,
          },
        ]);
      } catch {
        // Ignore if `wallet_transactions` table is not present
      }

      setTargetCustomer(updatedUser);
      setAmountToAdd('');
      setLastCreditSummary({
        name: updatedUser.full_name || updatedUser.email,
        added: numericAmount,
        newBalance: nextBalance,
      });
      toast({
        title: `Added ₦${numericAmount.toLocaleString()} to wallet`,
      });
    } catch (err) {
      toast({
        title: 'Could not add funds',
        description: err?.message || 'Check your database permissions and try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-4">
        <form
          onSubmit={handlePinUnlock}
          className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,61,36,0.05)] space-y-4"
        >
          <div className="flex items-center gap-2 text-[#1B7A43]">
            <Lock className="w-4 h-4" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Restricted Tool
            </span>
          </div>
          <div>
            <h1 className="text-base font-extrabold text-gray-900">Enter Access Code</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Enter the 4-digit code to open wallet funding.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError('');
            }}
            placeholder="••••"
            className="w-full rounded-xl bg-[#F4F7F5] border border-gray-200 px-3 py-2.5 text-center text-sm font-bold tracking-widest text-gray-900 focus:border-[#1B7A43] focus:outline-none"
            autoFocus
            required
          />
          {pinError && <p className="text-xs font-medium text-red-600">{pinError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#1B7A43] py-2.5 text-xs font-bold text-white"
          >
            Unlock
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] p-4 sm:p-6">
      <div className="max-w-lg mx-auto space-y-4">
        <div className="flex items-center justify-between bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,61,36,0.03)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#1B7A43]">
              <Wallet className="w-4 h-4" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider">
                Internal Wallet Funding
              </span>
            </div>
            <h1 className="text-base font-extrabold text-gray-900">
              Fund Tester / Friend Accounts
            </h1>
            <p className="text-xs text-gray-500">
              Add funds so friends can place real package orders, receive delivery, and post photo reviews.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUnlocked(false)}
            className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 shrink-0"
          >
            Lock
          </button>
        </div>

        {/* Step 1: Find Friend Account */}
        <form
          onSubmit={handleFindCustomer}
          className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3"
        >
          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
            1. Find Account by Email or User ID
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="friend@example.com or user ID"
              className="flex-1 rounded-xl bg-[#F4F7F5] border border-gray-200 px-3 py-2 text-xs font-medium text-gray-900 focus:border-[#1B7A43] focus:outline-none"
              required
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A43] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Find
            </button>
          </div>
        </form>

        {/* Step 2: Add Wallet Funds */}
        {targetCustomer && (
          <form
            onSubmit={handleAddFunds}
            className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3"
          >
            <div className="rounded-xl bg-[#F4F7F5] p-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-extrabold text-gray-900">
                  {targetCustomer.full_name || 'Customer'}
                </p>
                <p className="text-[11px] text-gray-500">{targetCustomer.email}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-gray-400">
                  Current Wallet
                </p>
                <p className="text-sm font-black text-[#1B7A43]">
                  ₦{Number(targetCustomer.wallet_balance || 0).toLocaleString()}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                Amount to Add (₦)
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={amountToAdd}
                onChange={(e) => setAmountToAdd(e.target.value)}
                placeholder="e.g. 25000"
                className="w-full rounded-xl bg-[#F4F7F5] border border-gray-200 px-3 py-2 text-xs font-bold text-gray-900 focus:border-[#1B7A43] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                Internal Note (Optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl bg-[#F4F7F5] border border-gray-200 px-3 py-2 text-xs text-gray-900 focus:border-[#1B7A43] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#1B7A43] py-2.5 text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Adding Funds...
                </>
              ) : (
                'Add Funds to Wallet'
              )}
            </button>
          </form>
        )}

        {lastCreditSummary && (
          <div className="rounded-2xl bg-[#EBF6EF] text-[#1B7A43] p-3.5 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Added ₦{lastCreditSummary.added.toLocaleString()} to {lastCreditSummary.name}
              </p>
              <p className="mt-0.5">
                New wallet balance: ₦{lastCreditSummary.newBalance.toLocaleString()}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
