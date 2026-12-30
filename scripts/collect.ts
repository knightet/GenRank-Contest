// GenRank API에서 타이어 답변을 주마다 받아 센 값과 가게 이름만 저장한다.
//   data/weeks/<측정 주>.json   전국 질문 2개, 10주
//   data/regions/<측정 주>.json 지역 47곳의 가게 질문, 최근 4주
// 실행: npm run collect  (키는 .env.local 또는 환경 변수의 GENRANK_API_KEY)
// 호출 수: 측정 상태 2건 + 새 측정 주마다 전국 2건, 지역 47건. 분당 30건 한도에 걸리면 기다렸다 잇는다.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { genrankGet, GenRankError } from "../lib/genrank/client";
import { answered, toQuestionRecord, type QuestionResults } from "../lib/genrank/toQuestionRecord";
import { classify, matchedSentences } from "../lib/tires/classify";
import { QUESTIONS } from "../lib/tires/questions";
import { REGIONS, regionQuestion } from "../lib/regions";
import { regionsDir, SHOP_WEEKS, statusFile, weeksDir, type CollectStatus } from "../lib/tires/store";
import type { RegionFile, WeekFile } from "../lib/tires/types";

const WEEKS = 10;
const language = "ko";
type Runs = { runs: { week_start: string; status: string }[] };

async function completedWeeks(scope: "national" | "regional") {
  const { runs } = await genrankGet<Runs>("/runs", { language, scope, weeks: WEEKS });
  return new Set(runs.filter((r) => r.status === "completed").map((r) => r.week_start));
}

/** 그 주에 측정하지 않은 질문이면 null */
async function results(slug: string, week: string): Promise<QuestionResults | null> {
  try {
    const r = await genrankGet<QuestionResults>(`/questions/${slug}/results`, { language, week }, { maxRetries: 4 });
    if (r.week_start !== week) throw new Error(`${week}를 요청했는데 ${r.week_start} 응답이 왔습니다 (${slug}).`);
    return r;
  } catch (e) {
    if (e instanceof GenRankError && (e.code === "WEEK_NOT_MEASURED" || e.status === 404)) return null;
    throw e;
  }
}

/** 아직 받지 않은 주만 고른다. */
function missing(dir: string, weeks: string[]) {
  mkdirSync(dir, { recursive: true });
  return weeks.map((week) => ({ week, file: path.join(dir, `${week}.json`) })).filter(({ file }) => !existsSync(file) || process.argv.includes("--force"));
}

const collectedAt = () => new Date().toISOString();

/** 저장한 파일마다 어느 API 경로의 응답으로 만들었는지 적어 둔다. */
const API = "https://www.genrank.com/api/v2";
const calledFor = (scope: string, slug: string, week: string) => [`GET ${API}/runs?language=${language}&scope=${scope}&weeks=${WEEKS}`, `GET ${API}/questions/${slug}/results?language=${language}&week=${week}`];

async function collectRegions() {
  const weeks = [...(await completedWeeks("regional"))].sort().slice(-SHOP_WEEKS);
  for (const { week, file } of missing(regionsDir(), weeks)) {
    const regions: RegionFile["regions"] = {};
    for (const { slug } of REGIONS) {
      const r = await results(regionQuestion(slug), week);
      if (!r) continue;
      const { answers, brands } = toQuestionRecord(r);
      regions[slug] = { answers: answers.map(({ service, names }) => ({ service, names })), brands };
    }
    if (Object.keys(regions).length === 0) continue;
    writeFileSync(file, JSON.stringify({ week, collectedAt: collectedAt(), source: "GenRank.com", api: calledFor("regional", `${regionQuestion("{지역}")}`, week), regions } satisfies RegionFile, null, 1) + "\n");
    console.error(`${week}: 지역 ${Object.keys(regions).length}곳 저장`);
  }
}

async function collectNational() {
  const weeks = [...(await completedWeeks("national"))].sort();
  if (weeks.length === 0) throw new Error("측정이 끝난 주가 없습니다.");
  const review: string[] = [];

  for (const { week, file } of missing(weeksDir(), weeks)) {
    const all: QuestionResults[] = [];
    for (const { slug } of QUESTIONS) {
      const r = await results(slug, week);
      if (r) all.push(r);
    }
    if (all.length < QUESTIONS.length) {
      console.error(`${week}: 측정하지 않은 질문이 있어 건너뜁니다.`);
      continue;
    }
    const data: WeekFile = { week, collectedAt: collectedAt(), source: "GenRank.com", api: calledFor("national", "{질문}", week), questions: all.map(toQuestionRecord) };
    writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    console.error(`${week}: 답변 ${data.questions.reduce((n, q) => n + q.answers.length, 0)}편 저장`);

    for (const r of all) {
      for (const a of r.responses.filter(answered)) {
        const hits = matchedSentences(a.response_text);
        const { replaceMm, replaceHalf } = classify(a.response_text);
        const limit = [replaceMm && `${replaceMm}mm`, replaceHalf && "절반"].filter(Boolean).join(", ") || "숫자 없음";
        if (hits.length) review.push(`## ${week} · ${r.question.text} · ${a.model_id} · 교체 기준: ${limit}`, ...hits.map((h) => `- ${h}`), "");
      }
    }
  }

  if (review.length) {
    // 답변 문장이 들어 있어 저장소에는 올리지 않는다(.gitignore).
    mkdirSync("data/review", { recursive: true });
    const file = `data/review/${weeks.at(-1)}.md`;
    writeFileSync(file, `# 사람이 확인할 문장\n\n${review.join("\n")}`);
    console.error(`확인할 문장: ${file}`);
  }
}

/** 화면에 그대로 보여 줄 실패 이유. 응답 내용이나 주소는 넣지 않는다. */
function reasonOf(e: unknown): string {
  if (!(e instanceof GenRankError)) return "연결 실패";
  if (e.status === 429) return "호출 한도 초과";
  return e.status >= 500 ? "GenRank 응답 없음" : "요청 오류";
}

const report = (ok: boolean, reason = "") => writeFileSync(statusFile(), JSON.stringify({ checkedAt: new Date().toISOString(), ok, reason } satisfies CollectStatus, null, 2) + "\n");

try {
  await collectNational();
  await collectRegions();
  report(true);
} catch (e) {
  report(false, reasonOf(e));
  console.error(e);
  process.exitCode = 1;
}
