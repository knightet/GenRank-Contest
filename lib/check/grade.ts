export type GradeId = "enough" | "snow" | "soon" | "now";

export type Grade = { id: GradeId; name: string; advice: string };

const GRADES: (Grade & { from: number })[] = [
  { id: "enough", from: 4, name: "넉넉함", advice: "겨울 눈길 기준으로 쓰는 4mm를 넘습니다. 한 달 뒤에 다시 재 보세요." },
  { id: "snow", from: 3, name: "겨울 눈길 주의", advice: "4mm보다 얕으면 겨울 타이어도 눈길에서 힘이 떨어진다고 알려져 있습니다. 눈 예보가 있으면 교체를 알아보세요." },
  { id: "soon", from: 1.6, name: "곧 교체", advice: "타이어 회사가 교체를 권하는 3mm보다 얕습니다. 가게에서 게이지로 확인하고 교체 날짜를 잡으세요." },
  { id: "now", from: -Infinity, name: "지금 교체", advice: "마모 한계로 쓰는 1.6mm보다 얕게 나왔습니다. 운전하기 전에 가게에 문의하세요." },
];

/** 화면에 보이는 값(소수 한 자리)으로 판정한다. 경계값은 위 구간에 넣는다. */
export function gradeOf(mm: number): Grade {
  const { id, name, advice } = GRADES.find((g) => mm >= g.from)!;
  return { id, name, advice };
}

/** 사진 값은 0.5mm쯤 어긋날 수 있어, 3mm에 가깝거나 더 얕으면 늘 게이지 확인을 권한다. */
export const needsGauge = (mm: number) => mm <= 3.5;
