import { DAEJEON_CATEGORY_PAGE, questionPage } from "@/lib/genrank/pages";
import { DAEJEON_SLUG } from "@/lib/tires/questions";

type Page = { label: string; href: string };

const page = (label: string, slug: string): Page => ({ label, href: questionPage(slug) });
export const WINTER_PAGES = [page("겨울 타이어 질문", "tires-winter-driving-ko"), page("윈터 타이어 전문점 질문", "auto-tires-best-winter-tires")];
export const DAEJEON_PAGES = [page("대전 타이어 질문", DAEJEON_SLUG), { label: "대전 타이어 전문점", href: DAEJEON_CATEGORY_PAGE }];
export const ALL_PAGES = [...WINTER_PAGES, DAEJEON_PAGES[0]];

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
  return <p className="empty">아직 GenRank 데이터를 받지 않았습니다. 받은 뒤 이 화면에 표시합니다.</p>;
}
