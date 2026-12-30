import { questionPage, regionCategoryPage } from "@/lib/genrank/pages";
import { EMPTY } from "@/lib/notices";
import { regionQuestion, type Region } from "@/lib/regions";

type Page = { label: string; href: string };

const page = (label: string, slug: string): Page => ({ label, href: questionPage(slug) });
export const WINTER_PAGES = [page("겨울 타이어 질문", "tires-winter-driving-ko"), page("윈터 타이어 전문점 질문", "auto-tires-best-winter-tires")];
export const regionPages = ({ slug, name }: Region) => [page(`${name} 타이어 질문`, regionQuestion(slug)), { label: `${name} 타이어 전문점`, href: regionCategoryPage(slug) }];

/** 숫자가 나온 측정 주와 GenRank.com 페이지 */
export function Source({ period, pages }: { period: string; pages: Page[] }) {
  return (
    <p className="source">
      {period} · 출처: GenRank.com{" "}
      {pages.map((p, i) => (
        <span key={p.href}>{i > 0 && ", "}<a href={p.href} target="_blank" rel="noreferrer">{p.label}</a></span>
      ))}
    </p>
  );
}

export function NoData() {
  return <p className="empty">{EMPTY.noData}</p>;
}
