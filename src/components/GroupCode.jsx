import { useEffect, useState } from "react";
import { pathFor } from "../lib/router.jsx";

// 그룹코드를 크게 보여 주고, 코드나 초대 링크를 복사해요.
export default function GroupCode({ code }) {
  const [copied, setCopied] = useState(null); // "code" | "link"
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const link = location.origin + pathFor({ name: "group", code });
  const copy = async (what, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      prompt("길게 눌러 복사해 주세요.", text); // 복사 권한이 없는 브라우저(일부 앱 안 브라우저)
    }
  };

  return (
    <section className="card group-code">
      <p className="group-code-label">그룹코드</p>
      <p className="group-code-value">{code}</p>
      <div className="group-code-actions">
        <button className="btn small" onClick={() => copy("code", code)}>{copied === "code" ? "복사했어요" : "코드 복사"}</button>
        <button className="btn small" onClick={() => copy("link", link)}>{copied === "link" ? "복사했어요" : "초대 링크 복사"}</button>
      </div>
      <p className="modal-hint">
        <b>그룹코드를 아는 사람은 누구나 그룹 캘린더를 볼 수 있어요.</b>
        <br />
        그룹 가입은 승인을 받아야 해요.
      </p>
    </section>
  );
}
