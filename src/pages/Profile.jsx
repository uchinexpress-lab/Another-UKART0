import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import {
  User as UserIcon,
  Package,
  MapPin,
  HelpCircle,
  Info,
  ChevronRight,
  Bell,
  Settings,
  ClipboardList,
  ChevronDown,
  Heart,
  LogOut,
  Wallet,
  Copy,
  Check,
  PiggyBank,
  Plus,
  Eye,
  EyeOff,
} from 'lucide-react';
import SavedAddresses from '@/components/profile/SavedAddresses';
import AdminEntry from '@/components/staff/AdminEntry';
import ReferEarn from '@/components/profile/ReferEarn';
import { Image } from '@/components/ui/image';
import { toast } from '@/components/ui/use-toast';

function MenuSection({ items, showAddresses, setShowAddresses, navigate }) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.03)] divide-y divide-gray-100/80">
      {items.map((item, i) => (
        <div key={i}>
          {item.toggle ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-gray-50/70 transition-colors"
              onClick={() => setShowAddresses((v) => !v)}
            >
              <span className="w-8 h-8 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4 text-[#1B7A43]" strokeWidth={2} />
              </span>
              <span className="text-[12.5px] font-semibold text-gray-800 flex-1 text-left">
                {item.label}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                  showAddresses ? 'rotate-180' : ''
                }`}
              />
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-gray-50/70 transition-colors"
              onClick={() => navigate(item.to)}
            >
              <span className="w-8 h-8 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
                <item.icon className="w-4 h-4 text-[#1B7A43]" strokeWidth={2} />
              </span>
              <span className="text-[12.5px] font-semibold text-gray-800 flex-1 text-left">
                {item.label}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </motion.button>
          )}
          {item.toggle && (
            <AnimatePresence>
              {showAddresses && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-3.5 pb-3 pt-1">
                    <SavedAddresses />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showAddresses, setShowAddresses] = useState(false);
  const [copiedAcct, setCopiedAcct] = useState(false);
  const [hideBalance, setHideBalance] = useState(() => {
    try {
      return localStorage.getItem('ukart_hide_balance') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const toggleBalance = () => {
    setHideBalance((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ukart_hide_balance', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const isAdmin = user?.role === 'admin';
  const walletBalance = Number(user?.wallet_balance || 0);

  const copyAccountNumber = () => {
    if (!user?.dva_account_number) return;
    navigator.clipboard.writeText(user.dva_account_number);
    setCopiedAcct(true);
    toast({ title: 'Account number copied!' });
    setTimeout(() => setCopiedAcct(false), 2000);
  };

  const handleLogout = async () => {
    try {
      await base44.auth.logout('/');
    } catch {
      toast({ title: 'Could not log out', variant: 'destructive' });
    }
  };

  const accountItems = [
    { icon: PiggyBank, label: 'My Stock-Up Plans (Pay Small-Small)', to: '/stock-up' },
    { icon: Package, label: 'My Orders', to: '/orders' },
    { icon: MapPin, label: 'Delivery Addresses', toggle: true },
    { icon: Heart, label: 'Wishlist', to: '/wishlist' },
  ];

  const supportItems = [
    { icon: HelpCircle, label: 'Help & Support', to: '/support' },
    { icon: Bell, label: 'Notifications', to: '/notifications' },
    { icon: Settings, label: 'Settings', to: '/settings' },
    { icon: Info, label: 'About Ukart', to: '/about' },
  ];
  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-24 space-y-3.5 max-w-md mx-auto">
      {/* Compact User Header Card */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.99 }}
        onClick={() => navigate('/account')}
        className="w-full bg-white rounded-2xl p-3 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex items-center gap-3 text-left"
      >
        {user?.avatar_url ? (
          <div className="w-11 h-11 rounded-full overflow-hidden ring-2 ring-[#EBF6EF] shrink-0">
            <Image
              src={user.avatar_url}
              alt={user?.full_name || 'Profile'}
              fittingType="cover"
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-11 h-11 rounded-full bg-[#EBF6EF] text-[#1B7A43] flex items-center justify-center shrink-0">
            <UserIcon className="w-5 h-5" strokeWidth={2.2} />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h2 className="text-[14px] font-extrabold text-gray-900 tracking-tight truncate">
            {user?.full_name || 'Welcome to Ukart'}
          </h2>
          <p className="text-[11px] text-gray-500 truncate mt-0.5">
            {user?.email || 'No Market Wahala'}
          </p>
        </div>

        <span className="inline-flex items-center gap-0.5 bg-[#F4F7F5] text-gray-700 text-[10.5px] font-bold px-2.5 py-1 rounded-full shrink-0">
          Edit <ChevronRight className="w-3 h-3 text-gray-400" />
        </span>
      </motion.button>

      {/* Clean Rounded Wallet Card with Hide/Show Balance Toggle */}
            <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#1E7E34] to-[#289643] text-white p-4 shadow-[0_6px_20px_rgba(30,126,52,0.18)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] text-white/75 font-medium leading-none mb-1">
                Ukart Grocery Wallet
              </p>
              <div className="flex items-center gap-2">
                <p className="text-lg font-extrabold tracking-tight leading-none">
                  {hideBalance ? '••••••' : `₦${walletBalance.toLocaleString()}`}
                </p>
                <button
                  type="button"
                  onClick={toggleBalance}
                  aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                  className="p-1 rounded-full hover:bg-white/15 text-white/80 hover:text-white transition-colors"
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
            onClick={() => navigate('/stock-up')}
            className="flex items-center gap-1 bg-white hover:bg-gray-50 text-[#0F3D24] text-[11px] font-bold px-3 py-1.5 rounded-full shadow-xs active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-3 h-3 stroke-[2.5]" /> Fund / Plans
          </button>
        </div>

        {user?.dva_account_number ? (
          <div className="bg-black/20 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-wider text-white/70 font-semibold">
                {user.dva_bank_name || 'Virtual Account'} • Auto-Credits Wallet
              </p>
              <p className="text-[13px] font-extrabold tracking-wider truncate mt-0.5">
                {user.dva_account_number}
              </p>
              <p className="text-[10.5px] text-white/75 truncate">
                {user.dva_account_name}
              </p>
            </div>
            <button
              type="button"
              onClick={copyAccountNumber}
              className="shrink-0 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center active:scale-90 transition-all"
              title="Copy account number"
            >
              {copiedAcct ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ) : (
          <p className="text-[10.5px] text-white/85 bg-black/15 rounded-xl px-3 py-2 leading-relaxed">
            Fund your wallet anytime or start a{' '}
            <strong>Pay Small-Small Stock-Up Plan</strong>—daily auto-debits keep
            your monthly groceries on track.
          </p>
        )}
      </div>

      <AdminEntry />
      <ReferEarn />

      {/* Account Section */}
      <div>
        <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5 px-1">
          Account
        </h2>
        <MenuSection
          items={accountItems}
          showAddresses={showAddresses}
          setShowAddresses={setShowAddresses}
          navigate={navigate}
        />
      </div>

      {/* Support Section */}
      <div>
        <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5 px-1">
          Support
        </h2>
        <MenuSection
          items={supportItems}
          showAddresses={showAddresses}
          setShowAddresses={setShowAddresses}
          navigate={navigate}
        />
      </div>

      {/* Admin Section */}
      {isAdmin && (
        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5 px-1">
            Admin
          </h2>
          <div className="bg-white rounded-2xl overflow-hidden shadow-[0_3px_14px_rgba(15,61,36,0.03)] divide-y divide-gray-100/80">
            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-gray-50/70 transition-colors"
              onClick={() => navigate('/admin/orders')}
            >
              <span className="w-8 h-8 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4 text-[#1B7A43]" strokeWidth={2} />
              </span>
              <span className="text-[12.5px] font-semibold text-gray-800 flex-1 text-left">
                Manage Orders
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-gray-50/70 transition-colors"
              onClick={() => navigate('/admin/tickets')}
            >
              <span className="w-8 h-8 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4 text-[#1B7A43]" strokeWidth={2} />
              </span>
              <span className="text-[12.5px] font-semibold text-gray-800 flex-1 text-left">
                Support Tickets
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-gray-50/70 transition-colors"
              onClick={() => navigate('/admin/settings')}
            >
              <span className="w-8 h-8 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
                <Settings className="w-4 h-4 text-[#1B7A43]" strokeWidth={2} />
              </span>
              <span className="text-[12.5px] font-semibold text-gray-800 flex-1 text-left">
                Notification Settings
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </motion.button>
          </div>
        </div>
      )}

      {/* Compact Log Out Button */}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full bg-white hover:bg-red-50/60 rounded-2xl px-3.5 py-2.5 shadow-[0_3px_14px_rgba(15,61,36,0.03)] flex items-center gap-3 active:scale-[0.99] transition-all"
      >
        <span className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center shrink-0">
          <LogOut className="w-4 h-4 text-red-500" />
        </span>
        <span className="text-[12.5px] font-bold text-red-500">Log Out</span>
      </button>
    </div>
  );
}
