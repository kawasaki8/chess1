import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/supabase/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const routes = ["", "/play", "/learn", "/tournaments", "/leaderboard", "/settings", "/auth/login", "/auth/register"];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/tournaments" || route === "/leaderboard" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}
