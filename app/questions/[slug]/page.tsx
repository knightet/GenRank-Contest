import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AiCriteria } from "../../_components/AiCriteria";
import { Source } from "../../_components/Source";
import { WeekChart } from "../../_components/WeekChart";
import { questionPage } from "@/lib/genrank/pages";
import { replacementCriteria } from "@/lib/tires/criteria";
import { depthByWeek } from "@/lib/tires/findings";
import { QUESTIONS } from "@/lib/tires/questions";
import { weeksNow } from "@/lib/genrank/live";
import { questionShareImage } from "@/lib/site";
import { onlyQuestion, period } from "@/lib/tires/store";
import { tallyAnswers } from "@/lib/tires/tally";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => QUESTIONS.map(({ slug }) => ({ slug }));

/** 새 측정 주가 API에 나오면 첫 화면과 같은 때에 반영한다. */
export const revalidate = 10800;

async function load(slug: string) {
  const weeks = onlyQuestion((await weeksNow()).weeks, slug);
  if (weeks.length === 0) notFound();
  return { weeks, text: weeks[0].questions[0].text, tally: tallyAnswers(weeks) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { text, tally } = await load(slug);
  return {
    title: `“${text}” AI 답변`,
    description: `AI의 답변 ${tally.all.total}편 중 타이어 홈 깊이나 마모 한계를 말한 답변은 ${tally.all.criteria}편입니다. 주별, AI 서비스별로 셌습니다.`,
    alternates: { canonical: `/questions/${slug}` },
    openGraph: questionShareImage({ slug, text }),
  };
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const { weeks, text, tally } = await load(slug);
  const criteria = replacementCriteria(weeks);
  return (
    <main>
      <div className="pair">
      <header>
      <h1>{text}</h1>
      <p className="fact">이 질문에 AI가 준 답변 {tally.all.total}편 중 홈 깊이나 마모 한계를 말한 답변은 <strong>{tally.all.criteria}편</strong>입니다.</p>
      </header>
      <div>
      <WeekChart counts={depthByWeek(weeks)} />
      <Source period={period(weeks)} pages={[{ label: "이 질문의 순위와 답변", href: questionPage(slug) }]} />
      </div>
      </div>
      <div className="pair">
      {criteria.length > 0 && <section><h2>답변이 말한 교체 기준</h2><AiCriteria criteria={criteria} /></section>}
      <section>
        <h2>AI 서비스별</h2>
        <table>
          <thead><tr><th>AI 서비스</th><th>답변</th><th>깊이·마모</th><th>공기압</th></tr></thead>
          <tbody>{tally.byService.map(({ name, tally: t }) => <tr key={name}><td>{name}</td><td>{t.total}</td><td>{t.criteria}</td><td>{t.pressure}</td></tr>)}</tbody>
        </table>
        <p className="dim">GenRank가 공개한 답변을 이 사이트가 센 값입니다. <a href="/answers">세는 방법</a></p>
      </section>
      </div>
      <a className="button primary wide" href="/">내 타이어 재기</a>
      <a className="button wide" href="/shops">지역별 가게 보기</a>
    </main>
  );
}
