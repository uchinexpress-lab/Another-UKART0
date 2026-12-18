import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Headset,
  MapPin,
  ChevronDown,
  Search,
  Bike,
  Navigation,
  Loader2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import AdminEntry from '@/components/staff/AdminEntry';
import { useLocation } from '@/context/LocationContext';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';

const LAGOS_AREAS = {
  island: [
    'Ajah',
    'Lekki Phase 1',
    'Victoria Island',
    'Ikoyi',
    'Chevron',
    'VGC',
    'Sangotedo',
    'Abraham Adesanya',
    'Ikate',
    'Oniru',
  ],
  mainland: [
    'Yaba',
    'Surulere',
    'Ikeja',
    'Maryland',
    'Gbagada',
    'Ikorodu',
    'Festac',
    'Isolo',
    'Egbeda',
    'Agege',
    'Oshodi',
    'Mushin',
    'Ketu',
    'Ogudu',
    'Magodo',
  ],
};

export default function TopNav() {
  const { location, status, setManual, retry } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [areaOpen, setAreaOpen] = useState(false);
  const [greeting, setGreeting] = useState(null);

  // Live search suggestions state
  const [allProducts, setAllProducts] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef(null);

  const firstName =
    user?.full_name?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0]?.split(/[._]/)[0];

  // Load products once for instant search suggestions
  useEffect(() => {
    base44.entities.Product.list()
      .then((prods) => {
        setAllProducts(prods.filter((p) => !p.is_hidden));
      })
      .catch(() => {});
  }, []);

  // Close suggestions when clicking outside the search bar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter matching products as user types
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allProducts
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, allProducts]);

  // One-time welcome greeting in the search bar, once per browser session.
  // Waits for the splash screen to finish before starting.
  useEffect(() => {
    if (!firstName) return;
    if (sessionStorage.getItem('ukart_greeting_shown') === '1') return;
    sessionStorage.setItem('ukart_greeting_shown', '1');

    let t1, t2, poll;
    let started = false;

    const beginGreeting = () => {
      if (started) return;
      started = true;
      setGreeting(`Welcome back, ${firstName} 👋`);
      t1 = setTimeout(() => setGreeting('What would you like today?'), 1500);
      t2 = setTimeout(() => setGreeting(null), 3000);
    };

    const splash = document.querySelector('[class*="z-[200]"]');
    if (splash) {
      poll = setInterval(() => {
        if (!document.body.contains(splash)) {
          clearInterval(poll);
          beginGreeting();
        }
      }, 200);
    } else {
      beginGreeting();
    }

    return () => {
      clearInterval(poll);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [firstName]);

  const areaDisplay = location?.area ?? 'your area';
  const deliveryShort =
    location?.zone === 'island'
      ? '30-90 mins'
      : location?.zone === 'outside_lagos'
      ? 'Coming Soon'
      : 'Next Day';

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setShowSuggestions(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSelectSuggestion = (productName) => {
    setQuery(productName);
    setShowSuggestions(false);
    navigate(`/search?q=${encodeURIComponent(productName)}`);
  };

  return (
    <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm shadow-[0_1px_8px_rgba(0,0,0,0.05)]">
      {/* subtle brand-green decoration (clipped separately so dropdown can overflow) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-10 -right-12 w-40 h-40 rounded-full bg-primary/10 opacity-60 blur-2xl" />
        <div className="absolute top-1 right-14 w-20 h-20 rounded-full bg-primary/5 opacity-40 blur-xl" />
      </div>

      <div
        className="relative max-w-md mx-auto w-full px-4 pb-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 10px)' }}
      >
        {/* Compact top bar: location + delivery + icons */}
        <div className="flex items-center gap-2 mt-2">
          <Drawer open={areaOpen} onOpenChange={setAreaOpen}>
            <DrawerTrigger asChild>
              <button className="flex-1 min-w-0 flex items-center justify-between bg-primary rounded-full pl-3.5 pr-4 py-2.5 active:scale-[0.98] transition-transform">
                <span className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-4 h-4 text-primary-foreground shrink-0" />
                  <span className="text-xs font-semibold text-primary-foreground truncate flex items-center gap-0.5">
                    {areaDisplay}, Lagos
                    <ChevronDown className="w-3.5 h-3.5 text-primary-foreground shrink-0" />
                  </span>
                </span>
                <span className="w-px h-4 bg-primary-foreground/30 mx-1 shrink-0" />
                <span className="flex items-center gap-1.5 shrink-0">
                  <Bike className="w-4 h-4 text-primary-foreground" />
                  <span className="text-xs font-semibold text-primary-foreground">
                    {deliveryShort}
                  </span>
                </span>
              </button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader className="text-left">
                <DrawerTitle>Choose delivery area</DrawerTitle>
              </DrawerHeader>
              <div className="overflow-y-auto px-4 pb-8 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    retry();
                    setAreaOpen(false);
                  }}
                  disabled={status === 'requesting'}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2E9E44]/10 border border-[#2E9E44]/30 text-[#1B7F3A] text-sm font-bold active:scale-[0.98] transition-transform"
                >
                  {status === 'requesting' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Detecting your location...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4" /> Use my current location
                    </>
                  )}
                </button>
                {status === 'denied' && (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Location access is blocked in your browser. Enable location permission or select your area below.
                  </p>
                )}
                <div>
                  <p className="text-xs font-bold text-[#2E9E44] uppercase mb-2">
                    Lagos Island · 30 mins
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {LAGOS_AREAS.island.map((area) => (
                      <button
                        key={area}
                        onClick={() => {
                          setManual(area);
                          setAreaOpen(false);
                        }}
                        className={`text-left text-sm px-3 py-2.5 rounded-xl border ${
                          location?.area === area
                            ? 'bg-[#2E9E44]/10 border-[#2E9E44] font-semibold text-[#1B7F3A]'
                            : 'border-gray-100 text-gray-700 active:bg-gray-50'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#2E9E44] uppercase mb-2">
                    Lagos Mainland · Same Day
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {LAGOS_AREAS.mainland.map((area) => (
                      <button
                        key={area}
                        onClick={() => {
                          setManual(area);
                          setAreaOpen(false);
                        }}
                        className={`text-left text-sm px-3 py-2.5 rounded-xl border ${
                          location?.area === area
                            ? 'bg-[#2E9E44]/10 border-[#2E9E44] font-semibold text-[#1B7F3A]'
                            : 'border-gray-100 text-gray-700 active:bg-gray-50'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </DrawerContent>
          </Drawer>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/notifications"
              className="relative w-10 h-10 rounded-full bg-primary flex items-center justify-center active:scale-90 transition-transform"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-primary-foreground" strokeWidth={2} />
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-primary" />
            </Link>
            <Link
              to="/tickets"
              className="w-10 h-10 rounded-full bg-primary flex items-center justify-center active:scale-90 transition-transform"
              aria-label="Customer care"
            >
              <Headset className="w-5 h-5 text-primary-foreground" strokeWidth={2} />
            </Link>
          </div>
        </div>

        {/* Search bar with live suggestions dropdown */}
        <div ref={searchContainerRef} className="relative mt-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary z-10" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
                if (greeting) setGreeting(null);
              }}
              onFocus={() => {
                if (greeting) setGreeting(null);
                if (query.trim()) setShowSuggestions(true);
              }}
              placeholder={greeting ? '' : 'Search for groceries, packages, meal kits…'}
              className="w-full pl-11 pr-14 h-12 rounded-full bg-card border border-border text-sm font-medium text-foreground placeholder:text-muted-foreground shadow-sm focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none transition-all"
            />
            <AnimatePresence mode="wait">
              {greeting && !query && (
                <motion.div
                  key={greeting}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="absolute left-11 right-14 top-1/2 -translate-y-1/2 pointer-events-none text-sm font-medium text-foreground truncate"
                >
                  {greeting}
                </motion.div>
              )}
            </AnimatePresence>
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-primary flex items-center justify-center active:scale-90 transition-transform"
              aria-label="Search"
            >
              <Search className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
            </button>
          </form>

          {/* Suggestions Dropdown */}
          {showSuggestions && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden z-[60]">
              {suggestions.length > 0 ? (
                <ul>
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion(item.name)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-gray-50 active:bg-gray-100 transition-colors border-b border-gray-50 last:border-b-0"
                      >
                        {item.image_url || item.image ? (
                          <img
                            src={item.image_url || item.image}
                            alt={item.name}
                            className="w-9 h-9 rounded-lg object-cover bg-gray-50 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                            <Search className="w-4 h-4 text-gray-400" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-gray-900 truncate">
                            {item.name}
                          </p>
                          {item.price && (
                            <p className="text-[11px] font-bold text-[#1E7E34]">
                              ₦{Number(item.price).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={handleSearch}
                      className="w-full px-3 py-2.5 text-center text-xs font-bold text-[#1E7E34] bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      See all results for "{query.trim()}"
                    </button>
                  </li>
                </ul>
              ) : (
                <div className="px-4 py-3 text-xs text-gray-500 text-center">
                  No matching products found for "{query.trim()}"
                </div>
              )}
            </div>
          )}
        </div>

        <AdminEntry compact />
      </div>
    </div>
  );
}
