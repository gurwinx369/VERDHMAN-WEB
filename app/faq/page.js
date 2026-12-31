"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  ChevronDown,
  HelpCircle,
  AlertCircle,
  RefreshCw,
  MessageSquare,
} from "lucide-react";
import SearchBar from "@/components/ui/SearchBar";
import { faqService } from "@/services/faqService";
import { cn } from "@/lib/cn";

export default function FaqPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState(() => new Set(["faq-delivery-area"]));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFaqs = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await faqService.getFaqs();
    if (res.success && res.data) {
      setCategories(res.data.categories || []);
      setItems(res.data.items || []);
    } else {
      setError(res.error?.message || "Could not load FAQs.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    faqService.getFaqs().then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setCategories(res.data.categories || []);
        setItems(res.data.items || []);
      } else {
        setError(res.error?.message || "Could not load FAQs.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const groupedFaqs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = items.filter((item) => {
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    return categories
      .map((cat) => ({
        category: cat,
        items: filtered.filter((item) => item.category === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, items, searchQuery]);

  return (
    <div className="mx-auto w-full max-w-[820px] px-4 md:px-6 py-6 md:py-10 space-y-6 bg-paper text-ink">
      <div className="space-y-1.5 text-center sm:text-left">
        <span className="type-eyebrow text-brand">Help Centre</span>
        <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          Quick answers about orders, delivery in Bathinda, exchanges, and accounts.
        </p>
      </div>

      {/* Search Box */}
      <SearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        onClear={() => setSearchQuery("")}
        placeholder="Search questions (e.g. Bathinda, exchange, cancel)..."
        showFilter={false}
      />

      {/* Loading */}
      {loading && (
        <div
          className="space-y-3"
          role="status"
          aria-live="polite"
          aria-label="Loading FAQs"
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-surface border border-line rounded-card p-5 animate-pulse space-y-2"
            >
              <div className="h-4 w-2/3 bg-tile rounded" />
              <div className="h-3 w-1/3 bg-tile rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          className="bg-surface border border-brand-line rounded-card p-8 text-center space-y-3 shadow-soft"
          role="alert"
        >
          <AlertCircle size={32} className="mx-auto text-brand" aria-hidden="true" />
          <p className="text-sm font-bold text-ink">Could not load FAQs</p>
          <p className="text-xs text-muted">{error}</p>
          <button
            type="button"
            onClick={loadFaqs}
            className="motion-btn inline-flex items-center gap-2 px-5 py-2 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Empty Search */}
      {!loading && !error && groupedFaqs.length === 0 && (
        <div className="bg-surface border border-line rounded-card p-10 text-center space-y-3 shadow-soft">
          <HelpCircle size={36} className="mx-auto text-muted" aria-hidden="true" />
          <h2 className="text-base font-bold text-ink">No matching questions</h2>
          <p className="text-xs text-muted">
            Nothing matched &ldquo;{searchQuery}&rdquo;. Try a different word or contact our shop.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="motion-btn px-4 py-2 rounded-btn bg-ink text-white text-xs font-bold uppercase tracking-wider hover:bg-brand"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Grouped Accordions */}
      {!loading && !error && groupedFaqs.length > 0 && (
        <div className="space-y-6">
          {groupedFaqs.map((group) => (
            <section
              key={group.category}
              aria-labelledby={`faq-cat-${group.category}`}
              className="space-y-2.5"
            >
              <h2
                id={`faq-cat-${group.category}`}
                className="text-xs font-bold uppercase tracking-wider text-muted px-1"
              >
                {group.category}
              </h2>

              <div className="bg-surface border border-line rounded-card divide-y divide-line overflow-hidden shadow-soft">
                {group.items.map((item) => {
                  const isOpen = openIds.has(item.id) || Boolean(searchQuery.trim());
                  const panelId = `faq-panel-${item.id}`;
                  const buttonId = `faq-btn-${item.id}`;

                  return (
                    <div key={item.id}>
                      <h3>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleItem(item.id)}
                          className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-tile/60 transition-colors"
                        >
                          <span className="text-sm font-bold text-ink leading-snug">
                            {item.question}
                          </span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={cn(
                              "text-muted shrink-0 transition-transform duration-200",
                              isOpen && "rotate-180 text-brand"
                            )}
                          />
                        </button>
                      </h3>

                      {isOpen && (
                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={buttonId}
                          className="px-4 sm:px-5 pb-4 text-xs sm:text-sm text-body leading-relaxed"
                        >
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Still need help? */}
      <div className="bg-surface border border-line rounded-card p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-tint text-brand border border-brand-line flex items-center justify-center shrink-0">
            <MessageSquare size={18} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-ink">Still need help?</h2>
            <p className="text-xs text-muted mt-0.5">
              Reach our shop directly for uniform sizing, orders, or school queries.
            </p>
          </div>
        </div>

        <Link
          href="/contact"
          className="motion-btn w-full sm:w-auto text-center px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark shadow-soft shrink-0"
        >
          Contact us
        </Link>
      </div>
    </div>
  );
}
