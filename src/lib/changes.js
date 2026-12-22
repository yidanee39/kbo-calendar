// 일정 변경(우천취소·일정 이동·시간 변경·추가 편성) 데이터.
// 사이트 코드와 따로, 공개 저장소 yidanee39/kbo-calendar-data의 changes.json에 있어요.
// 관리 페이지(/kbo-calendar/admin)가 깃허브 API로 이 파일을 고쳐요.
import { TEAM_BY_ID } from "../data/teams.js";
import { readLocal, writeLocal } from "./storage.js";

export const DATA_REPO = { owner: "yidanee39", repo: "kbo-calendar-data", path: "changes.json", branch: "main" };
const RAW_BASE = `https://raw.githubusercontent.com/${DATA_REPO.owner}/${DATA_REPO.repo}/${DATA_REPO.branch}/`;

// changes.json 형식
// {
//   "version": 1,
//   "updated": "2027-04-12T09:00:00Z",
//   "changes": [
//     { "key": "2027-04-12-한화-LG", "status": "cancelled", "reason": "우천취소" },
//     { "key": "2027-05-03-KIA-두산", "status": "moved", "d": "2027-09-14", "t": "18:30" },
//     { "key": "2027-05-04-KT-SSG", "status": "time", "t": "17:00" },
//     { "status": "added", "d": "2027-09-20", "t": "18:30", "a": "KT", "h": "SSG", "s": "문학" }
//   ]
// }
// key는 원래 편성의 "날짜-원정-홈". 연기돼도 key는 그대로라 일기·직관 모임이 끊기지 않아요.
// 더블헤더: 같은 날 같은 팀끼리 두 경기면 2차전에 "g": 2를 붙여요.
//   - 추가 편성 2차전은 key 끝에 "-2" (예: 2027-09-14-KIA-두산-2)
//   - 이동해 온 경기는 key는 그대로, "g": 2로 2차전 표시
//   - "after": true면 시간 대신 "1차전 후"로 보여 줘요(t는 정렬용)
export const STATUS_LABEL = { cancelled: "취소", moved: "일정 변경", time: "시간 변경", added: "추가 편성" };
export const CANCEL_REASONS = ["우천취소", "미세먼지 취소", "그라운드 사정 취소", "기타 취소"];

const DATE_RE = /^2027-(0[3-9]|1[0-1])-(0[1-9]|[12]\d|3[01])$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const KEY_RE = /^(2027-\d{2}-\d{2})-([^-]+)-([^-]+)(-2)?$/;
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// 파일 내용을 믿지 않고 하나씩 검사해요. 형식이 맞지 않는 항목은 버려요.
export function sanitizeChanges(raw) {
  const list = Array.isArray(raw?.changes) ? raw.changes : [];
  const out = [];
  const seen = new Set();
  for (const c of list.slice(0, 500)) {
    if (!c || typeof c !== "object") continue;
    if (c.status === "added") {
      const { d, t, a, h } = c;
      if (!DATE_RE.test(d) || !TIME_RE.test(t) || !(a in TEAM_BY_ID) || !(h in TEAM_BY_ID) || a === h) continue;
      const g = c.g === 2 ? 2 : undefined;
      const key = `${d}-${a}-${h}${g ? "-2" : ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ key, status: "added", d, t, a, h, s: text(c.s, 10), ...(g && { g }), ...(c.after === true && g && { after: true }) });
      continue;
    }
    const m = KEY_RE.exec(c.key ?? "");
    if (!m || !(m[2] in TEAM_BY_ID) || !(m[3] in TEAM_BY_ID) || seen.has(c.key)) continue;
    if (c.status === "cancelled") out.push({ key: c.key, status: "cancelled", reason: text(c.reason, 20) || "취소" });
    else if (c.status === "moved" && DATE_RE.test(c.d) && TIME_RE.test(c.t))
      out.push({ key: c.key, status: "moved", d: c.d, t: c.t, ...(c.g === 2 && { g: 2 }), ...(c.after === true && c.g === 2 && { after: true }) });
    else if (c.status === "time" && TIME_RE.test(c.t)) out.push({ key: c.key, status: "time", t: c.t });
    else continue;
    seen.add(c.key);
  }
  return out;
}

export const cachedChanges = () => sanitizeChanges({ changes: readLocal("changes") });

// 데이터 저장소의 JSON 파일 받기. 실패하거나 파일이 없으면 null
export async function fetchDataFile(path) {
  try {
    // raw.githubusercontent.com은 몇 분 캐시해요. 5분 단위로 주소를 바꿔 너무 오래된 사본을 피해요.
    const res = await fetch(`${RAW_BASE}${path}?v=${Math.floor(Date.now() / 300000)}`, { cache: "no-cache" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// 최신 changes.json 받기. 실패하면 null(기본 일정 또는 지난번 사본으로 계속 표시).
export async function fetchChanges() {
  const json = await fetchDataFile(DATA_REPO.path);
  if (!json) return null;
  const list = sanitizeChanges(json);
  writeLocal("changes", list);
  return list;
}
