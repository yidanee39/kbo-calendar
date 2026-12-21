import { YEAR } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { devAlert, signOut } from "../lib/auth.js";
import { BASE, Link, pathFor, useRoute } from "../lib/router.jsx";

// 상단 바. subtitle이 있으면 그룹 이름 등을 보여 줘요.
export default function Header({ user, subtitle, onGroup, onLogin }) {
  const onRecords = useRoute().name === "diary";
  return (
    <header className={user ? "many" : undefined}>
      <div className="head-row">
        <h1>
          <Link to={BASE} className="home-link">
            {YEAR} KBO<span className="title-rest"> 경기 일정</span>
          </Link>
          <small>{subtitle ?? "정규시즌 · 3월 20일 개막"}</small>
        </h1>
        <div className="head-actions">
          {/* 기록 모아 보기 화면에서는 같은 자리에 [캘린더] 버튼으로 돌아가요 */}
          {user &&
            (onRecords ? (
              <Link to={BASE} className="head-btn">
                캘린더
              </Link>
            ) : (
              <Link to={pathFor({ name: "diary" })} className="head-btn">
                기록
              </Link>
            ))}
          <button className="head-btn" onClick={() => (BACKEND_READY ? onGroup() : devAlert())}>그룹 연결</button>
          {user ? (
            <button className="head-btn" onClick={() => signOut()}>로그아웃</button>
          ) : (
            <button className="head-btn" onClick={() => (BACKEND_READY ? onLogin() : devAlert())}>로그인</button>
          )}
        </div>
      </div>
    </header>
  );
}
