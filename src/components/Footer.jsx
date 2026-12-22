import { useEffect, useRef, useState } from "react";
import { devAlert } from "../lib/auth.js";
import { THEMES, loadTheme, saveTheme, watchSystemTheme } from "../lib/theme.js";

// 문의는 카카오톡 채널 1:1 채팅으로 받아요(사이트에는 연락처를 저장하지 않음).
// 채널이 바뀌면 이 주소를 고쳐요. 비우면 "개발 중입니다" 알림이 떠요.
export const KAKAO_CHANNEL_CHAT_URL = "https://pf.kakao.com/_xmmkDX/chat";

// 페이지 맨 아래(고정 아님)
export default function Footer() {
  const [theme, setTheme] = useState(loadTheme);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  useEffect(() => watchSystemTheme(() => themeRef.current), []);
  const choose = (t) => {
    setTheme(t);
    saveTheme(t);
  };

  return (
    <footer className="site-footer">
      <div className="theme-switch" role="group" aria-label="화면 모드">
        <div className="seg">
          {THEMES.map((t) => (
            <button key={t.id} aria-pressed={theme === t.id} onClick={() => choose(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <span>© 2026 yidanee39</span>
      <span aria-hidden="true">·</span>
      {KAKAO_CHANNEL_CHAT_URL ? (
        <a className="link-btn" href={KAKAO_CHANNEL_CHAT_URL} target="_blank" rel="noopener noreferrer">
          문의하기
        </a>
      ) : (
        <button className="link-btn" onClick={devAlert}>문의하기</button>
      )}
      <p className="footer-note">개인이 만든 비영리·비공식 사이트예요. KBO 및 구단과 관련이 없어요.</p>
    </footer>
  );
}
