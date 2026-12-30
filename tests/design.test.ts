import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync("app/globals.css", "utf8");
const token = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)![1];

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
  it("글자색은 두 바탕색 위에서 모두 대비 7 이상이다", () => {
    for (const ink of ["ink", "dim", "paint", "fit", "bad"]) {
      for (const ground of ["asphalt", "rubber"]) expect(contrast(token(ink), token(ground)), `${ink} / ${ground}`).toBeGreaterThanOrEqual(7);
    }
  });

  it("노란 버튼 위의 글자도 대비 7 이상이다", () => {
    expect(contrast("#1b1600", token("paint"))).toBeGreaterThanOrEqual(7);
  });

  it("색은 여덟 가지 이름으로만 정한다", () => {
    expect([...css.matchAll(/^\s+--([a-z]+): #/gm)].map((m) => m[1])).toEqual(["asphalt", "rubber", "edge", "ink", "dim", "paint", "fit", "bad"]);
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
