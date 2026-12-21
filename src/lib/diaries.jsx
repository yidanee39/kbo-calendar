import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BACKEND_READY } from "./supabase.js";
import { deleteDiary, fetchDiaries, saveDiary } from "./api.js";

// 내 경기 일기. 로그인했을 때만 서버에서 받아 오고, 비로그인이면 아무 요청도 하지 않아요.
// byDate: { "2027-03-20": { game_key, game_date, mood, ... } }
export function useDiaries(user) {
  const userId = user?.id ?? null;
  const [byDate, setByDate] = useState({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setByDate({});
    setLoaded(false);
    if (!BACKEND_READY || !userId) return undefined;
    let alive = true;
    fetchDiaries(userId)
      .then((rows) => {
        if (!alive) return;
        setByDate(Object.fromEntries(rows.map((r) => [r.game_date, r])));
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
      setByDate((cur) => ({ ...cur, [row.game_date]: { ...row, updated_dt: new Date().toISOString() } }));
    },
    [userId]
  );

  const remove = useCallback(
    async (gameDate) => {
      await deleteDiary(userId, gameDate);
      setByDate((cur) => {
        const next = { ...cur };
        delete next[gameDate];
        return next;
      });
    },
    [userId]
  );

  return { byDate, loaded, save, remove };
}

// 달력·경기 카드에서 쓰는 값: { loggedIn, byDate, openForDay(date, teams), openForGame(game) }
export const DiaryContext = createContext({ loggedIn: false, byDate: {}, openForDay: () => {}, openForGame: () => {} });
export const useDiaryContext = () => useContext(DiaryContext);
