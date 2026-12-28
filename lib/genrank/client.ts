// GenRank API v2 읽기 클라이언트. 수집할 때만 쓰고, 화면은 저장한 파일만 읽는다.
// 키는 환경 변수 GENRANK_API_KEY에서만 읽는다(저장소·브라우저에 두지 않는다).

const BASE = "https://www.genrank.com/api/v2";

export class GenRankError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function genrankGet<T>(
  path: string,
  params: Record<string, string | number>,
  { apiKey = process.env.GENRANK_API_KEY, maxRetries = 2 } = {},
): Promise<T> {
  if (!apiKey) throw new Error("GENRANK_API_KEY 환경 변수가 없습니다.");
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" } });
    if (res.ok) return (await res.json()) as T;

    const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    const code = body.code ?? "UNKNOWN";
    // 분당 한도·일시 장애는 Retry-After만큼 기다렸다 다시. 일·월 한도 소진은 기다리지 않는다.
    const retriable = (res.status === 429 && code === "RATE_LIMITED") || res.status === 503;
    if (retriable && attempt < maxRetries) {
      const wait = Number(res.headers.get("retry-after") ?? "5");
      await sleep(Math.min(Math.max(wait, 1), 65) * 1000);
      continue;
    }
    throw new GenRankError(res.status, code, body.error ?? res.statusText);
  }
}
