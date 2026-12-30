// GenRank API에서 타이어 질문 3개의 답변을 주마다 받아 data/weeks/<측정 주>.json에 센 값만 저장한다.
// 실행: npm run collect  (키는 .env.local 또는 환경 변수의 GENRANK_API_KEY)
// 호출 수: 측정 상태 2건 + 새 측정 주마다 3건. 처음 10주를 받으면 32건이다.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { genrankGet, GenRankError } from "../lib/genrank/client";
import { answered, toQuestionRecord, type QuestionResults } from "../lib/genrank/toQuestionRecord";
import { classify, matchedSentences } from "../lib/tires/classify";
import { QUESTIONS } from "../lib/tires/questions";
import { statusFile, weeksDir, type CollectStatus } from "../lib/tires/store";
import type { WeekFile } from "../lib/tires/types";

const WEEKS = 10;
const language = "ko";
type Runs = { runs: { week_start: string; status: string }[] };

async function completedWeeks(scope: "national" | "regional") {
  const { runs } = await genrankGet<Runs>("/runs", { language, scope, weeks: WEEKS });
  return new Set(runs.filter((r) => r.status === "completed").map((r) => r.week_start));
}

async function collect() {
  const national = await completedWeeks("national");
  const regional = await completedWeeks("regional");
  const weeks = [...national].filter((w) => regional.has(w)).sort();
  if (weeks.length === 0) throw new Error("전국과 지역 측정이 모두 끝난 주가 없습니다.");

  const dir = weeksDir();
  mkdirSync(dir, { recursive: true });
  const review: string[] = [];

  for (const week of weeks) {
    const file = path.join(dir, `${week}.json`);
    if (existsSync(file) && !process.argv.includes("--force")) continue;

    const results: QuestionResults[] = [];
    try {
      for (const { slug } of QUESTIONS) results.push(await genrankGet<QuestionResults>(`/questions/${slug}/results`, { language, week }));
    } catch (e) {
      if (!(e instanceof GenRankError) || e.code !== "WEEK_NOT_MEASURED") throw e;
      console.error(`${week}: 측정하지 않은 질문이 있어 건너뜁니다.`);
      continue;
    }
    const wrong = results.find((r) => r.week_start !== week);
    if (wrong) throw new Error(`${week}를 요청했는데 ${wrong.week_start} 응답이 왔습니다 (${wrong.question.slug}).`);

    const data: WeekFile = { week, collectedAt: new Date().toISOString(), source: "GenRank.com", questions: results.map(toQuestionRecord) };
    writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    console.error(`${week}: 답변 ${data.questions.reduce((n, q) => n + q.answers.length, 0)}편 저장`);

    for (const r of results) {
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
  await collect();
  report(true);
} catch (e) {
  report(false, reasonOf(e));
  console.error(e);
  process.exitCode = 1;
}
