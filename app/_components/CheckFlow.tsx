"use client";

import { FAILED } from "@/lib/notices";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { daysUntil, korean, nextCheck, parseDate, today } from "@/lib/check/dates";
import { gradeOf, needsGauge } from "@/lib/check/grade";
import { addReading, changeText, parseLog, shallowest, tireNumber, WHEELS, wheelStates, type Log, type Reading, type Wheel } from "@/lib/check/history";
import { mergeLogs } from "@/lib/check/log";
import { shopMemo } from "@/lib/check/memo";
import { wearForecast } from "@/lib/check/wear";
import { regionOf, type Region } from "@/lib/regions";
import type { SnowByRegion } from "@/lib/weather";
import { compareDepth, votes, type Criterion } from "@/lib/tires/criteria";
import { Backup } from "./Backup";
import { AiCriteria } from "./AiCriteria";
import { shareCard } from "@/lib/check/share";
import { Braking } from "./Braking";
import { CardMeasure } from "./CardMeasure";
import { RegionMap } from "./RegionMap";
import { RegionPicker } from "./RegionPicker";
import type { ShopListData } from "@/lib/tires/list";
import { RegionShops } from "./RegionShops";
import { useLastVisit } from "./useLastVisit";
import { backLine, type RegionShift } from "@/lib/check/back";
import { newWeeksSince } from "@/lib/tires/weekly";
import { CarView } from "./CarView";
import { NextSteps } from "./NextSteps";
import { ScreenGauge } from "./ScreenGauge";
import { SnowSoon } from "./SnowSoon";
import { Trend } from "./Trend";
import { TryDepth } from "./TryDepth";
import { Weather } from "./Weather";
import { WearPattern } from "./WearPattern";

/** 결과 예시에 보여 줄 홈 세 줄. 안쪽이 더 닳은 경우다. */
const EXAMPLE_GROOVES = { inner: 2.6, center: 3.9, outer: 4.2 };

const HISTORY_KEY = "tire-checks-v1";
const REPLACED_KEY = "tire-replaced-v1";
const NEXT_KEY = "tire-next-v1";
const REGION_KEY = "tire-region-v1";

function NextCheck({ date, now, onChange }: { date: string; now: string; onChange: (date: string) => void }) {
  const valid = parseDate(date) !== null && date >= now;
  return (
    <section>
      <h2>다음 점검일</h2>
      <label className="field">
        다시 잴 날
        <input type="date" value={date} min={now} onChange={(e) => onChange(e.target.value)} />
      </label>
      {valid ? (
        <a className="button wide" href={`/calendar?date=${date}`}>{korean(date)}을 달력에 넣기</a>
      ) : (
        <p className="warn">오늘이나 그 뒤의 날짜를 골라 주세요.</p>
      )}
      <p className="dim">교체할 때가 가까우면 2주 뒤, 아니면 한 달 뒤를 먼저 적어 둡니다. 눈 예보가 있으면 더 일찍 재세요.</p>
    </section>
  );
}

type Props = {
  /** 화면 제목. 재기 전에는 넓은 화면에서 움직이는 그림과 나란히 놓는다. */
  intro: ReactNode;
  /** 다시 온 사람에게 지난 방문 뒤 달라진 것을 알리는 줄. 제목 바로 아래에 둔다. */
  since?: ReactNode;
  /** AI 답변을 언제 새로 받는지 알리는 줄. 재기 전에는 눈 예보와 함께 재기 버튼 아래에 둔다. */
  updates?: ReactNode;
  /** 이번 측정 주에 달라진 것과 다음에 바뀌는 날 */
  week?: ReactNode;
  /** 측정 주의 목록(새 주부터)과 지역마다 이번 주에 바뀐 가게 이름 수. 다시 온 사람에게 맨 위에서 알린다. */
  weekList?: string[];
  shopShift?: Record<string, RegionShift>;
  /** 처음부터 예시 값으로 결과를 보여 줄 때. 저장하지 않는다. */
  example?: Reading[];
  /** 예시에서 처음에 보여 줄 지역과 그 가게 목록 */
  exampleRegion?: { slug: string; shops: ShopListData };
  /** 서버가 받아 둔 지역별 눈 예보. 받지 못했으면 null */
  snow: SnowByRegion | null;
  criteria: Criterion[];
  /** 서버에서 그린 카드 꽂는 법, GenRank 출처, 새로 찾은 사실 */
  howTo?: ReactNode;
  source: ReactNode;
  finding: ReactNode;
};

export function CheckFlow({ intro, since, updates, week, weekList = [], shopShift, example: given, exampleRegion, snow, criteria, howTo, source, finding }: Props) {
  const [saved, setSaved] = useState<Log>({ readings: [], replaced: [] });
  const [example, setExample] = useState<Reading[] | null>(given ?? null);
  const [next, setNext] = useState("");
  const [region, setRegion] = useState<Region | null>(regionOf(exampleRegion?.slug ?? null));
  const [picking, setPicking] = useState(false);
  const [now, setNow] = useState("");
  const [wheel, setWheel] = useState<Wheel>(WHEELS[0]);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState("");
  const top = useRef<HTMLElement>(null);
  const lastVisit = useLastVisit(weekList[0]);
  const jump = useRef<"result" | "trend" | null>(null);

  useEffect(() => {
    setNow(today());
    try {
      setSaved(parseLog(localStorage.getItem(HISTORY_KEY), localStorage.getItem(REPLACED_KEY)));
      setNext(localStorage.getItem(NEXT_KEY) ?? "");
      const chosen = regionOf(localStorage.getItem(REGION_KEY));
      if (chosen) return setRegion(chosen);
    } catch {
      // 저장소를 막아 둔 브라우저에서는 기록 없이 시작한다.
    }
    // 고른 지역이 없으면, 받은 링크에 적힌 지역의 예보부터 보여 준다. 저장하지는 않는다.
    const sent = regionOf(new URLSearchParams(location.search).get("region"));
    if (sent && !given) setRegion(sent);
  }, []);

  // 결과가 그려진 다음에 결과가 보이는 곳으로 옮긴다.
  useEffect(() => {
    if (jump.current === "result") top.current?.scrollIntoView();
    if (jump.current === "trend") document.getElementById("trend")?.scrollIntoView();
    jump.current = null;
  }, [round]);

  function store(log: Log, nextDate: string) {
    setSaved(log);
    setNext(nextDate);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(log.readings));
      localStorage.setItem(REPLACED_KEY, JSON.stringify(log.replaced));
      localStorage.setItem(NEXT_KEY, nextDate);
      setMessage("");
    } catch {
      setMessage(FAILED.save);
    }
  }

  function save(mm: number) {
    const date = today();
    const log = { ...saved, readings: addReading(saved.readings, { wheel, mm, date, tire: tireNumber(saved.replaced, wheel) }) };
    store(log, "");
    setNow(date);
    setWheel(wheelStates(log).find((s) => !s.current)?.wheel ?? wheel);
    setRound(round + 1);
    jump.current = "result";
  }

  function chooseRegion(r: Region) {
    setRegion(r);
    setPicking(false);
    try {
      localStorage.setItem(REGION_KEY, r.slug);
    } catch {
      // 저장하지 못해도 이번에는 고른 지역을 쓴다.
    }
  }

  /** 보관한 기록을 지금 기록에 합치고 그래프로 옮긴다. */
  function load(file: Log) {
    store(mergeLogs(saved, file), next);
    setRound(round + 1);
    jump.current = "trend";
  }

  function preview(readings: Reading[] | null) {
    setExample(readings);
    setRound(round + 1);
    jump.current = "result";
  }

  function choose(w: Wheel) {
    if (w === wheel) return;
    setWheel(w);
    setRound(round + 1);
  }

  const log = example ? { readings: example, replaced: [] } : saved;
  const states = wheelStates(log);
  const worst = shallowest(states);
  const grade = worst && gradeOf(worst.mm);
  const card = worst && grade ? shareCard(states, grade.name, worst.date, compareDepth(criteria, worst.mm)) : null;
  const left = states.filter((s) => !s.current).length;
  const suggested = worst && grade ? nextCheck(example && now ? now : worst.date, grade.id) : "";
  const planned = (!example && next) || suggested;
  const days = worst && now && parseDate(planned) ? daysUntil(now, planned) : null;

  const agree = worst ? compareDepth(criteria, worst.mm) : null;
  const back = lastVisit && !example ? backLine({ weeks: newWeeksSince(weekList, lastVisit.week), region: region?.name, shops: region ? shopShift?.[region.slug] : null }) : null;
  const wear = wearForecast(states);
  const twice = states.some((s) => s.current && s.previous);

  const place = region && !picking ? <Weather region={region} onChange={() => setPicking(true)} advice={!grade ? undefined : grade.id === "soon" || grade.id === "now" ? "그 전에 가게부터 들르세요." : ""} /> : <RegionPicker snow={snow} selected={region?.slug} onSelect={chooseRegion} />;

  const wheels = (
      <section ref={top} id="measure" className="first" aria-label="네 바퀴">
        {example && (
          <div className="notice">
            <b>예시 화면입니다.</b> 실제로 잰 값이 아니며 저장하지 않습니다. 지역은 바꿔 볼 수 있습니다.
            {given ? <a className="button small" href="/">내 타이어 재기</a> : <button type="button" className="small" onClick={() => preview(null)}>예시 닫고 내 타이어 재기</button>}
          </div>
        )}
        {!example && worst && days !== null && (
          <p className="due"><b>{days > 0 ? `다음 점검까지 ${days}일` : "다시 잴 때입니다"}</b> {korean(planned)} · 지난 점검 {korean(worst.date)}</p>
        )}
        {back && <p className="back">{back} <a href="#shops">바뀐 가게 보기</a></p>}
        {!example && !worst && <h2>잴 바퀴를 고르세요</h2>}
        <CarView states={states} selected={wheel} onSelect={choose} />
        {message && <p className="warn" role="alert">{message}</p>}
      </section>
  );
  const pattern = (
    <WearPattern key={`pattern-${wheel}-${round}`} wheel={example ? example[0].wheel : wheel} saved={states.find((s) => s.wheel === wheel)?.current?.mm} onSave={example ? undefined : save} example={example ? EXAMPLE_GROOVES : undefined} />
  );
  const measuring = !example && (
        <section aria-label="측정">
          <h2>{wheel} 바퀴 재기</h2>
          <CardMeasure
            key={round}
            afterPractice={(mm) => <button type="button" className="primary wide" onClick={() => preview([{ wheel, mm, date: today() }])}>이 값으로 결과 화면 보기</button>}
          >
            {(mm) => <button type="button" className="primary wide" onClick={() => save(mm)}>{wheel}에 저장</button>}
          </CardMeasure>
          <ScreenGauge key={`screen-${round}`}>
            {(mm) => <button type="button" className="primary wide" onClick={() => save(mm)}>{wheel}에 {mm.toFixed(1)}mm로 저장</button>}
          </ScreenGauge>
          {pattern}
          {!worst && (
            <p className="after"><a href="/example">재기 전에 결과 예시 보기</a></p>
          )}
          {howTo}
        </section>
  );
  const comparison = criteria.length > 0 && (
        <section id="compare">
          <h2>{worst ? "내 타이어를 교체 기준 눈금에 대 보기" : "몇 mm에 바꿔야 하나"}</h2>
          {!worst && <p>AI 답변에 나온 교체 기준을 mm 눈금 위에 놓았습니다. 재고 나면 내 타이어가 이 눈금의 어디인지 표시합니다.</p>}
          <AiCriteria criteria={criteria} depth={worst?.mm} />
          {source}
        </section>
  );

  // 잰 날이 하루뿐이면 남은 바퀴를 재는 일이 먼저라 아래에 둔다.
  const compared = new Set(log.readings.map((r) => r.date)).size > 1;
  const trend = log.readings.length > 0 && (
    <Trend
      key={example ? "example" : "saved"}
      log={log}
      now={now || log.readings.at(-1)!.date}
      onChange={example ? undefined : (changed) => store(changed, next)}
      onImport={example ? undefined : load}
    />
  );

  if (!worst || !grade) {
    return (
      <>
        <div className="pair hero"><div>{intro}{since}</div><TryDepth criteria={criteria} source={source} /></div>
        <div className="news"><SnowSoon initial={snow} />{updates}</div>
        <div className="pair"><div id="region">{place}{region && !picking && <div className="wide-only"><RegionMap initial={snow} selected={region.slug} onSelect={chooseRegion} /></div>}</div><div>{wheels}{measuring}</div></div>
        {trend}
        {week}
        <div className="pair"><div>{finding}</div><div>{comparison}</div></div>
        <a className="button wide" href={region ? `/shops/${region.slug}` : "/shops"}>AI가 말한 {region?.name ?? "지역별"} 가게 보기</a>
        {!trend && <Backup log={saved} now={now} onImport={load} />}
      </>
    );
  }
  return (
    <>
      {intro}
      {since}
      {updates}
      <div className="pair">
        <div>
          {wheels}
        <section className={`verdict-box grade-${grade.id}`} aria-live="polite">
          <h2><span className="grade-name">{grade.name}</span></h2>
          <p>가장 얕은 {worst.wheel} 바퀴가 {worst.mm.toFixed(1)}mm입니다. {grade.advice}</p>
          {agree && agree.total > 0 && (
            <div className="ai-vote">
              <p className="ai-line">AI 답변 {agree.total}편 중 <b>{agree.replace}편</b>의 기준으로는 교체, {agree.notYet}편의 기준으로는 아직입니다. <a href="#compare">기준마다 보기</a></p>
              <ul className="votes">
                {votes(criteria, worst.mm).map((v, i) => (
                  <li key={i} className={v.replace ? "on" : ""}><span className="sr">{v.service} 기준 </span>{v.mm}<span className="sr">mm, {v.replace ? "교체" : "아직"}</span></li>
                ))}
              </ul>
              <p className="dim">칸 하나가 답변 한 편이 말한 교체 기준(mm)입니다. 색을 채운 칸이 내 타이어를 교체로 봅니다. GenRank.com이 모은 답변에서 셌습니다.</p>
            </div>
          )}
          {needsGauge(worst.mm) && <p><b>카드로 잰 값이라 어긋날 수 있습니다. 가게에서 게이지로 꼭 확인하세요.</b></p>}
          {worst.mm <= 3 && <Braking mm={worst.mm} />}
          <ul>
            {states.map(({ wheel: w, current, previous }) => current && previous && <li key={w}>{w}: {changeText(current.mm, previous.mm)}</li>)}
          </ul>
          {wear ? (
            <p>이 속도로 닳으면 {wear.wheel} 바퀴는 <b>{korean(wear.date)}쯤 3mm</b>가 됩니다. {wear.days}일 동안 잰 값으로 어림한 날짜입니다.</p>
          ) : (
            !twice && worst.mm > 3 && <p>다음에 한 번 더 재면 언제 3mm가 될지 알려 드립니다.</p>
          )}
          {!example && <p className="dim">{korean(worst.date)}에 잰 값{left > 0 && ` · 아직 재지 않은 바퀴 ${left}개`}</p>}
        </section>
        </div>
        <div>
          {place}
          <NextSteps grade={grade.id} memo={shopMemo(states)} date={now && planned >= now ? planned : ""} region={region?.name ?? null} share={card && !example ? { card, region: region?.slug ?? null } : undefined} />
        </div>
      </div>
      {compared && trend}
      {week}
      <div className="pair">
        <div>{measuring}{example && <section aria-label="닳은 모양">{pattern}</section>}{comparison}</div>
        <div>
          {finding}
          {!example && now && <NextCheck date={next || (suggested < now ? now : suggested)} now={now} onChange={(date) => store(saved, date)} />}
        </div>
      </div>
      {!compared && trend}
      <section id="shops">
        <h2>{region ? `${region.name} 타이어 가게` : "타이어 가게"}</h2>
        {region ? <RegionShops key={region.slug} region={region} initial={region.slug === exampleRegion?.slug ? exampleRegion.shops : null} /> : <p>위에서 운전하는 지역을 누르면 가게가 나옵니다.</p>}
      </section>
      {!example && <button type="button" className="small erase" onClick={() => confirm("이 휴대폰에 저장한 측정값과 교체 표시를 모두 지울까요?") && store({ readings: [], replaced: [] }, "")}>측정값 모두 지우기</button>}
    </>
  );
}
