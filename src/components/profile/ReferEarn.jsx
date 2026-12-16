import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Gift, Copy, Share2, Check } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

export default function ReferEarn() {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    base44.auth
      .me()
      .then((u) => {
        if (u?.id) setLink(`${window.location.origin}/?ref=${u.id}`);
      })
      .catch(() => {});
  }, []);

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast({ title: "Link copied!" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Could not copy link", variant: "destructive" });
    }
  };

  const share = async () => {
    if (!link) return;
    const text = `Shop groceries on Ukart and we both get ₦1,000 off our next order! Use my link: ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Ukart Referral", text, url: link });
      } catch {}
    } else {
      copy();
    }
  };

  return (
    <div className="bg-white rounded-3xl p-4 shadow-[0_4px_20px_rgba(15,61,36,0.03)]">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-full bg-[#EBF6EF] text-[#1B7A43] flex items-center justify-center shrink-0 mt-0.5">
          <Gift className="w-5 h-5" strokeWidth={2} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-[14px] text-gray-900 tracking-tight">
              Refer &amp; Earn ₦1,000
            </h2>
            <span className="bg-[#EBF6EF] text-[#1B7A43] text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
              Give ₦1k, Get ₦1k
            </span>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mt-1">
            Share your link with friends—when they place their first order, you both get{" "}
            <strong className="text-gray-800">₦1,000 off</strong>.
          </p>
        </div>
      </div>

      {/* Compact Link Input + Share Pill Row */}
      <div className="flex items-center gap-2 mt-3.5">
        <div className="flex-1 flex items-center gap-1.5 bg-[#F4F7F5] rounded-full pl-3.5 pr-1.5 h-10 min-w-0">
          <input
            readOnly
            value={link}
            placeholder="Generating your link…"
            className="flex-1 bg-transparent text-[11.5px] font-medium text-gray-600 placeholder:text-gray-400 outline-none truncate"
          />
          <button
            type="button"
            onClick={copy}
            disabled={!link}
            className="shrink-0 w-7 h-7 rounded-full bg-white hover:bg-gray-100 text-gray-700 flex items-center justify-center shadow-2xs active:scale-90 transition-all disabled:opacity-50"
            aria-label="Copy link"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#1B7A43]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={share}
          disabled={!link}
          className="h-10 px-4 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_3px_10px_rgba(27,122,67,0.2)] active:scale-95 transition-all shrink-0 disabled:opacity-60"
        >
          <Share2 className="w-3.5 h-3.5" /> Share
        </button>
      </div>
    </div>
  );
}
