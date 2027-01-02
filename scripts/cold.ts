// 지역마다 하루 평균 기온이 7도 밑으로 내려간 날과 눈이 1cm 이상 온 날을 data/cold.json에 쓴다. 키가 필요 없다.
// 쓰는 법: npm run cold
import { writeFileSync } from "node:fs";
import { archiveUrl, coldDates, parseMeans, parseSnowDays, seasonStart, type ColdFile } from "../lib/cold";
import { REGIONS } from "../lib/regions";

const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const from = seasonStart(today);
const res = await fetch(archiveUrl(REGIONS, from, today), { signal: AbortSignal.timeout(30_000) });
if (!res.ok) throw new Error(`Open-Meteo 응답 ${res.status}`);
const list: unknown = await res.json();
if (!Array.isArray(list) || list.length !== REGIONS.length) throw new Error("지역 수가 맞지 않습니다.");

const means = list.map(parseMeans);
if (means.some((m) => m === null)) throw new Error("기온 기록의 모양이 다릅니다.");
const to = means.map((m) => m!.at(-1)!.date).sort()[0];
const snow = list.map((body) => parseSnowDays(body, to));
if (snow.some((s) => s === null)) throw new Error("눈 기록의 모양이 다릅니다.");
const file: ColdFile = {
  source: "Open-Meteo.com",
  from,
  to,
  regions: Object.fromEntries(REGIONS.map((r, i) => [r.slug, coldDates(means[i]!.filter((d) => d.date <= to))])),
  snow: Object.fromEntries(REGIONS.map((r, i) => [r.slug, snow[i]!])),
};
writeFileSync(new URL("../data/cold.json", import.meta.url), JSON.stringify(file, null, 2) + "\n");
console.log(`${from} ~ ${to}, ${REGIONS.length}개 지역`);
