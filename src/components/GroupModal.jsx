import { useEffect, useState } from "react";
import Modal from "./Modal.jsx";
import { BACKEND_READY } from "../lib/supabase.js";
import { devAlert } from "../lib/auth.js";
import { MAX_GROUPS, createGroup, errorMessage, getGroup, myGroups } from "../lib/api.js";
import { CODE_LENGTH, isValidCode, normalizeCode } from "../lib/groupCode.js";
import { describeSettings } from "../lib/settings.js";
import { navigate, pathFor } from "../lib/router.jsx";

// [그룹 만들기 / 코드로 들어가기]
// 들어가기는 로그인 없이 돼요(보기 전용으로 들어감). 만들기는 로그인이 필요하고, 그룹장인 그룹이 5개면 막아요.
export default function GroupModal({ user, getSettings, onNeedLogin, onClose }) {
  const [mode, setMode] = useState(null); // null | "create" | "join"
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [owned, setOwned] = useState(null); // 내가 그룹장인 그룹 수. 아직 모르거나 못 불러왔으면 null
  const full = owned !== null && owned >= MAX_GROUPS;

  useEffect(() => {
    if (mode !== "create") return undefined;
    let alive = true;
    myGroups()
      .then((list) => alive && setOwned(list.filter((g) => g.level === 1).length))
      .catch(() => {}); // 못 불러와도 만들 수 있어요. 이미 5개면 서버가 막아요
    return () => {
      alive = false;
    };
  }, [mode]);

  const startCreate = () => {
    if (!BACKEND_READY) return devAlert();
    if (!user) return onNeedLogin("그룹을 만들려면 로그인이 필요해요.");
    setMode("create");
  };

  const startJoin = () => {
    if (!BACKEND_READY) return devAlert();
    setMode("join");
  };

  const submitJoin = async (e) => {
    e.preventDefault();
    const c = normalizeCode(code);
    if (!isValidCode(c)) return setError(`그룹코드 ${CODE_LENGTH}자리를 확인해 주세요.`);
    setBusy(true);
    setError("");
    try {
      const group = await getGroup(c);
      if (!group) return setError("없는 그룹이에요. 코드를 다시 확인해 주세요.");
      onClose();
      navigate(pathFor({ name: "group", code: c }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    if (!nickname.trim()) return setError("그룹에서 쓸 별명을 입력해 주세요.");
    setBusy(true);
    setError("");
    try {
      // 지금 화면에 보이는 구단·보기를 그룹 초기값으로([저장]하지 않은 선택도 그대로)
      const newCode = await createGroup({ name: name.trim(), nickname: nickname.trim(), state: getSettings() });
      onClose();
      navigate(pathFor({ name: "group", code: newCode }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (mode === "join") {
    return (
      <Modal title="그룹 연결" onClose={onClose}>
        <form onSubmit={submitJoin} className="form">
          <label>
            그룹코드
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={8}
              autoCapitalize="characters"
              autoComplete="off"
              placeholder="예: K7M2QX"
              inputMode="text"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => setMode(null)}>뒤로</button>
            <button className="btn primary" disabled={busy}>들어가기</button>
          </div>
        </form>
      </Modal>
    );
  }

  if (mode === "create") {
    return (
      <Modal title="그룹 생성" onClose={onClose}>
        <form onSubmit={submitCreate} className="form">
          <p className={`group-count${full ? " full" : ""}`}>
            내가 그룹장인 그룹 <b>{owned ?? "–"}/{MAX_GROUPS}개</b>
            {full && <span>더 만들려면 기존 그룹을 지워야 해요.</span>}
          </p>
          <label>
            그룹 이름 <span className="opt">(선택)</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="예: 잠실 직관 모임" disabled={full} />
          </label>
          <label>
            내 별명
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} placeholder="그룹에서 보일 이름" disabled={full} />
          </label>
          <p className="modal-hint">그룹의 처음 설정: <b>{describeSettings(getSettings())}</b><br />구단과 보기, 내 별명은 나중에 바꿀 수 있지만 <b>그룹 이름은 바꿀 수 없어요.</b></p>
          {error && <p className="form-error">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => setMode(null)}>뒤로</button>
            <button className="btn primary" disabled={busy || full}>만들기</button>
          </div>
        </form>
      </Modal>
    );
  }

  return (
    <Modal title="그룹 연결" onClose={onClose}>
      <p className="modal-text">친구들과 같은 달력을 보고, 직관 모임을 함께 정할 수 있어요.</p>
      <div className="choice">
        <button className="btn primary" onClick={startCreate}>그룹 만들기</button>
        <button className="btn" onClick={startJoin}>코드로 들어가기</button>
      </div>
      <p className="modal-hint">그룹은 {MAX_GROUPS}개까지 만들 수 있고, 다른 그룹에 가입하는 건 제한이 없어요.</p>
    </Modal>
  );
}
