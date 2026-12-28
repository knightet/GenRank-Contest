# 동전 하나, 겨울 타이어

차를 모는 사람이 한파·눈 예보가 뜬 저녁 주차장에서, 100원 동전 하나로 타이어 홈 깊이를 재 보는 웹입니다.

> 개발 중입니다. 측정 시험 도구와 GenRank.com 수집 코드, 대전 가게·AI 답변 화면이 있습니다. 주차장 시험은 아직 하지 않았습니다.

## 재는 방법
1. 바퀴를 따라 도는 굵은 홈에 100원 동전을 홈 방향으로 세우고, 카메라 쪽 벽에 붙여 표면 높이에서 찍습니다.
2. 사진에서 동전 테두리 6곳 이상과 타이어 표면 선 양 끝을 누릅니다.
3. 점에 타원을 맞춘 뒤 원으로 되돌려 깊이를 계산합니다.

`깊이 = 24 × (1 − 보이는 높이 ÷ 동전 지름)` (`lib/measure/coinDepth.ts`)

사진은 기기 안에서만 계산하고 서버로 보내지 않습니다. 시험 기록은 브라우저에만 저장합니다.

## 주차장 시험 기준
- 통과: 타이어 10개 이상을 재서 80% 이상이 깊이 게이지와 0.5mm 안쪽으로 맞음
- 중단: 1mm 넘게 어긋나는 타이어가 4개 이상

시험 결과: 아직 없음

## GenRank.com 데이터
| 질문 | 쓰는 곳 |
| --- | --- |
| `tires-winter-driving-ko` | AI가 한 말 (`/answers`) |
| `auto-tires-best-winter-tires` | AI가 한 말 |
| `services-auto-tires--daejeon` | 대전 타이어 가게 (`/shops`), AI가 한 말 |

- API: `GET /runs`, `GET /questions/{slug}/results` (모두 `language=ko`)
- `npm run collect`가 측정이 끝난 최근 10주 중 없는 주만 받아 `data/weeks/`에 저장합니다. 화면은 이 파일만 읽습니다.
- 답변 원문은 저장소에 넣지 않습니다. 낱말 포함 여부와 이름만 남기고, 사람이 확인할 문장은 `data/review/`에 따로 만들어 올리지 않습니다.
- 가게는 최근 4주 답변에 나온 이름을 이름순으로 보여 줍니다. GenRank 순위가 아닙니다. 앱 이름과 지점 없이 나온 체인 이름은 `data/not-shops.json`에서 뺍니다.
- 낱말로 센 숫자는 이 사이트가 계산한 값이며 GenRank.com이 발표한 값이 아닙니다.

출처: GenRank.com

## 실행
```bash
npm install
npm test
cp .env.example .env.local   # GENRANK_API_KEY 값을 적는다
npm run collect
npm run build
npm start -- -H 0.0.0.0   # 같은 와이파이의 휴대폰에서 http://<컴퓨터 주소>:3000
```

## 한계
참고용 측정입니다. 공기압, 제조일, 편마모, 균열은 알 수 없습니다. 3mm 근처라면 정비소에서 게이지로 확인하세요.

## AI 도구 사용
Claude Code: 측정 계산, 수집, 화면, 테스트 코드 작성
