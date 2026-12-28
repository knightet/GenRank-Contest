const CRITERIA = /마모\s*한계|마모\s*지시|(?:홈|트레드)\s*(?:의\s*)?깊이|(?<![\d.])\d(?:\.\d+)?\s*(?:mm|㎜|밀리)|(?<!\d)\d\/32\s*인치/i;
const METHOD = /동전|(?<!공기압\s*)게이지|(?<![\d,])100\s*원|백\s*원짜리/;
const PRESSURE = /공기압/;
const LIMIT_CONTEXT = /(?=.*(?:홈|트레드|마모))(?=.*(?:교체|한계|기준|이하|미만|도달|닳))/;
const HALF = /(?:50\s*(?:%|퍼센트)|절반)\s*(?:이하|미만|정도)?(?:로|까지|만)?\s*(?:닳|줄|남|마모)/;
/** 새 타이어의 깊이(8mm 안팎)를 교체 기준으로 세지 않게 막는 범위 */
const LIMIT_RANGE_MM = [1, 5];

/** 링크 주소에 든 숫자와 글자를 답변으로 세지 않게 지운다. */
export function stripLinks(text: string): string {
  return text.replace(/\]\([^)]*\)/g, "]").replace(/https?:\/\/\S+/g, " ");
}

export function classify(answer: string) {
  const text = stripLinks(answer);
  return { criteria: CRITERIA.test(text), method: METHOD.test(text), pressure: PRESSURE.test(text), ...replacementLimit(text) };
}

const sentences = (text: string) => text.split(/\n+|(?<=[.!?])\s+/).map((s) => s.trim());

/**
 * 답변이 말한 교체 기준.
 * 한 답변이 둘 이상을 말하면 타이어가 닳을 때 먼저 닿는 깊은 쪽을 쓴다(예: "법정 1.6mm, 3mm에서 교체 검토" → 3).
 */
function replacementLimit(text: string): { replaceMm: number | null; replaceHalf: boolean } {
  const about = sentences(text).filter((s) => LIMIT_CONTEXT.test(s));
  const mm = about.flatMap((s) => [
    ...[...s.matchAll(/(?<![\d.])(\d(?:\.\d+)?)\s*(?:mm|㎜|밀리)/gi)].map((m) => Number(m[1])),
    ...[...s.matchAll(/(?<!\d)(\d{1,2})\/32\s*인치/g)].map((m) => Math.round((Number(m[1]) / 32) * 254) / 10),
  ]);
  const limits = mm.filter((v) => v >= LIMIT_RANGE_MM[0] && v <= LIMIT_RANGE_MM[1]);
  return { replaceMm: limits.length ? Math.max(...limits) : null, replaceHalf: about.some((s) => HALF.test(s)) };
}

/** 사람이 확인할 수 있게, 규칙에 걸린 문장만 뽑는다. */
export function matchedSentences(answer: string): string[] {
  return sentences(stripLinks(answer))
    .filter((s) => CRITERIA.test(s) || METHOD.test(s));
}
