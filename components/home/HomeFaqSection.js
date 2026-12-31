"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import Chips from "@/components/ui/Chips";
import Accordion from "@/components/ui/Accordion";
import { FAQ_CATEGORIES, FAQ_ITEMS } from "@/data/faqs";
import { cn } from "@/lib/cn";

const MAX_HOME_FAQS = 6;
const DEFAULT_OPEN_ID = "faq-delivery-area";

const FILTER_CHIPS = [
  { id: "all", label: "All" },
  ...FAQ_CATEGORIES.map((category) => ({ id: category, label: category })),
];

export default function HomeFaqSection() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [openId, setOpenId] = useState(DEFAULT_OPEN_ID);

  const visibleItems = useMemo(() => {
    const matched =
      activeCategory === "all"
        ? FAQ_ITEMS
        : FAQ_ITEMS.filter((item) => item.category === activeCategory);
    const list = matched.length > 0 ? matched : FAQ_ITEMS;
    return list.slice(0, MAX_HOME_FAQS);
  }, [activeCategory]);

  const handleCategoryChange = (nextCategory) => {
    setActiveCategory(nextCategory);
    const nextList =
      nextCategory === "all"
        ? FAQ_ITEMS
        : FAQ_ITEMS.filter((item) => item.category === nextCategory);
    const capped = (nextList.length > 0 ? nextList : FAQ_ITEMS).slice(
      0,
      MAX_HOME_FAQS
    );
    // Keep currently open item if still visible; otherwise open the first visible item
    if (!capped.some((item) => item.id === openId)) {
      setOpenId(capped[0]?.id || null);
    }
  };

  const handleToggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10"
      aria-labelledby="home-faq-heading"
    >
      <div className="lg:grid lg:grid-cols-12 lg:gap-10 space-y-6 lg:space-y-0">
        {/* Sticky left intro column (lg:self-start, no overflow-hidden ancestor) */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start space-y-3 vsu-rv">
          <span className="type-eyebrow text-brand block">
            Help &amp; Policies
          </span>
          <h2
            id="home-faq-heading"
            className="text-xl md:text-2xl font-bold text-ink tracking-tight"
          >
            Frequently asked questions
          </h2>
          <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-sm">
            Quick answers about Bathinda delivery, sizing, payments, and easy doorstep exchange.
          </p>

          <div className="hidden lg:flex flex-col items-start gap-2.5 pt-2">
            <Link
              href="/faq"
              className="motion-btn motion-arrow-r inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand hover:text-brand-dark rounded-[4px]"
            >
              <span>View all FAQs</span>
              <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="text-xs font-medium text-muted hover:text-ink transition-colors rounded-[4px]"
            >
              Still need help? Contact us
            </Link>
          </div>
        </div>

        {/* Right column: category chips + single-open accordion card */}
        <div className="lg:col-span-8 space-y-3 vsu-rv">
          <div data-lenis-prevent>
            <Chips
              chips={FILTER_CHIPS}
              activeChip={activeCategory}
              onChange={handleCategoryChange}
              layoutId="home-faq-chips"
            />
          </div>

          <div className="bg-surface border border-line rounded-card divide-y divide-line overflow-hidden shadow-soft">
            {visibleItems.map((item) => {
              const isOpen = openId === item.id;
              const buttonId = `home-faq-btn-${item.id}`;
              const panelId = `home-faq-panel-${item.id}`;

              return (
                <div key={item.id}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => handleToggle(item.id)}
                      className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-tile/60 transition-colors cursor-pointer"
                    >
                      <span className="text-sm md:text-[15px] font-bold text-ink leading-snug">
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

                  <Accordion
                    id={panelId}
                    labelledBy={buttonId}
                    isOpen={isOpen}
                  >
                    <div className="px-4 sm:px-5 pb-4 text-xs sm:text-sm text-body leading-relaxed">
                      {item.answer}
                    </div>
                  </Accordion>
                </div>
              );
            })}
          </div>

          {/* Mobile & tablet action links */}
          <div className="flex flex-col items-center gap-2 pt-2 lg:hidden">
            <Link
              href="/faq"
              className="motion-btn motion-arrow-r inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-btn border border-ink bg-surface text-ink text-xs font-bold uppercase tracking-wider hover:bg-tile"
            >
              <span>View all FAQs</span>
              <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="text-xs font-medium text-muted hover:text-ink transition-colors"
            >
              Still need help? Contact us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
