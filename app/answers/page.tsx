import type { Metadata } from "next";
import { AiCriteria } from "../_components/AiCriteria";
import { ColdMap } from "../_components/ColdMap";
import { NoData, Source, WINTER_PAGES } from "../_components/Source";
import { SnowVsAnswers } from "../_components/SnowVsAnswers";
import { WeekChart } from "../_components/WeekChart";
import { korean } from "@/lib/check/dates";
import { questionPage, TIRE_CATEGORY_PAGE } from "@/lib/genrank/pages";
import { replacementCriteria } from "@/lib/tires/criteria";
import { changedMinds, depthByWeek, quietPeriod, saidInstead, WINTER_SLUG, type Evidence } from "@/lib/tires/findings";
import { weeksNow } from "@/lib/genrank/live";
import { period } from "@/lib/tires/store";
import { tallyAnswers, type Tally } from "@/lib/tires/tally";

export const metadata: Metadata = {
  title: "AI가 빠뜨린 타이어 깊이",
  description: "AI의 타이어 답변을 주마다 세어, 홈 깊이를 말한 답변이 언제 사라졌고 교체 기준이 어떻게 달라졌는지 근거 문장과 함께 보여 줍니다.",
  alternates: { canonical: "/answers" },
};

type Row = { name: string; href?: string; tally: Tally };

function TallyTable({ head, rows }: { head: string; rows: Row[] }) {
  return (
    <table>
      <thead><tr><th>{head}</th><th>답변</th><th>깊이·마모</th><th>동전·게이지</th></tr></thead>
      <tbody>
        {rows.map(({ name, href, tally }) => (
          <tr key={name}>
            <td>{href ? <a href={href}>{name}</a> : name}</td>
            <td>{tally.total}</td><td>{tally.criteria}</td><td>{tally.method}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Said({ e }: { e: Evidence }) {
  return (
    <div>
      <p><small>{korean(e.week)} 주</small><br /><strong>{e.mm}mm</strong></p>
      <blockquote>“{e.quote}”<cite><a href={questionPage(e.slug)} target="_blank" rel="noreferrer">{e.question}</a></cite></blockquote>
    </div>
  );
}

/** 새 측정 주가 API에 나오면 첫 화면과 같은 때에 반영한다. */
export const revalidate = 10800;

export default async function AnswersPage() {
  const { weeks } = await weeksNow();
  if (weeks.length === 0) return <main><h1>AI가 빠뜨린 타이어 깊이</h1><NoData /></main>;

  const { all, byQuestion, byService } = tallyAnswers(weeks);
  const slugs = new Map(weeks.flatMap((w) => w.questions.map((q): [string, string] => [q.text, q.slug])));
  const quiet = quietPeriod(weeks);
  const changed = changedMinds(weeks);
  return (
    <main>
      <div className="pair">
      <header>
        <h1>{quiet ? <>{korean(quiet.from)} 주부터<br />AI 답변에서<br />“몇 mm”가 사라졌습니다</> : "AI가 말한 타이어 깊이"}</h1>
        {quiet && <p className="fact">그전 {quiet.before.weeks}주에는 답변 {quiet.before.total}편 중 {quiet.before.depth}편이 홈 깊이나 마모 한계를 말했습니다. 그 뒤 {quiet.quiet.weeks}주에는 {quiet.quiet.total}편 중 <strong>{quiet.quiet.depth}편</strong>입니다.</p>}
      </header>
      <div>
        <WeekChart counts={depthByWeek(weeks)} />
        <Source period={period(weeks)} pages={WINTER_PAGES} />
        <SnowVsAnswers weeks={weeks} />
      </div>
      </div>

      <div className="pair">

      {quiet && (
        <section>
          <h2>측정하는 AI가 바뀐 탓은 아닐까?</h2>
          <p>지금도 측정하는 AI만 골라 다시 세어도 {quiet.sameServices.total}편 중 {quiet.sameServices.depth}편에서 {quiet.quiet.total}편 중 {quiet.quiet.depth}편으로 줄었습니다. 다만 GenRank의 측정 방법도 12월 6일 주에 바뀌어, 왜 사라졌는지는 이 숫자만으로 알 수 없습니다.</p>
          <h2 className="next">대신 무엇을 말했나</h2>
          <p>마모를 확인하라고만 하고 기준은 말하지 않은 답변이 {quiet.wearOnly}편 있었습니다.</p>
          <p>같은 기간 “겨울철 주행에 좋은 타이어는?”의 답변 {quiet.winter.total}편 중 {quiet.winter.temperature}편은 <b>기온 7도</b>를, {quiet.winter.pressure}편은 <b>공기압</b>을 말했습니다.</p>
          {saidInstead(weeks, quiet.from, 6).map((s) => (
            <blockquote key={s.service}>“{s.quote}”<cite>{s.service}, {korean(s.week)} 주 · <a href={questionPage(WINTER_SLUG)} target="_blank" rel="noreferrer">GenRank.com 질문</a></cite></blockquote>
          ))}
          <Source period={`측정 주 ${quiet.from}부터 ${quiet.quiet.weeks}주`} pages={WINTER_PAGES.slice(0, 1)} />
        </section>
      )}

      {changed.length > 0 && (
        <section>
          <h2>같은 AI도 기준을 다르게 말했습니다</h2>
          {changed.map((c) => (
            <article key={c.service} className="changed">
              <h3>{c.service}</h3>
              <Said e={c.first} />
              <Said e={c.last} />
            </article>
          ))}
        </section>
      )}
      </div>

      <ColdMap weeks={weeks} />

      <div className="pair">
      <section>
        <h2>답변에 나온 교체 기준</h2>
        <AiCriteria criteria={replacementCriteria(weeks)} />
        <Source period={period(weeks)} pages={WINTER_PAGES} />
        <a className="button primary wide" href="/">내 타이어와 비교하기</a>
      </section>

      <section>
        <h2>질문별, AI 서비스별</h2>
        <p>답변 {all.total}편 중 동전이나 게이지로 재는 방법을 말한 답변은 {all.method}편입니다.</p>
        <TallyTable head="질문" rows={byQuestion.map((r) => ({ ...r, href: `/questions/${slugs.get(r.name)}` }))} />
        <br />
        <TallyTable head="AI 서비스" rows={byService} />
        <Source period={period(weeks)} pages={[...WINTER_PAGES, { label: "타이어 카테고리", href: TIRE_CATEGORY_PAGE }]} />
      </section>
      </div>

      <section>
        <h2>세는 방법</h2>
        <p>답변에서 링크 주소를 지운 뒤 정해 둔 낱말이 있는지 봅니다. 이 숫자는 GenRank가 발표한 값이 아니라 GenRank가 공개한 답변을 이 사이트가 센 값입니다.</p>
        <ul>
          <li>깊이·마모: 홈 깊이, 트레드 깊이, 마모 한계, 마모 지시, 한 자리 숫자 mm, 32분의 1인치</li>
          <li>교체 기준: 홈이나 마모를 말한 문장에 나온 1~5mm 숫자와 “절반 이하”. 인치는 mm로 바꿉니다. 한 답변이 둘 이상을 말하면 깊은 쪽을 셉니다.</li>
          <li>마모 확인: “마모 상태”, “마모도”, “마모가 심”이 나온 문장에서 확인하라고 한 답변</li>
          <li>동전·게이지: 동전, 100원, 게이지 (공기압 게이지는 뺌)</li>
        </ul>
        <p>따옴표 안은 답변에서 옮긴 문장입니다. 꾸밈 기호와 각주 번호만 지웠고, 길면 끝을 줄였습니다. GenRank.com 질문 페이지는 최신 주의 답변을 보여 주므로 지난 주의 문장은 거기 없을 수 있습니다.</p>
        <p>낱말로 세기 때문에 뜻이 다른 문장이 섞일 수 있습니다.</p>
      </section>
    </main>
  );
}
