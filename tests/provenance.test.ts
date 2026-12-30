import { describe, expect, it } from "vitest";
import { apiPaths, storedWeeks } from "@/lib/tires/provenance";
import { loadRegionFiles, loadWeeks } from "@/lib/tires/store";
import type { RegionFile, WeekFile } from "@/lib/tires/types";

const week = (w: string, answers: number, at = `${w}T03:00:00.000Z`): WeekFile => ({
  week: w,
  collectedAt: at,
  source: "GenRank.com",
  api: [`GET https://www.genrank.com/api/v2/questions/{질문}/results?language=ko&week=${w}`],
  questions: [{ slug: "q", text: "질문", brands: {}, answers: Array.from({ length: answers }, () => ({}) as WeekFile["questions"][0]["answers"][0]) }],
});

describe("받은 날과 부른 경로", () => {
  it("주마다 받은 날과 답변 수를 최신 주부터 센다. 지역 파일이 없는 주는 지역을 비운다", () => {
    const regions: RegionFile[] = [{ week: "2026-12-27", collectedAt: "2026-12-30T02:17:07.566Z", source: "GenRank.com", regions: { daejeon: { answers: [{ service: "a", names: [] }, { service: "b", names: [] }], brands: {} } } }];
    const list = storedWeeks([week("2026-12-20", 12), week("2026-12-27", 11, "2026-12-30T01:30:03.096Z")], regions);
    expect(list.map((w) => w.week)).toEqual(["2026-12-27", "2026-12-20"]);
    expect(list[0]).toMatchObject({ received: "2026-12-30", national: 11, regional: { answers: 2, regions: 1 } });
    expect(list[1].regional).toBeNull();
  });
  it("경로는 측정 주만 지워 겹치지 않게 모은다", () => {
    expect(apiPaths([week("2026-12-20", 1), week("2026-12-27", 1), {}])).toEqual(["GET https://www.genrank.com/api/v2/questions/{질문}/results?language=ko&week={측정 주}"]);
  });
  it("저장한 데이터: 전국 10주 144편, 지역은 최근 4주 1,127편이고 파일마다 부른 경로가 적혀 있다", () => {
    const list = storedWeeks(loadWeeks(), loadRegionFiles());
    expect(list).toHaveLength(10);
    expect(list.reduce((s, w) => s + w.national, 0)).toBe(144);
    expect(list.reduce((s, w) => s + (w.regional?.answers ?? 0), 0)).toBe(1127);
    const paths = apiPaths([...loadWeeks(), ...loadRegionFiles()]);
    expect(paths.some((p) => p.includes("/api/v2/runs"))).toBe(true);
    expect(paths.some((p) => p.includes("/results"))).toBe(true);
  });
});
