import { useCallback, useEffect, useState } from "react";
import { getGroup, NotReadyError } from "./api.js";
import { readLocal, writeLocal } from "./storage.js";
import { normalizeSettings } from "./settings.js";

// 최근 들어간 그룹 목록 (kbo-calendar:groups), 최대 10개. 서버 답을 기다리는 동안 그룹 이름을 보여 주는 데 써요.
function rememberGroup(group) {
  const list = (readLocal("groups") ?? []).filter((g) => g?.code !== group.code);
  list.unshift({ code: group.code, name: group.name ?? null, visitedAt: new Date().toISOString() });
  writeLocal("groups", list.slice(0, 10));
}
const rememberedName = (code) => (readLocal("groups") ?? []).find((g) => g?.code === code)?.name ?? null;

// 한 번 받은 그룹은 새로고침할 때까지 기억해요. 다른 화면에 갔다 오면 바로 그린 뒤 뒤에서 새로 받아요.
// 사용자마다 내 상태와 볼 수 있는 내용이 달라서 사용자별로 따로 기억해요.
const groups = new Map();

// 그룹 데이터를 불러와요. 새로고침한 첫 화면은 기기에 저장된 사본(kbo-calendar:group:{코드}:state)으로 빨리 그려요.
// status: "loading" | "ok" | "notfound" | "notready" | "error"
// cached: 사본이 있으면 { teams, view, edit }. edit는 지난번에 공유 구단을 바꿀 수 있었는지
export function useGroup(code, userId, checking = false) {
  const cacheKey = `group:${code}:state`;
  const key = `${userId ?? ""}:${code}`;
  const [entry, setEntry] = useState(null); // 마지막 응답 { key, status }
  const [cached] = useState(() => readLocal(cacheKey));
  const [name] = useState(() => rememberedName(code));

  const load = useCallback(async () => {
    let status = "ok";
    try {
      const g = await getGroup(code);
      if (g) {
        groups.set(key, g);
        const edit = !!g.permissions?.includes("group.state");
        writeLocal(cacheKey, { ...normalizeSettings(g.state), edit });
        rememberGroup(g);
      } else {
        groups.delete(key);
        status = "notfound";
      }
    } catch (err) {
      // 이미 보여 주던 그룹이 있으면 그대로 두고, 다음에 다시 받아요.
      status = err instanceof NotReadyError ? "notready" : groups.has(key) ? "ok" : "error";
    }
    setEntry({ key, status });
  }, [code, key, cacheKey]);

  // 로그인 사용자가 바뀌면 내 상태(me, permissions)가 달라지니 다시 불러와요. 로그인을 확인하는 동안은 기다려요.
  useEffect(() => {
    if (!checking) load();
  }, [load, checking]);

  const group = groups.get(key) ?? null;
  return {
    group,
    name: group ? group.name : name,
    status: entry?.key === key ? entry.status : group ? "ok" : "loading",
    reload: load,
    cached,
    state: normalizeSettings(group?.state ?? cached),
    can: (permission) => !!group?.permissions?.includes(permission),
  };
}
