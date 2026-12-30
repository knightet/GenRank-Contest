import { REGIONS, regionOf } from "@/lib/regions";
import { shopList } from "@/lib/tires/list";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => REGIONS.map(({ slug }) => ({ region: slug }));

/** 첫 화면에서 지역을 고르면 받는 가게 목록 */
export async function GET(_: Request, { params }: { params: Promise<{ region: string }> }): Promise<Response> {
  return Response.json(shopList(regionOf((await params).region)!));
}
