import { YEAR } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { devAlert } from "../lib/auth.js";
import AccountMenu from "./AccountMenu.jsx";
import { BASE, Link, pathFor, useRoute } from "../lib/router.jsx";

// 상단 바. subtitle이 있으면 그룹 이름 등을 보여 줘요.
export default function Header({ user, subtitle, onGroup, onLogin, onWithdraw }) {
  const route = useRoute();
  const onRecords = route.name === "diary";
  // 그룹에서 [내 기록]으로 왔으면 [달력]을 누를 때 그 그룹으로 돌아가요.
  const inGroup = route.name === "group" || route.name === "manage";
  const cameFrom = onRecords ? history.state?.group : null;
  return (
    <header>
      <div className="head-row">
        <h1>
          <Link to={BASE} className="home-link">
            야구달력
          </Link>
          <small>{subtitle ?? `${YEAR} KBO · 3/20 개막`}</small>
        </h1>
        <div className="head-actions">
          {/* 기록 모아 보기 화면에서는 같은 자리에 [달력] 버튼으로 돌아가요 */}
          {user &&
            (onRecords ? (
              <Link to={cameFrom ? pathFor({ name: "group", code: cameFrom }) : BASE} className="head-btn swap">
                달력
              </Link>
            ) : (
              <Link to={pathFor({ name: "diary" })} state={inGroup ? { group: route.code } : null} className="head-btn swap">
                내 기록
              </Link>
            ))}
          <button className="head-btn" onClick={() => (BACKEND_READY ? onGroup() : devAlert())}>그룹 연결</button>
          {user ? (
            <AccountMenu onWithdraw={onWithdraw} />
          ) : (
            <button className="head-btn" onClick={() => (BACKEND_READY ? onLogin() : devAlert())}>로그인</button>
          )}
        </div>
      </div>
    </header>
  );
}
