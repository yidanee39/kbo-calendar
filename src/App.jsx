import { useCallback, useEffect, useMemo, useState } from "react";
import { migrateLegacyKeys } from "./lib/useStoredState.js";
import { devAlert, useAuth } from "./lib/auth.js";
import { BACKEND_READY } from "./lib/supabase.js";
import { DiaryContext, useDiaries } from "./lib/diaries.jsx";
import { applyChanges, gameKeyOf } from "./lib/schedule.js";
import { cachedChanges, fetchChanges } from "./lib/changes.js";
import { usePersonalSettings } from "./lib/usePersonalSettings.js";
import { useRoute } from "./lib/router.jsx";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import GroupModal from "./components/GroupModal.jsx";
import LoginModal from "./components/LoginModal.jsx";
import DiaryModal from "./components/DiaryModal.jsx";
import DiaryPage from "./pages/DiaryPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import GroupPage from "./pages/GroupPage.jsx";
import ManagePage from "./pages/ManagePage.jsx";
import MessagePage from "./pages/MessagePage.jsx";

migrateLegacyKeys();
// 지난번에 받아 둔 일정 변경을 먼저 반영하고, 화면이 뜬 뒤 최신 파일을 받아요.
applyChanges(cachedChanges());

export default function App() {
  const route = useRoute();
  const auth = useAuth();
  const personal = usePersonalSettings(auth);
  const [groupOpen, setGroupOpen] = useState(false);
  const [login, setLogin] = useState(null); // 로그인 창에 보여 줄 안내 문구, null이면 닫힘
  const [title, setTitle] = useState(null);
  const diaries = useDiaries(auth.user);
  const [, setScheduleVersion] = useState(0);

  useEffect(() => {
    fetchChanges().then((list) => {
      if (!list) return;
      applyChanges(list);
      setScheduleVersion((v) => v + 1); // 바뀐 일정으로 다시 그리기
    });
  }, []);
  const [diaryTarget, setDiaryTarget] = useState(null); // { date, gameKey }

  const needLogin = useCallback((reason) => {
    setGroupOpen(false);
    setLogin(reason ?? "");
  }, []);

  const pageProps = { user: auth.user, onNeedLogin: needLogin, onTitle: setTitle };

  // 경기 줄의 [일기]. 서버 연결 전에는 "개발 중", 비로그인이면 로그인 안내
  const diaryContext = useMemo(
    () => ({
      loggedIn: !!auth.user,
      byDate: diaries.byDate,
      // 날짜 카드의 [기록]: 하루에 하나라 날짜로 열어요. teams는 경기 고르기에서 먼저 보여 줄 구단
      openForDay: (date, teams) => {
        if (!BACKEND_READY) return devAlert();
        if (!auth.user) return needLogin("경기기록을 남기려면 로그인이 필요해요.");
        setDiaryTarget({ date, teams });
      },
      // 기록 모아 보기에서 항목을 누를 때
      openForGame: (game) => {
        if (!BACKEND_READY) return devAlert();
        if (!auth.user) return needLogin("경기기록을 남기려면 로그인이 필요해요.");
        setDiaryTarget({ date: game.d, gameKey: gameKeyOf(game), teams: null });
      },
    }),
    [diaries.byDate, auth.user, needLogin]
  );

  return (
    <DiaryContext.Provider value={diaryContext}>
      <Header user={auth.user} subtitle={title} onGroup={() => setGroupOpen(true)} onLogin={() => setLogin("")} />

      {route.name === "home" && <HomePage personal={personal} />}
      {route.name === "group" && <GroupPage key={route.code} code={route.code} {...pageProps} />}
      {route.name === "manage" && <ManagePage key={route.code} code={route.code} {...pageProps} />}
      {route.name === "admin" && <AdminPage />}
      {route.name === "diary" && <DiaryPage user={auth.user} loaded={diaries.loaded} onNeedLogin={needLogin} />}
      {route.name === "notfound" && <MessagePage title="페이지를 찾을 수 없어요">주소를 다시 확인해 주세요.</MessagePage>}
      <Footer />

      {groupOpen && (
        <GroupModal
          user={auth.user}
          settings={personal.settings}
          onNeedLogin={needLogin}
          onClose={() => setGroupOpen(false)}
        />
      )}
      {login !== null && <LoginModal reason={login} onClose={() => setLogin(null)} />}
      {diaryTarget && (
        <DiaryModal
          key={diaryTarget.date}
          date={diaryTarget.date}
          gameKey={diaryTarget.gameKey}
          teams={diaryTarget.teams}
          existing={diaries.byDate[diaryTarget.date] ?? null}
          onSave={diaries.save}
          onDelete={diaries.remove}
          onClose={() => setDiaryTarget(null)}
        />
      )}
    </DiaryContext.Provider>
  );
}
