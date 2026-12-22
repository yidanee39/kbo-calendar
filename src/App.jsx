import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { migrateLegacyKeys } from "./lib/useStoredState.js";
import { devAlert, useAuth } from "./lib/auth.js";
import { BACKEND_READY } from "./lib/supabase.js";
import { DiaryContext, useDiaries } from "./lib/diaries.jsx";
import { applyChanges, gameKeyOf } from "./lib/schedule.js";
import { cachedChanges, fetchChanges } from "./lib/changes.js";
import { applyResults, cachedResults, fetchResults } from "./lib/results.js";
import { usePersonalSettings } from "./lib/usePersonalSettings.js";
import { pathFor, useRoute } from "./lib/router.jsx";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import GroupModal from "./components/GroupModal.jsx";
import LoginModal from "./components/LoginModal.jsx";
import WithdrawModal from "./components/WithdrawModal.jsx";
import DiaryModal from "./components/DiaryModal.jsx";
import CardPage from "./pages/CardPage.jsx";
import DiaryPage from "./pages/DiaryPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import FoodPage from "./pages/FoodPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import GroupPage from "./pages/GroupPage.jsx";
import ManagePage from "./pages/ManagePage.jsx";
import MessagePage from "./pages/MessagePage.jsx";

migrateLegacyKeys();
// 지난번에 받아 둔 일정 변경과 경기 결과를 먼저 반영하고, 화면이 뜬 뒤 최신 파일을 받아요.
applyChanges(cachedChanges());
applyResults(cachedResults());

export default function App() {
  const route = useRoute();
  const auth = useAuth();
  const personal = usePersonalSettings(auth);
  const [groupOpen, setGroupOpen] = useState(false);
  const [login, setLogin] = useState(null); // 로그인 창 { reason: 안내 문구, returnTo: 로그인 뒤 갈 주소(없으면 지금 화면) }, null이면 닫힘
  const [title, setTitle] = useState(null);
  // 지금 화면에 보이는 구단·보기([저장] 전 선택 포함). 그룹을 만들 때 처음 설정으로 써요.
  const shown = useRef(null);
  const onShown = useCallback((v) => {
    shown.current = v;
  }, []);
  const [withdrawing, setWithdrawing] = useState(false);
  const diaries = useDiaries(auth.user);
  const [, setScheduleVersion] = useState(0);

  useEffect(() => {
    fetchChanges().then((list) => {
      if (!list) return;
      applyChanges(list);
      setScheduleVersion((v) => v + 1); // 바뀐 일정으로 다시 그리기
    });
    fetchResults().then((results) => {
      if (!results) return;
      applyResults(results);
      setScheduleVersion((v) => v + 1);
    });
  }, []);
  const [diaryGame, setDiaryGame] = useState(null); // 기록 창을 연 경기

  const needLogin = useCallback((reason = "", returnTo = null) => {
    setGroupOpen(false);
    setLogin({ reason, returnTo });
  }, []);

  const pageProps = { user: auth.user, checking: auth.checking, onNeedLogin: needLogin, onTitle: setTitle };

  // 경기기록은 경기당 하나. 경기 줄의 [✏️]나 이모지, 모아 보기 항목을 누르면 열려요.
  const diaryContext = useMemo(() => {
    const askLogin = () => (BACKEND_READY ? needLogin("경기기록을 남기려면 로그인이 필요해요.") : devAlert());
    return {
      loggedIn: !!auth.user,
      byGame: diaries.byGame,
      askLogin,
      openForGame: (game) => (BACKEND_READY && auth.user ? setDiaryGame(game) : askLogin()),
    };
  }, [diaries.byGame, auth.user, needLogin]);

  return (
    <DiaryContext.Provider value={diaryContext}>
      <Header
        user={auth.user}
        checking={auth.checking}
        subtitle={title}
        onGroup={() => setGroupOpen(true)}
        onLogin={() => needLogin()}
        onCardLogin={() => needLogin("직관 카드는 로그인 후 만들 수 있어요.", pathFor({ name: "card" }))}
        onWithdraw={() => setWithdrawing(true)}
      />

      {route.name === "home" && <HomePage personal={personal} onShown={onShown} />}
      {route.name === "group" && <GroupPage key={route.code} code={route.code} {...pageProps} onShown={onShown} />}
      {route.name === "manage" && <ManagePage key={route.code} code={route.code} {...pageProps} />}
      {route.name === "card" && <CardPage {...pageProps} loaded={diaries.loaded} myTeams={personal.ready ? personal.settings.teams : []} />}
      {route.name === "food" && <FoodPage onTitle={setTitle} />}
      {route.name === "admin" && <AdminPage />}
      {route.name === "diary" && <DiaryPage user={auth.user} loaded={diaries.loaded} onNeedLogin={needLogin} />}
      {route.name === "notfound" && <MessagePage title="페이지를 찾을 수 없어요">주소를 다시 확인해 주세요.</MessagePage>}
      <Footer />

      {groupOpen && (
        <GroupModal
          user={auth.user}
          getSettings={() => shown.current ?? personal.settings}
          onNeedLogin={needLogin}
          onClose={() => setGroupOpen(false)}
        />
      )}
      {login !== null && <LoginModal {...login} onClose={() => setLogin(null)} />}
      {withdrawing && auth.user && (
        <WithdrawModal recordCount={Object.keys(diaries.byGame).length} onClose={() => setWithdrawing(false)} />
      )}
      {diaryGame && (
        <DiaryModal
          key={gameKeyOf(diaryGame)}
          game={diaryGame}
          myTeams={personal.settings.teams}
          existing={diaries.byGame[gameKeyOf(diaryGame)] ?? null}
          onSave={diaries.save}
          onDelete={diaries.remove}
          onClose={() => setDiaryGame(null)}
        />
      )}
    </DiaryContext.Provider>
  );
}
