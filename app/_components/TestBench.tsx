"use client";

import { useEffect, useState } from "react";
import type { TestRecord } from "@/lib/measure/records";
import { CoinMeasure } from "./CoinMeasure";
import { GaugeForm } from "./GaugeForm";
import { loadRecords, RecordTable, saveRecords } from "./RecordTable";

export function TestBench() {
  const [records, setRecords] = useState<TestRecord[]>([]);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => setRecords(loadRecords()), []);

  function store(next: TestRecord[]) {
    setRecords(next);
    setMessage(saveRecords(next) ? "" : "이 브라우저에 저장하지 못했습니다. 화면을 닫기 전에 표를 복사해 두세요.");
  }

  function add(record: Omit<TestRecord, "id">) {
    store([...records, { ...record, id: `${Date.now()}-${records.length}`, label: record.label || `타이어 ${records.length + 1}` }]);
    setRound(round + 1);
  }

  return (
    <>
      <section aria-label="측정">
        <CoinMeasure key={round}>{(depth) => <GaugeForm coinMm={depth} onAdd={add} />}</CoinMeasure>
        {message && <p className="warn" role="alert">{message}</p>}
      </section>
      <RecordTable records={records} onDelete={(id) => store(records.filter((r) => r.id !== id))} />
    </>
  );
}
