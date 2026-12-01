"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getAllCountryNames } from "@/lib/countries";
import { Star, Send, CheckCircle2 } from "lucide-react";

interface ReviewFormProps {
  tourId: string;
  tourTitle: string;
}

export default function ReviewForm({ tourId, tourTitle }: ReviewFormProps) {
  const countries = useMemo(() => getAllCountryNames(), []);
  const [reviewerName, setReviewerName] = useState("");
  const [nationality, setNationality] = useState("");
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reviewerName.trim() || !comment.trim()) {
      setError("Please enter your name and review comment.");
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { error: insertError } = await supabase.from("tour_reviews").insert([
      {
        tour_id: tourId,
        reviewer_name: reviewerName.trim(),
        nationality: nationality || null,
        rating,
        comment: comment.trim(),
        approved: false,
      },
    ]);

    setLoading(false);

    if (insertError) {
      setError(
        insertError.message || "Could not submit review. Please try again.",
      );
      return;
    }

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mt-6 bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold text-sm text-emerald-900">
            Thank you for reviewing {tourTitle}!
          </h4>
          <p className="text-xs text-emerald-700 mt-1">
            Your review has been submitted and will appear on this page once
            verified by our team.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 pt-6 border-t border-slate-100 space-y-4"
    >
      <h3 className="text-base font-extrabold text-slate-900">
        Leave a Review
      </h3>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Your Rating
        </label>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = (hoveredRating || rating) >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`w-6 h-6 ${
                    active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-2 text-xs font-bold text-slate-600">
            {rating} / 5
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Your Name *
          </label>
          <input
            type="text"
            required
            value={reviewerName}
            onChange={(e) => setReviewerName(e.target.value)}
            placeholder="e.g., Sarah Jenkins"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Nationality
          </label>
          <select
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-amber-500"
          >
            <option value="">Select country...</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
          Your Experience *
        </label>
        <textarea
          rows={3}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Tell other travelers about your guide, itinerary, and highlights..."
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
        />
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center gap-2 bg-[#133B4A] hover:bg-[#0E2C38] disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-full transition-colors cursor-pointer"
      >
        <Send className="w-4 h-4 text-[#C59B3B]" />
        <span>{loading ? "Submitting..." : "Submit Review"}</span>
      </button>
    </form>
  );
}
