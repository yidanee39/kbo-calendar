import { createContext, useContext } from "react";

// 그룹의 직관 모임(group_events). 경기당 하나이고, 그룹 화면(GroupPage)에서만 값을 넣어요.
// 내 달력에서는 비어 있어서 아무것도 보이지 않아요.
// byGame: { "2027-03-20-한화-LG": { id, game_key, capacity, count, ... } }
//   시간·장소·메모·참여자는 승인된 멤버에게만 서버가 보내요(008_events.sql).
export const EventContext = createContext({ byGame: {}, isMember: false, canWrite: false, openForGame: () => {} });
export const useEventContext = () => useContext(EventContext);

// 시간은 기기 시간대와 상관없이 늘 한국 시간으로 다뤄요.
const KST = 9 * 60 * 60 * 1000;
export function toKst(iso) {
  if (!iso) return null;
  const s = new Date(new Date(iso).getTime() + KST).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}
export const fromKst = (date, time) => (time ? `${date}T${time}:00+09:00` : null);

// 경기 시작 시간이 지났는지(한국 시간). 지나면 모임을 만들거나 참여할 수 없어요.
// "1차전 후"인 더블헤더 2차전은 시작 시간을 알 수 없어서 그날이 지나야 끝난 것으로 봐요.
export function hasStarted(game) {
  const now = toKst(new Date());
  if (game.d !== now.date) return game.d < now.date;
  return !game.after && game.t <= now.time;
}

// 008_events.sql을 실행하기 전의 서버는 count를 보내지 않아요.
export const countOf = (event) => event.count ?? event.participants?.length ?? 0;
