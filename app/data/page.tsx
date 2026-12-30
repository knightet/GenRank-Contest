import type { Metadata } from "next";
import { Source, WINTER_PAGES } from "../_components/Source";
import { korean, today } from "@/lib/check/dates";
import { LIVE_SECONDS, weeksNow } from "@/lib/genrank/live";
import { EMPTY, FAILED, SLOW_AFTER_MS, WAITING } from "@/lib/notices";
import { apiPaths, storedWeeks } from "@/lib/tires/provenance";
import { loadRegionFiles, loadStatus, loadWeeks, period } from "@/lib/tires/store";
import { nextCollect } from "@/lib/tires/weekly";

export const metadata: Metadata = {
  title: "이 숫자는 어디서 왔나: 받은 날, API 경로, 안 될 때의 안내",
  description: "GenRank.com API 응답을 주마다 언제 받았는지, 어떤 경로를 불렀는지, 데이터가 비었거나 늦거나 받지 못했을 때 화면에 무엇이 나오는지 보여 줍니다.",
  alternates: { canonical: "/data" },
};

/** 새 측정 주가 API에 나오면 첫 화면과 같은 때에 반영한다. */
export const revalidate = 10800;

type State = { when: string; text: string; kind?: "empty" | "warn" | "data-notice"; button?: string };

/** 화면이 실제로 쓰는 문구(lib/notices.ts)에 지역과 날짜를 넣어 그대로 보여 준다. */
const EXAMPLE = { region: "대전", latest: "12월 27일", late: "1월 3일", failed: "12월 30일" };
const STATES: { title: string; note: string; items: State[] }[] = [
  {
    title: "빈 결과일 때",
    note: "받았지만 보여 줄 것이 없을 때입니다.",
    items: [
      { when: "수집한 측정 주가 하나도 없을 때", text: EMPTY.noData },
      { when: "그 기간의 답변에 교체 기준이 없을 때", text: EMPTY.noCriteria },
      { when: "지역 화면에서 답변에 가게 이름이 없을 때", text: EMPTY.noShopNames },
      { when: "결과 화면에서 고른 지역에 가게 이름이 없을 때", text: EMPTY.noRegionShops(EXAMPLE.region) },
      { when: "가게 검색 결과가 없을 때", text: EMPTY.noSearch("둔산") },
      { when: "7일 안에 눈 예보가 한 곳도 없을 때", text: EMPTY.noSnow },
    ],
  },
  {
    title: "응답이 느릴 때",
    note: `받는 중이라고 먼저 알리고, ${SLOW_AFTER_MS / 1000}초가 넘으면 늦어진다는 말을 덧붙입니다.`,
    items: [
      { when: "눈 예보를 받는 중", text: WAITING.forecast(EXAMPLE.region) + WAITING.forecastSlow },
      { when: "가게 목록을 받는 중", text: WAITING.shops(EXAMPLE.region) + WAITING.shopsSlow },
      { when: "지도에 넣을 지역별 눈 예보를 받는 중", text: WAITING.snowMap },
      { when: "큰 사진을 여는 중", text: WAITING.photo },
      { when: "화면을 여는 중", text: WAITING.page },
    ],
  },
  {
    title: "받지 못했을 때",
    note: "타이어 재기는 데이터 없이도 쓸 수 있어, 무엇이 안 되고 무엇은 되는지를 함께 말합니다.",
    items: [
      { when: "지난 GenRank API 수집이 실패했을 때(호출 한도, 연결 실패, 서버 오류). 모든 화면 위", text: FAILED.collect(EXAMPLE.failed, "호출 한도 초과") + FAILED.stillWorks(EXAMPLE.latest), kind: "data-notice" },
      { when: "새 측정 주가 늦을 때. 모든 화면 위", text: FAILED.lateWeek(EXAMPLE.late) + FAILED.stillWorks(EXAMPLE.latest), kind: "data-notice" },
      { when: "화면을 그릴 때 GenRank API가 5초 안에 답하지 않을 때", text: FAILED.liveApi(EXAMPLE.latest) },
      { when: "눈 예보를 받지 못했을 때", text: FAILED.forecast(EXAMPLE.region), kind: "warn", button: FAILED.forecastRetry },
      { when: "가게 목록을 받지 못했을 때", text: FAILED.shops(EXAMPLE.region), kind: "warn", button: FAILED.shopsRetry },
      { when: "지도에 넣을 눈 예보를 받지 못했을 때", text: FAILED.snowMap },
      { when: "현재 위치를 받지 못했을 때", text: FAILED.location },
      { when: "사진을 열 수 없을 때", text: FAILED.photo, kind: "warn" },
      { when: "이 브라우저에 기록을 저장하지 못했을 때", text: FAILED.save, kind: "warn" },
      { when: "인터넷이 끊겼을 때. 모든 화면 위", text: FAILED.offline, kind: "data-notice" },
    ],
  },
];

export default async function DataPage() {
  const stored = loadWeeks();
  const regions = loadRegionFiles();
  const status = loadStatus();
  const { live } = await weeksNow();
  const list = storedWeeks(stored, regions);
  const latest = list[0];
  const hours = LIVE_SECONDS / 3600;
  return (
    <main>
      <header>
        <h1>이 숫자는<br />어디서 왔나</h1>
        <p className="lead">화면의 숫자는 모두 GenRank.com API 응답을 받아 센 것입니다. 언제 받았고 어떤 경로를 불렀는지, 받지 못하면 화면에 무엇이 나오는지 적습니다.</p>
      </header>

      <section aria-label="지금 상태">
        <h2>지금 상태</h2>
        {latest ? (
          <ul>
            <li>가장 최근 측정 주는 <b>{korean(latest.week)} 주</b>이고, {korean(latest.received)}에 받았습니다.</li>
            {status && <li>{status.ok ? `마지막 수집은 ${korean(today(new Date(status.checkedAt)))}에 끝났습니다.` : FAILED.collect(korean(today(new Date(status.checkedAt))), status.reason)}</li>}
            <li>
              {live.status === "added" && `${live.added.map(korean).join(", ")} 주는 저장한 파일보다 새 주라서, 서버가 GenRank.com API에서 방금 받아 보여 줍니다.`}
              {live.status === "same" && `서버가 ${hours}시간마다 GET /runs로 최신 측정 주를 묻습니다. 지금 저장한 주가 가장 최근입니다.`}
              {live.status === "failed" && FAILED.liveApi(korean(latest.week))}
              {live.status === "off" && `이 서버에는 API 키가 없어, 화면을 그릴 때는 API에 묻지 않고 매주 월요일 수집이 저장한 파일로 그립니다. 키가 있으면 ${hours}시간마다 GET /runs로 최신 측정 주를 묻습니다.`}
            </li>
            <li>다음 측정 주는 <b>{korean(nextCollect(latest.week))} 월요일</b>에 받습니다.</li>
          </ul>
        ) : (
          <p className="empty">{EMPTY.noData}</p>
        )}
      </section>

      {latest && (
        <section aria-label="받아 둔 측정 주">
          <h2>받아 둔 측정 주 {list.length}개</h2>
          <p>전국 질문 2개는 10주치, 47개 지역의 타이어 가게 질문은 최근 4주치를 받습니다. 답변 수는 저장한 파일에서 센 값입니다.</p>
          <ul className="stored">
            {list.map((w) => (
              <li key={w.week}>
                <b>{korean(w.week)} 주</b>
                전국 답변 {w.national}편({korean(w.received)}에 받음)
                {w.regional && `, ${w.regional.regions}개 지역 답변 ${w.regional.answers}편(${korean(w.regional.received)}에 받음)`}
              </li>
            ))}
          </ul>
          <Source period={period(stored)} pages={WINTER_PAGES} />
        </section>
      )}

      <section aria-label="부른 경로">
        <h2>부른 GenRank.com API 경로</h2>
        <p>저장한 파일마다 그 파일을 만들 때 부른 경로를 적어 둡니다. 아래는 그 기록을 모은 것입니다. 키는 서버 환경 변수에만 있고 브라우저로 나가지 않습니다.</p>
        <ul className="paths">
          {apiPaths([...stored, ...regions]).map((p) => <li key={p}><code>{p}</code></li>)}
        </ul>
        <p className="dim">답변에서 교체 기준, 7도 문장, 가게 이름을 뽑는 규칙은 <a href="/answers">AI가 빠뜨린 것</a>에 근거 문장과 함께 있습니다.</p>
      </section>

      {STATES.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h2>{group.title} 화면에 나오는 말</h2>
          <p>{group.note}</p>
          <ul className="states">
            {group.items.map((s) => (
              <li key={s.when}>
                <small>{s.when}</small>
                <p className={s.kind ?? "empty"} role="note">{s.text}{s.button && <> <span className="dim">[{s.button}] 버튼이 함께 나옵니다.</span></>}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <footer>
        <p className="dim">이 화면의 안내 문구는 다른 화면이 쓰는 것과 같은 곳(lib/notices.ts)에서 가져와, 지역과 날짜만 예로 넣었습니다.</p>
      </footer>
    </main>
  );
}
