import React, { useState, useEffect } from 'react';
import { Star, Camera, CheckCircle2, X, MapPin } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { toast } from '@/components/ui/use-toast';

const LAGOS_AREAS = [
  'Yaba',
  'Ikorodu',
  'Lekki',
  'Ajah',
  'Sangotedo',
  'Agungi',
  'Chevron',
  'Surulere',
  'Gbagada',
  'Ikeja',
  'Abule-Oja',
  'Lagos Island',
  'Lagos Mainland',
];

export function extractLagosArea(orderOrAddress) {
  const rawSources =
    typeof orderOrAddress === 'string'
      ? [orderOrAddress]
      : [
          orderOrAddress?.delivery_area,
          orderOrAddress?.area,
          orderOrAddress?.city,
          orderOrAddress?.lga,
          orderOrAddress?.delivery_address,
          orderOrAddress?.address,
          orderOrAddress?.delivery_zone,
          orderOrAddress?.zone,
        ];

  const combined = rawSources
    .filter((v) => typeof v === 'string' && v.trim())
    .join(' ')
    .toLowerCase();

  if (!combined) return '';

  for (const area of LAGOS_AREAS) {
    const pattern = new RegExp(`\\b${area.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (pattern.test(combined)) {
      return area;
    }
  }

  if (combined.includes('island')) return 'Lagos Island';
  if (combined.includes('mainland')) return 'Lagos Mainland';
  return '';
}

export default function VerifiedPackageReviewForm({
  packageType = 'grocery_package',
  packageId,
  packageName,
  eligibleOrderId,
  eligibleOrder = null,
  variantLabel = '',
  onSuccess,
}) {
  const { user, isAuthenticated, navigateToLogin } = useAuth();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [area, setArea] = useState('');
  const [comment, setComment] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const detected = extractLagosArea(eligibleOrder);
    if (detected) {
      setArea(detected);
    }
  }, [eligibleOrder]);

  if (!isAuthenticated) {
    return (
      <div className="px-4 mt-2.5">
        <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] text-xs">
          <p className="font-bold text-gray-900">Sign in to leave a verified review</p>
          <p className="mt-1 text-gray-500">
            Only buyers who ordered {packageName || 'this package'} can submit a review.
          </p>
          <button
            type="button"
            onClick={navigateToLogin}
            className="mt-2.5 inline-flex items-center rounded-xl bg-[#1B7A43] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!eligibleOrderId) {
    return (
      <div className="px-4 mt-2.5">
        <div className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] text-xs text-gray-600">
          <span className="font-bold text-gray-900">Verified delivery required:</span> Once your order for{' '}
          {packageName || 'this package'} is delivered, you can leave a rating and photo here.
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="px-4 mt-2.5">
        <div className="rounded-2xl bg-[#EBF6EF] text-[#1B7A43] p-3.5 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Verified review published!</p>
            <p className="mt-0.5 opacity-90">
              Thank you for sharing your feedback on {packageName || 'this package'}.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    setErrorMsg('');
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image must be 5MB or less.');
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedComment = comment.trim();
    if (trimmedComment.length < 10) {
      setErrorMsg('Please write at least 10 characters about your order.');
      return;
    }

    setIsSubmitting(true);
    try {
      const uploadedUrls = [];
      if (photoFile) {
        const uploadRes = await base44.integrations.Core.UploadFile({ file: photoFile });
        const url = uploadRes?.file_url || uploadRes?.url;
        if (url) uploadedUrls.push(url);
      }

      const reviewerName =
        user?.full_name || user?.name || user?.email?.split('@')[0] || 'Verified Buyer';

      const payload = {
        package_type: packageType,
        package_id: String(packageId),
        package_name: packageName || '',
        package_variant_label: variantLabel || null,
        order_id: eligibleOrderId,
        user_id: user.id,
        reviewer_name: reviewerName,
        reviewer_area: area || null,
        rating,
        comment: trimmedComment,
        photo_urls: uploadedUrls,
        helpful_count: 0,
      };

      const { data, error } = await base44.auth._supabase
        .from('package_reviews')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      clearPhoto();
      setComment('');
      setRating(5);
      setSubmitted(true);
      toast({ title: 'Review posted!' });
      if (onSuccess) onSuccess(data);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to post review right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="px-4 mt-2.5">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,61,36,0.03)] space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-gray-900">Rate Your Delivery</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF6EF] px-2.5 py-1 text-[11px] font-semibold text-[#1B7A43]">
            <CheckCircle2 className="w-3 h-3" />
            Verified Buyer
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((starValue) => {
              const active = starValue <= (hoverRating || rating);
              return (
                <button
                  key={starValue}
                  type="button"
                  onClick={() => setRating(starValue)}
                  onMouseEnter={() => setHoverRating(starValue)}
                  onMouseLeave={() => setHoverRating(0)}
                  aria-label={`Rate ${starValue} stars`}
                  className="p-0.5"
                >
                  <Star
                    className={`w-5 h-5 ${
                      active ? 'fill-gray-900 text-gray-900' : 'text-gray-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Area-only selector (never full street address) */}
          <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F7F5] px-2.5 py-1.5 text-[11px] font-semibold text-gray-700">
            <MapPin className="w-3.5 h-3.5 text-[#1B7A43] shrink-0" />
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              aria-label="Delivery area"
              className="bg-transparent text-[11px] font-bold text-gray-800 focus:outline-none"
            >
              <option value="">Area (optional)</option>
              {LAGOS_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        </div>

        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share how fresh the foodstuff arrived and how smooth delivery was..."
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900 focus:border-[#1B7A43] focus:outline-none"
        />

        <div>
          {!photoPreview ? (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-[#1B7A43] hover:text-[#1B7A43]">
              <Camera className="w-3.5 h-3.5" />
              Add Photo (Optional)
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="relative inline-block">
              <img
                src={photoPreview}
                alt="Preview"
                className="h-20 w-20 rounded-xl object-cover border border-gray-200"
              />
              <button
                type="button"
                onClick={clearPhoto}
                aria-label="Remove photo"
                className="absolute -top-1.5 -right-1.5 rounded-full bg-gray-900 p-1 text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-[#1B7A43] py-2.5 text-xs font-bold text-white disabled:opacity-60"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Verified Review'}
        </button>
      </form>
    </div>
  );
}
