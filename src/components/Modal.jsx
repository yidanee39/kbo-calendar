import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { openSheet } from "../lib/pageSheet.js";

// 가운데에 뜨는 창. 바깥을 누르거나 Esc를 누르면 닫혀요.
// 컴퓨터: 내용이 길면 가운데(modal-body)만 스크롤돼요. 터치 기기: 창이 길면 페이지처럼 통째로 스크롤돼요(pageSheet.js).
export default function Modal({ title, onClose, children, actions }) {
  const ref = useRef(null);

  useLayoutEffect(() => openSheet(), []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector(".modal-body input, .modal-body button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={ref}>
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          {onClose && (
            <button type="button" className="modal-close" onClick={onClose} aria-label="닫기">
              ×
            </button>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>,
    document.body
  );
}
