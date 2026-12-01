"use client";

import { useState } from "react";
import {
  Star,
  ShieldCheck,
  PenSquare,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import ReviewForm from "./ReviewForm";

export interface TourReviewItem {
  id: string;
  reviewer_name: string;
  nationality?: string | null;
  rating: number;
  comment: string;
  created_at: string;
}

interface TourReviewsSectionProps {
  tourId: string;
  tourTitle: string;
  reviews: TourReviewItem[];
  averageRating: number;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TourReviewsSection({
  tourId,
  tourTitle,
  reviews,
  averageRating,
}: TourReviewsSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const [formOpen, setFormOpen] = useState(reviews.length === 0);

  const visibleReviews = showAll ? reviews : reviews.slice(0, 3);

  return (
    <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-extrabold text-slate-900">
            Guest Reviews
          </h2>
          {reviews.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-full">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {averageRating} ({reviews.length}{" "}
              {reviews.length === 1 ? "review" : "reviews"})
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#133B4A] bg-[#FAF9F6] hover:bg-[#EFECE4] border border-[#E2DBD0] px-4 py-2 rounded-full transition-colors cursor-pointer"
        >
          <PenSquare className="w-3.5 h-3.5 text-[#C59B3B]" />
          <span>{formOpen ? "Hide Review Form" : "Write a Review"}</span>
        </button>
      </div>

      {reviews.length === 0 ? (
        <p className="text-sm text-slate-500">
          No reviews yet. After your trip with Ramess Tours, share your
          experience to help fellow travelers!
        </p>
      ) : (
        <div className="space-y-5">
          {visibleReviews.map((rev) => {
            const displayAuthor = rev.nationality
              ? `${rev.reviewer_name} from ${rev.nationality}`
              : rev.reviewer_name;

            return (
              <div
                key={rev.id}
                className="border-b border-slate-100 pb-5 last:border-none last:pb-0"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#133B4A] text-[#C59B3B] font-extrabold text-xs flex items-center justify-center shrink-0">
                      {getInitials(rev.reviewer_name)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {displayAuthor}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" />
                          Verified Traveler
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {new Date(rev.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= rev.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed pl-[52px]">
                  {rev.comment}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {reviews.length > 3 && (
        <div className="mt-5 pt-4 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#133B4A] hover:text-[#C59B3B] transition-colors cursor-pointer"
          >
            <span>
              {showAll
                ? "Show Fewer Reviews"
                : `Show All ${reviews.length} Reviews`}
            </span>
            {showAll ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      {formOpen && <ReviewForm tourId="{tourId}" tourTitle="{tourTitle}" />}
    </div>
  );
}
