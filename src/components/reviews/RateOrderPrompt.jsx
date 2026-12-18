import React, { useEffect, useState } from 'react';
import { Star, Camera, X, Loader2, CheckCircle2, Share2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { toast } from '@/components/ui/use-toast';

function maskName(fullName, email) {
  const base = (fullName || email?.split('@')[0] || 'Customer').trim();
  if (base.length <= 3) return `${base[0]}***`;
  return `${base.slice(0, 2)}***${base.slice(-2)}`;
}

export default function RateOrderPrompt() {
  const [pending, setPending] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const checkPendingReview = async () => {
      try {
        const me = await base44.auth.me().catch(() => null);
        if (!me?.id) return;

        const { data: orders } = await base44.auth._supabase
          .from('orders')
          .select('id, items, status, created_date')
          .eq('user_id', me.id)
          .ilike('status', 'delivered')
          .order('created_date', { ascending: false })
          .limit(5);

        if (!orders || orders.length === 0) return;

        const { data: existing } = await base44.auth._supabase
          .from('package_reviews')
          .select('order_id, package_id')
          .eq('user_id', me.id);

        const reviewedSet = new Set(
          (existing || []).map((r) => `${r.order_id}:${r.package_id}`)
        );

        for (const order of orders) {
          const items = Array.isArray(order.items) ? order.items : [];
          for (const item of items) {
            const pkgId = item.package_id;
            if (!pkgId) continue;

            const key = `${order.id}:${pkgId}`;
            const dismissedKey = `ukart_dismiss_review_${key}`;
            if (reviewedSet.has(key)) continue;
            if (localStorage.getItem(dismissedKey) === '1') continue;

            const isMealKit =
              String(item.id || '').startsWith('mealkit-') ||
              Boolean(item.size_label) ||
              (Array.isArray(item.protein_names) && item.protein_names.length > 0);

            if (active) {
              setPending({
                orderId: order.id,
                userId: me.id,
                reviewerName: maskName(me.full_name, me.email),
                packageType: isMealKit ? 'meal_kit' : 'foodstuff_package',
                packageId: String(pkgId),
                packageName: item.name || 'Ukart Foodstuff',
                variantLabel: item.variant_label || item.size_label || item.unit || '',
                image: item.image || '',
              });
            }
            return;
          }
        }
      } catch {
        // silent fail
      }
    };

    checkPendingReview();
    return () => {
      active = false;
    };
  }, []);

  if (!pending) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(`ukart_dismiss_review_${pending.orderId}:${pending.packageId}`, '1');
    } catch {}
    setPending(null);
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []).slice(0, 4);
    setFiles(selected);
    setPreviews(selected.map((f) => URL.createObjectURL(f)));
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/package/${pending.packageId}`;
    const shareText = comment.trim()
      ? `${pending.packageName} (${rating}★): "${comment.trim()}"`
      : `Just received ${pending.packageName} on Ukart (${rating}★)!`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: pending.packageName,
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        toast({ title: 'Link copied to clipboard!' });
      }
    } catch {
      // user cancelled share sheet
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) return;
    setSubmitting(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `${pending.userId}/${pending.orderId}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}.${ext}`;

        const { error: uploadErr } = await base44.auth._supabase.storage
          .from('review-photos')
          .upload(path, file, { upsert: false });

        if (!uploadErr) {
          const { data: pub } = base44.auth._supabase.storage
            .from('review-photos')
            .getPublicUrl(path);
          if (pub?.publicUrl) uploadedUrls.push(pub.publicUrl);
        }
      }

      const { error } = await base44.auth._supabase.from('package_reviews').insert({
        order_id: pending.orderId,
        user_id: pending.userId,
        package_type: pending.packageType,
        package_id: pending.packageId,
        package_name: pending.packageName,
        package_variant_label: pending.variantLabel || null,
        reviewer_name: pending.reviewerName,
        rating,
        comment: comment.trim(),
        photo_urls: uploadedUrls,
      });

      if (error) throw error;

      toast({ title: 'Thanks for your review!' });
      setPending(null);
    } catch (err) {
      toast({
        title: 'Could not submit review',
        description: err?.message || 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const receivedPromptLabel =
    pending.packageType === 'meal_kit' ? 'Meal kit received:' : 'Foodstuff received:';

  return (
    <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#1B7A43]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Order Delivered
            </span>
            <h3 className="text-base font-extrabold text-gray-900 mt-0.5">
              Rate your foodstuff
            </h3>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Foodstuff Summary */}
        <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F4F7F5]">
          {pending.image && (
            <img
              src={pending.image}
              alt={pending.packageName}
              className="w-12 h-12 rounded-xl object-contain bg-white shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-900 truncate">{pending.packageName}</p>
            {pending.variantLabel && (
              <p className="text-[11px] text-gray-500 truncate">
                {receivedPromptLabel} {pending.variantLabel}
              </p>
            )}
          </div>
        </div>

        {/* Star Picker */}
        <div className="flex items-center justify-center gap-2 py-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className="p-1 active:scale-90 transition-transform"
            >
              <Star
                className={`w-8 h-8 ${
                  star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-gray-200'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Comment */}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          placeholder="How was the freshness, packaging, and delivery?"
          className="w-full rounded-2xl bg-[#F4F7F5] border-0 p-3 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-[#1B7A43] focus:outline-none resize-none"
        />

        {/* Photo Upload & Share Row */}
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EBF6EF] text-[#1B7A43] text-[11px] font-bold cursor-pointer">
            <Camera className="w-3.5 h-3.5" /> Add Photos (up to 4)
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F7F5] hover:bg-gray-200/80 text-gray-700 text-[11px] font-bold transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-[#1B7A43]" /> Share
          </button>
        </div>

        {previews.length > 0 && (
          <div className="flex gap-2 overflow-x-auto">
            {previews.map((src, i) => (
              <img
                key={i}
                src={src}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover border border-gray-200"
              />
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-bold flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
            </>
          ) : (
            'Submit Review'
          )}
        </button>
      </form>
    </div>
  );
}
