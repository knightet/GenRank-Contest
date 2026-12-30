import type { Metadata } from "next";

export const metadata: Metadata = { title: "없는 페이지" };

export default function NotFound() {
  return (
    <main>
      <h1>없는 페이지입니다</h1>
      <p>주소가 바뀌었거나, AI 답변에 더는 나오지 않는 가게일 수 있습니다.</p>
      <a className="button primary wide" href="/">내 타이어 재기</a>
      <a className="button wide" href="/shops">지역 가게 보기</a>
    </main>
  );
}
