import type { Metadata } from "next";
import { NoData, Source } from "../_components/Source";
import { loadWeeks, period } from "@/lib/tires/store";
import { tallyAnswers, type Tally } from "@/lib/tires/tally";

export const metadata: Metadata = {
  title: "AI가 타이어에 대해 한 말 — 동전 하나, 겨울 타이어",
  description: "AI의 타이어 답변에서 교체 기준과 재는 방법을 말한 답변이 몇 편인지 셌습니다.",
};

function TallyTable({ head, rows }: { head: string; rows: { name: string; tally: Tally }[] }) {
  return (
    <table>
      <thead><tr><th>{head}</th><th>답변</th><th>교체 기준</th><th>재는 방법</th></tr></thead>
      <tbody>
        {rows.map(({ name, tally }) => (
          <tr key={name}><td>{name}</td><td>{tally.total}</td><td>{tally.criteria}</td><td>{tally.method}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AnswersPage() {
  const weeks = loadWeeks();
  const { all, byQuestion, byService } = tallyAnswers(weeks);
  return (
    <main>
      <header>
        <h1>AI가 타이어에 대해 한 말</h1>
        {weeks.length > 0 && (
          <p className="fact">
            AI의 타이어 답변 {all.total}편 중 교체 기준을 말한 답변은 {all.criteria}편, 내 타이어에서 재는 방법을 말한 답변은 <strong>{all.method}편</strong>입니다.
          </p>
        )}
      </header>
      {weeks.length === 0 ? (
        <NoData />
      ) : (
        <>
          <Source period={period(weeks)} href="https://www.genrank.com/ko-kr" label="한국 지수" />
          <section><h2>질문별</h2><TallyTable head="질문" rows={byQuestion} /></section>
          <section><h2>AI 서비스별</h2><TallyTable head="AI 서비스" rows={byService} /></section>
        </>
      )}
      <section>
        <h2>세는 방법</h2>
        <p>답변에서 링크 주소를 지운 뒤 정해 둔 낱말이 있는지 봅니다. 이 숫자는 GenRank가 발표한 값이 아니라 GenRank가 공개한 답변을 이 사이트가 센 값입니다.</p>
        <ul>
          <li>교체 기준: 홈 깊이, 트레드 깊이, 마모 한계, 마모 지시, 한 자리 숫자 mm</li>
          <li>재는 방법: 동전, 100원, 게이지 (공기압 게이지는 뺌)</li>
        </ul>
        <p>낱말로 세기 때문에 뜻이 다른 문장이 섞일 수 있습니다.</p>
      </section>
    </main>
  );
}
