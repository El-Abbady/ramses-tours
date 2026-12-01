"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/routing";
import {
  Plus,
  Trash2,
  Pencil,
  LogOut,
  CalendarCheck,
  Users,
  Phone,
  Mail,
  CheckCircle,
  Clock,
  XCircle,
  Upload,
  Loader2,
  X,
  MessageCircle,
  BarChart3,
  Compass,
  Ship,
  Briefcase,
  Sun,
  Globe,
  Search,
  Star,
  Check,
  CheckCircle2,
  Calendar,
  Sparkles,
} from "lucide-react";

const CATEGORY_META: Record<
  string,
  { label: string; badgeClass: string; accentText: string }
> = {
  "city-tour": {
    label: "City Tour",
    badgeClass: "bg-[#C59B3B]/15 text-[#8A6719] border border-[#C59B3B]/30",
    accentText: "text-[#C59B3B]",
  },
  package: {
    label: "Package",
    badgeClass: "bg-[#133B4A]/10 text-[#133B4A] border border-[#133B4A]/20",
    accentText: "text-[#133B4A]",
  },
  "nile-cruise": {
    label: "Nile Cruise",
    badgeClass: "bg-cyan-50 text-cyan-800 border border-cyan-200/80",
    accentText: "text-cyan-700",
  },
  "desert-safari": {
    label: "Desert Safari",
    badgeClass: "bg-orange-50 text-orange-800 border border-orange-200/80",
    accentText: "text-orange-700",
  },
};

interface ReviewRecord {
  id: string;
  tour_id: string;
  reviewer_name: string;
  nationality?: string | null;
  rating: number;
  comment: string;
  approved: boolean;
  created_at: string;
}

export default function AdminDashboardClient({
  initialTours,
  initialBookings,
  userEmail,
}: {
  initialTours: any[];
  initialBookings: any[];
  userEmail: string;
}) {
  const supabase = createClient();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<
    "bookings" | "tours" | "reviews" | "form"
  >("bookings");
  const [bookingFilter, setBookingFilter] = useState<
    "all" | "pending" | "confirmed" | "cancelled"
  >("all");
  const [tourCategoryFilter, setTourCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingTourId, setEditingTourId] = useState<string | null>(null);
  const [tours, setTours] = useState(initialTours);
  const [bookings, setBookings] = useState(initialBookings);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  // Guest Reviews State
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);

  const normalizeCategory = (cat?: string) => {
    if (!cat || cat === "day-tours" || cat === "day-tour") return "city-tour";
    if (cat === "packages") return "package";
    if (cat === "nile-cruises") return "nile-cruise";
    return cat;
  };

  useEffect(() => {
    let active = true;
    async function loadReviews() {
      setReviewsLoading(true);
      setReviewsError(null);
      const { data, error } = await supabase
        .from("tour_reviews")
        .select(
          "id, tour_id, reviewer_name, nationality, rating, comment, approved, created_at",
        )
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        setReviewsError(error.message);
      } else {
        setReviews((data as ReviewRecord[]) || []);
      }
      setReviewsLoading(false);
    }
    loadReviews();
    return () => {
      active = false;
    };
  }, [supabase]);

  // Live Statistics Calculations
  const totalBookings = bookings.length;
  const pendingBookingsCount = bookings.filter(
    (b) => (b.status || "pending") === "pending",
  ).length;
  const confirmedBookingsCount = bookings.filter(
    (b) => b.status === "confirmed",
  ).length;
  const cancelledBookingsCount = bookings.filter(
    (b) => b.status === "cancelled",
  ).length;
  const pendingReviewsCount = reviews.filter((r) => !r.approved).length;

  const activePipelineValue = useMemo(() => {
    return bookings
      .filter((b) => b.status !== "cancelled")
      .reduce((sum, b) => {
        const matchedTour = tours.find((t) => t.id === b.tour_id);
        const unitPrice = Number(matchedTour?.price || 0);
        const adults = Number(b.adults || 1);
        const children = Number(b.children || 0);
        return sum + adults * unitPrice + children * unitPrice * 0.5;
      }, 0);
  }, [bookings, tours]);

  const upcomingTrips = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return [...bookings]
      .filter((b) => b.status !== "cancelled" && b.travel_date >= todayIso)
      .sort((a, b) =>
        String(a.travel_date).localeCompare(String(b.travel_date)),
      )
      .slice(0, 4);
  }, [bookings]);

  const tourMapById = useMemo(() => {
    const map: Record<string, any> = {};
    for (const t of tours) map[t.id] = t;
    return map;
  }, [tours]);

  const totalTours = tours.length;
  const cityToursCount = tours.filter(
    (t) => normalizeCategory(t.category) === "city-tour",
  ).length;
  const packagesCount = tours.filter(
    (t) => normalizeCategory(t.category) === "package",
  ).length;
  const nileCruisesCount = tours.filter(
    (t) => normalizeCategory(t.category) === "nile-cruise",
  ).length;
  const desertSafariCount = tours.filter(
    (t) => normalizeCategory(t.category) === "desert-safari",
  ).length;

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchesStatus =
        bookingFilter === "all" || (b.status || "pending") === bookingFilter;
      if (!matchesStatus) return false;
      if (!normalizedSearch) return true;
      return (
        String(b.full_name || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(b.tour_title || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(b.phone || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(b.email || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(b.travel_date || "")
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });
  }, [bookings, bookingFilter, normalizedSearch]);

  const filteredTours = useMemo(() => {
    return tours.filter((t) => {
      const matchesCat =
        tourCategoryFilter === "all" ||
        normalizeCategory(t.category) === tourCategoryFilter;
      if (!matchesCat) return false;
      if (!normalizedSearch) return true;
      return (
        String(t.title_en || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(t.city || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(t.slug || "")
          .toLowerCase()
          .includes(normalizedSearch)
      );
    });
  }, [tours, tourCategoryFilter, normalizedSearch]);

  const filteredReviews = useMemo(() => {
    if (!normalizedSearch) return reviews;
    return reviews.filter(
      (r) =>
        String(r.reviewer_name || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(r.comment || "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(tourMapById[r.tour_id]?.title_en || "")
          .toLowerCase()
          .includes(normalizedSearch),
    );
  }, [reviews, normalizedSearch, tourMapById]);

  // Shared & Category-Specific Form Fields
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState<
    "city-tour" | "package" | "nile-cruise" | "desert-safari"
  >("city-tour");
  const [city, setCity] = useState("Cairo");
  const [duration, setDuration] = useState("1 Day (8 Hours)");
  const [tourType, setTourType] = useState("Private Tour");
  const [pickupDropoff, setPickupDropoff] = useState("Hotel / Airport");
  const [guideLanguages, setGuideLanguages] = useState(
    "English, Spanish, French",
  );
  const [price, setPrice] = useState(85);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [pricingTiers, setPricingTiers] = useState(
    "Single Person = $150\nFrom 2 to 3 People = $95 per person\nFrom 4 to 10 People = $85 per person\nChild (6 to 11 yrs) = 50% of adult price",
  );

  // Category-specific state
  const [citiesCovered, setCitiesCovered] = useState("Cairo, Aswan & Luxor");
  const [sailingRoute, setSailingRoute] = useState("Aswan to Luxor");
  const [shipClass, setShipClass] = useState("5-Star Deluxe");
  const [shipName, setShipName] = useState("");
  const [activityType, setActivityType] = useState(
    "4x4 Land Cruiser & Desert Camping",
  );

  const [titleEn, setTitleEn] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [descEn, setDescEn] = useState("");

  const [highlightsText, setHighlightsText] = useState("");
  const [includedText, setIncludedText] = useState("");
  const [excludedText, setExcludedText] = useState("");

  const handleCategorySwitch = (
    newCat: "city-tour" | "package" | "nile-cruise" | "desert-safari",
  ) => {
    setCategory(newCat);
    if (editingTourId) return;

    if (newCat === "city-tour") {
      setCity("Cairo");
      setDuration("1 Day (8 Hours)");
      setTourType("Private Tour");
      setPickupDropoff("Hotel / Airport");
      setPrice(85);
    } else if (newCat === "package") {
      setCity("Egypt Multi-City");
      setDuration("6 Days / 5 Nights");
      setCitiesCovered("Cairo, Aswan & Luxor");
      setTourType("Private Guided Package");
      setPickupDropoff("Cairo Airport Meet & Assist");
      setPrice(950);
    } else if (newCat === "nile-cruise") {
      setCity("Aswan & Luxor");
      setSailingRoute("Aswan to Luxor");
      setDuration("4 Days / 3 Nights");
      setShipClass("5-Star Deluxe");
      setShipName("");
      setTourType("Full Board Nile Cruise");
      setPickupDropoff("Aswan Airport / Hotel to Luxor Airport / Hotel");
      setPrice(650);
    } else if (newCat === "desert-safari") {
      setCity("White Desert & Bahariya Oasis");
      setDuration("2 Days / 1 Night Camping");
      setActivityType("4x4 Land Cruiser & Desert Camping");
      setTourType("Private Safari Expedition");
      setPickupDropoff("Cairo or Giza Hotel");
      setPrice(260);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const resetFormForCreate = (
    defaultCategory:
      | "city-tour"
      | "package"
      | "nile-cruise"
      | "desert-safari" = "city-tour",
  ) => {
    setEditingTourId(null);
    setSlug("");
    setUploadedImages([]);
    setTitleEn("");
    setSummaryEn("");
    setDescEn("");
    setGuideLanguages("English, Spanish, French");
    setPricingTiers(
      "Single Person = $150\nFrom 2 to 3 People = $95 per person\nFrom 4 to 10 People = $85 per person\nChild (6 to 11 yrs) = 50% of adult price",
    );
    setHighlightsText(
      "Private Egyptologist Tour Guide\nHassle-free hotel transfers",
    );
    setIncludedText(
      "Hotel pickup and drop-off\nPrivate air-conditioned vehicle\nLicensed Egyptologist guide\nBottled water",
    );
    setExcludedText("Entrance fees to monuments\nPersonal expenses & tipping");
    handleCategorySwitch(defaultCategory);
    setActiveTab("form");
  };

  const startEditingTour = (tour: any) => {
    const normalizedCat = normalizeCategory(tour.category) as
      | "city-tour"
      | "package"
      | "nile-cruise"
      | "desert-safari";
    setEditingTourId(tour.id);
    setSlug(tour.slug || "");
    setCategory(normalizedCat);
    setCity(tour.city || "Cairo");
    setDuration(tour.duration || "");
    setTourType(tour.tour_type || "Private Tour");
    setPickupDropoff(tour.pickup_dropoff || "");
    setGuideLanguages(tour.guide_languages || "English, Spanish, French");
    setPrice(tour.price || 0);
    setCitiesCovered(tour.cities_covered || "");
    setSailingRoute(tour.sailing_route || "Aswan to Luxor");
    setShipClass(tour.ship_class || "5-Star Deluxe");
    setShipName(tour.ship_name || "");
    setActivityType(tour.activity_type || "4x4 Land Cruiser & Desert Camping");
    setUploadedImages(
      Array.isArray(tour.gallery) && tour.gallery.length > 0
        ? tour.gallery
        : tour.cover_image
          ? [tour.cover_image]
          : [],
    );
    setPricingTiers(tour.pricing_tiers || "");
    setTitleEn(tour.title_en || "");
    setSummaryEn(tour.summary_en || "");
    setDescEn(tour.itinerary || tour.description_en || "");
    setHighlightsText(
      Array.isArray(tour.highlights) ? tour.highlights.join("\n") : "",
    );
    setIncludedText(
      Array.isArray(tour.included) ? tour.included.join("\n") : "",
    );
    setExcludedText(
      Array.isArray(tour.excluded) ? tour.excluded.join("\n") : "",
    );
    setActiveTab("form");
  };

  const handleImageFilesChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImages(true);
    const newUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("tour-images")
        .upload(fileName, file);

      if (uploadError) {
        alert(`Failed to upload ${file.name}: ${uploadError.message}`);
        continue;
      }

      const { data: publicUrlData } = supabase.storage
        .from("tour-images")
        .getPublicUrl(fileName);

      if (publicUrlData?.publicUrl) {
        newUrls.push(publicUrlData.publicUrl);
      }
    }

    setUploadedImages((prev) => [...prev, ...newUrls]);
    setUploadingImages(false);
    e.target.value = "";
  };

  const removeUploadedImage = (indexToRemove: number) => {
    setUploadedImages(uploadedImages.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSaveTour = async (e: React.FormEvent) => {
    e.preventDefault();

    if (uploadedImages.length === 0) {
      alert("Please upload at least one image from your PC for this listing.");
      return;
    }

    setSaving(true);

    const formattedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-");

    const resolvedCity =
      category === "package"
        ? citiesCovered || "Egypt Multi-City"
        : category === "nile-cruise"
          ? sailingRoute
          : city;

    const tourPayload = {
      slug: formattedSlug,
      category,
      city: resolvedCity,
      duration,
      tour_type: category === "desert-safari" ? activityType : tourType,
      pickup_dropoff: pickupDropoff,
      guide_languages: guideLanguages,
      cities_covered: category === "package" ? citiesCovered : null,
      sailing_route: category === "nile-cruise" ? sailingRoute : null,
      ship_class: category === "nile-cruise" ? shipClass : null,
      ship_name: category === "nile-cruise" ? shipName : null,
      activity_type: category === "desert-safari" ? activityType : null,
      itinerary: descEn,
      price: Number(price),
      pricing_tiers: pricingTiers,
      cover_image: uploadedImages[0],
      gallery: uploadedImages,
      title_en: titleEn,
      title_es: titleEn,
      title_fr: titleEn,
      summary_en: summaryEn,
      summary_es: summaryEn,
      summary_fr: summaryEn,
      description_en: descEn,
      description_es: descEn,
      description_fr: descEn,
      highlights: highlightsText
        .split("\n")
        .filter((line) => line.trim() !== ""),
      included: includedText.split("\n").filter((line) => line.trim() !== ""),
      excluded: excludedText.split("\n").filter((line) => line.trim() !== ""),
      is_featured: true,
    };

    if (editingTourId) {
      const { data, error } = await supabase
        .from("tours")
        .update(tourPayload)
        .eq("id", editingTourId)
        .select()
        .single();

      setSaving(false);

      if (error) {
        alert("Error updating listing: " + error.message);
        return;
      }

      setTours(tours.map((t) => (t.id === editingTourId ? data : t)));
      setEditingTourId(null);
      setActiveTab("tours");
      router.refresh();
    } else {
      const { data, error } = await supabase
        .from("tours")
        .insert([tourPayload])
        .select()
        .single();

      setSaving(false);

      if (error) {
        alert("Error adding listing: " + error.message);
        return;
      }

      setTours([data, ...tours]);
      setActiveTab("tours");
      router.refresh();
    }
  };

  const handleDeleteTour = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;

    const { error } = await supabase.from("tours").delete().eq("id", id);
    if (!error) {
      setTours(tours.filter((t) => t.id !== id));
      router.refresh();
    }
  };

  const handleBookingStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id);

    if (!error) {
      setBookings(bookings.map((b) => (b.id === id ? { ...b, status } : b)));
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to permanently delete this booking request from the database?",
      )
    ) {
      return;
    }

    const { error } = await supabase.from("bookings").delete().eq("id", id);

    if (error) {
      alert("Error deleting booking: " + error.message);
      return;
    }

    setBookings(bookings.filter((b) => b.id !== id));
    router.refresh();
  };

  const toggleReviewApproval = async (id: string, nextApproved: boolean) => {
    setBusyReviewId(id);
    const { error } = await supabase
      .from("tour_reviews")
      .update({ approved: nextApproved })
      .eq("id", id);

    if (!error) {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, approved: nextApproved } : r)),
      );
    } else {
      setReviewsError(error.message);
    }
    setBusyReviewId(null);
  };

  const handleDeleteReview = async (id: string) => {
    setBusyReviewId(id);
    const { error } = await supabase.from("tour_reviews").delete().eq("id", id);

    if (!error) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } else {
      setReviewsError(error.message);
    }
    setBusyReviewId(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#133B4A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* TOP BENTO HEADER: Brand Workspace + Search + Quick Actions */}
        <div className="bg-[#133B4A] text-white rounded-3xl p-6 sm:p-7 shadow-lg border border-[#C59B3B]/25">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#E5C168] text-[11px] font-extrabold uppercase tracking-widest mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ramess Tours Operations</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Admin <span className="text-[#C59B3B]">Command Center</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-200/80 mt-1">
                Signed in as{" "}
                <strong className="text-white">{userEmail || "Admin"}</strong> •
                Cairo, Luxor, Aswan & Desert Expeditions
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative min-w-[230px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search guest, tour, date..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/95 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#C59B3B]"
                />
              </div>

              <button
                type="button"
                onClick={() => resetFormForCreate("city-tour")}
                className="inline-flex items-center justify-center gap-2 bg-[#C59B3B] hover:bg-[#b58c31] text-[#133B4A] font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-2xl transition-colors cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>New Listing</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-red-600 text-white text-xs font-bold px-4 py-2.5 rounded-2xl transition-colors cursor-pointer border border-white/15"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>

        {/* BENTO OVERVIEW GRID: Booking Pipeline + Active Listings Breakdown + Upcoming Departures */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Card 1: Booking Pipeline & Est. Value (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#133B4A] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#C59B3B]" />
                  <span>Booking Requests Overview</span>
                </h2>
                <span className="text-xs font-extrabold bg-[#FAF9F6] text-[#133B4A] border border-[#E8E2D5] px-3 py-1 rounded-full">
                  Total: {totalBookings}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("bookings");
                    setBookingFilter("pending");
                  }}
                  className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-left hover:border-amber-400 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-amber-800 mb-1">
                    <span className="text-[10px] font-extrabold uppercase">
                      Pending
                    </span>
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-2xl font-extrabold text-amber-950">
                    {pendingBookingsCount}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("bookings");
                    setBookingFilter("confirmed");
                  }}
                  className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200/80 text-left hover:border-emerald-400 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-emerald-800 mb-1">
                    <span className="text-[10px] font-extrabold uppercase">
                      Confirmed
                    </span>
                    <CheckCircle className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-2xl font-extrabold text-emerald-950">
                    {confirmedBookingsCount}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("bookings");
                    setBookingFilter("cancelled");
                  }}
                  className="p-3.5 rounded-2xl bg-red-50/90 border border-red-200/80 text-left hover:border-red-400 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-red-800 mb-1">
                    <span className="text-[10px] font-extrabold uppercase">
                      Cancelled
                    </span>
                    <XCircle className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-2xl font-extrabold text-red-950">
                    {cancelledBookingsCount}
                  </p>
                </button>
              </div>
            </div>

            <div className="pt-3.5 border-t border-[#F0ECE2] flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">
                Active Pipeline Est. Value
              </span>
              <span className="text-base font-extrabold text-[#133B4A]">
                ${activePipelineValue.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Card 2: Listings by Category (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#133B4A]">
                  Published Listings
                </h2>
                <span className="text-xs font-extrabold bg-[#FAF9F6] text-[#133B4A] border border-[#E8E2D5] px-3 py-1 rounded-full">
                  Total: {totalTours}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("tours");
                    setTourCategoryFilter("city-tour");
                  }}
                  className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E2D5] text-left hover:border-[#C59B3B] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-slate-600 mb-1">
                    <span className="text-[11px] font-bold">City Tours</span>
                    <Compass className="w-3.5 h-3.5 text-[#C59B3B]" />
                  </div>
                  <p className="text-xl font-extrabold text-[#133B4A]">
                    {cityToursCount}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("tours");
                    setTourCategoryFilter("package");
                  }}
                  className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E2D5] text-left hover:border-[#C59B3B] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-slate-600 mb-1">
                    <span className="text-[11px] font-bold">Packages</span>
                    <Briefcase className="w-3.5 h-3.5 text-[#133B4A]" />
                  </div>
                  <p className="text-xl font-extrabold text-[#133B4A]">
                    {packagesCount}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("tours");
                    setTourCategoryFilter("nile-cruise");
                  }}
                  className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E2D5] text-left hover:border-[#C59B3B] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-slate-600 mb-1">
                    <span className="text-[11px] font-bold">Nile Cruises</span>
                    <Ship className="w-3.5 h-3.5 text-cyan-700" />
                  </div>
                  <p className="text-xl font-extrabold text-[#133B4A]">
                    {nileCruisesCount}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("tours");
                    setTourCategoryFilter("desert-safari");
                  }}
                  className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E2D5] text-left hover:border-[#C59B3B] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-slate-600 mb-1">
                    <span className="text-[11px] font-bold">Desert Safari</span>
                    <Sun className="w-3.5 h-3.5 text-orange-600" />
                  </div>
                  <p className="text-xl font-extrabold text-[#133B4A]">
                    {desertSafariCount}
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* Card 3: Upcoming Departures Snapshot (3 cols) */}
          <div className="lg:col-span-3 bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#133B4A] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#C59B3B]" />
                  <span>Upcoming Trips</span>
                </h2>
                <span className="text-[11px] font-bold text-[#C59B3B]">
                  {upcomingTrips.length} soon
                </span>
              </div>

              {upcomingTrips.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  No upcoming active departures scheduled yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingTrips.map((trip) => (
                    <div
                      key={trip.id}
                      className="p-2.5 rounded-2xl bg-[#FAF9F6] border border-[#EFEAE0]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#133B4A]">
                        <span className="truncate">{trip.full_name}</span>
                        <span className="text-[#8A6719] shrink-0">
                          {trip.travel_date}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">
                        {trip.tour_title}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("bookings");
              setBookingFilter("all");
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "bookings"
                ? "bg-[#133B4A] text-[#E5C168] shadow-sm"
                : "bg-white text-[#133B4A] border border-[#E8E2D5] hover:border-[#C59B3B]"
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Booking Requests ({bookings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("tours");
              setTourCategoryFilter("all");
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "tours"
                ? "bg-[#133B4A] text-[#E5C168] shadow-sm"
                : "bg-white text-[#133B4A] border border-[#E8E2D5] hover:border-[#C59B3B]"
            }`}
          >
            <span>Manage Listings ({tours.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "reviews"
                ? "bg-[#133B4A] text-[#E5C168] shadow-sm"
                : "bg-white text-[#133B4A] border border-[#E8E2D5] hover:border-[#C59B3B]"
            }`}
          >
            <Star className="w-4 h-4" />
            <span>
              Guest Reviews ({reviews.length})
              {pendingReviewsCount > 0
                ? ` • ${pendingReviewsCount} Pending`
                : ""}
            </span>
          </button>

          <button
            type="button"
            onClick={() => resetFormForCreate("city-tour")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "form" && !editingTourId
                ? "bg-[#C59B3B] text-[#133B4A] shadow-sm"
                : "bg-white text-[#8A6719] border border-[#C59B3B]/40 hover:bg-[#C59B3B]/10"
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add New Listing</span>
          </button>
        </div>

        {/* TAB 1: BOOKING REQUESTS */}
        {activeTab === "bookings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: `All (${totalBookings})` },
                  {
                    id: "pending",
                    label: `New / Pending (${pendingBookingsCount})`,
                  },
                  {
                    id: "confirmed",
                    label: `Confirmed (${confirmedBookingsCount})`,
                  },
                  {
                    id: "cancelled",
                    label: `Cancelled (${cancelledBookingsCount})`,
                  },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setBookingFilter(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                    bookingFilter === pill.id
                      ? "bg-[#C59B3B] text-[#133B4A]"
                      : "bg-white text-slate-600 border border-[#E8E2D5] hover:border-[#C59B3B]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {filteredBookings.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-[#E8E2D5]">
                <p className="text-slate-600 font-semibold">
                  No matching booking requests found.
                </p>
              </div>
            ) : (
              filteredBookings.map((booking) => {
                const cleanCustomerPhone = String(booking.phone || "").replace(
                  /[^0-9]/g,
                  "",
                );
                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E8E2D5] text-[#133B4A]">
                          Lang: {booking.locale}
                        </span>
                        <span
                          className={`text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                            booking.status === "confirmed"
                              ? "bg-emerald-100 text-emerald-800"
                              : booking.status === "cancelled"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {booking.status === "pending"
                            ? "New / Pending"
                            : booking.status}
                        </span>
                        <span className="text-xs text-slate-500">
                          Travel Date:{" "}
                          <strong className="text-[#133B4A]">
                            {booking.travel_date}
                          </strong>
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-[#133B4A]">
                        {booking.tour_title}
                      </h3>

                      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="font-bold text-[#133B4A]">
                          {booking.full_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#C59B3B]" />
                          {booking.phone}
                        </span>
                        {booking.email && booking.email !== "Not provided" && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-[#C59B3B]" />
                            {booking.email}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#C59B3B]" />
                          {booking.adults} Adults, {booking.children} Children
                        </span>
                      </div>

                      {booking.notes && (
                        <p className="text-xs text-slate-600 bg-[#FAF9F6] p-3 rounded-2xl border border-[#EFEAE0]">
                          <strong className="text-[#133B4A]">Notes:</strong>{" "}
                          {booking.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {cleanCustomerPhone && (
                        <a
                          href={`https://wa.me/${cleanCustomerPhone}?text=${encodeURIComponent(
                            `Hello ${booking.full_name}, thank you for contacting Ramess Tours regarding "${booking.tour_title}".`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Reply
                          WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingStatus(booking.id, "confirmed")
                        }
                        className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingStatus(booking.id, "pending")
                        }
                        className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" /> Pending
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleBookingStatus(booking.id, "cancelled")
                        }
                        className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                      {booking.status === "cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: MANAGE LISTINGS BY CATEGORY */}
        {activeTab === "tours" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "all", label: `All (${totalTours})` },
                { id: "city-tour", label: `City Tours (${cityToursCount})` },
                { id: "package", label: `Packages (${packagesCount})` },
                {
                  id: "nile-cruise",
                  label: `Nile Cruises (${nileCruisesCount})`,
                },
                {
                  id: "desert-safari",
                  label: `Desert Safari (${desertSafariCount})`,
                },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setTourCategoryFilter(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                    tourCategoryFilter === pill.id
                      ? "bg-[#C59B3B] text-[#133B4A]"
                      : "bg-white text-slate-600 border border-[#E8E2D5] hover:border-[#C59B3B]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTours.map((tour) => {
                const normCat = normalizeCategory(tour.category);
                const meta = CATEGORY_META[normCat] || {
                  label: normCat,
                  badgeClass: "bg-slate-100 text-slate-700",
                  accentText: "text-[#133B4A]",
                };

                return (
                  <div
                    key={tour.id}
                    className="bg-white rounded-3xl overflow-hidden border border-[#E8E2D5] shadow-xs flex flex-col"
                  >
                    <img
                      src={tour.cover_image}
                      alt={tour.title_en}
                      className="h-44 w-full object-cover"
                    />
                    <div className="p-5 flex-grow flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {tour.city} • {tour.duration}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-[#133B4A] mt-2 mb-2">
                          {tour.title_en}
                        </h3>
                      </div>
                      <div className="pt-4 border-t border-[#F0ECE2] flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#133B4A]">
                          From ${tour.price}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditingTour(tour)}
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#133B4A] bg-[#C59B3B]/20 hover:bg-[#C59B3B]/35 px-3 py-1.5 rounded-xl cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTour(tour.id)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-xl cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: GUEST REVIEWS MODERATION */}
        {activeTab === "reviews" && (
          <div className="bg-white rounded-3xl border border-[#E8E2D5] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#133B4A]">
                  Guest Reviews Moderation
                </h2>
                <p className="text-xs text-slate-500">
                  Approve traveler reviews to feature them on tour pages and in
                  the homepage carousel.
                </p>
              </div>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#E8E2D5] text-[#133B4A]">
                {pendingReviewsCount} Pending
              </span>
            </div>

            {reviewsError && (
              <p className="mb-4 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                Error loading reviews: {reviewsError}
              </p>
            )}

            {reviewsLoading ? (
              <p className="text-sm text-slate-500">Loading reviews...</p>
            ) : filteredReviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No guest reviews match your filter.
              </p>
            ) : (
              <div className="divide-y divide-[#F0ECE2]">
                {filteredReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-[#133B4A]">
                          {rev.reviewer_name}
                          {rev.nationality ? ` (${rev.nationality})` : ""}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-[#8A6719]">
                          <Star className="w-3.5 h-3.5 fill-[#C59B3B] text-[#C59B3B]" />
                          {rev.rating}/5
                        </span>
                        {rev.approved ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" />
                            Pending
                          </span>
                        )}
                      </div>
                      {tourMapById[rev.tour_id]?.title_en && (
                        <p className="text-xs font-semibold text-slate-500">
                          Tour: {tourMapById[rev.tour_id].title_en}
                        </p>
                      )}
                      <p className="text-sm text-slate-700">{rev.comment}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyReviewId === rev.id}
                        onClick={() =>
                          toggleReviewApproval(rev.id, !rev.approved)
                        }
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
                        disabled={busyReviewId === rev.id}
                        onClick={() => handleDeleteReview(rev.id)}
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
        )}

        {/* TAB 4: ADD OR EDIT FORM WITH 4-CATEGORY SELECTOR */}
        {activeTab === "form" && (
          <form
            onSubmit={handleSaveTour}
            className="bg-white rounded-3xl p-6 md:p-8 border border-[#E8E2D5] shadow-xs space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-[#133B4A]">
                  {editingTourId ? "Edit Listing" : "Create New Listing"}
                </h2>
                <p className="text-xs text-[#133B4A] font-semibold flex items-center gap-1.5 mt-1">
                  <Globe className="w-4 h-4 text-[#C59B3B]" />
                  <span>
                    Step 1: Choose Category below — Step 2: Fill in details once
                    in English.
                  </span>
                </p>
              </div>
              {editingTourId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTourId(null);
                    setActiveTab("tours");
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-[#133B4A] underline cursor-pointer self-start"
                >
                  Cancel Editing
                </button>
              )}
            </div>

            {/* 4-CATEGORY VISUAL SELECTOR */}
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#133B4A] mb-2">
                Select Category *
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  {
                    id: "city-tour",
                    label: "City Tours",
                    sub: "Cairo, Luxor, Aswan, Hurghada, Alex",
                    icon: Compass,
                  },
                  {
                    id: "package",
                    label: "Packages",
                    sub: "Multi-day Egypt holidays",
                    icon: Briefcase,
                  },
                  {
                    id: "nile-cruise",
                    label: "Nile Cruises",
                    sub: "Luxor & Aswan river cruises",
                    icon: Ship,
                  },
                  {
                    id: "desert-safari",
                    label: "Desert Safari",
                    sub: "White Desert, Siwa & Quad",
                    icon: Sun,
                  },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        handleCategorySwitch(
                          cat.id as
                            | "city-tour"
                            | "package"
                            | "nile-cruise"
                            | "desert-safari",
                        )
                      }
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#C59B3B] bg-[#FAF9F6] shadow-xs"
                          : "border-[#E8E2D5] bg-white hover:border-[#C59B3B]/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon
                          className={`w-4 h-4 ${isSelected ? "text-[#C59B3B]" : "text-slate-500"}`}
                        />
                        <span className="text-sm font-extrabold text-[#133B4A]">
                          {cat.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{cat.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multi-Image Upload from PC */}
            <div className="bg-[#FAF9F6] border-2 border-dashed border-[#DFD7C5] rounded-2xl p-6">
              <label className="block text-sm font-extrabold text-[#133B4A] mb-1">
                Photos (Upload Multiple Images from Your PC) *
              </label>
              <p className="text-xs text-slate-500 mb-4">
                The first image is the main Cover Image; all images appear in
                the gallery carousel.
              </p>

              <label className="inline-flex items-center gap-2 bg-[#133B4A] hover:bg-[#C59B3B] text-white hover:text-[#133B4A] font-bold text-xs px-5 py-3 rounded-xl cursor-pointer transition-colors">
                {uploadingImages ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading images...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Add Images from PC</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingImages}
                  onChange={handleImageFilesChange}
                  className="hidden"
                />
              </label>

              {uploadedImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 mt-5">
                  {uploadedImages.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl overflow-hidden border border-[#E8E2D5] h-24 bg-white"
                    >
                      <img
                        src={url}
                        alt={`Uploaded ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-[#C59B3B] text-[#133B4A] text-[10px] font-extrabold px-2 py-0.5 rounded">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeUploadedImage(idx)}
                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CATEGORY-SPECIFIC & CORE SPECIFICATIONS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL Slug (no spaces) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. giza-pyramids-full-day"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              {category === "city-tour" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      City *
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="Cairo">Cairo</option>
                      <option value="Luxor">Luxor</option>
                      <option value="Aswan">Aswan</option>
                      <option value="Hurghada">Hurghada</option>
                      <option value="Alexandria">Alexandria</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Duration *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 1 Day (8 Hours)"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                </>
              )}

              {category === "package" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Package Duration (Days / Nights) *
                    </label>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="2 Days / 1 Night">2 Days / 1 Night</option>
                      <option value="3 Days / 2 Nights">
                        3 Days / 2 Nights
                      </option>
                      <option value="4 Days / 3 Nights">
                        4 Days / 3 Nights
                      </option>
                      <option value="5 Days / 4 Nights">
                        5 Days / 4 Nights
                      </option>
                      <option value="6 Days / 5 Nights">
                        6 Days / 5 Nights
                      </option>
                      <option value="7 Days / 6 Nights">
                        7 Days / 6 Nights
                      </option>
                      <option value="8 Days / 7 Nights">
                        8 Days / 7 Nights
                      </option>
                      <option value="10 Days / 9 Nights">
                        10 Days / 9 Nights
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cities Covered *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cairo, Aswan & Luxor"
                      value={citiesCovered}
                      onChange={(e) => setCitiesCovered(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                </>
              )}

              {category === "nile-cruise" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Sailing Route *
                    </label>
                    <select
                      value={sailingRoute}
                      onChange={(e) => setSailingRoute(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="Aswan to Luxor">Aswan to Luxor</option>
                      <option value="Luxor to Aswan">Luxor to Aswan</option>
                      <option value="Luxor to Aswan & Back (Round Trip)">
                        Luxor to Aswan & Back (Round Trip)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cruise Duration *
                    </label>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="4 Days / 3 Nights">
                        4 Days / 3 Nights
                      </option>
                      <option value="5 Days / 4 Nights">
                        5 Days / 4 Nights
                      </option>
                      <option value="8 Days / 7 Nights">
                        8 Days / 7 Nights
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ship Class / Rating *
                    </label>
                    <select
                      value={shipClass}
                      onChange={(e) => setShipClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="5-Star Standard">5-Star Standard</option>
                      <option value="5-Star Deluxe">5-Star Deluxe</option>
                      <option value="5-Star Luxury">5-Star Luxury</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cruise Ship Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MS Mayfair / MS Farah"
                      value={shipName}
                      onChange={(e) => setShipName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                </>
              )}

              {category === "desert-safari" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Desert Destination / Departure City *
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="White Desert & Bahariya Oasis">
                        White Desert & Bahariya Oasis
                      </option>
                      <option value="Siwa Oasis">Siwa Oasis</option>
                      <option value="Hurghada Desert">Hurghada Desert</option>
                      <option value="Giza Pyramids Desert">
                        Giza Pyramids Desert
                      </option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Safari Duration *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 2 Days / 1 Night Camping"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Vehicle / Activity Type *
                    </label>
                    <select
                      value={activityType}
                      onChange={(e) => setActivityType(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      <option value="4x4 Land Cruiser & Desert Camping">
                        4x4 Land Cruiser & Desert Camping
                      </option>
                      <option value="Quad Bike / ATV">Quad Bike / ATV</option>
                      <option value="Camel Ride">Camel Ride</option>
                      <option value="Overnight Bedouin Camp">
                        Overnight Bedouin Camp
                      </option>
                    </select>
                  </div>
                </>
              )}

              {category !== "desert-safari" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tour / Board Type *
                  </label>
                  <input
                    type="text"
                    required
                    value={tourType}
                    onChange={(e) => setTourType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pick up & Drop off *
                </label>
                <input
                  type="text"
                  required
                  value={pickupDropoff}
                  onChange={(e) => setPickupDropoff(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Guide Languages *
                </label>
                <input
                  type="text"
                  required
                  value={guideLanguages}
                  onChange={(e) => setGuideLanguages(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Starting From Price (USD) *
                </label>
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            {/* Group Pricing Tiers */}
            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Prices Quoted Per Person in USD (One per line)
              </label>
              <textarea
                rows={4}
                value={pricingTiers}
                onChange={(e) => setPricingTiers(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            {/* Title, Overview & Day-by-Day Itinerary */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Short Overview *
                </label>
                <textarea
                  rows={2}
                  required
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {category === "city-tour"
                    ? "Full Description & Tour Program *"
                    : "Day-by-Day / Trip Itinerary *"}
                </label>
                <textarea
                  rows={7}
                  required
                  placeholder={
                    category === "city-tour"
                      ? "Describe the itinerary and sites visited..."
                      : "Day 1: Arrival & transfer...\nDay 2: Guided sightseeing..."
                  }
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            {/* Highlights, Included & Excluded */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Highlights (One bullet per line)
                </label>
                <textarea
                  rows={5}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  What&apos;s Included (One item per line)
                </label>
                <textarea
                  rows={5}
                  value={includedText}
                  onChange={(e) => setIncludedText(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  What&apos;s Excluded (One item per line)
                </label>
                <textarea
                  rows={5}
                  value={excludedText}
                  onChange={(e) => setExcludedText(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || uploadingImages}
              className="bg-[#C59B3B] hover:bg-[#b58c31] disabled:opacity-50 text-[#133B4A] font-extrabold text-sm px-8 py-3.5 rounded-xl shadow-md cursor-pointer"
            >
              {saving
                ? "Saving Changes..."
                : editingTourId
                  ? "Update Listing Now"
                  : "Publish Listing Now"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
