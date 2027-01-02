"use client";

import { FAILED, WAITING } from "@/lib/notices";
import { useEffect, useState } from "react";
import { addDays, korean } from "@/lib/check/dates";
import { questionPage } from "@/lib/genrank/pages";
import type { Region } from "@/lib/regions";
import { WINTER_SLUG } from "@/lib/tires/findings";
import { coldText, snowText } from "@/lib/cold";
import { COLD, coldOf } from "@/lib/coldFile";
import { outlook, type Day } from "@/lib/weather";
import { useSlow } from "./useSlow";

const degrees = (n: number) => `${Math.round(n)}도`.replace("-", "영하 ");

/** 고른 지역의 7일 예보. 눈이 오기 전에 다시 재도록 날짜를 짚어 준다. */
export function Weather({ region, onChange, advice = "그 전에 재 두세요." }: { region: Region; onChange?: () => void; /** 눈이 오기 전에 할 일 */ advice?: string }) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    fetch(`/weather?region=${region.slug}`, { signal: AbortSignal.timeout(10_000) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Day[]) => alive && setDays(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [region.slug, round]);

  const slow = useSlow(!days && !failed);
  const change = onChange && <button type="button" className="small" onClick={onChange}>지역 바꾸기</button>;

  if (failed) {
    return (
      <section className="weather" role="status">
        <p>{FAILED.forecast(region.name)}</p>
        <button type="button" className="small" onClick={() => setRound(round + 1)}>{FAILED.forecastRetry}</button> {change}
      </section>
    );
  }
  if (!days) return <section className="weather" role="status"><p>{WAITING.forecast(region.name)}{slow && WAITING.forecastSlow}</p></section>;

  const { snow, light, coldest } = outlook(days);
  const cold = coldOf(region.slug);
  const eve = snow && addDays(snow.date, -1);
  return (
    <section className="weather">
      <div className="weather-head"><h2>{snow ? `${region.name} ${korean(snow.date)} 눈 예보` : `${region.name} 7일 안에 ${light ? "약한 눈만 예보" : "눈 예보 없음"}`}</h2>{change}</div>
      <p>{snow && snow.date > days[0].date ? `${advice} ` : ""}가장 추운 날은 {korean(coldest.date)}, {degrees(coldest.min)}입니다.</p>
      <ol>
        {days.map((d) => (
          <li key={d.date} className={d === snow ? "snow" : ""}>
            <span>{Number(d.date.slice(8))}일</span>
            <b>{Math.round(d.min)}°</b>
            <span>{d.snow > 0 ? <><span className="sr">눈 </span>{d.snow.toFixed(1)}cm</> : <span className="sr">눈 없음</span>}</span>
          </li>
        ))}
      </ol>
      {eve && eve > days[0].date && <a className="button wide eve" href={`/calendar?date=${eve}&for=snow`}>눈 오기 전날({korean(eve)}) 알림을 달력에 넣기</a>}
      {cold && <p>AI 답변 여럿이 <a href={questionPage(WINTER_SLUG)} target="_blank" rel="noreferrer">겨울 타이어로 바꿀 기온</a>을 7도로 말합니다. {coldText(region.name, cold, COLD.to)}{snowText(COLD.snow?.[region.slug], COLD.to)} <a href="/shops#cold">다른 지역의 날짜</a></p>}
      <p className="source">날씨: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0), 3시간마다 갱신</p>
    </section>
  );
}
