import React, { useState, useEffect, useMemo } from 'react';
import { Wallet, Search, CheckCircle2, Loader2, Lock, Users } from 'lucide-react';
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

  // Customer lookup & list state
  const [lookupInput, setLookupInput] = useState('');
  const [allCustomers, setAllCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [targetCustomer, setTargetCustomer] = useState(null);
  const [searching, setSearching] = useState(false);

  // Top-up state
  const [amountToAdd, setAmountToAdd] = useState('');
  const [note, setNote] = useState('Early buyer package test & photo proof');
  const [submitting, setSubmitting] = useState(false);
  const [lastCreditSummary, setLastCreditSummary] = useState(null);

  useEffect(() => {
    if (!unlocked) return;
    let active = true;

    const fetchCustomers = async () => {
      setLoadingCustomers(true);
      try {
        const supabase = base44.auth._supabase;
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200);

        if (error) throw error;
        if (active && Array.isArray(data)) {
          setAllCustomers(data);
        }
      } catch {
        // Fallback if `created_at` column doesn't exist on `users`
        try {
          const { data } = await base44.auth._supabase
            .from('users')
            .select('*')
            .limit(200);
          if (active && Array.isArray(data)) {
            setAllCustomers(data);
          }
        } catch {
          // leave empty if table/permissions differ
        }
      } finally {
        if (active) setLoadingCustomers(false);
      }
    };

    fetchCustomers();
    return () => {
      active = false;
    };
  }, [unlocked]);

  const filteredCustomers = useMemo(() => {
    const q = lookupInput.trim().toLowerCase();
    if (!q) return allCustomers;
    return allCustomers.filter((c) => {
      const name = String(c.full_name || c.name || '').toLowerCase();
      const email = String(c.email || '').toLowerCase();
      const id = String(c.id || '').toLowerCase();
      return name.includes(q) || email.includes(q) || id.includes(q);
    });
  }, [allCustomers, lookupInput]);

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

    // First check already-loaded customers for an instant match
    const localMatch = allCustomers.find(
      (c) =>
        String(c.email || '').toLowerCase() === query.toLowerCase() ||
        String(c.id || '').toLowerCase() === query.toLowerCase()
    );
    if (localMatch) {
      setTargetCustomer(localMatch);
      setLastCreditSummary(null);
      return;
    }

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

  const handleSelectCustomer = (customer) => {
    setTargetCustomer(customer);
    setLastCreditSummary(null);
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

      setAllCustomers((prev) =>
        prev.map((item) => (item.id === updatedUser.id ? updatedUser : item))
      );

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
      <div className="max-w-2xl mx-auto space-y-4">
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
              Select or search any customer account to credit their wallet.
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

        {/* Step 1: Search or Pick from All Customers */}
        <div className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3">
          <form onSubmit={handleFindCustomer} className="space-y-2">
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              1. Search or Select a Customer
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Filter list or search exact email / user ID..."
                className="flex-1 rounded-xl bg-[#F4F7F5] border border-gray-200 px-3 py-2 text-xs font-medium text-gray-900 focus:border-[#1B7A43] focus:outline-none"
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

          {/* All Customers List */}
          <div className="pt-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-gray-500 mb-2">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#1B7A43]" />
                All Customers ({filteredCustomers.length})
              </span>
              {loadingCustomers && <span>Loading...</span>}
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-100">
              {filteredCustomers.length === 0 ? (
                <p className="p-3 text-xs text-gray-400 text-center">
                  {loadingCustomers ? 'Loading customers...' : 'No matching customers found.'}
                </p>
              ) : (
                filteredCustomers.map((customer) => {
                  const isSelected = targetCustomer?.id === customer.id;
                  return (
                    <div
                      key={customer.id}
                      className={`p-2.5 flex items-center justify-between gap-2 text-xs ${
                        isSelected ? 'bg-[#EBF6EF]/70' : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate">
                          {customer.full_name || customer.name || 'Unnamed User'}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">{customer.email}</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-extrabold text-[#1B7A43]">
                          ₦{Number(customer.wallet_balance || 0).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectCustomer(customer)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            isSelected
                              ? 'bg-[#1B7A43] text-white'
                              : 'bg-[#F4F7F5] text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Step 2: Add Wallet Funds */}
        {targetCustomer && (
          <form
            onSubmit={handleAddFunds}
            className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3"
          >
            <div className="rounded-xl bg-[#F4F7F5] p-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-extrabold text-gray-900">
                  {targetCustomer.full_name || targetCustomer.name || 'Customer'}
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
