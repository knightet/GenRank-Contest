"use client";

import { useState } from "react";
import { CLOSE_MM, difference, FAR_MM, MIN_TIRES, parseRecords, signed, summarize, toMarkdown, type TestRecord } from "@/lib/measure/records";

const STORAGE_KEY = "tire-coin-test-v1";

export function loadRecords(): TestRecord[] {
  try {
    return parseRecords(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveRecords(records: TestRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

const VERDICT = {
  collecting: "",
  pass: "통과입니다. 이 방식으로 만들어도 됩니다.",
  fail: "아직 통과가 아닙니다. 찍는 법을 확인하고 더 재 보세요.",
  stop: "여기서 멈추세요. 1mm 넘게 어긋난 타이어가 4개입니다. 숫자 대신 3단계 판정으로 낮출지 정해야 합니다.",
};

export function RecordTable({ records, onDelete }: { records: TestRecord[]; onDelete: (id: string) => void }) {
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState(false);
  const s = summarize(records);
  const night = records.filter((r) => r.light === "밤").length;

  async function copy() {
    try {
      // http 주소(같은 와이파이)에서는 클립보드 기능이 없어 아래 글상자로 대신한다.
      await navigator.clipboard.writeText(toMarkdown(records));
      setCopied("복사했습니다.");
    } catch {
      setManual(true);
      setCopied("아래 글을 길게 눌러 복사하세요.");
    }
  }

  return (
    <section aria-label="시험 기록">
      <h2>시험 기록</h2>
      {records.length === 0 ? (
        <p>아직 없습니다. 타이어 {MIN_TIRES}개를 낮과 밤에 나눠 재면 통과 여부가 나옵니다.</p>
      ) : (
        <>
          <p>
            {s.total}개 중 {s.close}개가 {CLOSE_MM}mm 안쪽, {s.far}개가 {FAR_MM}mm 넘게 어긋남. 낮 {s.total - night}개, 밤 {night}개.
            {s.verdict === "collecting" && ` ${MIN_TIRES - s.total}개 더 재면 판정합니다.`}
          </p>
          {VERDICT[s.verdict] && <p className={`verdict ${s.verdict}`}>{VERDICT[s.verdict]}</p>}
          {s.total >= 3 && Math.abs(s.bias) > 0.3 && (
            <p className="warn">
              사진 값이 평균 {Math.abs(s.bias).toFixed(1)}mm {s.bias < 0 ? "얕게" : "깊게"} 나옵니다.
              {s.bias < 0 ? " 휴대폰을 표면 높이로 더 낮추고 동전을 카메라 쪽 벽에 붙여 보세요." : " 표면 선을 너무 높게 누르지 않았는지 보세요."}
            </p>
          )}
          <table>
            <thead>
              <tr><th>타이어</th><th>사진</th><th>게이지</th><th>차이</th><th><span className="sr">지우기</span></th></tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.label} <small>{r.light}</small></td>
                  <td>{r.coinMm.toFixed(1)}</td>
                  <td>{r.gaugeMm.toFixed(1)}</td>
                  <td className={Math.abs(difference(r)) > CLOSE_MM ? "off" : ""}>{signed(difference(r))}</td>
                  <td><button type="button" className="small" aria-label={`${r.label} 지우기`} onClick={() => confirm(`${r.label} 기록을 지울까요?`) && onDelete(r.id)}>지우기</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="wide" onClick={copy}>표 복사</button>
          <p aria-live="polite">{copied}</p>
          {manual && <textarea readOnly rows={6} value={toMarkdown(records)} onFocus={(e) => e.target.select()} aria-label="복사할 표" />}
        </>
      )}
    </section>
  );
}
