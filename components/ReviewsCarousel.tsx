"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAllCountryNames } from "@/lib/countries";
import { Link } from "@/i18n/routing";
import { Star, ChevronLeft, ChevronRight, Quote, Globe } from "lucide-react";

interface LiveReviewItem {
  id: string;
  reviewer_name: string;
  nationality: string | null;
  rating: number;
  comment: string;
  tour_slug: string | null;
  tour_title: string | null;
}

export default function ReviewsCarousel() {
  const [reviews, setReviews] = useState<LiveReviewItem[]>([]);
  const [selectedNationality, setSelectedNationality] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const allCountries = useMemo(() => getAllCountryNames(), []);

  useEffect(() => {
    let active = true;
    async function fetchApprovedReviews() {
      const supabase = createClient();
      const [{ data: revRows }, { data: tourRows }] = await Promise.all([
        supabase
          .from("tour_reviews")
          .select("id, tour_id, reviewer_name, nationality, rating, comment")
          .eq("approved", true)
          .order("created_at", { ascending: false })
          .limit(18),
        supabase.from("tours").select("id, slug, title_en"),
      ]);

      if (!active) return;

      const tourMap: Record<string, { slug: string; title: string }> = {};
      for (const t of tourRows || []) {
        tourMap[t.id] = { slug: t.slug, title: t.title_en };
      }

      const mapped: LiveReviewItem[] = (revRows || []).map((r) => ({
        id: r.id,
        reviewer_name: r.reviewer_name,
        nationality: r.nationality || null,
        rating: r.rating,
        comment: r.comment,
        tour_slug: tourMap[r.tour_id]?.slug || null,
        tour_title: tourMap[r.tour_id]?.title || null,
      }));

      setReviews(mapped);
      setLoading(false);
    }

    fetchApprovedReviews();
    return () => {
      active = false;
    };
  }, []);

  const filteredReviews = useMemo(() => {
    if (selectedNationality === "ALL") return reviews;
    return reviews.filter(
      (r) => r.nationality?.toLowerCase() === selectedNationality.toLowerCase(),
    );
  }, [reviews, selectedNationality]);

  const scrollTrack = (dir: "left" | "right") => {
    if (!trackRef.current) return;
    const distance = dir === "left" ? -360 : 360;
    trackRef.current.scrollBy({ left: distance, behavior: "smooth" });
  };

  if (!loading && reviews.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-[#E8E2D5] bg-[#F5F2EA] py-14 md:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#C59B3B] block mb-1.5">
              VERIFIED GUEST STORIES
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#133B4A]">
              Loved by Travelers Around the World
            </h2>
            <p className="text-slate-600 text-xs sm:text-base mt-1.5 max-w-2xl">
              Real feedback from guests who explored Cairo, Luxor, Aswan, and
              the White Desert with our licensed Egyptologist guides.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            {/* Nationality Dropdown Filter */}
            <div className="relative flex items-center">
              <Globe className="w-4 h-4 text-[#C59B3B] absolute left-3.5 pointer-events-none" />
              <select
                aria-label="Filter reviews by nationality"
                value={selectedNationality}
                onChange={(e) => setSelectedNationality(e.target.value)}
                className="pl-9 pr-8 py-2.5 rounded-full bg-white border border-[#E2DBD0] text-xs sm:text-sm font-bold text-[#133B4A] focus:outline-none focus:border-[#133B4A] cursor-pointer"
              >
                <option value="ALL">
                  All Nationalities ({reviews.length})
                </option>
                {allCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack("left")}
                aria-label="Previous reviews"
                className="w-10 h-10 rounded-full bg-white border border-[#E2DBD0] text-[#133B4A] hover:bg-[#133B4A] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack("right")}
                aria-label="Next reviews"
                className="w-10 h-10 rounded-full bg-[#133B4A] text-white hover:bg-[#0E2C38] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 rounded-2xl bg-white/70 border border-[#E8E2D5] animate-pulse"
              />
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E8E2D5] p-8 text-center">
            <p className="text-sm text-slate-600">
              No reviews found for <strong>{selectedNationality}</strong> yet.
            </p>
            <button
              type="button"
              onClick={() => setSelectedNationality("ALL")}
              className="mt-3 text-xs font-bold text-[#C59B3B] underline cursor-pointer"
            >
              Show all nationalities
            </button>
          </div>
        ) : (
          <div
            ref={trackRef}
            className="no-scrollbar flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2"
          >
            {filteredReviews.map((rev) => {
              const displayAuthor = rev.nationality
                ? `${rev.reviewer_name} from ${rev.nationality}`
                : rev.reviewer_name;

              return (
                <article
                  key={rev.id}
                  className="snap-start shrink-0 w-[85vw] sm:w-[360px] bg-white rounded-2xl p-6 border border-[#E8E2D5] shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-4 h-4 ${
                              n <= rev.rating
                                ? "fill-[#C59B3B] text-[#C59B3B]"
                                : "text-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                      {rev.nationality && (
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E5DFD3] text-[#133B4A]">
                          {rev.nationality}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed line-clamp-4">
                      “{rev.comment}”
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-[#133B4A]">
                        {displayAuthor}
                      </div>
                      {rev.tour_title && rev.tour_slug && (
                        <Link
                          href={`/tours/${rev.tour_slug}`}
                          className="text-xs font-semibold text-[#C59B3B] hover:underline block truncate mt-0.5"
                        >
                          {rev.tour_title}
                        </Link>
                      )}
                    </div>
                    <Quote className="w-6 h-6 text-[#E8E2D5] shrink-0" />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
