import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';

const PRIVACY_POLICY = `Effective Date: 1 December 2026
1. Introduction
UKART Fresh Ventures ("Ukart", "we", "our" or "us") operates Ukart, an online shopping platform for fresh groceries, food essentials, meal kits and grocery packages, serving selected locations in Lagos, Nigeria.
We respect your privacy and are committed to handling your personal information responsibly. This Privacy Policy explains what information we collect, how we use it, when we share it and the rights available to you when you use our website, application and services.
By using Ukart, you acknowledge this Privacy Policy.
2. Information We Collect
Depending on how you use our platform, we may collect the following information:
Personal details: Your name and other account or profile information you provide.
Contact information: Your email address and phone number.
Delivery information: Your delivery address, location details and landmarks.
Order information: Products purchased, grocery packages, meal kit selections, order history and order preferences.
Payment information: Transaction references, payment status, amounts and related payment records required to verify and manage transactions.
Customer support information: Messages, complaints, enquiries, feedback and other information you provide when contacting our support team.
Technical information: Information generated through your use of the platform, where collected, such as device or application information necessary for security and operation.
We collect information that is necessary for providing and improving our services.
3. How We Use Your Information
We use your information for legitimate business and service purposes, including to:
Create and manage your customer account.
Process and fulfil grocery orders.
Coordinate product sourcing, packaging and delivery.
Verify payments and manage refunds.
Send order confirmations, delivery updates and service notifications.
Respond to customer enquiries, complaints and support requests.
Maintain platform security and help prevent fraudulent transactions.
Maintain transaction records and resolve disputes.
Improve the performance and reliability of our services where applicable.
4. Payment Information
Online payments on Ukart are processed through Paystack, our payment processing provider.
Ukart does not directly process or store your full payment card number, card PIN or banking password. Payment information is handled through Paystack's payment infrastructure.
We may retain transaction references, payment status, payment amounts and relevant order records to confirm transactions, reconcile payments, investigate payment issues and manage refunds.
Your use of Paystack's payment services may also be subject to Paystack's own privacy policy and terms.
5. How We Share Your Information
We do not sell or rent your personal information to third parties.
However, certain information may be shared with service providers and partners where necessary to operate Ukart and fulfil your orders.
These may include:
Paystack: Relevant payment and transaction information is shared to process payments and verify transactions.
Supabase: Information may be stored and processed through Supabase, which provides backend infrastructure, database and related technical services for the platform.
Delivery partners and assigned riders: Relevant customer names, phone numbers, delivery addresses and order details may be shared to coordinate and complete deliveries.
Vendors and market-sourcing partners: Relevant order and product information may be shared where necessary to source and prepare items requested by customers.
Legal and regulatory authorities: Information may be disclosed where required by applicable law, regulation or a lawful request.
We aim to limit information shared with each party to what is reasonably necessary for the relevant purpose.
6. Data Protection and Security
We take reasonable technical and organisational measures to protect personal information against unauthorised access, loss, misuse, alteration or disclosure.
These measures may include access controls, appropriate security practices and the use of trusted service providers.
Although we take reasonable steps to protect your information, no online platform or method of electronic storage can be guaranteed to be completely secure.
7. Data Retention
We retain personal information only for as long as reasonably necessary to provide our services and fulfil the purposes described in this policy.
This may include retaining information for:
Customer account management.
Order processing and delivery records.
Payment verification and reconciliation.
Refunds, complaints and customer support.
Legal, regulatory and business record-keeping obligations.
Fraud prevention and dispute resolution.
When information is no longer required, we will take reasonable steps to delete, anonymise or securely dispose of it, subject to applicable legal and operational requirements.
8. Your Privacy Rights
Subject to applicable Nigerian data protection laws, you may have the right to:
Request access to personal information we hold about you.
Request correction of inaccurate or incomplete information.
Request deletion of your personal information where legally permitted.
Ask how your personal information is being used.
Object to or request restrictions on certain forms of processing where applicable.
Withdraw consent where processing is based on your consent.
To exercise these rights, contact Ukart through the official support contact details displayed on our platform.
We may need to verify your identity before responding to certain requests.
9. Cookies and Similar Technologies
Our website or application may use essential technical storage or similar technologies required for functions such as account sessions, security and platform operation.
Where cookies, analytics or other tracking technologies are used, their purpose and relevant information will be communicated through appropriate platform notices or settings.
10. Children's Privacy
Ukart is a general grocery and food-commerce platform. We do not knowingly seek to collect personal information from children without an appropriate authorisation or lawful basis.
Where we become aware that personal information has been collected unlawfully from a child, we will take reasonable steps to address the issue in accordance with applicable law.
11. Changes to This Privacy Policy
We may update this Privacy Policy from time to time to reflect changes in our services, information-handling practices or legal obligations.
Where significant changes are made, we will take reasonable steps to notify customers through the website, application or another appropriate communication channel.
The latest effective date will always be displayed at the beginning of this policy. We encourage customers to review it periodically.
12. Contact Us
If you have questions about this Privacy Policy, wish to exercise your privacy rights or have concerns about how your information is handled, please contact Ukart through the official customer support contact details displayed on our website or application.
UKART FRESH VENTURES
Lagos, Nigeria.
13. Applicable Law
This Privacy Policy is interpreted in accordance with applicable laws and regulations of the Federal Republic of Nigeria, including the Nigeria Data Protection Act 2023 and other applicable data protection requirements.`;

export default function Privacy() {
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
          to="/terms"
          className="text-xs font-medium text-[#2E7D32] hover:underline"
        >
          Terms & Conditions
        </Link>
      </div>

      <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#2E7D32]" />
          </div>
          <div>
            <h1 className="uk-title text-lg">Privacy Policy</h1>
            <p className="text-xs text-muted-foreground">UKART Fresh Ventures</p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line pt-2 border-t border-border">
          {PRIVACY_POLICY}
        </div>
      </div>

      <p className="text-center text-xs text-gray-400">
        © 2026 UKART Fresh Ventures. All rights reserved.
      </p>
    </div>
  );
}