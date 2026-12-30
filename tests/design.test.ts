import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SHEETS = ["app/first-paint.css", "app/globals.css", "app/widths.css"];
/** 색 이름은 첫 HTML에 넣는 파일에 있다. 금지한 것은 세 파일을 모두 본다. */
const css = SHEETS.map((f) => readFileSync(f, "utf8")).join("\n");
/** 어두운 화면의 색과, 기기를 밝게 쓰는 사람에게 주는 색 */
const [darkCss, lightCss] = css.split("@media (prefers-color-scheme: light)");
const THEMES = { 어두운: darkCss, 밝은: lightCss.slice(0, lightCss.indexOf("\n}")) };
const NAMES = ["asphalt", "rubber", "edge", "ink", "dim", "paint", "fit", "bad", "soon", "snow"];
const tokenIn = (theme: string, name: string) => new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(theme)![1];

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG 대비. 본문 글자는 4.5 이상이어야 한다. */
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path.join(dir, f.name)) : /\.(tsx|ts|css)$/.test(f.name) ? [path.join(dir, f.name)] : []));

describe("화면의 색", () => {
  it.each(Object.entries(THEMES))("%s 화면: 글자색은 두 바탕색 위에서 모두 대비 7 이상이다", (_, theme) => {
    for (const ink of ["ink", "dim", "paint", "fit", "bad", "soon", "snow"]) {
      for (const ground of ["asphalt", "rubber"]) expect(contrast(tokenIn(theme, ink), tokenIn(theme, ground)), `${ink} / ${ground}`).toBeGreaterThanOrEqual(7);
    }
  });

  it.each(Object.entries(THEMES))("%s 화면: 색을 채운 버튼과 눈 예보 칸 위의 글자도 대비 7 이상이다", (_, theme) => {
    for (const fill of ["paint", "fit", "bad", "soon", "snow", "ink", "dim"]) expect(contrast(tokenIn(theme, "asphalt"), tokenIn(theme, fill)), fill).toBeGreaterThanOrEqual(7);
  });

  it.each(Object.entries(THEMES))("%s 화면: 테두리는 바탕과 대비 2 이상이다", (_, theme) => {
    expect(contrast(tokenIn(theme, "edge"), tokenIn(theme, "asphalt"))).toBeGreaterThanOrEqual(2);
  });

  it("두 화면 모두 같은 열 가지 이름으로만 색을 정한다", () => {
    for (const theme of Object.values(THEMES)) expect([...theme.matchAll(/^\s+--([a-z]+): #/gm)].map((m) => m[1])).toEqual(NAMES);
  });

  it("사진 위와 화면에 대고 재는 곳은 밝은 화면에서도 어두운 색을 쓴다", () => {
    expect(darkCss).toContain(":root, .stage, .screen-gauge {");
    expect(THEMES.밝은).not.toMatch(/\.stage|\.screen-gauge/);
  });
});

describe("쓰지 않기로 한 것", () => {
  it("그라데이션, 유리 효과, 한쪽 색 띠를 쓰지 않는다", () => {
    expect(css).not.toMatch(/gradient|backdrop-filter|blur\(|border-left:|border-inline-start:/);
  });

  it("화면 코드에 이모지를 쓰지 않는다", () => {
    for (const file of [...files("app"), ...files("lib")]) expect(readFileSync(file, "utf8"), file).not.toMatch(/\p{Extended_Pictographic}\uFE0F|[\u{1F300}-\u{1FAFF}]/u);
  });
});
