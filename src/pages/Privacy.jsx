import React from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

const PRIVACY_POLICY = `Effective Date: 16 December 2026

1. Introduction
UKART Fresh Ventures ("Ukart", "we", "our" or "us") operates Ukart, an online shopping platform for fresh groceries, food essentials, meal kits, live animals, curated foodstuff packages, Pay Small-Small Stock-Up Plans and the Ukart Grocery Wallet across Lagos State, Nigeria.
We respect your privacy and are committed to handling your personal information responsibly under the Nigeria Data Protection Act 2023 (NDPA). This Privacy Policy explains what information we collect, how we use it, when we share it and the rights available to you when you use our website, application and services.
By using Ukart, you acknowledge this Privacy Policy.

2. Information We Collect
Depending on how you use our platform, we may collect the following information:
Personal details: Your full name and other account or profile information you provide.
Contact information: Your email address and phone number.
Delivery information: Your delivery address, GPS/location zone (Lagos Island or Lagos Mainland) and landmarks.
Order and Stock-Up Plan information: Products purchased, grocery packages, meal kit selections, Pay Small-Small installment schedules, target delivery dates, auto-debit preferences and order history.
Payment, Wallet and Virtual Account information: Transaction references, payment status, Grocery Wallet balances, deposit and auto-debit ledger entries, and your assigned Dedicated Virtual Account details (bank name, account number and account name) required to verify and reconcile transactions.
Customer support information: Messages, complaints, enquiries, feedback and other information you provide when contacting our support team.
Technical information: Device, browser or push-notification token information necessary for security, service alerts and platform operation.
We collect information that is necessary for providing and improving our services.

3. How We Use Your Information
We use your information for legitimate business and service purposes, including to:
Create and manage your customer account and Ukart Grocery Wallet.
Provision a personal Dedicated Virtual Account number when requested and credit incoming bank transfers to your Grocery Wallet.
Administer Pay Small-Small Stock-Up Plans, including price locks, daily 7:00 AM wallet auto-debits (where enabled) and order fulfilment upon completion.
Process and fulfil standard grocery orders, meal kits and packages across Lagos Island and Lagos Mainland.
Verify payments, reconcile wallet ledgers and manage refunds.
Send order confirmations, Stock-Up Plan progress updates, delivery alerts and service notifications via email or push notification.
Respond to customer enquiries, complaints and support requests.
Maintain platform security, prevent fraudulent transactions and resolve disputes.

4. Payment, Wallet and Dedicated Virtual Account Information
Online payments and Dedicated Virtual Account transfers on Ukart are processed through Paystack and licensed Nigerian partner settlement banks (such as Wema Bank).
Ukart does not directly collect, process or store your full debit/credit card number, card PIN, bank password or OTP credentials.
When you request a personal virtual bank account number to fund your Ukart Grocery Wallet, Ukart transmits your full name, email address and phone number to Paystack solely to generate and link that virtual account to your Ukart profile.
We retain transaction references, bank transfer notifications, wallet ledger entries, payment status and relevant order records to confirm deposits, execute authorized auto-debits, reconcile balances and manage refunds.
Your use of Paystack's payment infrastructure is also governed by Paystack's own privacy policy and terms.

5. How We Share Your Information
We do not sell or rent your personal information to third parties.
However, certain information may be shared with trusted service providers and partners where necessary to operate Ukart and fulfil your orders:
Paystack and Partner Settlement Banks: Customer name, email, phone number and transaction details are shared to process checkouts, verify transfers and provision Dedicated Virtual Accounts.
Supabase: Account, order, Stock-Up Plan and wallet ledger records are securely stored and processed through Supabase backend infrastructure.
Delivery partners and assigned riders: Customer names, phone numbers, delivery addresses, landmarks and order details are shared to coordinate and complete deliveries.
Vendors and market-sourcing partners: Order and product details are shared where necessary to source and prepare items requested by customers.
Notification providers (such as Resend and OneSignal): Email addresses and device tokens are used strictly to deliver transactional receipts, Stock-Up Plan updates and delivery alerts.
Legal and regulatory authorities: Information may be disclosed where required by applicable law, regulation or a lawful request.
We limit information shared with each party to what is reasonably necessary for the relevant purpose.
6. Data Protection and Security
We take reasonable technical and organisational measures to protect personal information, wallet balances and transaction records against unauthorised access, loss, misuse, alteration or disclosure.
These measures include role-based access controls, encrypted connections, row-level database security and the use of PCI-DSS compliant payment partners.
Although we take reasonable steps to protect your information, no online platform or method of electronic storage can be guaranteed to be completely secure.

7. Data Retention
We retain personal information only for as long as reasonably necessary to provide our services and fulfil the purposes described in this policy, including:
Customer account and Ukart Grocery Wallet management.
Order processing, Pay Small-Small Stock-Up Plan records and delivery fulfilment.
Payment verification, virtual account reconciliation and financial record-keeping obligations.
Refunds, complaints, customer support, fraud prevention and dispute resolution.
When information is no longer required, we take reasonable steps to delete, anonymise or securely dispose of it, subject to applicable Nigerian legal and tax record-keeping requirements.

8. Your Privacy Rights
Under the Nigeria Data Protection Act 2023 (NDPA), you have the right to:
Request access to personal information we hold about you.
Request correction of inaccurate or incomplete information.
Request deletion of your personal information where legally permitted.
Ask how your personal information is being used or shared.
Object to or request restrictions on certain forms of processing where applicable.
Withdraw consent where processing is based on your consent (such as disabling daily auto-debit or push notifications).
To exercise these rights, contact Ukart through the official support contact details displayed on our platform. We may verify your identity before responding to certain requests.

9. Cookies and Similar Technologies
Our website and application use essential browser storage and similar technologies required for account sessions, cart persistence, delivery zone preferences and platform security.

10. Children's Privacy
Ukart is a general grocery and food-commerce platform. We do not knowingly seek to collect personal information from children under 18 without appropriate parental or lawful authorisation. Where we become aware that personal information has been collected unlawfully from a child, we will take reasonable steps to address the issue in accordance with applicable law.

11. Changes to This Privacy Policy
We may update this Privacy Policy from time to time to reflect changes in our services, wallet or payment features, or legal obligations.
Where significant changes are made, we will notify customers through the website, application or another appropriate communication channel. The latest effective date will always be displayed at the beginning of this policy.

12. Contact Us
If you have questions about this Privacy Policy, wish to exercise your privacy rights or have concerns about how your information is handled, please contact Ukart through the official customer support channels displayed on our website or application.
UKART FRESH VENTURES
Lagos, Nigeria.

13. Applicable Law
This Privacy Policy is interpreted in accordance with the laws of the Federal Republic of Nigeria, including the Nigeria Data Protection Act 2023 (NDPA).`;

export default function Privacy() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] px-4 pt-3.5 pb-24 space-y-3.5 max-w-md mx-auto">
      <div className="flex items-center justify-end">
        <Link
          to="/terms"
          className="inline-flex items-center gap-1 bg-[#EBF6EF] hover:bg-[#dceee2] text-[#1E7E34] text-[11px] font-bold px-3 py-1.5 rounded-full transition-colors"
        >
          Terms &amp; Conditions →
        </Link>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-[0_3px_14px_rgba(15,61,36,0.03)] space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#EBF6EF] flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4 text-[#1E7E34]" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 tracking-tight leading-tight">
              Privacy Policy
            </h1>
            <p className="text-[11px] text-gray-400">
              UKART Fresh Ventures • Updated Dec 2026
            </p>
          </div>
        </div>

        <div className="text-xs text-gray-600 leading-relaxed whitespace-pre-line pt-3 border-t border-gray-100">
          {PRIVACY_POLICY}
        </div>
      </div>

      <p className="text-center text-[11px] text-gray-400 pt-1">
        © 2026 UKART Fresh Ventures. All rights reserved.
      </p>
    </div>
  );
}
