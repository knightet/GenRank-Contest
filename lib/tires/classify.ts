const CRITERIA = /마모\s*한계|마모\s*지시|(?:홈|트레드)\s*(?:의\s*)?깊이|(?<![\d.])\d(?:\.\d+)?\s*(?:mm|㎜|밀리)/i;
const METHOD = /동전|(?<!공기압\s*)게이지|(?<![\d,])100\s*원|백\s*원짜리/;
const PRESSURE = /공기압/;

/** 링크 주소에 든 숫자와 글자를 답변으로 세지 않게 지운다. */
export function stripLinks(text: string): string {
  return text.replace(/\]\([^)]*\)/g, "]").replace(/https?:\/\/\S+/g, " ");
}

export function classify(answer: string) {
  const text = stripLinks(answer);
  return { criteria: CRITERIA.test(text), method: METHOD.test(text), pressure: PRESSURE.test(text) };
}

/** 사람이 확인할 수 있게, 규칙에 걸린 문장만 뽑는다. */
export function matchedSentences(answer: string): string[] {
  return stripLinks(answer)
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => CRITERIA.test(s) || METHOD.test(s));
}
