// 저장하고 보내는 이미지의 공통 틀. 직관 카드(shareCard.js)와 룰렛 결과(foodImage.js)가 함께 써요.
// 그림은 이 기기 안에서만 만들고 서버로 보내지 않아요.
export const W = 1080;
export const H = 1350; // 인스타그램 세로 사진 비율(4:5)

// 배경과 위아래 글자를 그리고, 나머지를 그릴 도구를 돌려줘요.
export function startImage(canvas, { from, to, label, address }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const family = getComputedStyle(document.body).fontFamily;
  const text = (s, x, y, size, { weight = 400, color = "#fff", align = "center" } = {}) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  // 폭에 맞게 줄인 글자 크기
  const fit = (s, size, weight, width) => {
    ctx.font = `${weight} ${size}px ${family}`;
    return Math.min(size, Math.floor((size * width) / ctx.measureText(s).width));
  };
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, from);
  bg.addColorStop(1, to);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  text("야구달력", 70, 112, 42, { weight: 700, align: "left" });
  text(label, W - 70, 112, 38, { align: "right" });
  text(address, W / 2, H - 46, 30, { color: "rgba(255,255,255,.8)" });
  return { ctx, family, text, fit };
}

// draw(canvas)로 그린 그림을 PNG 파일로 만들어요.
export function imageFile(draw, name) {
  const canvas = document.createElement("canvas");
  draw(canvas);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], name, { type: "image/png" })) : reject(new Error("이미지를 만들지 못했어요."))), "image/png")
  );
}
