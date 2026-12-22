import { useEffect, useRef } from "react";
import { fitToKeyboard, lockPage } from "../lib/modalViewport.js";

// 가운데에 뜨는 창. 바깥을 누르거나 Esc를 누르면 닫혀요.
// shrink={false}: 키보드가 올라와도 창 크기를 바꾸지 않아요.
// 내용이 길면 가운데(modal-body)만 스크롤되고 제목과 actions 버튼은 늘 보여요.
export default function Modal({ title, onClose, children, actions, shrink = true }) {
  const ref = useRef(null);
  const backdrop = useRef(null);

  useEffect(() => {
    const unlock = lockPage();
    const unfit = fitToKeyboard(backdrop.current, shrink);
    return () => {
      unfit();
      unlock();
    };
  }, [shrink]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector(".modal-body input, .modal-body button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" ref={backdrop} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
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
    </div>
  );
}
