"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarCheck } from "lucide-react";

interface MobileStickyBookingBarProps {
  targetId?: string;
}

export default function MobileStickyBookingBar({
  targetId = "mobile-booking-form",
}: MobileStickyBookingBarProps) {
  const [hidden, setHidden] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;

    const updateVisibility = () => {
      const rect = targetEl.getBoundingClientRect();
      const hasReachedForm = rect.top <= window.innerHeight * 0.8;
      setHidden(hasReachedForm);
    };

    updateVisibility();

    const observer = new IntersectionObserver(
      () => {
        updateVisibility();
      },
      { threshold: [0, 0.1, 0.25] },
    );

    observer.observe(targetEl);
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, [targetId]);

  useEffect(() => {
    if (
      hidden &&
      buttonRef.current &&
      document.activeElement === buttonRef.current
    ) {
      buttonRef.current.blur();
    }
  }, [hidden]);

  const handleJumpToForm = () => {
    buttonRef.current?.blur();
    const el = document.getElementById(targetId);
    if (!el) return;
    const yOffset = -96;
    const y = el.getBoundingClientRect().top + window.scrollY + yOffset;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  };

  return (
    <div
      {...(hidden ? { inert: true as unknown as boolean } : {})}
      className={`lg:hidden sticky top-20 z-30 -mt-5 mb-2 flex justify-end transition-all duration-300 ease-out pointer-events-none ${
        hidden ? "opacity-0 -translate-y-3" : "opacity-100 translate-y-0"
      }`}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={handleJumpToForm}
        tabIndex={hidden ? -1 : 0}
        className={`bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-extrabold text-sm px-4 py-2.5 rounded-xl shadow-lg border border-amber-300/70 flex items-center gap-2 transition-all cursor-pointer ${
          hidden ? "pointer-events-none" : "pointer-events-auto"
        }`}
      >
        <CalendarCheck className="w-4 h-4" />
        <span>Request Booking</span>
      </button>
    </div>
  );
}
