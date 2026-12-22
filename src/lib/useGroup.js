import { useCallback, useEffect, useState } from "react";
import { getGroup, NotReadyError } from "./api.js";
import { readLocal, writeLocal } from "./storage.js";
import { normalizeSettings } from "./settings.js";

// 최근 들어간 그룹 목록 (kbo-calendar:groups), 최대 10개. 저장만 하고 아직 화면에는 쓰지 않아요.
function rememberGroup(group) {
  const list = (readLocal("groups") ?? []).filter((g) => g?.code !== group.code);
  list.unshift({ code: group.code, name: group.name ?? null, visitedAt: new Date().toISOString() });
  writeLocal("groups", list.slice(0, 10));
}

// 그룹 데이터를 불러와요. 첫 화면은 기기에 저장된 사본(kbo-calendar:group:{코드}:state)으로 빨리 그려요.
// status: "loading" | "ok" | "notfound" | "notready" | "error"
export function useGroup(code, userId) {
  const cacheKey = `group:${code}:state`;
  const [group, setGroup] = useState(null);
  const [status, setStatus] = useState("loading");
  const [cachedState] = useState(() => readLocal(cacheKey));

  const load = useCallback(async () => {
    try {
      const g = await getGroup(code);
      if (!g) {
        setStatus("notfound");
        return;
      }
      setGroup(g);
      setStatus("ok");
      writeLocal(cacheKey, normalizeSettings(g.state));
      rememberGroup(g);
    } catch (err) {
      setStatus(err instanceof NotReadyError ? "notready" : "error");
    }
  }, [code, cacheKey]);

  // 로그인 사용자가 바뀌면 내 상태(me, permissions)가 달라지니 다시 불러와요.
  useEffect(() => {
    setStatus("loading");
    load();
  }, [load, userId]);

  return {
    group,
    status,
    reload: load,
    state: normalizeSettings(group?.state ?? cachedState),
    can: (permission) => !!group?.permissions?.includes(permission),
  };
}
