"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Star, Send, CheckCircle2 } from "lucide-react";

export default function ReviewForm({
  tourId,
  tourTitle,
}: {
  tourId: string;
  tourTitle: string;
}) {
  const [reviewerName, setReviewerName] = useState("");
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = reviewerName.trim();
    const cleanComment = comment.trim();

    if (!cleanName || !cleanComment) {
      setErrorMsg("Please enter your name and review comment.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("tour_reviews").insert({
        tour_id: tourId,
        reviewer_name: cleanName,
        rating,
        comment: cleanComment,
        approved: false,
      });

      if (error) {
        setErrorMsg("Could not submit your review. Please try again.");
      } else {
        setSubmitted(true);
        setReviewerName("");
        setComment("");
        setRating(5);
      }
    } catch {
      setErrorMsg("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mt-6 rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-emerald-900 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-sm">
            Thank you for reviewing {tourTitle}!
          </p>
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

      {errorMsg && (
        <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}

      {/* Star Rating Selector */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Your Rating
        </label>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((starValue) => {
            const active = (hoveredRating || rating) >= starValue;
            return (
              <button
                key={starValue}
                type="button"
                onClick={() => setRating(starValue)}
                onMouseEnter={() => setHoveredRating(starValue)}
                onMouseLeave={() => setHoveredRating(0)}
                aria-label={`Rate ${starValue} out of 5 stars`}
                className="p-1 transition-transform hover:scale-110 cursor-pointer"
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

      {/* Reviewer Name */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Your Name
        </label>
        <input
          type="text"
          required
          maxLength={80}
          value={reviewerName}
          onChange={(e) => setReviewerName(e.target.value)}
          placeholder="e.g., Sarah Jenkins (USA)"
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
        />
      </div>

      {/* Review Comment */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Your Experience
        </label>
        <textarea
          rows={3}
          required
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Tell other travelers about your guide, itinerary, and highlights..."
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 bg-[#133B4A] hover:bg-[#0E2C38] disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full transition-colors cursor-pointer"
      >
        <Send className="w-3.5 h-3.5 text-amber-400" />
        <span>{submitting ? "Submitting..." : "Submit Review"}</span>
      </button>
    </form>
  );
}
