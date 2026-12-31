import Link from "next/link";
import Image from "next/image";
import {
  Award,
  MapPin,
  Users,
  ShoppingBag,
  Footprints,
  Backpack,
  CupSoda,
  UtensilsCrossed,
} from "lucide-react";
import { shopConfig } from "@/lib/shopConfig";

export const metadata = {
  title: `About Us | ${shopConfig.legalName}`,
  description: shopConfig.aboutDraft,
};

const PRODUCT_ICONS = {
  "School Uniforms": ShoppingBag,
  "School Bags": Backpack,
  "School Shoes": Footprints,
  "Water Bottles": CupSoda,
  "Lunch Boxes": UtensilsCrossed,
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 md:px-6 py-6 md:py-10 space-y-8 bg-paper text-ink">
      {/* Hero / Story */}
      <section className="bg-surface border border-line rounded-card p-6 sm:p-8 md:p-10 shadow-soft space-y-4">
        <span className="type-eyebrow text-brand">
          About Us · Since {shopConfig.established}
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink tracking-tight">
          {shopConfig.legalName}
        </h1>
        <p className="text-sm sm:text-base text-body leading-relaxed max-w-3xl">
          {shopConfig.aboutDraft}
        </p>

        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-line">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-tint text-brand border border-brand-line flex items-center justify-center shrink-0">
              <Award size={18} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink font-tabular">
                Since {shopConfig.established}
              </p>
              <p className="text-xs text-muted">{shopConfig.businessType}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-tint text-brand border border-brand-line flex items-center justify-center shrink-0">
              <Users size={18} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">{shopConfig.teamSize}</p>
              <p className="text-xs text-muted">Experienced staff</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-tint text-brand border border-brand-line flex items-center justify-center shrink-0">
              <MapPin size={18} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">
                {shopConfig.address.city}, {shopConfig.address.state}
              </p>
              <p className="text-xs text-muted">{shopConfig.address.street}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Range */}
      <section className="space-y-4">
        <h2 className="text-xl md:text-2xl font-bold text-ink tracking-tight">
          Product range
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {shopConfig.productRange.map((productName) => {
            const Icon = PRODUCT_ICONS[productName] || ShoppingBag;
            return (
              <div
                key={productName}
                className="bg-surface border border-line rounded-card p-4 flex flex-col items-center text-center gap-2.5 shadow-soft"
              >
                <div className="w-11 h-11 rounded-full bg-brand-tint text-brand border border-brand-line flex items-center justify-center">
                  <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-ink">{productName}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Local Sample Shop Photos */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-ink tracking-tight">
            Our shop
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            {shopConfig.address.full}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {shopConfig.shopPhotos.map((photo) => (
            <figure
              key={photo.id}
              className="bg-surface border border-line rounded-card overflow-hidden shadow-soft"
            >
              <div className="relative aspect-[4/3] w-full bg-tile">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 33vw"
                />
              </div>
              <figcaption className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="font-bold text-ink">{photo.label}</span>
                <span className="text-muted">{photo.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Helpful Links */}
      <section className="bg-surface border border-line rounded-card p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-soft">
        <div>
          <h2 className="text-base font-bold text-ink">Visit or reach our store</h2>
          <p className="text-xs text-muted mt-0.5">
            Find directions, timings, and phone details on our Contact page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
          <Link
            href="/contact"
            className="motion-btn flex-1 sm:flex-initial text-center px-5 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
          >
            Contact us
          </Link>
          <Link
            href="/faq"
            className="motion-btn flex-1 sm:flex-initial text-center px-5 py-2.5 rounded-btn border border-ink bg-surface text-ink text-xs font-bold uppercase tracking-wider hover:bg-tile"
          >
            View FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
