"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, Globe } from "lucide-react";

interface LanguageOption {
  code: string;
  label: string;
  shortLabel: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "es", label: "Español", shortLabel: "ES" },
  { code: "fr", label: "Français", shortLabel: "FR" },
  { code: "de", label: "Deutsch", shortLabel: "DE" },
  { code: "zh-CN", label: "中文 (Chinese)", shortLabel: "ZH" },
  { code: "ru", label: "Русский (Russian)", shortLabel: "RU" },
];

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: new (
          options: {
            pageLanguage: string;
            includedLanguages: string;
            autoDisplay: boolean;
          },
          elementId: string,
        ) => void;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

function setGoogTransCookie(langCode: string) {
  const value = `/en/${langCode}`;
  const hostname = window.location.hostname;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";

  document.cookie = `googtrans=${value}; path=/; max-age=31536000`;
  if (!isLocal) {
    document.cookie = `googtrans=${value}; path=/; max-age=31536000; domain=${hostname}`;
    document.cookie = `googtrans=${value}; path=/; max-age=31536000; domain=.${hostname.replace(/^www\./, "")}`;
  }
}

function applyGoogleTranslateLanguage(langCode: string) {
  setGoogTransCookie(langCode);

  const selectEl = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (selectEl) {
    selectEl.value = langCode === "en" ? "" : langCode;
    selectEl.dispatchEvent(new Event("change"));
    return;
  }

  window.location.reload();
}

export default function GTranslateWidget() {
  const [open, setOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState<LanguageOption>(
    LANGUAGES[0],
  );
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/);
    if (match?.[1]) {
      const found = LANGUAGES.find((l) => l.code === match[1]);
      if (found) setSelectedLang(found);
    }

    window.googleTranslateElementInit = () => {
      if (window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: "en,es,fr,de,zh-CN,ru",
            autoDisplay: false,
          },
          "google_translate_element",
        );
      }
    };

    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleSelect = (lang: LanguageOption) => {
    setSelectedLang(lang);
    setOpen(false);
    applyGoogleTranslateLanguage(lang.code);
  };

  return (
    <div
      ref={dropdownRef}
      className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40"
    >
      {/* Hidden Google Translate Mount Point */}
      <div id="google_translate_element" className="hidden" />

      {open && (
        <div className="mb-2 w-48 rounded-2xl bg-white border border-slate-200 shadow-xl p-1.5 space-y-0.5">
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === selectedLang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#133B4A] text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{lang.label}</span>
                <span className="text-[11px] font-extrabold text-[#C59B3B]">
                  {lang.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Select translation language"
        className="bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 px-3.5 py-2.5 rounded-full shadow-lg flex items-center gap-2 font-extrabold text-xs sm:text-sm transition-all cursor-pointer"
      >
        <Globe className="w-4 h-4 text-[#133B4A]" />
        <span>{selectedLang.shortLabel}</span>
        <ChevronUp
          className={`w-4 h-4 text-slate-600 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}
