import { WAITING } from "@/lib/notices";

export default function Loading() {
  return <main><p className="empty" role="status">{WAITING.page}</p></main>;
}
