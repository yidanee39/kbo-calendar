import { useEffect, useRef, useState } from "react";
import { myGroups } from "../lib/api.js";
import { signOut } from "../lib/auth.js";
import { BASE, Link, currentGroup, pathFor, useRoute } from "../lib/router.jsx";

// ☰ 메뉴. 순서: 내 달력, 내 그룹 | 오늘 뭐 먹지, 직관 카드 | 로그아웃, 회원 탈퇴
// 비로그인은 내 달력, 오늘 뭐 먹지, 직관 카드만 보여요. 직관 카드를 누르면 로그인 창이 열려요.
export default function MainMenu({ user, checking, onCardLogin, onWithdraw }) {
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState(null); // null: 불러오는 중, "error": 실패
  const box = useRef(null);
  const button = useRef(null);
  const route = useRoute();
  const userId = user?.id ?? null;
  const group = currentGroup(route);

  // 로그인했으면 메뉴를 열 때마다 새로 받아요(비로그인은 서버 요청 없음). 그사이 승인됐거나 새로 만든 그룹이 바로 보이게요.
  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    if (userId) {
      myGroups()
        .then((list) => alive && setGroups(list))
        .catch(() => alive && setGroups("error"));
    }
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, userId]);

  // 로그아웃하거나 다른 사람으로 로그인하면 앞사람의 그룹을 지워요.
  useEffect(() => setGroups(null), [userId]);

  const close = () => setOpen(false);
  const here = (code) => (route.name === "group" || route.name === "manage") && route.code === code;

  return (
    <div className="menu-wrap" ref={box}>
      <button
        ref={button}
        className="head-btn menu-btn"
        aria-label="메뉴"
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <nav className="menu" id="main-menu" aria-label="메뉴">
          {/* 링크를 누르면 이동하면서 메뉴도 닫혀요 */}
          <div onClick={(e) => e.target.closest("a") && close()}>
            <Link to={BASE} className="menu-item" aria-current={route.name === "home" ? "page" : undefined}>
              내 달력
            </Link>
            {user && <p className="menu-label">내 그룹</p>}
            {user && groups === null && <p className="menu-empty">불러오는 중…</p>}
            {user && groups === "error" && <p className="menu-empty">그룹을 불러오지 못했어요.</p>}
            {user && Array.isArray(groups) && groups.length === 0 && <p className="menu-empty">아직 들어간 그룹이 없어요.</p>}
            {user && Array.isArray(groups) &&
              groups.map((g) => (
                <Link
                  key={g.code}
                  to={pathFor({ name: "group", code: g.code })}
                  className="menu-item"
                  aria-current={here(g.code) ? "page" : undefined}
                >
                  <span className="menu-name">{g.name || g.code}</span>
                  {g.status === "pending" && <small>승인 대기</small>}
                </Link>
              ))}
            <hr />
            <Link to={pathFor({ name: "food" })} state={group ? { group } : null} className="menu-item" aria-current={route.name === "food" ? "page" : undefined}>
              🎲 오늘 뭐 먹지
            </Link>
            {user || checking ? (
              <Link to={pathFor({ name: "card" })} state={group ? { group } : null} className="menu-item" aria-current={route.name === "card" ? "page" : undefined}>
                📸 직관 카드 만들기
              </Link>
            ) : (
              <button className="menu-item" onClick={() => { close(); onCardLogin(); }}>
                📸 직관 카드 만들기
              </button>
            )}
          </div>
          {user && (
            <>
              <hr />
              <button className="menu-item" onClick={() => { close(); signOut(); }}>
                로그아웃
              </button>
              <button className="menu-withdraw" onClick={() => { close(); onWithdraw(); }}>
                회원 탈퇴
              </button>
            </>
          )}
        </nav>
      )}
    </div>
  );
}
