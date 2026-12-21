import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BACKEND_READY } from "./supabase.js";
import { deleteDiary, fetchDiaries, saveDiary } from "./api.js";

// 내 경기 일기. 로그인했을 때만 서버에서 받아 오고, 비로그인이면 아무 요청도 하지 않아요.
// byGame: { "2027-03-20-한화-LG": { game_key, game_date, mood, ... } } (경기당 하나)
export function useDiaries(user) {
  const userId = user?.id ?? null;
  const [byGame, setByGame] = useState({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setByGame({});
    setLoaded(false);
    if (!BACKEND_READY || !userId) return undefined;
    let alive = true;
    fetchDiaries(userId)
      .then((rows) => {
        if (!alive) return;
        setByGame(Object.fromEntries(rows.map((r) => [r.game_key, r])));
        setLoaded(true);
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [userId]);

  const save = useCallback(
    async (diary) => {
      const row = await saveDiary(userId, diary);
      setByGame((cur) => ({ ...cur, [row.game_key]: { ...row, updated_dt: new Date().toISOString() } }));
    },
    [userId]
  );

  const remove = useCallback(
    async (gameKey) => {
      await deleteDiary(userId, gameKey);
      setByGame((cur) => {
        const next = { ...cur };
        delete next[gameKey];
        return next;
      });
    },
    [userId]
  );

  return { byGame, loaded, save, remove };
}

// 달력·경기 카드에서 쓰는 값: { loggedIn, byGame, openForGame(game), askLogin() }
export const DiaryContext = createContext({ loggedIn: false, byGame: {}, openForGame: () => {}, askLogin: () => {} });
export const useDiaryContext = () => useContext(DiaryContext);
