"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Award, Ruler, RotateCcw } from "lucide-react";
import SectionHeader from "@/components/ui/SectionHeader";
import Reveal from "@/components/ui/Reveal";
import TiltCard from "@/components/ui/TiltCard";
import HeroSlideshow from "@/components/home/HeroSlideshow";
import CategorySlider from "@/components/home/CategorySlider";
import ReviewsMarquee from "@/components/home/ReviewsMarquee";
import HomeFaqSection from "@/components/home/HomeFaqSection";
import Footer from "@/components/layout/Footer";
import { productService } from "@/services/productService";
import { useProfile } from "@/context/ProfileContext";
import { useAuth } from "@/context/AuthContext";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

const TRUST_BADGES = [
  {
    icon: Award,
    title: "Since 1979",
    subtitle: "45+ yrs legacy",
  },
  {
    icon: Ruler,
    title: "Doorstep fit",
    subtitle: "Home size trial",
  },
  {
    icon: RotateCcw,
    title: "Easy exchange",
    subtitle: "7-day doorstep",
  },
];

export default function HomePage() {
  const { profile } = useProfile();
  const { isSignedIn } = useAuth();
  const [recommended, setRecommended] = useState([]);
  const [loadingRec, setLoadingRec] = useState(true);

  useEffect(() => {
    let active = true;
    productService.getRecommendedProducts(6).then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setRecommended(res.data);
      }
      setLoadingRec(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const userName = isSignedIn && profile?.name ? profile.name.split(" ")[0] : null;
  const userSchools = (profile?.linkedSchools || []).join(" & ");

  return (
    <>
      <div className="w-full space-y-8 md:space-y-12 pb-14 bg-paper text-ink">
      {/* 1. Hero Slideshow with Scroll Parallax */}
      <HeroSlideshow />

      {/* 2. Recommended Products (live from backend) */}
      {(loadingRec || recommended.length > 0) && (
        <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10">
          <div className="vsu-rv">
            <SectionHeader
              title={userName ? `${userName}, still looking for these?` : "Popular school uniforms"}
              subtitle={
                userSchools
                  ? `Based on ${userSchools} uniform records`
                  : "Authorized school uniforms ready for Bathinda delivery"
              }
              viewAllHref="/shop"
            />
          </div>

          <div
            data-lenis-prevent
            className="flex md:grid md:grid-cols-3 gap-3 md:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
          >
            {recommended.map((item, idx) => (
              <Reveal
                key={item.id}
                index={idx}
                y={18}
                className="w-[210px] sm:w-[240px] md:w-auto shrink-0 snap-start"
              >
                <TiltCard maxRotate={3.5} glare={false} className="h-full">
                  <Link
                    href={`/product/${item.productId || item.id}`}
                    className="group motion-card bg-surface border border-line rounded-card p-3 flex flex-col justify-between h-full hover:border-line-strong"
                  >
                    <div className="motion-card-media relative w-full aspect-square bg-tile rounded-[10px] overflow-hidden flex items-center justify-center mb-2.5 border border-line">
                      {(item.tag || item.inSet || item.schoolTag) && (
                        <span
                          className={cn(
                            "absolute top-2 left-2 z-10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-[4px] shadow-xs",
                            item.tagColor === "ink" || item.inSet
                              ? "bg-ink text-white"
                              : "bg-brand text-white"
                          )}
                        >
                          {item.tag || (item.inSet ? "IN SET" : item.schoolTag)}
                        </span>
                      )}
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.title || item.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 210px, (max-width: 1024px) 33vw, 380px"
                        />
                      ) : (
                        <span className="text-xs text-muted font-medium">No photo</span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className="text-[10px] text-muted uppercase font-semibold tracking-wider">
                        {item.school || item.schoolName || "Universal"}
                      </p>
                      <h3 className="font-semibold text-xs sm:text-sm text-ink truncate group-hover:text-brand transition">
                        {item.title || item.name}
                      </h3>
                      <div className="flex items-baseline gap-2 pt-0.5">
                        <span className="text-sm sm:text-base font-bold text-ink font-tabular">
                          {formatPrice(item.price)}
                        </span>
                        {item.mrp && item.mrp > item.price && (
                          <span className="text-xs text-muted line-through font-tabular">
                            {formatPrice(item.mrp)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* 3. "Shop uniforms" 6-Category Dynamic Auto-Slider */}
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10">
        <div className="vsu-rv">
          <SectionHeader title="Shop uniforms" viewAllHref="/shop" />
        </div>
        <Reveal y={20}>
          <CategorySlider />
        </Reveal>
      </section>

      {/* Parent Reviews Two-Row Horizontal Marquee */}
      <ReviewsMarquee />

      {/* 4. "Why Parents Trust Vardhman" Trust Badges */}
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10">
        <div className="space-y-4">
          <h2 className="text-lg md:text-xl font-bold text-ink vsu-rv">
            Why parents trust Vardhman
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {TRUST_BADGES.map((badge, idx) => {
              const Icon = badge.icon;
              return (
                <Reveal key={badge.title} index={idx} blur>
                  <div className="group bg-surface border border-line rounded-card p-4 flex items-center gap-3.5 shadow-soft h-full hover:border-line-strong transition-colors duration-200">
                    <div className="w-11 h-11 rounded-full bg-brand-tint text-brand flex items-center justify-center shrink-0 border border-brand-line group-hover:bg-brand group-hover:text-white group-hover:border-brand transition-colors duration-200">
                      <Icon size={20} strokeWidth={1.8} />
                    </div>
                    <div>
                      <h3 className="font-bold text-ink text-xs sm:text-sm">
                        {badge.title}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        {badge.subtitle}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Embedded Home FAQ Section */}
      <HomeFaqSection />
      </div>
      <Footer />
    </>
  );
}
