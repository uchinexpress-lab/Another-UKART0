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
        <div className="absolute top-1 right-14 w-2
