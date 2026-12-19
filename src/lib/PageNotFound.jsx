import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ShoppingBag, Package } from 'lucide-react';

export default function PageNotFound() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 rounded-full bg-[#EBF6EF] flex items-center justify-center mb-4">
        <ShoppingBag className="w-10 h-10 text-[#1E7E34]" />
      </div>

      <p className="text-5xl font-extrabold text-[#1E7E34] tracking-tight mb-1">404</p>
      <h1 className="text-lg font-extrabold text-gray-900 mb-2">
        Oops! This aisle is empty
      </h1>
      <p className="text-xs text-gray-500 max-w-xs leading-relaxed mb-6">
        No market wahala — we couldn’t find that page, but your fresh groceries and packages are right where you left them.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Link
          to="/"
          className="h-10 px-5 rounded-full bg-[#1E7E34] hover:bg-[#176429] text-white text-xs font-bold flex items-center gap-2 active:scale-95 transition-all"
        >
          <Home className="w-4 h-4" />
          Back to Home
        </Link>
        <Link
          to="/packages"
          className="h-10 px-5 rounded-full bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 text-xs font-bold flex items-center gap-2 active:scale-95 transition-all"
        >
          <Package className="w-4 h-4 text-[#1E7E34]" />
          Browse Packages
        </Link>
      </div>
    </div>
  );
}
