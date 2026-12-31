"use client";

import { useState, useRef, useEffect } from "react";
import {
  Phone,
  MessageCircle,
  Navigation,
  MapPin,
  Copy,
  Check,
  Clock,
  Mail,
  CreditCard,
  ReceiptText,
} from "lucide-react";
import { shopConfig } from "@/lib/shopConfig";

export default function ContactPage() {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(shopConfig.address.full);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const whatsappHref = `https://wa.me/${shopConfig.whatsappNumber}`;

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 md:px-6 py-6 md:py-10 space-y-6 bg-paper text-ink">
      <div className="space-y-1.5">
        <span className="type-eyebrow text-brand">Contact Us</span>
        <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
          Get in touch with {shopConfig.legalName}
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          Call, message on WhatsApp, or open directions to our {shopConfig.address.city} store.
        </p>
      </div>

      {/* Action Buttons: Call, WhatsApp, Get directions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a
          href={shopConfig.phoneHref}
          className="motion-btn flex items-center justify-center gap-2 py-3 px-4 rounded-btn bg-brand text-white text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-brand-dark shadow-soft"
        >
          <Phone size={16} aria-hidden="true" />
          Call
        </a>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="motion-btn flex items-center justify-center gap-2 py-3 px-4 rounded-btn border border-ink bg-surface text-ink text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-tile shadow-soft"
        >
          <MessageCircle size={16} aria-hidden="true" />
          WhatsApp
        </a>

        <a
          href={shopConfig.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="motion-btn flex items-center justify-center gap-2 py-3 px-4 rounded-btn border border-ink bg-surface text-ink text-xs sm:text-sm font-bold uppercase tracking-wider hover:bg-tile shadow-soft"
        >
          <Navigation size={16} aria-hidden="true" />
          Get directions
        </a>
      </div>

      {/* Details Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Address with Copy Button */}
        <div className="bg-surface border border-line rounded-card p-5 sm:p-6 space-y-3 shadow-soft">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <MapPin size={14} className="text-brand" aria-hidden="true" />
              Shop Address
            </h2>
            <button
              type="button"
              onClick={handleCopyAddress}
              className="motion-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-btn border border-line bg-surface hover:bg-tile text-xs font-semibold text-ink"
              aria-live="polite"
            >
              {copied ? (
                <>
                  <Check size={13} className="text-success" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>

          <p className="text-sm font-semibold text-ink leading-relaxed">
            {shopConfig.legalName}
          </p>
          <p className="text-sm text-body leading-relaxed">
            {shopConfig.address.full}
          </p>
          <p className="text-xs text-muted font-tabular">
            Phone &amp; WhatsApp:{" "}
            <a
              href={shopConfig.phoneHref}
              className="text-ink font-semibold hover:text-brand hover:underline"
            >
              {shopConfig.phone}
            </a>
          </p>
          <p className="text-xs text-muted font-tabular flex items-center gap-1.5">
            <ReceiptText size={13} className="text-brand shrink-0" aria-hidden="true" />
            GSTIN: <span className="text-ink font-semibold">{shopConfig.gstin}</span>
          </p>
        </div>

        {/* Hours, Email & Payment modes */}
        <div className="bg-surface border border-line rounded-card p-5 sm:p-6 space-y-4 shadow-soft">
          <div className="space-y-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Clock size={14} className="text-brand" aria-hidden="true" />
              Opening Hours
            </h2>
            <p className="text-sm font-semibold text-ink">{shopConfig.hours}</p>
          </div>

          <div className="space-y-1 pt-3 border-t border-line">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Mail size={14} className="text-brand" aria-hidden="true" />
              Email
            </h2>
            <a
              href={`mailto:${shopConfig.email}`}
              className="text-sm font-semibold text-ink hover:text-brand hover:underline"
            >
              {shopConfig.email}
            </a>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-line">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <CreditCard size={14} className="text-brand" aria-hidden="true" />
              Payment modes
            </h2>
            <p className="text-xs text-body">{shopConfig.paymentModesText}</p>
          </div>
        </div>
      </div>

      {/* Embedded Map Below Details */}
      <section
        className="bg-surface border border-line rounded-card overflow-hidden shadow-soft"
        aria-label="Shop location map"
      >
        <div className="px-5 py-3 border-b border-line flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
            Store location · {shopConfig.address.city}
          </h2>
          <a
            href={shopConfig.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-brand hover:underline"
          >
            Open in Maps
          </a>
        </div>
        <div className="w-full h-[300px] sm:h-[360px] bg-tile">
          <iframe
            title={`${shopConfig.legalName} map location`}
            src={shopConfig.googleMapsEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
