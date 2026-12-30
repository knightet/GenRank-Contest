import file from "@/data/cold.json";
import type { ColdDates, ColdFile } from "./cold";

/** npm run cold가 쓴 기록. 지난 날짜는 바뀌지 않으므로 저장해 두고 쓴다. */
export const COLD = file as ColdFile;
export const coldOf = (slug: string): ColdDates | null => COLD.regions[slug] ?? null;
