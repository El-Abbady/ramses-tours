"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, X } from "lucide-react";
import BookingForm from "./BookingForm";

interface MobileBookingDrawerProps {
  tourId: string;
  tourTitle: string;
  pricePerPerson: number;
}

export default function MobileBookingDrawer({
  tourId,
  tourTitle,
  pricePerPerson,
}: MobileBookingDrawerProps) {
  const [open, setOpen] = useState(false);

  // Lock background scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  return (
    <>
      {/* Fixed Mobile Bottom Bar (hidden on lg+ where sticky sidebar is visible) */}
      <div className="lg:hidden fixed bottom-16 inset-x-3 z-40">
        <div className="bg-slate-950/95 backdrop-blur-md text-white rounded-2xl px-4 py-3 shadow-2xl border border-amber-500/30 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold block">
              From
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-white">
                ${pricePerPerson}
              </span>
              <span className="text-xs text-slate-300">/ person</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold text-sm px-5 py-3 rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Request Booking</span>
          </button>
        </div>
      </div>

      {/* Slide-Up Mobile Booking Sheet */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl shadow-2xl animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Sheet Top Bar with Close Button */}
            <div className="sticky top-0 z-10 bg-slate-950 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400 truncate pr-4">
                {tourTitle}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close booking form"
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Reuse Existing BookingForm Inside the Drawer */}
            <div className="[&>div]:static [&>div]:rounded-none [&>div]:border-0 [&>div]:shadow-none">
              <BookingForm
                tourId={tourId}
                tourTitle={tourTitle}
                pricePerPerson={pricePerPerson}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
