"use client";

import { useState } from "react";
import { aiLine, shareText, type ShareCard } from "@/lib/check/share";
import { SITE_URL } from "@/lib/site";

const W = 1080;
const H = 1350;

const roadFont = () => getComputedStyle(document.documentElement).getPropertyValue("--road").trim() || "sans-serif";

/** 결과를 그림 한 장으로 그린다. 화면과 같은 아스팔트색, 노랑, 큰 글씨를 쓴다. */
function draw(card: ShareCard): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const road = roadFont();
  const text = (value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(value, x, y);
  };
  c.fillStyle = "#17191b";
  c.fillRect(0, 0, W, H);
  text("내 타이어 홈 깊이", 80, 150, `64px ${road}, sans-serif`, "#e6e8e9");
  const [, month, day] = card.date.split("-").map(Number);
  text(`${month}월 ${day}일에 잰 값`, 80, 210, "36px sans-serif", "#aeb4b9");

  const number = card.worst.mm.toFixed(1);
  c.font = `340px ${road}, sans-serif`;
  const width = c.measureText(number).width;
  text(number, 80, 560, `340px ${road}, sans-serif`, "#e6e8e9");
  text("mm", 80 + width + 16, 560, "600 72px sans-serif", "#e6e8e9");
  text(card.grade, 80, 660, `80px ${road}, sans-serif`, "#f5c83a");
  text(`가장 얕은 ${card.worst.wheel} 바퀴`, 80, 720, "40px sans-serif", "#aeb4b9");

  card.wheels.forEach((w, i) => {
    const x = 80 + (i % 2) * 470;
    const y = 782 + Math.floor(i / 2) * 186;
    c.fillStyle = "#24272a";
    c.beginPath();
    c.roundRect(x, y, 450, 166, 20);
    c.fill();
    text(w.wheel, x + 32, y + 62, "36px sans-serif", "#aeb4b9");
    text(w.mm === null ? "안 잼" : `${w.mm.toFixed(1)}mm`, x + 32, y + 134, "700 60px sans-serif", w.mm === null ? "#aeb4b9" : "#e6e8e9");
  });
  if (card.ai) text(`${aiLine(card.ai)} · GenRank.com`, 80, 1192, "600 32px sans-serif", "#e6e8e9");
  text("카드로 잰 참고값입니다. 가게에서 게이지로 확인하세요.", 80, 1244, "32px sans-serif", "#aeb4b9");
  text(SITE_URL.replace("https://", ""), 80, 1298, "600 36px sans-serif", "#f5c83a");
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));

/** 결과 그림과 글을 가족에게 보낸다. 공유 창이 없는 기기에서는 그림을 내려받고 글을 복사한다. */
export function ShareResult({ card, region }: { card: ShareCard; region: string | null }) {
  const [status, setStatus] = useState("");

  async function send() {
    const message = shareText(card, SITE_URL, region);
    try {
      // 큰 글꼴은 쓰는 글자만 나눠 받으므로, 그림에 쓸 글자를 먼저 받아 둔다.
      await document.fonts.load(`64px ${roadFont()}`, `내 타이어 홈 깊이 ${card.grade} ${card.worst.mm.toFixed(1)}`).catch(() => undefined);
      const blob = await toBlob(draw(card));
      if (!blob) throw new Error("no image");
      const file = new File([blob], `타이어-결과-${card.date}.png`, { type: "image/png" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: message });
        return setStatus("");
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(link.href);
      await navigator.clipboard?.writeText(message).catch(() => undefined);
      setStatus("그림을 내려받고 보낼 글을 복사했습니다. 메신저에 붙여 넣으세요.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("그림을 만들지 못했습니다. 아래 “가게에 보낼 글”을 써 주세요.");
    }
  }

  return (
    <>
      <button type="button" className="wide" onClick={send}>가족에게 결과 그림 보내기</button>
      {status && <p role="status">{status}</p>}
    </>
  );
}
