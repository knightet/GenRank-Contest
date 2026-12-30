import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { QUESTIONS } from "@/lib/tires/questions";
import { daejeonShops } from "@/lib/tires/shops";
import { loadWeeks } from "@/lib/tires/store";

export default function sitemap(): MetadataRoute.Sitemap {
  const weeks = loadWeeks();
  const shops = daejeonShops(weeks).flatMap((s) => (s.brand ? [`/shops/${encodeURIComponent(s.brand)}`] : []));
  const paths = ["/", "/example", "/answers", ...QUESTIONS.map((q) => `/questions/${q.slug}`), "/shops", ...shops, "/test"];
  return paths.map((p) => ({ url: SITE_URL + p, lastModified: weeks[0]?.collectedAt, changeFrequency: "weekly" }));
}
