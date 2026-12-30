import { korean } from "@/lib/check/dates";
import { gradeOf } from "@/lib/check/grade";
import type { Wheel, WheelState } from "@/lib/check/history";

const FULL_MM = 8;
const GROOVES = [16, 44, 72];

/** 타이어를 자른 옆모습. 홈을 잰 깊이만큼 판다. */
function Tread({ mm }: { mm: number | null }) {
  const depth = mm === null ? 24 : (Math.min(mm, FULL_MM) / FULL_MM) * 34;
  return (
    <svg viewBox="0 0 100 44" className="tread" aria-hidden="true">
      <path className="tread-rubber" d={`M2 4${GROOVES.map((x) => `H${x}V${4 + depth}H${x + 12}V4`).join("")}H98V40H2Z`} strokeDasharray={mm === null ? "4 4" : undefined} />
    </svg>
  );
}

/** 차를 위에서 본 그림에서 잴 바퀴를 고른다. */
export function CarView({ states, selected, onSelect }: { states: WheelState[]; selected: Wheel; onSelect: (wheel: Wheel) => void }) {
  return (
    <div className="car" role="group" aria-label="잴 바퀴">
      <svg viewBox="14 0 72 220" className="car-body" aria-hidden="true">
        <path d="M22 34Q24 6 50 6T78 34L82 80V182Q82 214 50 214T18 182V80Z" className="car-shell" />
        <path d="M27 74Q50 60 73 74L68 98H32ZM32 166H68L73 188Q50 200 27 188Z" className="car-glass" />
      </svg>
      {states.map(({ wheel, current, previous }) => {
        const grade = current && gradeOf(current.mm);
        return (
          <button key={wheel} type="button" aria-pressed={wheel === selected} className={grade ? `grade-${grade.id}` : ""} onClick={() => onSelect(wheel)}>
            <span>{wheel}</span>
            <Tread mm={current?.mm ?? null} />
            {current && grade ? (
              <><span><strong>{current.mm.toFixed(1)}</strong>mm</span><span className="grade-name">{grade.name}</span></>
            ) : (
              <span className="dim">{previous ? `${korean(previous.date)} ${previous.mm.toFixed(1)}mm` : "아직"}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
