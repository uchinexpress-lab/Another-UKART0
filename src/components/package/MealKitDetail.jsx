import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Users,
  Clock,
  Check,
  Plus,
  ChefHat,
  ChevronRight,
  ShoppingBag,
} from 'lucide-react';
import { Image } from '@/components/ui/image';
import { base44 } from '@/api/base44Client';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useMealKit } from '@/context/MealKitContext';
import ProteinOptionCard from './ProteinOptionCard';
import MealKitIngredients from './MealKitIngredients';
import MealKitSizes from './MealKitSizes';
import MealKitAddons from './MealKitAddons';
import PackageReviewsSection from '@/components/reviews/PackageReviewsSection';

const STOCK_CONFIG = {
  in_stock: {
    label: 'In Stock',
    dot: 'bg-[#1B7A43]',
    text: 'text-[#1B7A43]',
  },
  low_stock: {
    label: 'Low Stock',
    dot: 'bg-amber-500',
    text: 'text-amber-700',
  },
  out_of_stock: {
    label: 'Out of Stock',
    dot: 'bg-red-500',
    text: 'text-red-600',
  },
};

export default function MealKitDetail({ pkg }) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toggleItem, isWishlisted } = useWishlist();
  const { getSelections, removeSelection, clearSelections } = useMealKit();
  const [selectedProteins, setSelectedProteins] = useState({});
  const [allCategories, setAllCategories] = useState([]);
  const [optCategories, setOptCategories] = useState([]);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState({});
  const [selectedOptional, setSelectedOptional] = useState({});

  const selections = getSelections(pkg.id);
  const wished = isWishlisted(pkg.id);
  const kitStock = pkg.stock_status || 'in_stock';
  const stockCfg = STOCK_CONFIG[kitStock] || STOCK_CONFIG.in_stock;
  const kitAvailable = kitStock !== 'out_of_stock' && pkg.active !== false;
  const proteins = pkg.proteins || [];
  const optionalItems = pkg.optional_items || [];
  const cookingSteps = pkg.cooking_steps || [];

  useEffect(() => {
    base44.entities.Category.list().then((cats) => {
      const list = Array.isArray(cats) ? cats : cats?.items || [];
      setAllCategories(list);
      if (pkg.optional_categories?.length) {
        const filtered = pkg.optional_categories
          .map((id) => list.find((c) => c.id === id))
          .filter(Boolean);
        setOptCategories(filtered);
      } else {
        setOptCategories([]);
      }
    });
  }, [pkg]);

  const toggleProtein = (name) => {
    setSelectedProteins((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const handleOptionalNavigate = (label) => {
    const term = String(label || '').trim();
    if (!term) return;
    const q = term.toLowerCase();
    const matchedCategory = allCategories.find((c) => {
      const catName = (c.name || '').toLowerCase();
      return catName === q || catName.includes(q) || q.includes(catName);
    });
    if (matchedCategory) {
      navigate(`/category/${matchedCategory.id}?kit=${pkg.id}`);
    } else {
      navigate(`/search?q=${encodeURIComponent(term)}`);
    }
  };

  const proteinsTotal = proteins
    .filter((p) => p.available !== false && selectedProteins[p.name])
    .reduce((sum, p) => sum + (p.price || 0), 0);

  const categoryAddOnsTotal = selections.reduce(
    (sum, s) => sum + (s.price || 0) * (s.quantity || 1),
    0
  );

  const chosenSize =
    selectedSize != null ? (pkg.sizes || [])[selectedSize] : null;
  const kitAddons = pkg.addons || [];
  const addOnsTotal = kitAddons.reduce(
    (sum, addon, index) =>
      selectedAddons[index] &&
      addon.active !== false &&
      addon.available !== false
        ? sum + (addon.price || 0)
        : sum,
    0
  );

  const optionalTotal = optionalItems.reduce(
    (sum, item, index) =>
      selectedOptional[index] ? sum + (Number(item.price) || 0) : sum,
    0
  );

  const basePrice =
    (chosenSize?.price ?? pkg.total_price) || pkg.starting_price || 0;
  const extrasTotal =
    proteinsTotal + categoryAddOnsTotal + addOnsTotal + optionalTotal;
  const total = basePrice + extrasTotal;

  const servesLabel = chosenSize?.serves || pkg.serves || 'Serves 4–6';
  const prepTime = pkg.prep_time || pkg.delivery_time || '25–40 mins';

  const handleAddToCart = () => {
    if (!kitAvailable) return;
    const chosenProteins = proteins
      .filter((p) => p.available !== false && selectedProteins[p.name])
      .map((p) => p.name);
    const chosenAddons = kitAddons
      .filter(
        (a, index) =>
          selectedAddons[index] &&
          a.active !== false &&
          a.available !== false
      )
      .map((a) => a.name);
    const chosenOptional = optionalItems
      .filter((_, index) => selectedOptional[index])
      .map((item) => item.name);
    const addOnDetails = [
      ...chosenProteins,
      ...selections.map(
        (s) => `${s.name} (${s.quantity}${s.unit ? ' ' + s.unit : ''})`
      ),
      ...chosenAddons,
      ...chosenOptional,
    ];
    addItem({
      id: `mealkit-${pkg.id}${chosenSize ? `-${chosenSize.label}` : ''}`,
      package_id: pkg.id,
      size_label: chosenSize?.label || '',
      addon_ids: kitAddons
        .filter(
          (a, index) =>
            selectedAddons[index] &&
            a.active !== false &&
            a.available !== false
        )
        .map((a) => a.id)
        .filter(Boolean),
      protein_names: chosenProteins,
      selections: selections.map((s) => ({
        product_id: s.id,
        quantity: s.quantity,
      })),
      name: chosenSize ? `${pkg.name} — ${chosenSize.label}` : pkg.name,
      price: total,
      image: pkg.image,
      unit: chosenSize?.serves || pkg.serves || 'Meal Kit',
      details: addOnDetails.length ? `Add-ons: ${addOnDetails.join(', ')}` : '',
    });
    clearSelections(pkg.id);
    setSelectedAddons({});
    setSelectedOptional({});
    navigate('/cart');
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-16">
      {/* Crisp Unblurred Hero Stage */}
      <div className="relative w-full h-52 bg-[#F4F7F5] overflow-hidden">
        {pkg.image ? (
          <Image
            src={pkg.image}
            alt={pkg.name}
            fittingType="cover"
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-[#EBF6EF]" />
        )}

        {/* Top-left Favorite Button */}
        <button
          type="button"
          onClick={() =>
            toggleItem({
              id: pkg.id,
              name: pkg.name,
              price: basePrice,
              image: pkg.image,
              unit: pkg.serves || 'Meal Kit',
            })
          }
          className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center shadow-xs active:scale-90 transition-transform z-10"
          aria-label="Favourite"
        >
          <Heart
            className={`w-4 h-4 ${
              wished ? 'fill-[#1B7A43] text-[#1B7A43]' : 'text-gray-500'
            }`}
          />
        </button>

        {/* Top-right Sleek Stock Pill */}
        <span className="absolute top-3 right-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full shadow-xs z-10">
          <span className={`w-2 h-2 rounded-full ${stockCfg.dot}`} />
          <span className={`text-[10px] font-bold ${stockCfg.text}`}>
            {stockCfg.label}
          </span>
        </span>
      </div>

      {/* Compact Curved White Sheet Overlapping Hero */}
      <div className="-mt-5 relative z-10 bg-white rounded-t-3xl px-4 pt-4 pb-4 shadow-[0_-4px_20px_rgba(15,61,36,0.04)]">
        {/* Top Meta Pills */}
        <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
          <span className="bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
            {pkg.badge || 'Fresh Meal Kit'}
          </span>
          <span className="inline-flex items-center gap-1 bg-[#F4F7F5] text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-full">
            <Users className="w-3 h-3 text-[#1B7A43]" />
            {servesLabel}
          </span>
          <span className="inline-flex items-center gap-1 bg-[#F4F7F5] text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3 text-[#1B7A43]" />
            {prepTime}
          </span>
        </div>

        {/* Title & Concise Description */}
        <h1 className="text-[19px] font-extrabold text-gray-900 leading-tight tracking-tight">
          {pkg.name}
        </h1>
        {pkg.description && (
          <p className="text-xs text-gray-500 leading-relaxed mt-1 line-clamp-2">
            {pkg.description}
          </p>
        )}

        {/* Price + Add to Cart Placed Right Above Ingredients */}
        <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-100">
          <div>
            <span className="text-[10px] text-gray-400 font-medium block leading-none mb-0.5">
              {extrasTotal > 0 ? 'Total with extras' : 'Kit price'}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold text-gray-900 leading-none">
                ₦{total.toLocaleString()}
              </span>
              {pkg.original_total && pkg.original_total > basePrice && (
                <span className="text-xs text-gray-400 line-through">
                  ₦{pkg.original_total.toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {kitAvailable ? (
            <button
              type="button"
              onClick={handleAddToCart}
              className="h-9 px-5 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_3px_10px_rgba(27,122,67,0.22)] active:scale-95 transition-all shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
            </button>
          ) : (
            <div className="h-9 px-4 rounded-full bg-gray-100 text-gray-400 font-bold text-xs flex items-center justify-center shrink-0">
              Unavailable
            </div>
          )}
        </div>
      </div>

      {/* Sizes & Ingredients */}
      <MealKitSizes
        sizes={pkg.sizes}
        selectedIndex={selectedSize}
        onSelect={setSelectedSize}
      />
      <MealKitIngredients items={pkg.items} />

      {/* Cooking Method */}
      {cookingSteps.length > 0 && (
        <div className="px-4 mt-4">
          <div className="flex items-center gap-2 mb-2">
            <ChefHat className="w-4 h-4 text-[#1B7A43]" />
            <h2 className="text-sm font-extrabold text-gray-900">
              Cooking Method
            </h2>
          </div>
          <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3">
            {cookingSteps.map((step, i) => {
              const instruction =
                typeof step === 'string'
                  ? step
                  : step.instruction || step.text || '';
              const duration = typeof step === 'object' ? step.duration : '';
              return (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#EBF6EF] text-[#1B7A43] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-700 leading-relaxed">
                      {instruction}
                    </p>
                    {duration && (
                      <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-[#1B7A43] bg-[#EBF6EF] px-2 py-0.5 rounded-full">
                        <Clock className="w-2.5 h-2.5" /> {duration}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <MealKitAddons
        addons={pkg.addons}
        selected={selectedAddons}
        onToggle={(index) =>
          setSelectedAddons((prev) => ({
            ...prev,
            [index]: !prev[index],
          }))
        }
      />

      {/* Compact Optional Add-on Chips */}
      {optionalItems.filter((it) => it?.name?.trim()).length > 0 && (
        <div className="px-4 mt-4">
          <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)]">
            <h2 className="text-sm font-extrabold text-gray-900 mb-0.5">
              Optional Add-ons
            </h2>
            <p className="text-[11px] text-gray-400 mb-2.5">
              Tap an item below to browse available options
            </p>
            <div className="flex flex-wrap gap-2">
              {optionalItems
                .filter((it) => it?.name?.trim())
                .map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleOptionalNavigate(item.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F7F5] hover:bg-[#EBF6EF] text-xs font-semibold text-gray-800 hover:text-[#1B7A43] active:scale-95 transition-all"
                  >
                    <Plus
                      className="w-3.5 h-3.5 text-[#1B7A43]"
                      strokeWidth={2.5}
                    />
                    <span className="capitalize">{item.name}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Optional Items — protein cards */}
      {proteins.length > 0 && (
        <div className="px-4 mt-4">
          <h2 className="text-sm font-extrabold text-gray-900 mb-0.5">
            Add Optional Items
          </h2>
          <p className="text-[11px] text-gray-400 mb-2.5">
            Choose your preferred proteins
          </p>
          <div className="space-y-2">
            {proteins.map((protein) => (
              <ProteinOptionCard
                key={protein.name}
                protein={protein}
                selected={!!selectedProteins[protein.name]}
                onToggle={() => toggleProtein(protein.name)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Browse more categories */}
      {optCategories.length > 0 && (
        <div className="px-4 mt-4">
          <h2 className="text-sm font-extrabold text-gray-900 mb-2">
            Browse More Items
          </h2>
          <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] divide-y divide-gray-100">
            {optCategories.map((cat) => {
              const chosen = selections.find(
                (s) => s.category_id === cat.id
              );
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    navigate(`/category/${cat.id}?kit=${pkg.id}`)
                  }
                  className="w-full flex items-center justify-between py-2.5 first:pt-0 last:pb-0 active:scale-[0.99] transition-transform"
                >
                  <span className="text-xs font-semibold text-gray-900">
                    {cat.icon} {cat.name}
                  </span>
                  <span className="flex items-center gap-0.5 text-xs font-bold text-[#1B7A43]">
                    {chosen ? 'Add more' : 'Choose'}{' '}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Added to kit (from category browsing) */}
      {selections.length > 0 && (
        <div className="px-4 mt-4">
          <h2 className="text-sm font-extrabold text-gray-900 mb-2">
            Added to Kit
          </h2>
          <div className="space-y-2">
            {selections.map((sel) => (
              <div
                key={sel.id}
                className="flex items-center gap-3 bg-white rounded-2xl p-3 shadow-[0_2px_12px_rgba(15,61,36,0.03)]"
              >
                <span className="w-5 h-5 rounded-full bg-[#1B7A43] flex items-center justify-center shrink-0">
                  <Check
                    className="w-3 h-3 text-white"
                    strokeWidth={3}
                  />
                </span>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold text-gray-900 block truncate">
                    {sel.name}
                  </span>
                  <span className="text-[11px] text-gray-500">
                    {sel.quantity}
                    {sel.unit ? ` ${sel.unit}` : ''} — ₦
                    {((sel.price || 0) * (sel.quantity || 1)).toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/category/${sel.category_id}?kit=${pkg.id}`)
                  }
                  className="text-[11px] font-bold text-[#1B7A43] px-1.5 py-1"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={() => removeSelection(pkg.id, sel.id)}
                  className="text-[11px] font-bold text-red-500 px-1.5 py-1"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verified Meal Kit Reviews */}
      <PackageReviewsSection
        packageType="meal_kit"
        packageId={pkg.id}
        packageName={pkg.name}
      />
    </div>
  );
}
