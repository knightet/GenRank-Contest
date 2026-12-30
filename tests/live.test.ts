import { describe, expect, it } from "vitest";
import { withLiveWeeks, type Ask } from "@/lib/genrank/live";
import type { WeekFile } from "@/lib/tires/types";

const stored: WeekFile[] = [{ week: "2026-12-20", collectedAt: "2026-12-21T03:17:00.000Z", source: "GenRank.com", questions: [] }];
const results = (slug: string, week: string) => ({
  question: { slug, text: "겨울철 주행에 좋은 타이어는?" },
  week_start: week,
  models: [{ model_id: "a/b", name: "B" }],
  responses: [{ model_id: "a/b", response_text: "기온이 7도 아래로 내려가면 겨울 타이어로 바꾸세요. 홈 깊이가 4mm 이하면 교체하세요.", status: "ok" as const, entities: [] }],
});

/** 부른 경로를 적어 두는 가짜 API */
function fake(runs: { week_start: string; status: string }[], fail?: (path: string) => boolean) {
  const called: string[] = [];
  const ask: Ask = async <T>(path: string, params: Record<string, string | number>) => {
    called.push(path);
    if (fail?.(path)) throw new Error("GenRank API 503");
    if (path === "/runs") return { runs } as T;
    return results(path.split("/")[2], String(params.week)) as T;
  };
  return { ask, called };
}

describe("화면을 그릴 때 API에 묻기", () => {
  it("저장해 둔 주가 최신이면 답변은 다시 받지 않는다", async () => {
    const { ask, called } = fake([{ week_start: "2026-12-20", status: "completed" }]);
    const { weeks, live } = await withLiveWeeks(stored, ask);
    expect(live).toEqual({ status: "same", latest: "2026-12-20", added: [] });
    expect(weeks).toEqual(stored);
    expect(called).toEqual(["/runs"]);
  });

  it("새 주가 나와 있으면 그 주의 답변을 받아 맨 앞에 더한다", async () => {
    const { ask, called } = fake([{ week_start: "2026-12-20", status: "completed" }, { week_start: "2026-12-27", status: "completed" }]);
    const { weeks, live } = await withLiveWeeks(stored, ask, new Date("2026-12-28T00:00:00Z"));
    expect(live).toEqual({ status: "added", latest: "2026-12-27", added: ["2026-12-27"] });
    expect(weeks.map((w) => w.week)).toEqual(["2026-12-27", "2026-12-20"]);
    expect(weeks[0].questions).toHaveLength(2);
    expect(weeks[0].questions[0].answers[0]).toMatchObject({ service: "B", temperature: true, replaceMm: 4 });
    expect(weeks[0].api?.[1]).toContain("week=2026-12-27");
    expect(called).toHaveLength(3);
  });

  it("측정 중인 주는 받지 않는다", async () => {
    const { ask, called } = fake([{ week_start: "2026-12-20", status: "completed" }, { week_start: "2026-12-27", status: "running" }]);
    expect((await withLiveWeeks(stored, ask)).live.status).toBe("same");
    expect(called).toEqual(["/runs"]);
  });

  it("API가 답하지 않으면 저장해 둔 주를 그대로 쓴다", async () => {
    const { ask } = fake([], () => true);
    const { weeks, live } = await withLiveWeeks(stored, ask);
    expect(live.status).toBe("failed");
    expect(weeks).toEqual(stored);
  });

  it("새 주의 답변만 받지 못하면 그 주는 빼고 그린다", async () => {
    const { ask } = fake([{ week_start: "2026-12-20", status: "completed" }, { week_start: "2026-12-27", status: "completed" }], (path) => path !== "/runs");
    const { weeks, live } = await withLiveWeeks(stored, ask);
    expect(live).toEqual({ status: "same", latest: "2026-12-27", added: [] });
    expect(weeks).toEqual(stored);
  });

  it("밀린 주가 많아도 최근 두 주까지만 바로 받는다", async () => {
    const { ask, called } = fake(["2026-12-20", "2026-12-27", "2027-01-03", "2027-01-10"].map((week_start) => ({ week_start, status: "completed" })));
    const { live } = await withLiveWeeks(stored, ask);
    expect(live.added).toEqual(["2027-01-03", "2027-01-10"]);
    expect(called).toHaveLength(5);
  });
});
