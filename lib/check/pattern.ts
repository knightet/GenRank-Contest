/** 한 바퀴의 굵은 세로 홈 세 줄. 차 안쪽, 가운데, 바깥쪽 순서다. */
export const SPOTS = [
  { key: "inner", name: "안쪽" },
  { key: "center", name: "가운데" },
  { key: "outer", name: "바깥쪽" },
] as const;
export type SpotKey = (typeof SPOTS)[number]["key"];
export type Grooves = Record<SpotKey, number>;
export type PatternId = "even" | "center" | "edges" | "inner" | "outer";
export type Pattern = { id: PatternId; name: string; cause: string; todo: string; shallowest: { name: string; mm: number } };

/** 닳는 까닭을 가져온 곳. 공기압과 얼라인먼트 항목을 읽고 옮겼다. */
export const PATTERN_SOURCE = { label: "콘티넨탈 타이어의 타이어 주행 거리 안내", href: "https://www.continental-tires.com/kr/ko/tire-knowledge/tire-mileage-factors" };

/** 카드로 잰 두 값이 각각 0.5mm씩 어긋나도 설명되지 않는 차이. 이보다 작으면 고르다고 본다. */
export const UNEVEN_MM = 1;

const TEXT: Record<PatternId, Omit<Pattern, "id" | "shallowest">> = {
  even: { name: "고르게 닳았습니다", cause: `세 줄의 차이가 ${UNEVEN_MM}mm를 넘지 않습니다. 카드로 잴 때의 오차로도 생기는 차이입니다.`, todo: "지금처럼 타면 됩니다. 다음 점검 때도 세 줄을 재 보세요." },
  center: { name: "가운데가 더 닳았습니다", cause: "공기압이 높으면 타이어 가운데가 부풀어 가운데부터 닳을 수 있습니다.", todo: "주유소나 정비소에서 공기압을 운전석 문 안쪽 표에 적힌 값으로 맞추세요." },
  edges: { name: "양쪽 가장자리가 더 닳았습니다", cause: "공기압이 낮으면 타이어 어깨 쪽이 길에서 미끄러지며 가장자리가 더 빨리 닳을 수 있습니다.", todo: "주유소나 정비소에서 공기압을 운전석 문 안쪽 표에 적힌 값으로 채우세요." },
  inner: { name: "안쪽이 더 닳았습니다", cause: "한쪽만 닳으면 바퀴가 기울거나 틀어진 채로 굴렀을 수 있습니다.", todo: "정비소에서 휠 정렬(얼라인먼트)을 확인하세요. 타이어를 바꾸기 전에 해야 새 타이어가 같은 모양으로 닳지 않습니다." },
  outer: { name: "바깥쪽이 더 닳았습니다", cause: "한쪽만 닳으면 바퀴가 기울거나 틀어진 채로 굴렀을 수 있습니다.", todo: "정비소에서 휠 정렬(얼라인먼트)을 확인하세요. 타이어를 바꾸기 전에 해야 새 타이어가 같은 모양으로 닳지 않습니다." },
};

const gap = (a: number, b: number) => Math.round((a - b) * 10) / 10;

function patternId({ inner, center, outer }: Grooves): PatternId {
  // 좌우가 다르면 공기압보다 정렬을 먼저 본다.
  if (Math.abs(gap(inner, outer)) > UNEVEN_MM) return inner < outer ? "inner" : "outer";
  const edges = (inner + outer) / 2;
  if (gap(edges, center) > UNEVEN_MM) return "center";
  if (gap(center, edges) > UNEVEN_MM) return "edges";
  return "even";
}

/** 홈 세 줄의 깊이로 닳은 모양을 읽는다. 원인은 가능성이고, 확인은 정비소에서 한다. */
export function wearPattern(grooves: Grooves): Pattern {
  const id = patternId(grooves);
  const shallowest = SPOTS.map(({ key, name }) => ({ name, mm: grooves[key] })).reduce((min, s) => (s.mm < min.mm ? s : min));
  return { id, ...TEXT[id], shallowest };
}

/** 적어 둔 글자를 홈 깊이로 바꾼다. 0 ~ 12mm가 아니거나 빈 칸이 있으면 null */
export function parseGrooves(text: Record<SpotKey, string>): Grooves | null {
  const values = SPOTS.map(({ key }) => (text[key].trim() === "" ? NaN : Number(text[key])));
  if (values.some((v) => !Number.isFinite(v) || v < 0 || v > 12)) return null;
  return { inner: values[0], center: values[1], outer: values[2] };
}
