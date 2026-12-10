import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';

const TERMS = `1. Introduction
These Terms & Conditions govern your access to and use of the Ukart website and services. Ukart is a grocery and food-commerce platform operated by UKART Fresh Ventures in Lagos, Nigeria. By accessing the platform or placing an order, you agree to these terms.
2. Our Services
Ukart provides access to fresh groceries, food essentials, meal kits and curated grocery packages. Orders may involve sourcing products from independent market vendors and suppliers. All products are subject to availability.
3. Delivery Locations and Times
Ukart currently serves selected locations in Lagos, Nigeria.
Lagos Island: Express delivery with a target delivery time of approximately 30 minutes for eligible locations and orders.
These are estimated delivery times, not guaranteed deadlines. Traffic, weather, order volume, sourcing requirements and rider availability may affect delivery.
Customers must provide accurate contact information, delivery addresses and landmarks and remain available to receive their orders.
4. Orders and Confirmation
Submitting an order constitutes a request to purchase. An order is considered confirmed when Ukart has accepted it and the customer receives an order confirmation through the platform or another official communication channel.
Ukart may contact customers to clarify order details or resolve availability issues before fulfilment begins. Customers should not assume an order is confirmed solely because a payment attempt has started.
5. Product Availability and Substitutions
Products are subject to market availability. If an item becomes unavailable, Ukart will contact the customer and explain the available alternatives.
No substitute product should be supplied without the customer's approval. Where a replacement has a different price, the order total must be adjusted and communicated before fulfilment.
If the customer declines a proposed replacement, the unavailable item will be removed from the order and any applicable refund will be handled under the refund policy below.
6. Pricing, Delivery Fees and Market Run Fees
All prices are displayed in Nigerian Naira (₦). Product prices and applicable charges will be shown during checkout.
Delivery fees and any applicable Market Run Fees are separate charges and will be displayed before the customer completes payment. Customers are responsible for reviewing the order summary before confirming payment.
7. Payments
Online payments are processed through Paystack. Ukart does not require customers to disclose their card PIN, password or banking credentials to Ukart.
An order is not considered paid merely because a payment page has opened. Payment confirmation is subject to successful verification through the payment provider.
If a payment fails, remains pending or is debited without the order being confirmed, customers should contact Ukart support with their payment reference. Customers should not make another payment until the original transaction has been checked.
Duplicate successful payments for the same order will be reviewed and any confirmed duplicate payment will be refunded.
8. Cancellations
Customers may request cancellation before an order has been dispatched by contacting Ukart support and providing their order number.
Once an order has been dispatched, cancellation may no longer be possible. Any cancellation request will be assessed based on the order's fulfilment stage and the circumstances involved.
Where Ukart cancels an order or cannot fulfil a paid order, the customer will be informed and an applicable refund will be processed.
9. Refunds and Returns
Customers may request a refund review in situations including:
An order or item was paid for but could not be supplied.
The wrong product was delivered.
An item arrived damaged or was materially different from what was ordered.
An order was cancelled by Ukart after payment.
A duplicate payment was successfully collected.
A payment was debited but the order was not successfully confirmed or fulfilled.
Customers should contact Ukart support with their order number, payment reference where applicable, a description of the issue and supporting photographs where relevant.
Product quality or freshness concerns should be reported within 24 hours of delivery to allow Ukart to investigate.
Every request will be reviewed before a refund is approved. Where a refund is approved, Ukart will initiate processing within 1–3 working days after approval. Refunds will be returned through the original payment method where possible.
The time taken for funds to reflect in the customer's account may depend on Paystack, the payment provider or the customer's bank and may be outside Ukart's control.
10. Customer Responsibilities
Customers must provide accurate order and delivery information, use the platform lawfully and ensure someone is available to receive the order. Customers should report order issues promptly and must not misuse the platform or attempt fraudulent transactions.
11. Service Availability
Ukart may temporarily suspend or limit services due to maintenance, technical problems, market conditions, operational limitations or circumstances beyond its reasonable control. Where possible, affected customers will be notified.
12. Limitation of Responsibility
Ukart will take reasonable care to source, prepare and deliver orders as described. However, delivery estimates may be affected by circumstances outside its control. Nothing in these terms excludes rights or protections that cannot legally be excluded under applicable law.
13. Changes to These Terms
Ukart may update these Terms & Conditions when its services, operations or legal obligations change. Significant changes will be communicated through the website, app or another appropriate customer communication channel. The updated effective date will be displayed on this page.
14. Contact and Support
For questions, cancellations, payment issues or refund requests, customers should contact Ukart through the official support contact details displayed on the platform.
15. Governing Law
These Terms & Conditions are governed by the applicable laws of the Federal Republic of Nigeria.`;

export default function Terms() {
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

      <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <FileText className="w-5 h-5 text-[#2E7D32]" />
          </div>
          <div>
            <h1 className="uk-title text-lg">Terms & Conditions</h1>
            <p className="text-xs text-muted-foreground">UKART Fresh Ventures</p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line pt-2 border-t border-border">
          {TERMS}
        </div>
      </div>

      <p className="text-center text-xs text-gray-400">
        © 2026 UKART Fresh Ventures. All rights reserved.
      </p>
    </div>
  );
}
