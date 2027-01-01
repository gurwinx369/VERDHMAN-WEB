"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Share2 } from "lucide-react";
import Chips from "@/components/ui/Chips";
import ProductCard from "@/components/product/ProductCard";
import { schoolService } from "@/services/schoolService";
import { productService } from "@/services/productService";
import { cn } from "@/lib/cn";

const SCHOOL_CHIPS = [
  { id: "all", label: "ALL" },
  { id: "shirts", label: "SHIRTS & TOPS" },
  { id: "bottoms", label: "BOTTOMS" },
  { id: "accessories", label: "ACCESSORIES" },
];

export default function SchoolUniformClient({ slug }) {
  const [school, setSchool] = useState(null);
  const [loadingSchool, setLoadingSchool] = useState(true);
  const [uniforms, setUniforms] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [activeClass, setActiveClass] = useState("");
  const [activeChip, setActiveChip] = useState("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoadingSchool(true);
      const res = await schoolService.getSchoolBySlug(slug);
      if (!active) return;
      if (res.success && res.data) {
        setSchool(res.data);
        const classes = res.data.classLevels || [];
        setActiveClass(classes.includes("4") ? "4" : classes[0] || "");
        if (Array.isArray(res.data.uniforms)) {
          setUniforms(res.data.uniforms);
        }
      }
      setLoadingSchool(false);
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!school || !activeClass) return;
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoadingProducts(true);
      const res = await productService.getProducts({ school: school.slug, class: activeClass, limit: 50 });
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setUniforms(res.data);
      }
      setLoadingProducts(false);
    })();
    return () => {
      active = false;
    };
  }, [school, activeClass]);

  const classLevels = school?.classLevels || [];

  const schoolProducts = useMemo(() => {
    return uniforms.filter((product) => {
      let matchesCategory = true;
      if (activeChip === "shirts") {
        matchesCategory = product.category === "shirts";
      } else if (activeChip === "bottoms") {
        matchesCategory = product.category === "trousers" || product.category === "skirts";
      } else if (activeChip === "accessories") {
        matchesCategory =
          product.category === "accessories" ||
          product.category === "sweaters" ||
          product.category === "blazers";
      }

      const matchesSearch =
        !searchQuery.trim() ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [uniforms, activeChip, searchQuery]);

  if (loadingSchool) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 py-10">
        <div className="h-14 bg-tile rounded-card animate-pulse mb-4" />
        <div className="h-64 bg-tile rounded-card animate-pulse" />
      </div>
    );
  }

  if (!school) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-ink">School not found</h1>
        <Link
          href="/schools"
          className="inline-block px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider"
        >
          Back to Schools
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-3 md:px-6 lg:px-10 py-4 md:py-6 space-y-4 bg-paper text-ink">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div className="flex items-center gap-3">
          <Link
            href="/schools"
            className="w-9 h-9 rounded-full border border-line bg-surface flex items-center justify-center text-ink hover:text-brand hover:bg-tile transition"
            aria-label="Back to schools directory"
          >
            <ArrowLeft size={18} strokeWidth={1.8} />
          </Link>
          <div>
            <h1 className="font-serif text-base md:text-xl font-bold text-ink leading-tight">
              {school.name}
            </h1>
            <p className="text-xs text-muted">
              {school.board}
              {school.location ? `, ${school.location}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            className="w-9 h-9 rounded-full border border-line bg-surface flex items-center justify-center text-ink hover:text-brand hover:bg-tile transition"
            aria-label="Search items"
          >
            <Search size={16} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                if (navigator.share) {
                  navigator.share({
                    title: `${school.name} Uniforms`,
                    url: window.location.href,
                  });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                }
              }
            }}
            className="w-9 h-9 rounded-full border border-line bg-surface flex items-center justify-center text-ink hover:text-brand hover:bg-tile transition"
            aria-label="Share uniform list"
          >
            <Share2 size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="pt-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter shirts, skirts, ties for this school..."
            className="w-full bg-surface border border-brand rounded-pill py-2 px-4 text-xs text-ink outline-none"
            autoFocus
          />
        </div>
      )}

      <div className="flex gap-4 md:gap-6 items-start pt-2">
        {classLevels.length > 0 && (
          <aside
            className="w-14 sm:w-16 shrink-0 bg-surface border border-line rounded-card py-2 px-1 flex flex-col items-center gap-1.5 shadow-soft sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto no-scrollbar"
            aria-label="Class Selection Rail"
          >
            <span className="text-[9px] font-bold uppercase tracking-wider text-muted pb-1 border-b border-line w-full text-center">
              Class
            </span>

            {classLevels.map((lvl) => {
              const isActive = activeClass === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setActiveClass(lvl)}
                  className={cn(
                    "relative w-10 sm:w-12 h-10 rounded-btn flex items-center justify-center font-bold text-xs sm:text-sm transition duration-150",
                    isActive
                      ? "bg-brand text-white shadow-xs"
                      : "text-ink hover:bg-tile"
                  )}
                  aria-pressed={isActive}
                >
                  {isActive && (
                    <span className="absolute -left-1.5 top-2 bottom-2 w-1 bg-brand rounded-r" />
                  )}
                  {lvl}
                </button>
              );
            })}
          </aside>
        )}

        <section className="flex-1 min-w-0 space-y-4">
          <div className="flex items-baseline justify-between border-b border-line pb-2">
            <div>
              <h2 className="font-serif text-xl md:text-2xl font-bold text-ink">
                {activeClass ? `Class ${activeClass}` : "School Uniforms"}
              </h2>
              <p className="text-xs text-muted">
                Official prescribed uniform items
              </p>
            </div>
            <span className="text-xs font-semibold text-muted">
              {loadingProducts ? "..." : `${schoolProducts.length} Items`}
            </span>
          </div>

          <div>
            <Chips
              chips={SCHOOL_CHIPS}
              activeChip={activeChip}
              onChange={setActiveChip}
            />
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="bg-surface border border-line rounded-card h-64 animate-pulse" />
              ))}
            </div>
          ) : schoolProducts.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
              {schoolProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  badge={product.inSet ? "IN SET" : undefined}
                  showClassRange={true}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-surface border border-line rounded-card p-6">
              <p className="text-sm font-bold text-ink">
                No published items for {activeClass ? `Class ${activeClass}` : "this school"} yet
              </p>
              <p className="text-xs text-muted mt-1">
                Try another class level or check back once the catalog is published.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
