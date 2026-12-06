"use client";

import { useEffect, useRef, useState } from "react";
import { trackMetaEvent } from "@/lib/meta-pixel";

const WHATSAPP_URL =
  "https://wa.me/201508842101?text=Hello%20Ramess%20Tours%2C%20I%20would%20like%20to%20inquire%20about%20a%20tour%20in%20Egypt.";
const INSTAGRAM_URL = "https://www.instagram.com/ramess.101";
const FACEBOOK_URL = "https://www.facebook.com/ramesss101";

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.52 3.48A11.82 11.82 0 0 0 12.07 0C5.5 0 .16 5.34.16 11.91c0 2.1.55 4.15 1.6 5.96L0 24l6.3-1.65a11.87 11.87 0 0 0 5.77 1.47h.01c6.57 0 11.91-5.34 11.91-11.91 0-3.18-1.24-6.17-3.47-8.43ZM12.08 21.8a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.85 9.85 0 0 1-1.51-5.26C1.9 6.3 6.46 1.74 12.08 1.74c2.72 0 5.28 1.06 7.2 2.98a10.12 10.12 0 0 1 2.98 7.2c0 5.62-4.56 10.18-10.18 10.18Zm5.58-7.61c-.31-.15-1.81-.89-2.09-.99-.28-.1-.48-.15-.69.15-.2.31-.79.99-.97 1.19-.18.2-.36.23-.66.08-.31-.15-1.3-.48-2.48-1.53-.92-.82-1.54-1.83-1.72-2.14-.18-.31-.02-.48.13-.63.14-.14.31-.36.46-.54.15-.18.2-.31.31-.51.1-.2.05-.38-.03-.54-.08-.15-.69-1.66-.94-2.27-.25-.6-.5-.52-.69-.53h-.59c-.2 0-.54.08-.82.38-.28.31-1.07 1.05-1.07 2.56s1.1 2.97 1.25 3.17c.15.2 2.16 3.3 5.24 4.63.73.32 1.3.51 1.75.65.74.23 1.41.2 1.94.12.59-.09 1.81-.74 2.07-1.45.26-.71.26-1.32.18-1.45-.08-.13-.28-.2-.59-.36Z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
    </svg>
  );
}

export default function WhatsAppFloatingButton() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleChannelClick = (
    channel: "WhatsApp" | "Instagram" | "Facebook",
  ) => {
    trackMetaEvent("Contact", {
      contact_channel: channel,
      content_name: `${channel} Floating Button`,
    });
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5"
    >
      {/* Clear Translucent Social Options */}
      <div
        aria-hidden={!open}
        className={`flex flex-col items-end gap-2 transition-all duration-200 origin-bottom ${
          open
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-2 pointer-events-none"
        }`}
      >
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={open ? 0 : -1}
          onClick={() => handleChannelClick("WhatsApp")}
          aria-label="WhatsApp"
          className="w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full bg-[#25D366]/20 hover:bg-[#25D366]/35 backdrop-blur-xs text-[#15803D] border border-[#25D366]/60 shadow-md flex items-center justify-center sm:justify-start gap-2 font-bold text-sm transition-all"
        >
          <WhatsAppIcon className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={open ? 0 : -1}
          onClick={() => handleChannelClick("Instagram")}
          aria-label="Instagram"
          className="w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full bg-[#E1306C]/20 hover:bg-[#E1306C]/35 backdrop-blur-xs text-[#BE185D] border border-[#E1306C]/60 shadow-md flex items-center justify-center sm:justify-start gap-2 font-bold text-sm transition-all"
        >
          <InstagramIcon className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline">Instagram</span>
        </a>

        <a
          href={FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={open ? 0 : -1}
          onClick={() => handleChannelClick("Facebook")}
          aria-label="Facebook"
          className="w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full bg-[#1877F2]/20 hover:bg-[#1877F2]/35 backdrop-blur-xs text-[#1D4ED8] border border-[#1877F2]/60 shadow-md flex items-center justify-center sm:justify-start gap-2 font-bold text-sm transition-all"
        >
          <FacebookIcon className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline">Facebook</span>
        </a>
      </div>

      {/* Main Floating Trigger: Icon-only on mobile, Icon + "Contact Us" on desktop */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Contact Us"
        className="w-12 h-12 sm:w-auto sm:h-auto sm:px-5 sm:py-3 rounded-full bg-[#25D366]/20 hover:bg-[#25D366]/35 backdrop-blur-xs text-[#15803D] border border-[#25D366]/65 shadow-md flex items-center justify-center sm:justify-start gap-2 font-bold text-sm transition-all cursor-pointer"
      >
        <WhatsAppIcon className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline">
          {open ? "Close" : "Contact Us"}
        </span>
      </button>
    </div>
  );
}
