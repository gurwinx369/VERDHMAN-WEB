"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUpRight, PhoneCall, HelpCircle, GraduationCap } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import SearchBar from "@/components/ui/SearchBar";
import Badge from "@/components/ui/Badge";
import Reveal from "@/components/ui/Reveal";
import { schoolService } from "@/services/schoolService";
import { shopConfig } from "@/lib/shopConfig";
import { cn } from "@/lib/cn";

export default function SchoolsPage() {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(9);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      const res = await schoolService.getSchools({ limit: 50 });
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setSchools(res.data);
      } else {
        setError(res.error?.message || "Could not load partner schools.");
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const dynamicSchoolTabs = useMemo(() => {
    const conventCount = schools.filter((s) => s.type === "convent").length;
    const publicCount = schools.filter((s) => s.type === "public").length;
    const intlCount = schools.filter((s) => s.type === "international").length;

    return [
      { id: "all", label: `ALL SCHOOLS (${schools.length})` },
      ...(conventCount > 0 ? [{ id: "convent", label: `CONVENT (${conventCount})` }] : []),
      ...(publicCount > 0 ? [{ id: "public", label: `PUBLIC (${publicCount})` }] : []),
      ...(intlCount > 0 ? [{ id: "international", label: `INTERNATIONAL (${intlCount})` }] : []),
    ];
  }, [schools]);

  const filteredSchools = useMemo(() => {
    return schools.filter((school) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        school.name.toLowerCase().includes(query) ||
        school.location.toLowerCase().includes(query) ||
        school.board.toLowerCase().includes(query) ||
        school.monogram.toLowerCase().includes(query);

      let matchesTab = true;
      if (activeTab !== "all") {
        matchesTab = school.type === activeTab;
      }

      return matchesSearch && matchesTab;
    });
  }, [schools, searchQuery, activeTab]);

  const displayedSchools = filteredSchools.slice(0, visibleCount);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-8 bg-paper text-ink">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="type-eyebrow text-brand">Institutional Network</span>
        <h1 className="text-2xl md:text-4xl font-bold text-ink tracking-tight">
          Authorized Schools Directory
        </h1>
        <p className="text-xs md:text-sm text-muted">
          Browse verified uniform regulations, standard crests, and tailoring charts for partner institutions.
        </p>
      </div>

      <div className="max-w-xl mx-auto">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery("")}
          placeholder="Search institution by name, branch or sector..."
        />
      </div>

      {dynamicSchoolTabs.length > 1 && (
        <div className="flex justify-center overflow-x-auto no-scrollbar">
          <Tabs
            tabs={dynamicSchoolTabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            layoutId="school-filter"
          />
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-surface border border-line rounded-card p-5 h-52 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 bg-surface border border-line rounded-card p-8 shadow-soft">
          <p className="text-lg font-bold text-ink">Could not load schools</p>
          <p className="text-xs text-muted mt-1">{error}</p>
        </div>
      ) : displayedSchools.length > 0 ? (
        <motion.ul
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 items-stretch relative"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {displayedSchools.map((school) => (
              <motion.li
                key={school.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                className="flex"
              >
                <div className="group motion-card bg-surface border border-line rounded-card p-4 md:p-5 flex flex-col justify-between hover:border-line-strong h-full w-full">
                  <div>
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "relative w-12 h-12 rounded-[10px] border flex items-center justify-center shrink-0 shadow-2xs font-bold text-base overflow-hidden bg-tile text-ink border-line"
                        )}
                      >
                        {school.logoUrl ? (
                          <Image
                            src={school.logoUrl}
                            alt={school.name}
                            fill
                            className="object-contain p-1"
                            sizes="48px"
                          />
                        ) : (
                          school.monogram
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="mb-1">
                          <Badge variant="brand" size="sm">
                            {school.board}
                          </Badge>
                        </div>

                        <h2
                          className="text-base md:text-lg font-bold text-ink leading-snug group-hover:text-brand transition line-clamp-2 min-h-[2.8rem]"
                          title={school.name}
                        >
                          {school.name}
                        </h2>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {school.location}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs text-muted">
                      <span>{school.classes}</span>
                      <span className="font-tabular">{school.deliveryDays}</span>
                    </div>

                    {school.uniformColors?.length > 0 && (
                      <div className="mt-2.5 flex items-center gap-2 text-xs text-ink font-medium">
                        <span className="text-muted text-[11px]">Uniform:</span>
                        <div className="flex items-center gap-1.5">
                          {school.uniformColors.map((color, idx) => (
                            <span
                              key={idx}
                              className="w-3.5 h-3.5 rounded-full border border-line-strong inline-block shrink-0 shadow-2xs"
                              style={{ backgroundColor: color }}
                              title={school.uniformColorNames?.[idx] || color}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-line">
                    <Link
                      href={`/schools/${school.slug}`}
                      className="motion-btn school-card-btn motion-arrow-ur w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-btn border border-ink text-ink text-xs font-bold uppercase tracking-wider"
                    >
                      View uniform list
                      <ArrowUpRight size={14} strokeWidth={2} />
                    </Link>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <div className="text-center py-16 bg-surface border border-line rounded-card p-8 shadow-soft">
          <GraduationCap size={44} className="mx-auto text-muted mb-2" />
          <h2 className="text-lg font-bold text-ink">No institutions found</h2>
          <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `We could not find any school matching "${searchQuery}".`
              : "Partner schools will appear here once published."}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveTab("all");
              }}
              className="motion-btn mt-4 px-4 py-2 rounded-btn bg-ink text-white text-xs font-bold uppercase tracking-wider hover:bg-brand"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {filteredSchools.length > visibleCount && (
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 6)}
            className="motion-btn px-6 py-2.5 rounded-btn border border-ink text-ink font-bold text-xs uppercase tracking-wider hover:bg-tile"
          >
            Load More Schools
          </button>
        </div>
      )}

      <Reveal>
        <div className="relative bg-[#111111] text-white rounded-card p-6 md:p-8 overflow-hidden shadow-card border border-white/10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-white/15 text-white text-[11px] font-bold tracking-wider uppercase border border-white/20">
                <HelpCircle size={14} className="text-brand" />
                Institutional Services
              </div>
              <h2 className="text-xl md:text-3xl font-bold text-white">
                Can’t Find Your Child’s School?
              </h2>
              <p className="text-xs md:text-sm text-white/80 leading-relaxed max-w-xl">
                Submit your school’s prescribed uniform selection prospectus. Our master tailors will verify board regulations, color dyes, and monogram embroidery standards.
              </p>
              <div className="pt-2 flex items-center gap-2.5 text-white">
                <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center shrink-0">
                  <PhoneCall size={16} className="text-white" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-white/70 block leading-none">
                    School Desk Helpline
                  </span>
                  <a
                    href={shopConfig.phoneHref}
                    className="text-base font-bold text-white hover:text-brand-tint transition font-tabular"
                  >
                    {shopConfig.phone}
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:text-right flex lg:justify-end">
              <a
                href={shopConfig.phoneHref}
                className="motion-btn motion-arrow-ur w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-btn bg-brand text-white font-bold text-xs uppercase tracking-wider hover:bg-brand-dark shadow-md"
              >
                CONTACT SCHOOL DESK
                <ArrowUpRight size={15} strokeWidth={2.5} />
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
