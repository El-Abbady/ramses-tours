"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/routing";
import {
  LayoutDashboard,
  CalendarCheck,
  Compass,
  Star,
  Plus,
  Search,
  Bell,
  LogOut,
  Users,
  Wallet,
  TrendingUp,
  TrendingDown,
  Phone,
  Mail,
  CheckCircle,
  Clock,
  XCircle,
  Trash2,
  Pencil,
  Upload,
  Loader2,
  X,
  MessageCircle,
  Ship,
  Briefcase,
  Sun,
  Globe,
  Check,
  CheckCircle2,
  ArrowRight,
  Menu,
  ExternalLink,
} from "lucide-react";

const CATEGORY_META: Record<
  string,
  { label: string; badgeClass: string; barColor: string }
> = {
  "city-tour": {
    label: "City Tour",
    badgeClass: "bg-[#C59B3B]/15 text-[#8A6719] border border-[#C59B3B]/30",
    barColor: "from-[#C59B3B] to-[#E2BE6B]",
  },
  package: {
    label: "Package",
    badgeClass: "bg-[#133B4A]/10 text-[#133B4A] border border-[#133B4A]/20",
    barColor: "from-[#133B4A] to-[#26647B]",
  },
  "nile-cruise": {
    label: "Nile Cruise",
    badgeClass: "bg-cyan-50 text-cyan-800 border border-cyan-200/80",
    barColor: "from-cyan-600 to-cyan-400",
  },
  "desert-safari": {
    label: "Desert Safari",
    badgeClass: "bg-orange-50 text-orange-800 border border-orange-200/80",
    barColor: "from-amber-600 to-amber-400",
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

type NavSection = "overview" | "bookings" | "tours" | "reviews" | "form";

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

  const [activeNav, setActiveNav] = useState<NavSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chartMode, setChartMode] = useState<"monthly" | "category">("monthly");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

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

  // Reviews State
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

  // Metrics & Derived Data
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

  const tourMapById = useMemo(() => {
    const map: Record<string, any> = {};
    for (const t of tours) map[t.id] = t;
    return map;
  }, [tours]);

  const estimateBookingAmount = (b: any) => {
    const matchedTour = tourMapById[b.tour_id];
    const unitPrice = Number(matchedTour?.price || 0);
    const adults = Number(b.adults || 1);
    const children = Number(b.children || 0);
    return adults * unitPrice + children * unitPrice * 0.5;
  };

  const totalPipelineRevenue = useMemo(() => {
    return bookings
      .filter((b) => b.status !== "cancelled")
      .reduce((sum, b) => sum + estimateBookingAmount(b), 0);
  }, [bookings, tourMapById]);

  const totalTravelersCount = useMemo(() => {
    return bookings
      .filter((b) => b.status !== "cancelled")
      .reduce(
        (sum, b) => sum + Number(b.adults || 1) + Number(b.children || 0),
        0,
      );
  }, [bookings]);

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

  // Chart Data (Last 7 Months vs By Tour Category)
  const chartBars = useMemo(() => {
    if (chartMode === "category") {
      const cats = [
        { key: "city-tour", label: "City Tours" },
        { key: "package", label: "Packages" },
        { key: "nile-cruise", label: "Cruises" },
        { key: "desert-safari", label: "Safari" },
      ];
      return cats.map((c) => {
        const matchingBookings = bookings.filter((b) => {
          const t = tourMapById[b.tour_id];
          return normalizeCategory(t?.category) === c.key;
        });
        const listingsCount = tours.filter(
          (t) => normalizeCategory(t.category) === c.key,
        ).length;
        const revenue = matchingBookings
          .filter((b) => b.status !== "cancelled")
          .reduce((sum, b) => sum + estimateBookingAmount(b), 0);
        return {
          label: c.label,
          value: matchingBookings.length || listingsCount,
          displayBadge:
            revenue > 0
              ? `$${revenue.toLocaleString()}`
              : `${listingsCount} tours`,
          subLabel: `${matchingBookings.length} bookings`,
        };
      });
    }

    // Last 7 months rolling
    const now = new Date();
    const months: {
      key: string;
      label: string;
      value: number;
      displayBadge: string;
      subLabel: string;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short" });
      const monthBookings = bookings.filter((b) => {
        const dateStr = String(b.created_at || b.travel_date || "");
        return dateStr.startsWith(ym);
      });
      const rev = monthBookings
        .filter((b) => b.status !== "cancelled")
        .reduce((sum, b) => sum + estimateBookingAmount(b), 0);

      months.push({
        key: ym,
        label,
        value: monthBookings.length,
        displayBadge:
          rev > 0 ? `$${rev.toLocaleString()}` : `${monthBookings.length} req`,
        subLabel: `${monthBookings.length} inquiries`,
      });
    }
    return months;
  }, [chartMode, bookings, tours, tourMapById]);

  const maxChartValue = Math.max(...chartBars.map((b) => b.value), 1);

  const popularTours = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of bookings) {
      if (b.tour_id) counts[b.tour_id] = (counts[b.tour_id] || 0) + 1;
    }
    return [...tours]
      .sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0))
      .slice(0, 5);
  }, [tours, bookings]);

  const recentGuests = useMemo(() => {
    const seen = new Set<string>();
    const list: any[] = [];
    for (const b of bookings) {
      const name = String(b.full_name || "").trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      list.push(b);
      if (list.length >= 5) break;
    }
    return list;
  }, [bookings]);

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

  // Form State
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
    setActiveNav("form");
    setMobileMenuOpen(false);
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
    setActiveNav("form");
    setMobileMenuOpen(false);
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
      setActiveNav("tours");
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
      setActiveNav("tours");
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

  const pageHeading =
    activeNav === "overview"
      ? "Dashboard"
      : activeNav === "bookings"
        ? "Booking Requests"
        : activeNav === "tours"
          ? "Tours & Packages"
          : activeNav === "reviews"
            ? "Guest Reviews"
            : editingTourId
              ? "Edit Listing"
              : "Create New Listing";

  const sidebarItems: {
    id: NavSection;
    label: string;
    icon: any;
    badge?: number;
  }[] = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "bookings",
      label: "Bookings",
      icon: CalendarCheck,
      badge: pendingBookingsCount > 0 ? pendingBookingsCount : undefined,
    },
    {
      id: "tours",
      label: "Tours & Listings",
      icon: Compass,
      badge: totalTours,
    },
    {
      id: "reviews",
      label: "Guest Reviews",
      icon: Star,
      badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        {/* Brand Emblem */}
        <div className="flex items-center gap-3 px-2 py-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-[#133B4A] border border-[#C59B3B]/50 flex items-center justify-center p-1.5 shadow-xs shrink-0">
            <img
              src="/icon.png"
              alt="Ramess Tours"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-wide text-[#133B4A] truncate">
              RAMESS <span className="text-[#C59B3B]">ADMIN</span>
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              Egypt Travel Hub
            </p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="space-y-1.5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-white text-[#133B4A] shadow-sm border border-[#E6DFD2]"
                    : "text-slate-600 hover:bg-white/60 hover:text-[#133B4A]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${isActive ? "text-[#C59B3B]" : "text-slate-500"}`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                      isActive
                        ? "bg-[#133B4A] text-[#E5C168]"
                        : "bg-slate-200/80 text-slate-700"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Category Shortcuts */}
        <div className="mt-7 pt-5 border-t border-[#E8E2D5]">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
            Categories
          </p>
          <div className="space-y-1">
            {[
              { id: "city-tour", label: "City Tours", count: cityToursCount },
              { id: "package", label: "Packages", count: packagesCount },
              {
                id: "nile-cruise",
                label: "Nile Cruises",
                count: nileCruisesCount,
              },
              {
                id: "desert-safari",
                label: "Desert Safari",
                count: desertSafariCount,
              },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setTourCategoryFilter(cat.id);
                  setActiveNav("tours");
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white/70 hover:text-[#133B4A] cursor-pointer"
              >
                <span>{cat.label}</span>
                <span className="text-[11px] font-bold text-slate-400">
                  {cat.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sidebar Footer Controls */}
      <div className="pt-4 border-t border-[#E8E2D5] space-y-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-white/80 hover:bg-white border border-[#E8E2D5] text-xs font-bold text-[#133B4A] transition-colors"
        >
          <span>View Live Website</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#C59B3B]" />
        </a>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#133B4A] hover:bg-red-600 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#133B4A] p-2 sm:p-4 lg:p-6">
      {/* OUTER APP SHELL (Rounded Bento Frame matching Reference Layout) */}
      <div className="max-w-[1440px] mx-auto bg-[#FAF9F6] rounded-[28px] border border-[#E5DEC9] shadow-xl overflow-hidden flex min-h-[84vh]">
        {/* DESKTOP LEFT SIDEBAR */}
        <aside className="hidden lg:block w-64 shrink-0 bg-[#F3EFE6] border-r border-[#E8E2D5]">
          {renderSidebarContent()}
        </aside>

        {/* MOBILE SIDEBAR OVERLAY */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-[#F3EFE6] h-full shadow-2xl z-10">
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* RIGHT MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* TOP HEADER BAR */}
          <header className="px-5 sm:px-8 py-5 border-b border-[#EFEAE0] flex flex-wrap items-center justify-between gap-4 bg-[#FAF9F6]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2.5 rounded-xl bg-white border border-[#E8E2D5] text-[#133B4A] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#133B4A]">
                  {pageHeading}
                </h1>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Signed in as {userEmail}
                </p>
              </div>
            </div>

            {/* Search + Create CTA + Notification + Avatar */}
            <div className="flex items-center gap-2.5 sm:gap-3 flex-1 sm:flex-initial justify-end">
              <div className="relative flex-1 sm:w-64 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search anything..."
                  className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs sm:text-sm text-[#133B4A] placeholder:text-slate-400 focus:outline-none focus:border-[#C59B3B]"
                />
              </div>

              <button
                type="button"
                onClick={() => resetFormForCreate("city-tour")}
                className="inline-flex items-center gap-1.5 bg-[#133B4A] hover:bg-[#C59B3B] text-white hover:text-[#133B4A] font-extrabold text-xs sm:text-sm px-4 sm:px-5 py-2.5 rounded-full transition-colors cursor-pointer shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Create</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingFilter("pending");
                  setActiveNav("bookings");
                }}
                title={`${pendingBookingsCount} pending bookings`}
                className="relative w-10 h-10 rounded-full bg-white border border-[#E6DFD2] flex items-center justify-center text-[#133B4A] hover:border-[#C59B3B] cursor-pointer shrink-0"
              >
                <Bell className="w-4 h-4" />
                {pendingBookingsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#C59B3B] text-[#133B4A] text-[10px] font-extrabold flex items-center justify-center">
                    {pendingBookingsCount}
                  </span>
                )}
              </button>

              <div
                title={userEmail}
                className="w-10 h-10 rounded-full bg-[#133B4A] text-[#E5C168] font-extrabold text-xs flex items-center justify-center border-2 border-[#C59B3B]/60 shrink-0"
              >
                {(userEmail || "RT").slice(0, 2).toUpperCase()}
              </div>
            </div>
          </header>

          {/* MAIN WORKSPACE BODY */}
          <main className="p-5 sm:p-7 flex-1">
            {/* ===================================================== */}
            {/* VIEW 1: OVERVIEW (Bento KPIs + Charts + Right Rail)   */}
            {/* ===================================================== */}
            {activeNav === "overview" && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* CENTER ANALYTICS COLUMN (8 cols) */}
                <div className="xl:col-span-8 space-y-6">
                  {/* OVERVIEW CARD (2 KPIs + Recent Travelers Strip) */}
                  <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs">
                    <div className="flex items-center justify-between mb-5">
                      <h2 className="text-base font-extrabold text-[#133B4A]">
                        Overview
                      </h2>
                      <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#FAF9F6] border border-[#E8E2D5] text-slate-600">
                        All Time Live Data
                      </span>
                    </div>

                    {/* 2 Main KPI Sub-cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                      {/* KPI 1: Travelers / Inquiries */}
                      <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#EAE4D7] shadow-2xs">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-2">
                          <Users className="w-4 h-4 text-[#133B4A]" />
                          <span>Total Inquiries & Guests</span>
                        </div>
                        <div className="flex items-baseline gap-3">
                          <span className="text-3xl sm:text-4xl font-extrabold text-[#133B4A]">
                            {totalBookings}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                            <TrendingUp className="w-3 h-3" />
                            {totalTravelersCount} pax
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          {confirmedBookingsCount} confirmed •{" "}
                          {pendingBookingsCount} pending review
                        </p>
                      </div>

                      {/* KPI 2: Estimated Pipeline Balance */}
                      <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#EAE4D7] shadow-2xs">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 mb-2">
                          <Wallet className="w-4 h-4 text-[#C59B3B]" />
                          <span>Active Booking Value</span>
                        </div>
                        <div className="flex items-baseline gap-3">
                          <span className="text-3xl sm:text-4xl font-extrabold text-[#133B4A]">
                            ${totalPipelineRevenue.toLocaleString()}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#C59B3B]/15 text-[#8A6719]">
                            {totalTours} tours
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          Excluding {cancelledBookingsCount} cancelled request
                          {cancelledBookingsCount === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>

                    {/* Recent Travelers Avatar Strip */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-xs font-extrabold text-[#133B4A]">
                            {pendingBookingsCount > 0
                              ? `${pendingBookingsCount} booking inquiry awaiting reply`
                              : "Recent traveler inquiries"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Click any traveler to view or reply on WhatsApp
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 overflow-x-auto pb-1">
                        {recentGuests.map((guest) => (
                          <button
                            key={guest.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery(guest.full_name);
                              setActiveNav("bookings");
                            }}
                            className="flex flex-col items-center gap-1.5 group cursor-pointer shrink-0"
                          >
                            <div className="w-12 h-12 rounded-full bg-[#133B4A] text-[#E5C168] font-extrabold text-sm flex items-center justify-center border-2 border-[#C59B3B]/40 group-hover:border-[#C59B3B] transition-all">
                              {String(guest.full_name || "G")
                                .split(" ")
                                .map((n: string) => n[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase()}
                            </div>
                            <span className="text-[11px] font-bold text-slate-700 max-w-[72px] truncate">
                              {String(guest.full_name || "").split(" ")[0]}
                            </span>
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setActiveNav("bookings");
                          }}
                          className="flex flex-col items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <div className="w-12 h-12 rounded-full bg-[#FAF9F6] hover:bg-[#133B4A] text-[#133B4A] hover:text-white border border-[#E5DEC9] flex items-center justify-center transition-colors">
                            <ArrowRight className="w-4 h-4" />
                          </div>
                          <span className="text-[11px] font-bold text-slate-500">
                            View all
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ANALYTICS BAR CHART CARD (Bookings & Revenue Chart) */}
                  <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                      <div>
                        <h2 className="text-base font-extrabold text-[#133B4A]">
                          Bookings & Demand Analytics
                        </h2>
                        <p className="text-xs text-slate-500">
                          Hover any bar to inspect inquiry volume and value
                        </p>
                      </div>

                      <div className="inline-flex rounded-full bg-[#FAF9F6] p-1 border border-[#E8E2D5]">
                        <button
                          type="button"
                          onClick={() => setChartMode("monthly")}
                          className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                            chartMode === "monthly"
                              ? "bg-[#133B4A] text-white"
                              : "text-slate-600 hover:text-[#133B4A]"
                          }`}
                        >
                          Last 7 Months
                        </button>
                        <button
                          type="button"
                          onClick={() => setChartMode("category")}
                          className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                            chartMode === "category"
                              ? "bg-[#133B4A] text-white"
                              : "text-slate-600 hover:text-[#133B4A]"
                          }`}
                        >
                          By Category
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                      {/* Left Big Stat Callout */}
                      <div className="md:col-span-4 space-y-2">
                        <p className="text-3xl sm:text-4xl font-extrabold text-[#133B4A]">
                          ${totalPipelineRevenue.toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Estimated booking value across{" "}
                          <strong className="text-[#133B4A]">
                            {totalBookings - cancelledBookingsCount}
                          </strong>{" "}
                          active inquiries.
                        </p>
                        <div className="pt-2 flex flex-wrap gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                            {confirmedBookingsCount} Confirmed
                          </span>
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800">
                            {pendingBookingsCount} Pending
                          </span>
                        </div>
                      </div>

                      {/* Interactive Vertical Bar Chart */}
                      <div className="md:col-span-8">
                        <div className="h-52 flex items-end justify-between gap-2.5 sm:gap-4 pt-8 px-2 border-b border-[#EFEAE0]">
                          {chartBars.map((bar, idx) => {
                            const heightPct = Math.max(
                              16,
                              Math.round((bar.value / maxChartValue) * 100),
                            );
                            const isHighlighted =
                              hoveredBarIdx === idx ||
                              (hoveredBarIdx === null &&
                                bar.value === maxChartValue &&
                                bar.value > 0);

                            return (
                              <div
                                key={bar.label}
                                onMouseEnter={() => setHoveredBarIdx(idx)}
                                onMouseLeave={() => setHoveredBarIdx(null)}
                                className="flex-1 flex flex-col items-center h-full justify-end group relative"
                              >
                                {/* Floating Dark Tooltip Pill */}
                                <div
                                  className={`mb-2 px-2 py-1 rounded-lg bg-[#133B4A] text-white text-[10px] font-extrabold whitespace-nowrap shadow-sm transition-all ${
                                    isHighlighted
                                      ? "opacity-100 translate-y-0"
                                      : "opacity-0 translate-y-1 pointer-events-none"
                                  }`}
                                >
                                  {bar.displayBadge}
                                </div>

                                {/* Bar Pillar */}
                                <div
                                  style={{ height: `${heightPct}%` }}
                                  className={`w-full max-w-[44px] rounded-t-2xl transition-all duration-300 ${
                                    isHighlighted
                                      ? "bg-gradient-to-t from-[#133B4A] via-[#1C556A] to-[#C59B3B] shadow-md"
                                      : "bg-[#EAE4D7] hover:bg-[#C59B3B]/60"
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>

                        {/* X-Axis Labels */}
                        <div className="flex items-center justify-between gap-2.5 sm:gap-4 px-2 pt-2.5">
                          {chartBars.map((bar) => (
                            <div
                              key={bar.label}
                              className="flex-1 text-center text-[11px] font-bold text-slate-600 truncate"
                            >
                              {bar.label}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT SIDE RAIL (4 cols: Popular Tours + Recent Reviews) */}
                <div className="xl:col-span-4 space-y-6">
                  {/* POPULAR TOURS & PACKAGES CARD */}
                  <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-extrabold text-[#133B4A]">
                        Popular Tours
                      </h2>
                      <span className="text-[11px] font-bold text-[#C59B3B]">
                        Top {popularTours.length}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {popularTours.map((tour) => {
                        const normCat = normalizeCategory(tour.category);
                        const meta = CATEGORY_META[normCat] || {
                          label: normCat,
                          badgeClass: "bg-slate-100 text-slate-700",
                          barColor: "",
                        };
                        return (
                          <button
                            key={tour.id}
                            type="button"
                            onClick={() => startEditingTour(tour)}
                            className="w-full p-2.5 rounded-2xl hover:bg-[#FAF9F6] border border-transparent hover:border-[#E8E2D5] flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={tour.cover_image}
                                alt={tour.title_en}
                                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#E8E2D5]"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-[#133B4A] truncate">
                                  {tour.title_en}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {tour.city}
                                </p>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-xs font-extrabold text-[#133B4A]">
                                ${tour.price}
                              </p>
                              <span
                                className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveNav("tours")}
                      className="mt-4 w-full py-2.5 rounded-full border border-[#E2DBD0] hover:border-[#133B4A] text-xs font-extrabold text-[#133B4A] transition-colors cursor-pointer"
                    >
                      All listings ({totalTours})
                    </button>
                  </div>

                  {/* RECENT GUEST REVIEWS CARD */}
                  <div className="bg-white rounded-3xl p-6 border border-[#E8E2D5] shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-extrabold text-[#133B4A]">
                        Guest Reviews
                      </h2>
                      {pendingReviewsCount > 0 && (
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          {pendingReviewsCount} pending
                        </span>
                      )}
                    </div>

                    {reviewsLoading ? (
                      <p className="text-xs text-slate-500">
                        Loading reviews...
                      </p>
                    ) : reviews.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No guest reviews submitted yet.
                      </p>
                    ) : (
                      <div className="space-y-3.5">
                        {reviews.slice(0, 3).map((rev) => (
                          <div
                            key={rev.id}
                            className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#EFEAE0]"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-extrabold text-[#133B4A] truncate">
                                {rev.reviewer_name}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#8A6719] shrink-0">
                                <Star className="w-3 h-3 fill-[#C59B3B] text-[#C59B3B]" />
                                {rev.rating}/5
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {rev.comment}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveNav("reviews")}
                      className="mt-4 w-full py-2.5 rounded-full border border-[#E2DBD0] hover:border-[#133B4A] text-xs font-extrabold text-[#133B4A] transition-colors cursor-pointer"
                    >
                      Manage reviews ({reviews.length})
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ===================================================== */}
            {/* VIEW 2: BOOKING REQUESTS                              */}
            {/* ===================================================== */}
            {activeNav === "bookings" && (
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
                      className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                        bookingFilter === pill.id
                          ? "bg-[#133B4A] text-[#E5C168]"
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
                    const cleanCustomerPhone = String(
                      booking.phone || "",
                    ).replace(/[^0-9]/g, "");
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
                            {booking.email &&
                              booking.email !== "Not provided" && (
                                <span className="flex items-center gap-1">
                                  <Mail className="w-3.5 h-3.5 text-[#C59B3B]" />
                                  {booking.email}
                                </span>
                              )}
                            <span className="flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-[#C59B3B]" />
                              {booking.adults} Adults, {booking.children}{" "}
                              Children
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

            {/* ===================================================== */}
            {/* VIEW 3: MANAGE LISTINGS BY CATEGORY                   */}
            {/* ===================================================== */}
            {activeNav === "tours" && (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "all", label: `All (${totalTours})` },
                    {
                      id: "city-tour",
                      label: `City Tours (${cityToursCount})`,
                    },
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
                      className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                        tourCategoryFilter === pill.id
                          ? "bg-[#133B4A] text-[#E5C168]"
                          : "bg-white text-slate-600 border border-[#E8E2D5] hover:border-[#C59B3B]"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {filteredTours.map((tour) => {
                    const normCat = normalizeCategory(tour.category);
                    const meta = CATEGORY_META[normCat] || {
                      label: normCat,
                      badgeClass: "bg-slate-100 text-slate-700",
                      barColor: "",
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

            {/* ===================================================== */}
            {/* VIEW 4: GUEST REVIEWS MODERATION                      */}
            {/* ===================================================== */}
            {activeNav === "reviews" && (
              <div className="bg-white rounded-3xl border border-[#E8E2D5] p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#133B4A]">
                      Guest Reviews Moderation
                    </h2>
                    <p className="text-xs text-slate-500">
                      Approve traveler reviews to feature them on tour pages and
                      in the homepage carousel.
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
                          <p className="text-sm text-slate-700">
                            {rev.comment}
                          </p>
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
                            <span>
                              {rev.approved ? "Unapprove" : "Approve"}
                            </span>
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

            {/* ===================================================== */}
            {/* VIEW 5: ADD OR EDIT TOUR FORM                         */}
            {/* ===================================================== */}
            {activeNav === "form" && (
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
                        Step 1: Choose Category below — Step 2: Fill in details
                        once in English.
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTourId(null);
                      setActiveNav("tours");
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-[#133B4A] underline cursor-pointer self-start"
                  >
                    Cancel & Return
                  </button>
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
                          <p className="text-[11px] text-slate-500">
                            {cat.sub}
                          </p>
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
                    The first image is the main Cover Image; all images appear
                    in the gallery carousel.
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
                          <option value="2 Days / 1 Night">
                            2 Days / 1 Night
                          </option>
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
                          <option value="5-Star Standard">
                            5-Star Standard
                          </option>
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
                          <option value="Hurghada Desert">
                            Hurghada Desert
                          </option>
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
                          <option value="Quad Bike / ATV">
                            Quad Bike / ATV
                          </option>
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
          </main>
        </div>
      </div>
    </div>
  );
}
