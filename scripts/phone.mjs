// 휴대폰 화면 검사. 실행 중인 사이트를 크롬으로 열어 폭마다 가로 넘침, 누르는 칸의 높이, 입력 글자 크기를 잰다.
// 쓰는 법: npm start 뒤에 npm run phone (다른 주소는 npm run phone -- https://...)
// 결과는 docs/phone-check.md에 쓰고, 하나라도 기준에 못 미치면 실패로 끝난다.
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3000";
const WIDTHS = [320, 360, 375, 390, 412, 430, 768];
const MIN_TAP = 44;
const MIN_INPUT_FONT = 16;

/** 기록이 있는 사람의 첫 화면도 본다. 결과, 추이 그래프, 가게가 한꺼번에 나오는 가장 긴 화면이다. */
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const RECORDS = [
  ...["앞 왼쪽", "앞 오른쪽", "뒤 왼쪽", "뒤 오른쪽"].map((wheel, i) => ({ wheel, mm: 5.2 - i * 0.3, date: "2026-08-30", tire: 0 })),
  ...["앞 왼쪽", "앞 오른쪽", "뒤 왼쪽", "뒤 오른쪽"].map((wheel, i) => ({ wheel, mm: 4.6 - i * 0.6, date: today, tire: 0 })),
];
const PAGES = [
  { name: "첫 화면", path: "/" },
  { name: "첫 화면(잰 뒤)", path: "/", storage: { "tire-checks-v1": JSON.stringify(RECORDS), "tire-region-v1": "jeonju" } },
  { name: "결과 예시", path: "/example" },
  { name: "화면에 대고 재기", path: "/", open: "사진 없이, 화면에 대고 재기" },
  { name: "닳은 모양", path: "/", open: "홈 세 줄로 닳은 모양 보기" },
  { name: "지역 지도", path: "/shops" },
  { name: "지역 가게", path: "/shops/daejeon" },
  { name: "AI가 빠뜨린 것", path: "/answers" },
  { name: "질문별", path: "/questions/tires-winter-driving-ko" },
  { name: "데이터 상태", path: "/data" },
  { name: "시험 도구", path: "/test" },
];

/** 화면에 보이는 것만 잰다. 글 속 링크는 줄 높이를 따르므로 누르는 칸에서 뺀다. */
function measure() {
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
  const taps = [...document.querySelectorAll("button, .button, summary, nav a, select, input:not([type=file]), .region-map a, .this-week a.button")].filter(shown);
  const low = taps.map((el) => ({ h: Math.round(el.getBoundingClientRect().height), what: (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 20) })).sort((a, b) => a.h - b.h)[0];
  const fields = [...document.querySelectorAll("input:not([type=file]):not([type=range]), select, textarea")].filter(shown);
  const wide = [...document.querySelectorAll("body *")].filter((el) => shown(el) && el.getBoundingClientRect().right > window.innerWidth + 1 && !el.closest("[data-scroll]")).length;
  return {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    wide,
    taps: taps.length,
    tap: low?.h ?? null,
    tapWhat: low?.what ?? "",
    font: fields.length ? Math.min(...fields.map((el) => parseFloat(getComputedStyle(el).fontSize))) : null,
  };
}

const browser = await chromium.launch({ channel: "chrome" });
const rows = [];
const bad = [];
await Promise.all(WIDTHS.map(async (width) => {
  const context = await browser.newContext({ viewport: { width, height: 844 }, locale: "ko-KR", timezoneId: "Asia/Seoul", colorScheme: process.env.SCHEME === "light" ? "light" : "dark" });
  for (const page of PAGES) {
    const tab = await context.newPage();
    if (page.storage) await tab.addInitScript((s) => { for (const k in s) localStorage.setItem(k, s[k]); }, page.storage);
    else await tab.addInitScript(() => localStorage.clear());
    await tab.goto(base + page.path, { waitUntil: "load" });
    await tab.waitForTimeout(900); // 저장한 기록과 예보가 화면에 들어올 때까지
    if (page.open) await tab.getByText(page.open).click();
    const m = await tab.evaluate(measure);
    rows.push({ width, ...page, ...m });
    if (m.overflow > 0 || m.wide > 0) bad.push(`${page.name} ${width}px: 가로로 ${m.overflow}px 넘침, 화면 밖 요소 ${m.wide}개`);
    if (m.tap !== null && m.tap < MIN_TAP) bad.push(`${page.name} ${width}px: "${m.tapWhat}" 높이 ${m.tap}px`);
    if (m.font !== null && m.font < MIN_INPUT_FONT) bad.push(`${page.name} ${width}px: 입력 글자 ${m.font}px`);
    await tab.close();
  }
  await context.close();
}));
await browser.close();

const cell = (name, width) => { const r = rows.find((x) => x.name === name && x.width === width); return `${r.overflow > 0 ? `${r.overflow}px 넘침` : "0"} / ${r.tap ?? "-"}`; };
const lines = [
  "# 휴대폰 화면 검사",
  "",
  `\`npm run phone\`이 크롬으로 재서 쓴 파일입니다. 화면 ${PAGES.length}개를 폭 ${WIDTHS.length}가지로 열어 ${rows.length}번 쟀습니다.`,
  "",
  `- 기준: 가로 넘침 0px, 누르는 칸 높이 ${MIN_TAP}px 이상, 입력 글자 ${MIN_INPUT_FONT}px 이상(아이폰이 화면을 확대하지 않는 크기)`,
  `- 결과: ${bad.length === 0 ? "모두 통과" : `${bad.length}건 미달`}. 가장 낮은 누르는 칸 ${Math.min(...rows.filter((r) => r.tap !== null).map((r) => r.tap))}px, 가장 작은 입력 글자 ${Math.min(...rows.filter((r) => r.font !== null).map((r) => r.font))}px, 잰 누르는 칸 ${rows.reduce((n, r) => n + r.taps, 0)}개`,
  `- 잰 날: ${today}`,
  "",
  "칸의 값은 `가로 넘침(px) / 가장 낮은 누르는 칸(px)`입니다.",
  "",
  `| 화면 | ${WIDTHS.map((w) => `${w}px`).join(" | ")} |`,
  `| --- | ${WIDTHS.map(() => "---").join(" | ")} |`,
  ...PAGES.map((p) => `| ${p.name} | ${WIDTHS.map((w) => cell(p.name, w)).join(" | ")} |`),
  "",
  ...(bad.length ? ["## 미달", "", ...bad.map((b) => `- ${b}`), ""] : []),
];
writeFileSync(new URL("../docs/phone-check.md", import.meta.url), lines.join("\n"));
console.log(lines.slice(4, 7).join("\n"));
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
