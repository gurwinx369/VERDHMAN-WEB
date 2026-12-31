# Launch Checklist — Vardhman School Uniforms

> Replace every **DUMMY** item below with verified real data before launching the site to customers.

## Confirmed Final Value (not dummy)
- **Business Name:** `Vardhman School Uniforms` (replaces `Vardhman Dresses` across all pages, footer, and page titles).

## Dummy Values to Replace Before Launch

| Item | Current Dummy Value | File | Used On |
|---|---|---|---|
| Phone number | `+91 00000 00000` (`tel:+910000000000`) | `lib/shopConfig.js` (`phone`, `phoneHref`) | Footer, Contact, Privacy, Schools, Notifications |
| WhatsApp number | `+91 00000 00000` (`https://wa.me/910000000000`) | `lib/shopConfig.js` (`whatsappDisplay`, `whatsappNumber`) | Contact |
| Support email | `support@example.com` | `lib/shopConfig.js` (`email`) | Contact, Privacy |
| GSTIN | `00AAAAA0000A0Z0` | `lib/shopConfig.js` (`gstin`) | Contact, Privacy |
| Opening hours & weekly off | `10:00 AM to 9:00 PM, weekly off Sunday` (`9:00 PM` from PDF; `10:00 AM` & `Sunday off` are DUMMY) | `lib/shopConfig.js` (`hours`, `hoursLabel`) | Contact, Footer, Order Details |
| Delivery charge & free limit | `₹50, free above ₹999` (`50`, `999`) | `lib/shopConfig.js` (`deliveryCharge`, `freeDeliveryThreshold`, `deliveryChargeText`) | FAQ, Checkout Address |
| Payment modes | `Cash on delivery, UPI, card, net banking` | `lib/shopConfig.js` (`paymentModes`, `paymentModesText`) | FAQ, Contact |
| Cancellation refund time | `5-7 working days` | `lib/shopConfig.js` (`refundTime`) | FAQ |
| Exchange window | `7 days` | `lib/shopConfig.js` (`exchangeWindow`) | FAQ |
| Privacy data retention period | `3 years` | `lib/shopConfig.js` (`privacyRetentionPeriod`) | Privacy |
| Grievance / contact person | `Support Team`, `grievance@example.com` | `lib/shopConfig.js` (`privacyGrievanceName`, `privacyGrievanceEmail`) | Privacy |
| Shop photos (3 images) | Local SVG placeholders labelled `"Sample photo"` | `public/images/shop/storefront.svg`, `uniform-display.svg`, `fitting-area.svg` (referenced in `lib/shopConfig.js`) | About |
| Approved Bathinda pincode list | `["151001", "151002", "151003", "151004", "151005"]` (confirm with shop before launch) | `data/addresses.js` (`APPROVED_BATHINDA_PINCODES`) | Checkout Address |

## Sample Data & Backend Integrations Pending
- `context/AuthContext.js` + `components/auth/MockSignInCard.js` — replace mock Google / email-password auth with real backend auth.
- `data/notifications.js` + `services/notificationService.js` + `context/NotificationContext.js` — replace `localStorage` notifications with real backend API + FCM push notifications.
- `data/addresses.js` + `services/addressService.js` — connect to `/user/addresses` and server-side Bathinda pincode validation.
- `data/faqs.js` + `services/faqService.js` — optionally load FAQs from backend/CMS.
- `app/checkout/page.js` — integrate real payment gateway & order confirmation backend (do not expose cheque or demand draft as online options).
- `data/reviews.js` — placeholder reviews are currently rendered on the home page; replace with real verified reviews before launch.

## Legal Review Pending
- **Privacy Policy (`/privacy`):** Currently a **draft plain-language outline** and is **NOT legally reviewed or DPDP compliant**. Have a qualified lawyer review it against **India's Digital Personal Data Protection (DPDP) Act and Rules** (main duties apply from **13 May 2027**) before launch, especially:
  - Retention period (`3 years` dummy)
  - Grievance contact person name & email
  - Consent, withdrawal, and deletion workflows
  - Third-party processor disclosures (payment, auth, SMS, email, FCM, hosting, error tracking)
