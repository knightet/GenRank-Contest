import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { QUESTIONS } from "@/lib/tires/questions";
import { REGIONS } from "@/lib/regions";
import { hasPage, regionShops } from "@/lib/tires/shops";
import { loadShopWeeks, loadWeeks } from "@/lib/tires/store";

export default function sitemap(): MetadataRoute.Sitemap {
  const weeks = loadWeeks();
  const shops = REGIONS.flatMap(({ slug, name }) => [`/shops/${slug}`, ...regionShops(loadShopWeeks(slug), name).filter(hasPage).map((s) => `/shops/${slug}/${encodeURIComponent(s.brand)}`)]);
  const paths = ["/", "/example", "/answers", ...QUESTIONS.map((q) => `/questions/${q.slug}`), "/shops", ...shops, "/data", "/test"];
  return paths.map((p) => ({ url: SITE_URL + p, lastModified: weeks[0]?.collectedAt, changeFrequency: "weekly" }));
}
