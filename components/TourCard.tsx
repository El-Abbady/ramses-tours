"use client";

import { Link } from "@/i18n/routing";
import { MapPin, Clock, Star, ArrowRight } from "lucide-react";

export interface Tour {
  id: string;
  slug: string;
  title_en: string;
  title_es?: string;
  title_fr?: string;
  summary_en?: string;
  category: string;
  city: string;
  duration: string;
  price: number;
  cover_image: string;
  featured?: boolean;
}

export interface TourRatingSummary {
  averageRating: number;
  reviewCount: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  "city-tour": "City Tour",
  package: "Egypt Package",
  "nile-cruise": "Nile Cruise",
  "desert-safari": "Desert Safari",
};

export default function TourCard({
  tour,
  ratingSummary,
}: {
  tour: Tour;
  ratingSummary?: TourRatingSummary;
}) {
  const categoryLabel =
    CATEGORY_LABELS[tour.category] || tour.category.replace("-", " ");

  const hasReviews = ratingSummary && ratingSummary.reviewCount > 0;

  return (
    <Link
      href={`/tours/${tour.slug}`}
      className="group flex flex-col w-full bg-white rounded-2xl border border-[#E8E2D5] hover:border-[#C59B3B] shadow-xs hover:shadow-xl transition-all duration-300 overflow-hidden"
    >
      <div className="relative h-52 w-full bg-slate-900 overflow-hidden">
        <img
          src={tour.cover_image}
          alt={tour.title_en}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3 left-3 bg-[#133B4A]/90 backdrop-blur-xs text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
          {categoryLabel}
        </span>

        {hasReviews && (
          <span className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs text-slate-900 text-xs font-extrabold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{ratingSummary.averageRating}</span>
            <span className="text-slate-400 font-semibold">
              ({ratingSummary.reviewCount})
            </span>
          </span>
        )}
      </div>

      <div className="flex flex-col flex-grow p-5">
        <div className="flex items-center gap-4 text-xs text-slate-500 mb-2">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#C59B3B]" />
            <span>{tour.city}</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#C59B3B]" />
            <span>{tour.duration}</span>
          </span>
        </div>

        <h3 className="text-base font-extrabold text-[#133B4A] group-hover:text-[#C59B3B] transition-colors line-clamp-2 mb-2">
          {tour.title_en}
        </h3>

        {tour.summary_en && (
          <p className="text-xs text-slate-600 line-clamp-2 mb-4 leading-relaxed">
            {tour.summary_en.replace(/\*\*/g, "")}
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              From
            </span>
            <span className="text-base font-extrabold text-[#133B4A]">
              ${tour.price}{" "}
              <span className="text-xs font-normal text-slate-500">
                / person
              </span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#133B4A] group-hover:text-[#C59B3B] transition-colors">
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
