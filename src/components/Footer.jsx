import { devAlert } from "../lib/auth.js";

// 페이지 맨 아래(고정 아님). 문의하기는 서버 저장 방식으로 설계 중이라 지금은 "개발 중" 알럿이에요.
export default function Footer() {
  return (
    <footer className="site-footer">
      <span>© 2026 yidanee39</span>
      <span aria-hidden="true">·</span>
      <button className="link-btn" onClick={devAlert}>문의하기</button>
    </footer>
  );
}
