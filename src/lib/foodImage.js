// 룰렛 결과 이미지. docs/DESIGN.md 12장
import { W, startImage } from "./shareImage.js";
import { toneOf } from "./food.js";

// styles.css의 .wheel-tone, .wheel-label과 같은 색
const TONES = ["#2a3a6b", "#5f74b8", "#d3dcf5"];
const LABELS = ["#fff", "#fff", "#1d2b5e"];

// foods: 원판에 있던 메뉴, angle: 멈춘 각도, result: 나온 메뉴
export function drawFood(canvas, { foods, angle, result }) {
  const { ctx, family, text, fit } = startImage(canvas, {
    from: "#1d2b5e",
    to: "#0a1024",
    label: "오늘 뭐 먹지",
    address: "yidanee39.github.io/kbo-calendar/food",
  });

  const R = 370;
  const n = foods.length;
  const slice = (Math.PI * 2) / n;
  ctx.save();
  ctx.translate(W / 2, 570);
  ctx.save();
  ctx.rotate((angle * Math.PI) / 180 - Math.PI / 2); // 0도는 12시 방향
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 5;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${n > 14 ? 33 : n > 8 ? 41 : 48}px ${family}`;
  foods.forEach((name, i) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, i * slice, (i + 1) * slice);
    ctx.closePath();
    ctx.fillStyle = TONES[toneOf(i, n)];
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.rotate((i + 0.5) * slice);
    ctx.fillStyle = LABELS[toneOf(i, n)];
    ctx.fillText(name, R * 0.83, 0);
    ctx.restore();
  });
  ctx.restore();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fill();
  // 화살표
  ctx.beginPath();
  ctx.moveTo(-36, -R - 24);
  ctx.lineTo(36, -R - 24);
  ctx.lineTo(0, -R + 46);
  ctx.closePath();
  ctx.strokeStyle = "#1d2b5e";
  ctx.lineWidth = 6;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  text("오늘은", W / 2, 1052, 46, { color: "rgba(255,255,255,.88)" });
  const title = `${result}!`;
  text(title, W / 2, 1190, fit(title, 128, 800, W - 160), { weight: 800 });
}
