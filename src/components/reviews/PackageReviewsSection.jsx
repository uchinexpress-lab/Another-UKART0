import React, { useEffect, useState, useMemo } from 'react';
import {
  Star,
  ShieldCheck,
  ThumbsUp,
  Share2,
  X,
  ChevronLeft,
  ChevronRight,
  Camera,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';

function formatReviewDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function PackageReviewsSection({
  packageType,
  packageId,
  packageName,
  refreshKey = 0,
}) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRating, setFilterRating] = useState(0);
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [helpfulClicked, setHelpfulClicked] = useState({});

  const receivedLabel =
    packageType === 'meal_kit' ? 'Meal kit received:' : 'Foodstuff received:';

  useEffect(() => {
    let active = true;
    const loadReviews = async () => {
      if (!packageId || !packageType) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await base44.auth._supabase
          .from('package_reviews')
          .select('*')
          .eq('package_type', packageType)
          .eq('package_id', String(packageId))
          .order('created_at', { ascending: false });

        if (!error && active) {
          setReviews(Array.isArray(data) ? data : []);
        }
      } catch {
        // leave empty on failure
      } finally {
        if (active) setLoading(false);
      }
    };
    loadReviews();
    return () => {
      active = false;
    };
  }, [packageType, packageId, refreshKey]);

  const stats = useMemo(() => {
    const count = reviews.length;
    if (count === 0) return { avg: 0, count: 0, fiveStar: 0, withPhotos: 0 };
    const sum = reviews.reduce((s, r) => s + Number(r.rating || 0), 0);
    const fiveStar = reviews.filter((r) => Number(r.rating) === 5).length;
    const withPhotos = reviews.filter(
      (r) => Array.isArray(r.photo_urls) && r.photo_urls.length > 0
    ).length;
    return {
      avg: (sum / count).toFixed(1),
      count,
      fiveStar,
      withPhotos,
    };
  }, [reviews]);

  const allPhotos = useMemo(() => {
    const list = [];
    reviews.forEach((r) => {
      if (Array.isArray(r.photo_urls)) {
        r.photo_urls.forEach((url) => {
          if (url) list.push(url);
        });
      }
    });
    return list;
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (filterRating > 0 && Number(r.rating) !== filterRating) return false;
      if (withPhotosOnly && (!Array.isArray(r.photo_urls) || r.photo_urls.length === 0)) {
        return false;
      }
      return true;
    });
  }, [reviews, filterRating, withPhotosOnly]);

  const handleHelpful = async (review) => {
    if (helpfulClicked[review.id]) return;
    setHelpfulClicked((prev) => ({ ...prev, [review.id]: true }));
    const nextCount = Number(review.helpful_count || 0) + 1;
    setReviews((prev) =>
      prev.map((r) => (r.id === review.id ? { ...r, helpful_count: nextCount } : r))
    );
    try {
      await base44.auth._supabase
        .from('package_reviews')
        .update({ helpful_count: nextCount })
        .eq('id', review.id);
    } catch {
      // optimistic UI already updated
    }
  };

  const handleShareReview = async (review) => {
    const shareUrl = `${window.location.origin}/package/${packageId}`;
    const itemTitle = review.package_name || packageName || 'Ukart Foodstuff';
    const shareText = review.comment
      ? `${itemTitle} (${review.rating}★ by ${review.reviewer_name || 'Buyer'}): "${review.comment}"`
      : `Check out this ${review.rating}★ review for ${itemTitle} on Ukart!`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: itemTitle,
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        toast({ title: 'Review link copied to clipboard!' });
      }
    } catch {
      // user cancelled share sheet
    }
  };

  if (loading) {
    return (
      <div className="px-4 mt-2.5">
        <div className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(15,61,36,0.03)]">
          <div className="h-4 w-32 bg-gray-100 rounded animate-pulse mb-3" />
          <div className="h-12 w-full bg-gray-50 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 mt-2.5">
      <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3">
        {/* Header Summary */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg font-extrabold text-gray-900">
              {stats.count > 0 ? stats.avg : 'New'}
            </span>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 ${
                    stats.count > 0 && star <= Math.round(Number(stats.avg))
                      ? 'fill-gray-900 text-gray-900'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-gray-500">
              ({stats.count.toLocaleString()})
            </span>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Reviews
          </span>
        </div>

        {/* Verified Purchases Banner */}
        <div className="flex items-center gap-1.5 bg-[#EBF6EF] text-[#1B7A43] rounded-xl px-2.5 py-1.5 text-[11px] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>All reviews are from verified Ukart deliveries</span>
        </div>

        {/* Filter Pills */}
        {stats.count > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
            <button
              type="button"
              onClick={() => {
                setFilterRating(0);
                setWithPhotosOnly(false);
              }}
              className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                filterRating === 0 && !withPhotosOnly
                  ? 'bg-[#1B7A43] text-white border-[#1B7A43]'
                  : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              All ({stats.count})
            </button>
            {stats.fiveStar > 0 && (
              <button
                type="button"
                onClick={() => setFilterRating(filterRating === 5 ? 0 : 5)}
                className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                  filterRating === 5
                    ? 'bg-[#1B7A43] text-white border-[#1B7A43]'
                    : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                5 Stars ({stats.fiveStar})
              </button>
            )}
            {stats.withPhotos > 0 && (
              <button
                type="button"
                onClick={() => setWithPhotosOnly((v) => !v)}
                className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                  withPhotosOnly
                    ? 'bg-[#1B7A43] text-white border-[#1B7A43]'
                    : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                <Camera className="w-3 h-3" /> With Photos ({stats.withPhotos})
              </button>
            )}
          </div>
        )}

        {/* Buyer Photos Strip */}
        {allPhotos.length > 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {allPhotos.slice(0, 12).map((url, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightbox({ urls: allPhotos, index: idx })}
                className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100"
              >
                <img src={url} alt="Customer review" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Reviews List */}
        {visibleReviews.length === 0 ? (
          <div className="py-5 text-center">
            <p className="text-xs font-semibold text-gray-600">
              No reviews yet for {packageName || 'this foodstuff'}.
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Once your order is delivered, you&apos;ll be prompted to rate and share photos.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {visibleReviews.map((review) => {
              const photos = Array.isArray(review.photo_urls) ? review.photo_urls : [];
              return (
                <div key={review.id} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                  {/* Reviewer Name & Date */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {(review.reviewer_name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-gray-900 truncate">
                        {review.reviewer_name || 'Customer'}
                      </span>
                      <span className="text-[10.5px] text-gray-400 shrink-0">
                        on {formatReviewDate(review.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Star Rating */}
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3 h-3 ${
                          star <= Number(review.rating || 0)
                            ? 'fill-gray-900 text-gray-900'
                            : 'text-gray-200'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Foodstuff / Meal Kit Received Label */}
                  <p className="text-[11px] text-gray-500">
                    {receivedLabel}{' '}
                    <span className="font-semibold text-gray-700">
                      {review.package_name}
                      {review.package_variant_label ? ` / ${review.package_variant_label}` : ''}
                    </span>
                  </p>

                  {/* Review Comment */}
                  {review.comment && (
                    <p className="text-[12.5px] text-gray-800 leading-relaxed">{review.comment}</p>
                  )}

                  {/* Review Photos */}
                  {photos.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto scrollbar-hide pt-1">
                      {photos.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightbox({ urls: photos, index: idx })}
                          className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100"
                        >
                          <img src={url} alt="Buyer photo" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Helpful & Share Actions */}
                  <div className="pt-1 flex items-center gap-4 text-[11px] text-gray-500">
                    <button
                      type="button"
                      onClick={() => handleHelpful(review)}
                      className={`flex items-center gap-1 font-medium transition-colors ${
                        helpfulClicked[review.id] ? 'text-[#1B7A43]' : 'hover:text-gray-800'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      Helpful ({Number(review.helpful_count || 0)})
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareReview(review)}
                      className="flex items-center gap-1 font-medium hover:text-gray-800 transition-colors"
                    >
                      <Share2 className="w-3 h-3" />
                      Share
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Photo Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {lightbox.urls.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((prev) => ({
                  ...prev,
                  index: (prev.index - 1 + prev.urls.length) % prev.urls.length,
                }));
              }}
              className="absolute left-3 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <img
            src={lightbox.urls[lightbox.index]}
            alt="Full view"
            className="max-h-[85vh] max-w-full object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />

          {lightbox.urls.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((prev) => ({
                  ...prev,
                  index: (prev.index + 1) % prev.urls.length,
                }));
              }}
              className="absolute right-3 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          <div className="absolute bottom-5 text-white/80 text-xs font-semibold">
            {lightbox.index + 1} / {lightbox.urls.length}
          </div>
        </div>
      )}
    </div>
  );
}
