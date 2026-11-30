"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Check, Trash2, Star, Clock, CheckCircle2 } from "lucide-react";

interface ReviewRecord {
  id: string;
  tour_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  approved: boolean;
  created_at: string;
}

export default function AdminReviewsManager() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [tourTitles, setTourTitles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReviews = async () => {
    setLoading(true);
    setErrorMsg(null);
    const supabase = createClient();

    const [{ data: reviewsData, error: reviewsError }, { data: toursData }] =
      await Promise.all([
        supabase
          .from("tour_reviews")
          .select(
            "id, tour_id, reviewer_name, rating, comment, approved, created_at",
          )
          .order("created_at", { ascending: false }),
        supabase.from("tours").select("id, title_en"),
      ]);

    if (reviewsError) {
      setErrorMsg(reviewsError.message);
    }

    const titleMap: Record<string, string> = {};
    for (const t of toursData || []) {
      titleMap[t.id] = t.title_en;
    }

    setTourTitles(titleMap);
    setReviews((reviewsData as ReviewRecord[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const toggleApproval = async (id: string, nextApproved: boolean) => {
    setBusyId(id);
    const supabase = createClient();
    const { error } = await supabase
      .from("tour_reviews")
      .update({ approved: nextApproved })
      .eq("id", id);

    if (!error) {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, approved: nextApproved } : r)),
      );
    } else {
      setErrorMsg(error.message);
    }
    setBusyId(null);
  };

  const deleteReview = async (id: string) => {
    setBusyId(id);
    const supabase = createClient();
    const { error } = await supabase.from("tour_reviews").delete().eq("id", id);

    if (!error) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } else {
      setErrorMsg(error.message);
    }
    setBusyId(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Guest Reviews Moderation
          </h2>
          <p className="text-xs text-slate-500">
            Approve real traveler reviews to display them on tour pages and
            include them in Google Rich Snippets.
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
          {reviews.filter((r) => !r.approved).length} Pending
        </span>
      </div>

      {errorMsg && (
        <p className="mb-4 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          Error loading reviews: {errorMsg}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-slate-500">
          No guest reviews submitted yet.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">
                    {rev.reviewer_name}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {rev.rating}/5
                  </span>
                  {rev.approved ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Approved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      <Clock className="w-3 h-3" />
                      Pending
                    </span>
                  )}
                </div>
                {tourTitles[rev.tour_id] && (
                  <p className="text-xs font-semibold text-slate-500">
                    Tour: {tourTitles[rev.tour_id]}
                  </p>
                )}
                <p className="text-sm text-slate-700">{rev.comment}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === rev.id}
                  onClick={() => toggleApproval(rev.id, !rev.approved)}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer ${
                    rev.approved
                      ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{rev.approved ? "Unapprove" : "Approve"}</span>
                </button>

                <button
                  type="button"
                  disabled={busyId === rev.id}
                  onClick={() => deleteReview(rev.id)}
                  aria-label="Delete review"
                  className="inline-flex items-center justify-center p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
