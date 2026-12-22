import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Modal from "../components/Modal.jsx";
import ShareImage from "../components/ShareImage.jsx";
import { MAX_FOOD_NAME, activeFoods, addFood, allFoods, normalizeFood, spinTo, toneOf } from "../lib/food.js";
import { drawFood } from "../lib/foodImage.js";
import { BASE, Link, currentGroup, pathFor, useRoute } from "../lib/router.jsx";
import { readLocal, writeLocal } from "../lib/storage.js";

const SPIN_MS = 3600; // styles.css의 .wheel-disc transition과 같은 값
const EMPTY = { added: [], off: [] };

// 오늘 뭐 먹지 룰렛 (/kbo-calendar/food). 로그인하지 않아도 쓸 수 있고 서버 요청이 없어요.
export default function FoodPage({ onTitle }) {
  const [food, setFood] = useState(() => normalizeFood(readLocal("food")));
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false); // 결과 이미지 창
  const timer = useRef(null);
  const group = currentGroup(useRoute());

  useLayoutEffect(() => {
    onTitle("오늘 뭐 먹지");
    return () => onTitle(null);
  }, [onTitle]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const list = activeFoods(food);
  const closeShare = useCallback(() => setSharing(false), []);

  const change = (next) => {
    setFood(next);
    writeLocal("food", next);
    setResult(null);
    setError("");
  };
  const toggle = (name) =>
    change({ ...food, off: food.off.includes(name) ? food.off.filter((n) => n !== name) : [...food.off, name] });
  const removeAdded = (name) =>
    change({ added: food.added.filter((n) => n !== name), off: food.off.filter((n) => n !== name) });

  const spin = (foods) => {
    const i = Math.floor(Math.random() * foods.length);
    // 움직임 줄이기를 켠 기기에서는 돌리지 않고 바로 보여 줘요.
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setResult(null);
    setSpinning(true);
    setAngle((cur) => spinTo(cur, i, foods.length, 0.2 + Math.random() * 0.6));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setSpinning(false);
      setResult(foods[i]);
    }, still ? 0 : SPIN_MS);
  };

  const spinWithout = (name) => {
    const next = { ...food, off: [...food.off, name] };
    change(next);
    spin(activeFoods(next));
  };

  const submit = (e) => {
    e.preventDefault();
    const { food: next, error: why } = addFood(food, input);
    if (why) return setError(why);
    change(next);
    setInput("");
  };

  return (
    <main className="food-page">
      <p className="info-line">
        <Link to={group ? pathFor({ name: "group", code: group }) : BASE}>← {group ? "그룹 달력으로" : "내 달력으로"}</Link>
      </p>

      <section className="card food-card">
        <Wheel foods={list} angle={angle} />
        <p className="food-result" aria-live="polite">
          {spinning ? "두구두구…" : result ? <>오늘은 <b>{result}</b>!</> : list.length < 2 ? "메뉴를 2개 이상 골라 주세요" : "뭐가 나올까요?"}
        </p>
        <div className="food-actions">
          {result && !spinning && list.length > 2 && (
            <button className="btn ghost" onClick={() => spinWithout(result)}>이거 빼고 다시</button>
          )}
          <button className="btn primary" onClick={() => spin(list)} disabled={spinning || list.length < 2}>
            {result && !spinning ? "다시 돌리기" : "돌리기"}
          </button>
        </div>
        {result && !spinning && (
          <button className="link-btn food-share" onClick={() => setSharing(true)}>결과 저장·공유하기</button>
        )}
      </section>

      {sharing && result && (
        <Modal title="결과 저장·공유" onClose={closeShare}>
          <ShareImage data={{ foods: list, angle: angle % 360, result }} draw={drawFood} name={`직관갈래_오늘뭐먹지_${result.replace(/[^\p{L}\p{N}]/gu, "_")}.png`} alt={`오늘 뭐 먹지 결과: ${result}`} />
        </Modal>
      )}

      <section className="card food-card">
        <h2 className="food-title">
          메뉴 <span>{list.length}개</span>
          {(food.off.length > 0 || food.added.length > 0) && (
            <button className="link-btn small" onClick={() => change(EMPTY)} disabled={spinning}>처음 메뉴로</button>
          )}
        </h2>
        <p className="modal-hint">안 당기는 메뉴는 눌러서 빼세요.</p>
        <div className="food-chips">
          {allFoods(food).map((name) => (
            <span key={name} className="food-chip">
              <button className="pick-btn" aria-pressed={!food.off.includes(name)} onClick={() => toggle(name)} disabled={spinning}>
                {name}
              </button>
              {food.added.includes(name) && (
                <button className="food-remove" onClick={() => removeAdded(name)} disabled={spinning} aria-label={`${name} 지우기`}>×</button>
              )}
            </span>
          ))}
        </div>
        <form className="food-add" onSubmit={submit}>
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={MAX_FOOD_NAME} placeholder="먹고 싶은 메뉴" aria-label="추가할 메뉴" autoComplete="off" />
          <button className="btn" disabled={spinning}>추가</button>
        </form>
        {error && <p className="form-error">{error}</p>}
      </section>
    </main>
  );
}

// 반지름 100짜리 원판. 0도는 12시 방향이고 시계 방향으로 칸이 놓여요.
const point = (deg, r) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return `${(r * Math.cos(rad)).toFixed(3)} ${(r * Math.sin(rad)).toFixed(3)}`;
};

function Wheel({ foods, angle }) {
  const n = foods.length;
  const slice = 360 / Math.max(n, 1);
  const tone = (i) => toneOf(i, n);
  return (
    <div className="wheel" aria-hidden="true">
      <svg viewBox="-104 -104 208 208">
        <g className="wheel-disc" style={{ transform: `rotate(${angle}deg)` }}>
          {n < 2 ? (
            <circle r="100" className="wheel-tone0" />
          ) : (
            foods.map((name, i) => (
              <path key={name} className={`wheel-tone${tone(i)}`} d={`M0 0 L${point(i * slice, 100)} A100 100 0 ${slice > 180 ? 1 : 0} 1 ${point((i + 1) * slice, 100)} Z`} />
            ))
          )}
          {foods.map((name, i) => (
            <text
              key={name}
              className={`wheel-label${n > 1 ? tone(i) : 0}`}
              transform={`rotate(${(i + 0.5) * slice - 90}) translate(83 0)`}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={n > 14 ? 9 : n > 8 ? 11 : 13}
            >
              {name}
            </text>
          ))}
        </g>
        <circle r="13" className="wheel-hub" />
        <path d="M-9 -104 L9 -104 L0 -86 Z" className="wheel-pin" />
      </svg>
    </div>
  );
}
