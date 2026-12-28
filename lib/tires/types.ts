/** 한 AI 서비스가 한 주에 한 질문에 준 답변에서 센 것. 답변 원문은 저장하지 않는다. */
export type AnswerRecord = {
  serviceId: string;
  service: string;
  /** 교체 기준(홈 깊이, 마모 한계)을 말했나 */
  criteria: boolean;
  /** 내 타이어에서 재는 방법(동전, 깊이 게이지)을 말했나 */
  method: boolean;
  pressure: boolean;
  /** 답변이 이름을 부른 곳 */
  names: string[];
};

export type QuestionRecord = { slug: string; text: string; answers: AnswerRecord[] };

export type WeekFile = {
  /** 측정 주가 시작하는 일요일 (YYYY-MM-DD) */
  week: string;
  collectedAt: string;
  source: "GenRank.com";
  questions: QuestionRecord[];
};
