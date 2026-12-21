import { useCallback, useState } from "react";
import { migrateLegacyKeys } from "./lib/useStoredState.js";
import { useAuth } from "./lib/auth.js";
import { usePersonalSettings } from "./lib/usePersonalSettings.js";
import { useRoute } from "./lib/router.jsx";
import Header from "./components/Header.jsx";
import GroupModal from "./components/GroupModal.jsx";
import LoginModal from "./components/LoginModal.jsx";
import HomePage from "./pages/HomePage.jsx";
import GroupPage from "./pages/GroupPage.jsx";
import ManagePage from "./pages/ManagePage.jsx";
import MessagePage from "./pages/MessagePage.jsx";

migrateLegacyKeys();

export default function App() {
  const route = useRoute();
  const auth = useAuth();
  const personal = usePersonalSettings(auth);
  const [groupOpen, setGroupOpen] = useState(false);
  const [login, setLogin] = useState(null); // 로그인 창에 보여 줄 안내 문구, null이면 닫힘
  const [title, setTitle] = useState(null);

  const needLogin = useCallback((reason) => {
    setGroupOpen(false);
    setLogin(reason ?? "");
  }, []);

  const pageProps = { user: auth.user, onNeedLogin: needLogin, onTitle: setTitle };

  return (
    <>
      <Header user={auth.user} subtitle={title} onGroup={() => setGroupOpen(true)} onLogin={() => setLogin("")} />

      {route.name === "home" && <HomePage personal={personal} />}
      {route.name === "group" && <GroupPage key={route.code} code={route.code} {...pageProps} />}
      {route.name === "manage" && <ManagePage key={route.code} code={route.code} {...pageProps} />}
      {route.name === "notfound" && <MessagePage title="페이지를 찾을 수 없어요">주소를 다시 확인해 주세요.</MessagePage>}

      {groupOpen && (
        <GroupModal
          user={auth.user}
          settings={personal.settings}
          onNeedLogin={needLogin}
          onClose={() => setGroupOpen(false)}
        />
      )}
      {login !== null && <LoginModal reason={login} onClose={() => setLogin(null)} />}
    </>
  );
}
