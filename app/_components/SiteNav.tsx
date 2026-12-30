import Link from "next/link";

const LINKS = [
  { href: "/", label: "내 타이어" },
  { href: "/shops", label: "지역 가게" },
  { href: "/answers", label: "AI가 빠뜨린 것" },
  { href: "/example", label: "결과 예시" },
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
