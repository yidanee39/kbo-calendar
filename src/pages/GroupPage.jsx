import { useEffect, useState } from "react";
import CalendarView from "../components/CalendarView.jsx";
import Modal from "../components/Modal.jsx";
import MessagePage from "./MessagePage.jsx";
import { useGroup } from "../lib/useGroup.js";
import { errorMessage, requestJoin, setGroupState } from "../lib/api.js";
import { normalizeSettings } from "../lib/settings.js";
import { Link, pathFor } from "../lib/router.jsx";

export const LEVEL_NAMES = { 1: "그룹장", 2: "매니저", 3: "정회원", 4: "준회원" };

// 그룹 화면 (/kbo-calendar/{코드})
// - 개인 설정 키(kbo-calendar:teams, view)는 읽지도 쓰지도 않아요.
// - group.manage 권한(1등급)이 있으면 칩·보기 변경이 그룹에 저장되고,
//   없으면 화면에서만 잠깐 바뀌고(보기 전용) 새로고침하면 그룹 설정으로 돌아가요.
export default function GroupPage({ code, user, onNeedLogin, onTitle }) {
  const { group, status, reload, state, can } = useGroup(code, user?.id);
  const [local, setLocal] = useState(null); // 보기 전용일 때 화면에서만 바꾼 값
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onTitle(group ? `${group.name || "그룹"} · ${group.code}` : `그룹 ${code}`);
    return () => onTitle(null);
  }, [group, code, onTitle]);

  if (status === "notready") {
    return <MessagePage title="그룹 기능은 준비 중이에요">서버 연결이 끝나면 이 주소로 그룹 달력을 볼 수 있어요.</MessagePage>;
  }
  if (status === "notfound") {
    return <MessagePage title="없는 그룹이에요">그룹코드를 다시 확인해 주세요.</MessagePage>;
  }
  if (status === "error") {
    return (
      <MessagePage title="그룹을 불러오지 못했어요">
        잠시 뒤에 다시 시도해 주세요. <button className="link-btn" onClick={reload}>다시 시도</button>
      </MessagePage>
    );
  }

  const canEdit = can("group.manage");
  const settings = canEdit ? state : local ?? state;
  const me = group?.me;

  const onChange = async (patch) => {
    const next = normalizeSettings({ ...settings, ...patch });
    if (!canEdit) {
      setLocal(next);
      return;
    }
    try {
      for (const key of Object.keys(patch)) await setGroupState(code, key, next[key]);
      await reload();
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const startJoin = () => (user ? setJoining(true) : onNeedLogin("가입 신청을 하려면 로그인이 필요해요."));

  const statusLine = !group ? (
    <p className="info-line">불러오는 중…</p>
  ) : me?.status === "approved" ? (
    <p className="info-line">
      {me.nickname} · {LEVEL_NAMES[me.level]}
      {can("member.approve") && (
        <>
          {" · "}
          <Link to={pathFor({ name: "manage", code })}>멤버 관리</Link>
        </>
      )}
    </p>
  ) : me?.status === "pending" ? (
    <p className="info-line">가입 승인을 기다리고 있어요 · 지금은 보기 전용이에요</p>
  ) : (
    <p className="info-line">
      보기 전용이에요{local ? " · 바꾼 구단은 저장되지 않아요" : ""} ·{" "}
      <button className="link-btn" onClick={startJoin}>가입 신청</button>
    </p>
  );

  return (
    <>
      <CalendarView
        settings={settings}
        onChange={onChange}
        aboveBar={
          <>
            {statusLine}
            {error && <p className="info-line warn">{error}</p>}
          </>
        }
      />
      {joining && <JoinModal code={code} onDone={() => { setJoining(false); reload(); }} onClose={() => setJoining(false)} />}
    </>
  );
}

function JoinModal({ code, onDone, onClose }) {
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!nickname.trim()) return setError("그룹에서 쓸 별명을 입력해 주세요.");
    setBusy(true);
    try {
      await requestJoin(code, nickname.trim());
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="가입 신청" onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>
          내 별명
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} placeholder="그룹에서 보일 이름" />
        </label>
        <p className="modal-hint">그룹장이나 매니저가 승인하면 준회원으로 가입돼요.</p>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>취소</button>
          <button className="btn primary" disabled={busy}>신청하기</button>
        </div>
      </form>
    </Modal>
  );
}
