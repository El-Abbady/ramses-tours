"use client";

import { CalendarCheck } from "lucide-react";

interface MobileStickyBookingBarProps {
  pricePerPerson: number;
  targetId?: string;
}

export default function MobileStickyBookingBar({
  pricePerPerson,
  targetId = "mobile-booking-form",
}: MobileStickyBookingBarProps) {
  const handleJumpToForm = () => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const yOffset = -152;
    const y = el.getBoundingClientRect().top + window.scrollY + yOffset;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  };

  return (
    <div className="lg:hidden sticky top-20 z-30 my-4">
      <div className="bg-slate-950/95 backdrop-blur-md text-white rounded-2xl px-4 py-3 shadow-lg border border-amber-500/30 flex items-center justify-between gap-3">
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
          onClick={handleJumpToForm}
          className="bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold text-sm px-5 py-2.5 rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Request Booking</span>
        </button>
      </div>
    </div>
  );
}
