import { REGIONS, regionOf } from "@/lib/regions";
import { regionShops } from "@/lib/tires/shops";
import { loadShopWeeks, period } from "@/lib/tires/store";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => REGIONS.map(({ slug }) => ({ region: slug }));

/** 첫 화면에서 지역을 고르면 받는 가게 목록 */
export async function GET(_: Request, { params }: { params: Promise<{ region: string }> }): Promise<Response> {
  const region = regionOf((await params).region)!;
  const weeks = loadShopWeeks(region.slug);
  return Response.json({ period: weeks.length > 0 ? period(weeks) : null, shops: regionShops(weeks, region.name) });
}
