/**
 * Single Source of Truth for Shop Details & Store Policies
 * Used by /about, /contact, /privacy, /faq, /notifications, /schools, /checkout/address, and Footer.
 *
 * Replace every value marked "DUMMY - replace before launch" with real verified
 * client data before going live.
 */

export const shopConfig = {
  // FINAL business name (confirmed — not dummy)
  brandTitle: "Vardhman",
  brandSubtitle: "School Uniforms",
  legalName: "Vardhman School Uniforms",
  established: 1979,
  tagline: "Since 1979 · Official supplier for 80+ institutions across North India.",
  footnote: "Official supplier for 80+ institutions across North India",

  // About page content
  aboutDraft:
    "Vardhman School Uniforms has been making school uniforms in Bathinda since 1979. From our shop on Main Road, Nai Basti, we offer a wide range of stylish and durable uniforms for students, along with corporate uniforms.",
  businessType: "School and corporate uniform manufacturer",
  teamSize: "10 to 100 employees",
  productRange: [
    "School Uniforms",
    "School Bags",
    "School Shoes",
    "Water Bottles",
    "Lunch Boxes",
  ],

  // DUMMY - replace before launch (local placeholder SVG images only, never Justdial/internet photos)
  shopPhotos: [
    {
      id: "shop-photo-1",
      src: "/images/shop/storefront.svg",
      alt: "Sample photo placeholder for Vardhman School Uniforms storefront",
      label: "Storefront",
      caption: "Sample photo",
    },
    {
      id: "shop-photo-2",
      src: "/images/shop/uniform-display.svg",
      alt: "Sample photo placeholder for uniform display area",
      label: "Uniform Display",
      caption: "Sample photo",
    },
    {
      id: "shop-photo-3",
      src: "/images/shop/fitting-area.svg",
      alt: "Sample photo placeholder for fitting area",
      label: "Fitting Area",
      caption: "Sample photo",
    },
  ],

  // Address from shop listing
  address: {
    street: "Main Road, Nai Basti",
    city: "Bathinda",
    state: "Punjab",
    pincode: "151001", // DUMMY - replace before launch (sample Bathinda pincode)
    full: "Main Road, Nai Basti, Bathinda 151001, Punjab",
  },
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Main+Road,+Nai+Basti,+Bathinda+151001,+Punjab",
  googleMapsEmbedUrl:
    "https://maps.google.com/maps?q=Main+Road,+Nai+Basti,+Bathinda+151001,+Punjab&t=&z=15&ie=UTF8&iwloc=&output=embed",

  // DUMMY - replace before launch
  phone: "+91 00000 00000",
  // DUMMY - replace before launch
  phoneHref: "tel:+910000000000",
  // DUMMY - replace before launch
  whatsappDisplay: "+91 00000 00000",
  // DUMMY - replace before launch
  whatsappNumber: "910000000000",
  // DUMMY - replace before launch
  email: "support@example.com",
  // DUMMY - replace before launch
  gstin: "00AAAAA0000A0Z0",

  // Opening time & weekly off are DUMMY - confirm with client; closing time 9:00 PM is from spec PDF
  hours: "10:00 AM to 9:00 PM, weekly off Sunday", // DUMMY - opening time (10:00 AM) and weekly off (Sunday)
  hoursLabel: "10:00 AM to 9:00 PM, weekly off Sunday", // DUMMY - opening time (10:00 AM) and weekly off (Sunday)

  // DUMMY - replace before launch (policy values used by FAQ, Checkout Address & Privacy)
  deliveryCharge: 50,
  // DUMMY - replace before launch
  freeDeliveryThreshold: 999,
  // DUMMY - replace before launch
  deliveryChargeText: "₹50, free above ₹999",
  // DUMMY - replace before launch
  paymentModes: ["Cash on delivery", "UPI", "card", "net banking"],
  // DUMMY - replace before launch
  paymentModesText: "Cash on delivery, UPI, card, net banking",
  // DUMMY - replace before launch
  refundTime: "5-7 working days",
  // DUMMY - replace before launch
  exchangeWindow: "7 days",

  // Privacy policy values
  privacyLastUpdated: "29 December 2026",
  // DUMMY - replace before launch
  privacyRetentionPeriod: "3 years",
  // DUMMY - replace before launch
  privacyGrievanceName: "Support Team",
  // DUMMY - replace before launch
  privacyGrievanceEmail: "grievance@example.com",
};
