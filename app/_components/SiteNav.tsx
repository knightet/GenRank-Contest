import Link from "next/link";

const LINKS = [
  { href: "/", label: "홈 깊이 재기" },
  { href: "/shops", label: "대전 타이어 가게" },
  { href: "/answers", label: "AI가 한 말" },
];

export function SiteNav() {
  return (
    <nav aria-label="메뉴">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href}>{l.label}</Link>
      ))}
    </nav>
  );
}
