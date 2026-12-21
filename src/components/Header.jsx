import { YEAR } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { devAlert, signOut } from "../lib/auth.js";
import { BASE, Link, pathFor } from "../lib/router.jsx";

// 상단 바. subtitle이 있으면 그룹 이름 등을 보여 줘요.
export default function Header({ user, subtitle, onGroup, onLogin }) {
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
          {user && (
            <Link to={pathFor({ name: "diary" })} className="head-btn">
              내 일기
            </Link>
          )}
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
