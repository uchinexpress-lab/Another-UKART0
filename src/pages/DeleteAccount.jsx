import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';

export default function DeleteAccount() {
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="uk-page space-y-4">
      <div className="flex items-center justify-between">
        <Link
          to="/about"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to About
        </Link>
        <Link
          to="/privacy"
          className="text-xs font-medium text-[#2E7D32] hover:underline"
        >
          Privacy Policy
        </Link>
      </div>

      <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
            <Trash2 className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h1 className="uk-title text-lg">Delete Ukart Account</h1>
            <p className="text-xs text-muted-foreground">
              UKART Fresh Ventures • Account & Data Deletion Request
            </p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground leading-relaxed space-y-3 pt-2 border-t border-border">
          <p>
            You can request permanent deletion of your <strong>Ukart</strong> account and associated personal data at any time by submitting the form below or emailing our support team directly.
          </p>

          <div className="bg-muted/50 rounded-xl p-3.5 space-y-1.5 text-xs">
            <p className="font-semibold text-foreground">How Account Deletion Works:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong>Data Deleted:</strong> Your account profile, name, email address, phone number, saved delivery addresses, and wishlist items are permanently erased within <strong>7 working days</strong> of verification.
              </li>
              <li>
                <strong>Data Retained:</strong> Completed order invoices and Paystack payment transaction references may be retained for up to 12 months solely to comply with Nigerian financial, tax, and dispute-resolution regulations.
              </li>
            </ul>
          </div>
        </div>

        {submitted ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex items-center gap-2 text-[#2E7D32] font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              <span>Deletion Request Logged</span>
            </div>
            <p className="text-xs text-gray-700 leading-relaxed">
              To complete verification from your registered email address, please click below to send the confirmation email to our support desk:
            </p>
            <a
              href={`mailto:support@ukart.ng?subject=${encodeURIComponent(
                'Account Deletion Request - Ukart'
              )}&body=${encodeURIComponent(
                `Hello Ukart Support,\n\nPlease permanently delete my Ukart account and personal data associated with:\nEmail/Phone: ${email}\nReason (optional): ${reason || 'N/A'}\n\nThank you.`
              )}`}
              className="inline-flex items-center gap-2 bg-[#2E7D32] text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:opacity-95"
            >
              <Mail className="w-4 h-4" />
              Send Verification Email Now
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Registered Account Email or Phone Number *
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. you@example.com or 08012345678"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Reason for Leaving (Optional)
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Let us know how we can improve..."
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold text-sm py-2.5 rounded-xl transition"
            >
              Request Account Deletion
            </button>
          </form>
        )}

        <p className="text-xs text-muted-foreground pt-2 border-t border-border">
          Prefer email? Send a request directly from your registered email address to{' '}
          <a href="mailto:support@ukart.ng" className="text-[#2E7D32] font-medium hover:underline">
            support@ukartapp.com
          </a>{' '}
          with the subject <strong>"Delete My Account"</strong>.
        </p>
      </div>

      <p className="text-center text-xs text-gray-400">
        © 2026 UKART Fresh Ventures. All rights reserved.
      </p>
    </div>
  );
}
