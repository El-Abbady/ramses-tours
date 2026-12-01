import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.ramesstours.com";
  const locales = ["en", "es", "fr"];
  const supabase = await createClient();

  const { data: tours } = await supabase
    .from("tours")
    .select("slug, created_at");

  const staticRoutes = [
    "",
    "/tours",
    "/tours?category=city-tour",
    "/tours?category=package",
    "/tours?category=nile-cruise",
    "/tours?category=desert-safari",
    "/custom-trip",
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const route of staticRoutes) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: route === "" ? 1.0 : 0.8,
      });
    }

    for (const tour of tours || []) {
      if (!tour.slug) continue;
      entries.push({
        url: `${baseUrl}/${locale}/tours/${encodeURIComponent(tour.slug)}`,
        lastModified: tour.created_at ? new Date(tour.created_at) : new Date(),
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }
  }

  return entries;
}