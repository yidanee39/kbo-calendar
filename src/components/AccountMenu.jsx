import { useEffect, useRef, useState } from "react";
import { myGroups } from "../lib/api.js";
import { signOut } from "../lib/auth.js";
import { BASE, Link, pathFor, useRoute } from "../lib/router.jsx";

// 로그인하면 [로그인] 자리에 나오는 ☰ 메뉴: 내 달력, 내 그룹, 로그아웃, 회원 탈퇴
export default function AccountMenu({ onWithdraw }) {
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState(null); // null: 불러오는 중, "error": 실패
  const box = useRef(null);
  const button = useRef(null);
  const route = useRoute();

  // 메뉴를 열 때마다 새로 받아요. 그사이 승인됐거나 새로 만든 그룹이 바로 보이게요.
  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    myGroups()
      .then((list) => alive && setGroups(list))
      .catch(() => alive && setGroups("error"));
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
  }, [open]);

  const close = () => setOpen(false);
  const here = (code) => (route.name === "group" || route.name === "manage") && route.code === code;

  return (
    <div className="menu-wrap" ref={box}>
      <button
        ref={button}
        className="head-btn menu-btn"
        aria-label="내 메뉴"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <nav className="menu" id="account-menu" aria-label="내 메뉴">
          {/* 링크를 누르면 이동하면서 메뉴도 닫혀요 */}
          <div onClick={(e) => e.target.closest("a") && close()}>
            <Link to={BASE} className="menu-item" aria-current={route.name === "home" ? "page" : undefined}>
              내 달력
            </Link>
            <p className="menu-label">내 그룹</p>
            {groups === null && <p className="menu-empty">불러오는 중…</p>}
            {groups === "error" && <p className="menu-empty">그룹을 불러오지 못했어요.</p>}
            {Array.isArray(groups) && groups.length === 0 && <p className="menu-empty">아직 들어간 그룹이 없어요.</p>}
            {Array.isArray(groups) &&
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
          </div>
          <hr />
          <button className="menu-item" onClick={() => { close(); signOut(); }}>
            로그아웃
          </button>
          <button className="menu-withdraw" onClick={() => { close(); onWithdraw(); }}>
            회원 탈퇴
          </button>
        </nav>
      )}
    </div>
  );
}
