import { useEffect, useState } from "react";
import { normalizeCode, isValidCode } from "./groupCode.js";

// GitHub Pages 주소 앞부분 ("/kbo-calendar/")
export const BASE = import.meta.env.BASE_URL || "/";

// /kbo-calendar/              → { name: "home" }
// /kbo-calendar/record        → { name: "diary" } (경기기록 모아 보기)
// /kbo-calendar/food          → { name: "food" } (오늘 뭐 먹지 룰렛)
// /kbo-calendar/card          → { name: "card" } (직관 카드 만들기)
// /kbo-calendar/admin         → { name: "admin" } (일정 변경·경기 결과 관리, 링크 없음)
// /kbo-calendar/{코드}        → { name: "group", code }
// /kbo-calendar/{코드}/manage → { name: "manage", code }
// 그 밖                       → { name: "notfound" }
export function parseRoute(pathname) {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, "");
  const parts = rest.split("/").filter(Boolean).map(decodeURIComponent);
  if (parts.length === 0 || (parts.length === 1 && parts[0] === "index.html")) return { name: "home" };
  if (parts.length === 1 && parts[0] === "record") return { name: "diary" };
  if (parts.length === 1 && parts[0] === "food") return { name: "food" };
  if (parts.length === 1 && parts[0] === "card") return { name: "card" };
  if (parts.length === 1 && parts[0] === "admin") return { name: "admin" };
  const code = normalizeCode(parts[0]);
  if (!isValidCode(code)) return { name: "notfound" };
  if (parts.length === 1) return { name: "group", code };
  if (parts.length === 2 && parts[1] === "manage") return { name: "manage", code };
  return { name: "notfound" };
}

export const pathFor = (route) =>
  route.name === "diary"
    ? `${BASE}record`
    : route.name === "food" || route.name === "card"
    ? `${BASE}${route.name}`
    : route.name === "group" ? `${BASE}${route.code}` : route.name === "manage" ? `${BASE}${route.code}/manage` : BASE;

const listeners = new Set();

// state: 새로고침해도 남는 이동 정보(history.state). 주소에는 안 보여요. 내 기록·룰렛·직관 카드에서 돌아갈 그룹({ group })을 담아요.
export function navigate(path, { replace = false, state = null } = {}) {
  history[replace ? "replaceState" : "pushState"](state, "", path);
  listeners.forEach((fn) => fn());
  window.scrollTo(0, 0);
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(location.pathname));
  useEffect(() => {
    const update = () => setRoute(parseRoute(location.pathname));
    listeners.add(update);
    window.addEventListener("popstate", update);
    return () => {
      listeners.delete(update);
      window.removeEventListener("popstate", update);
    };
  }, []);

  // 소문자로 들어온 코드는 대문자 주소로 바꿔 둬요 (/kbo-calendar/k7m2qx → /kbo-calendar/K7M2QX)
  useEffect(() => {
    if (route.name === "group" || route.name === "manage") {
      const canonical = pathFor(route);
      if (location.pathname !== canonical) history.replaceState(null, "", canonical + location.search);
    }
  }, [route]);

  return route;
}

// 지금 보고 있거나, 내 기록·룰렛·직관 카드로 오기 전에 보던 그룹의 코드. 없으면 null
export const currentGroup = (route) =>
  route.name === "group" || route.name === "manage"
    ? route.code
    : ["diary", "food", "card"].includes(route.name)
    ? history.state?.group ?? null
    : null;

// <a>처럼 보이지만 새로고침 없이 이동하는 링크
export function Link({ to, state, children, ...rest }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to, { state });
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
