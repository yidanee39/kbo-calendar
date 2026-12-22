// 오늘 뭐 먹지 룰렛의 메뉴. 서버를 쓰지 않고 이 기기(kbo-calendar:food)에만 저장해요.
// 저장 값: { off: 뺀 메뉴, added: 직접 넣은 메뉴 }. 기본 메뉴를 바꿔도 사용자가 고른 것은 남아요.
export const FOODS = ["치킨", "떡볶이", "피자", "햄버거", "핫도그", "만두", "김밥", "라면", "닭강정", "어묵", "족발", "소떡소떡"];
export const MAX_FOODS = 20;
export const MAX_FOOD_NAME = 8;

const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_FOOD_NAME);
const names = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string").map(clean).filter(Boolean))] : []);

// 저장된 값이 이상해도 쓸 수 있는 모양으로 맞춰요.
export function normalizeFood(raw) {
  const added = names(raw?.added).filter((n) => !FOODS.includes(n)).slice(0, MAX_FOODS - FOODS.length);
  const all = [...FOODS, ...added];
  return { added, off: names(raw?.off).filter((n) => all.includes(n)) };
}

export const allFoods = (food) => [...FOODS, ...food.added];
export const activeFoods = (food) => allFoods(food).filter((n) => !food.off.includes(n));

// 메뉴 추가. 넣을 수 없으면 { error }. 이미 있는데 빠져 있으면 다시 넣어요.
export function addFood(food, input) {
  const name = clean(input);
  if (!name) return { error: "메뉴 이름을 입력해 주세요." };
  if (allFoods(food).includes(name)) {
    if (!food.off.includes(name)) return { error: "이미 있는 메뉴예요." };
    return { food: { ...food, off: food.off.filter((n) => n !== name) } };
  }
  if (allFoods(food).length >= MAX_FOODS) return { error: `메뉴는 ${MAX_FOODS}개까지 넣을 수 있어요.` };
  return { food: { ...food, added: [...food.added, name] } };
}

// i번째 칸의 색 번호. 옆 칸과 겹치지 않게 세 가지 색을 돌려 써요. 마지막 칸이 첫 칸과 같아지면 두 번째 색으로 바꿔요.
export const toneOf = (i, n) => (n > 1 && i === n - 1 && i % 3 === 0 ? 1 : i % 3);

// 12시 방향 화살표에 i번째 칸이 오도록 돌릴 각도. 지금 각도에서 늘 앞으로 여러 바퀴 돌아요.
// at: 칸 안에서 멈출 위치(0~1). 가장자리에 걸리지 않게 0.2~0.8을 넣어요.
export function spinTo(current, i, count, at = 0.5, turns = 5) {
  const slice = 360 / count;
  const target = (((-(i + at) * slice) % 360) + 360) % 360;
  const now = ((current % 360) + 360) % 360;
  return current + turns * 360 + ((target - now + 360) % 360);
}
