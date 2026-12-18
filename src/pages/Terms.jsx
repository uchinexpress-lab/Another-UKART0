import React from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';

const TERMS = `1. Introduction
These Terms & Conditions govern your access to and use of the Ukart website, mobile app and services. Ukart is a grocery and food-commerce platform operated by UKART Fresh Ventures in Lagos, Nigeria. By accessing the platform, funding a Grocery Wallet, starting a Pay Small-Small plan or placing an order, you agree to these terms.

2. Our Services
Ukart provides access to fresh groceries, food essentials, meal kits, live animals and curated foodstuff packages, as well as installment prepayment plans ("Pay Small-Small Stock-Up Plans") and a closed-loop Ukart Grocery Wallet. Orders may involve sourcing products from independent market vendors and suppliers. All products are subject to availability.

3. Delivery Locations and Times
Ukart currently serves Lagos State, Nigeria, with two delivery zones:
Lagos Island: Express same-day delivery with a target delivery time of approximately 30-90 minutes for eligible locations and orders placed before 5:00 PM.
Lagos Mainland: Scheduled Next-Day Delivery for eligible single groceries, meal kits and packages (orders placed today are batched and delivered the following day between 10:00 AM and 4:00 PM).
Pay Small-Small Stock-Up Plans: Fulfilled and delivered on your scheduled plan completion date (1 month / 30 days or 2 months / 60 days, or your adjusted plan end date), even if you complete payment earlier.
These are estimated delivery windows, not guaranteed deadlines. Traffic, weather, order volume, sourcing requirements and rider availability may affect delivery. Customers must provide accurate contact information, delivery addresses and landmarks and remain available to receive their orders.

4. Orders and Confirmation
Submitting an order constitutes a request to purchase. An order is considered confirmed when Ukart has accepted it and the customer receives an order confirmation through the platform or another official communication channel.
Ukart may contact customers to clarify order details or resolve availability issues before fulfilment begins. Customers should not assume an order is confirmed solely because a payment attempt has started.

5. Pay Small-Small (Stock-Up Plans)
Customers may lock in the price of an eligible grocery package and pay in installments over a maximum period of 1 month (30 days) or 2 months (60 days):
Minimum Installment & Duration Adjustment: The minimum deposit and daily installment is ₦500. Where a selected 30-day or 60-day duration would result in a daily split below ₦500/day, Ukart automatically shortens the plan duration to the exact number of days that keeps the daily split at or above ₦500/day with no extra days.
Price Lock & Grace Period: Your package price (plus applicable delivery fee) is locked upon your first confirmed deposit of at least ₦500 for the duration of your plan, plus a 15-day grace period. If a plan is not 100% funded by the end of the 15-day grace period, Ukart may close the uncompleted plan and credit the paid balance to your Ukart Grocery Wallet (or adjust the bundle to current market prices upon request).
Daily Auto-Debit Authorization: When you enable auto-debit on a Stock-Up Plan, you authorize Ukart to automatically deduct up to your scheduled daily installment from your Ukart Grocery Wallet each morning at 7:00 AM until the plan reaches 100%. You may pause or resume auto-debit at any time from your Stock-Up dashboard.
Fulfilment on Scheduled Date: Even if you complete 100% payment ahead of schedule, your package price and items remain reserved and your order is dispatched and delivered on your scheduled plan end date (30 days, 60 days, or your adjusted plan completion date).

6. Ukart Grocery Wallet & Dedicated Virtual Accounts
The Ukart Grocery Wallet is a closed-loop prepayment balance maintained strictly for purchasing groceries, meal kits, packages and Stock-Up Plans on Ukart. It is not a bank deposit, savings account or investment product and does not earn interest.
When you request a personal virtual bank account number, Ukart works with Paystack and licensed Nigerian settlement banks (such as Wema Bank) to assign a dedicated account number linked to your Ukart profile. Bank transfers sent to your assigned virtual account are automatically credited to your Ukart Grocery Wallet upon confirmation from Paystack.
Wallet balances may be applied toward full or partial payment at checkout and are generally non-withdrawable as cash except where required under our refund policy.

7. Product Availability and Substitutions
Products are subject to market availability. If an item in a regular order or completed Stock-Up package becomes unavailable, Ukart will contact the customer and explain the available equal-value alternatives.
No substitute product will be supplied without the customer's approval. Where a replacement has a different price, the order total or wallet balance will be adjusted and communicated before fulfilment. If the customer declines a proposed replacement, the unavailable item will be removed and any applicable refund or wallet credit will be handled under the refund policy below.

8. Pricing, Delivery Fees and Service Fees
All prices are displayed in Nigerian Naira (₦). Product prices, delivery fees and applicable service fees are shown during checkout or before starting a Stock-Up Plan. Customers are responsible for reviewing the summary before confirming payment.

9. Payments
Online payments and virtual account transfers are processed through Paystack. Ukart never asks customers for their card PIN, bank password or OTP credentials.
A payment or wallet top-up is confirmed only after successful verification from Paystack. If a payment or bank transfer is debited without reflecting in your order or Grocery Wallet, please contact Ukart support with your payment reference or bank session ID before attempting another payment.
Duplicate successful payments for the same order or installment will be reviewed and any confirmed duplicate payment will be refunded or credited to your Grocery Wallet.
10. Cancellations
For standard orders, customers may request cancellation before dispatch by contacting Ukart support with their order number. Once an order has been dispatched, cancellation may no longer be possible.
For active Pay Small-Small Stock-Up Plans, customers may cancel before the plan is fulfilled. Paid installment balances on cancelled plans are credited to the customer's Ukart Grocery Wallet for future grocery purchases, or where a cash refund to the original bank account is approved, processed minus third-party payment gateway charges.

11. Refunds and Returns
Customers may request a refund review in situations including:
An order or item was paid for but could not be supplied.
The wrong product was delivered.
An item arrived damaged or was materially different from what was ordered.
An order was cancelled by Ukart after payment.
A duplicate payment was successfully collected.
A payment was debited but the order or wallet credit was not confirmed.
Customers should contact Ukart support with their order number or Stock-Up Plan details, payment reference, a description of the issue and supporting photographs where relevant. Product quality or freshness concerns should be reported within 24 hours of delivery.
Where a refund is approved, Ukart initiates processing within 1–3 working days via the original payment method or Ukart Grocery Wallet as applicable. Bank settlement times depend on Paystack and the customer's bank.

12. Customer Responsibilities
Customers must provide accurate profile, contact, delivery address and landmark details, use the platform lawfully and ensure someone is available to receive deliveries. Customers must not misuse virtual accounts, vouchers or referral rewards or attempt fraudulent transactions.

13. Service Availability
Ukart may temporarily suspend or limit services due to maintenance, technical problems, payment provider downtime, market conditions or circumstances beyond its reasonable control. Where possible, affected customers will be notified.

14. Limitation of Responsibility
Ukart takes reasonable care to source, prepare and deliver orders as described. However, delivery estimates and third-party banking transfers may be affected by circumstances outside its control. Nothing in these terms excludes consumer rights that cannot legally be excluded under Nigerian law.

15. Changes to These Terms
Ukart may update these Terms & Conditions when its services, operations or legal obligations change. Significant changes will be communicated through the website, app or another official channel.

16. Contact and Support
For questions, cancellations, wallet inquiries, payment issues or refund requests, customers should contact Ukart through the official support channels displayed on the platform.

17. Governing Law
These Terms & Conditions are governed by the applicable laws of the Federal Republic of Nigeria.`;

export default function Terms() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-24 space-y-3.5 max-w-md mx-auto">
      <div className="flex items-center justify-end">
        <Link
          to="/privacy"
          className="inline-flex items-center gap-1 bg-[#EBF6EF] hover:bg-[#dceee2] text-[#1E7E34] text-[11px] font-bold px-3 py-1.5 rounded-full transition-colors"
        >
          Privacy Policy →
        </Link>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-[0_3px_14px_rgba(15,61,36,0.03)] space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-[#1E7E34]" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 tracking-tight leading-tight">
              Terms &amp; Conditions
            </h1>
            <p className="text-[11px] text-gray-400">
              UKART Fresh Ventures • Updated Dec 2026
            </p>
          </div>
        </div>

        <div className="text-xs text-gray-600 leading-relaxed whitespace-pre-line pt-3 border-t border-gray-100">
          {TERMS}
        </div>
      </div>

      <p className="text-center text-[11px] text-gray-400 pt-1">
        © 2026 UKART Fresh Ventures. All rights reserved.
      </p>
    </div>
  );
}