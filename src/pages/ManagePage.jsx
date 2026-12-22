import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import MessagePage from "./MessagePage.jsx";
import NicknameModal from "../components/NicknameModal.jsx";
import GroupCode from "../components/GroupCode.jsx";
import { LEVEL_NAMES } from "./GroupPage.jsx";
import { useGroup } from "../lib/useGroup.js";
import {
  changeLevel, decideJoin, deleteGroup, errorMessage, listMembers, removeMember,
} from "../lib/api.js";
import { BASE, Link, navigate, pathFor } from "../lib/router.jsx";

// 한 번 받은 멤버 목록. 다시 들어오면 바로 보여 주고 뒤에서 새로 받아요(새로고침하면 사라져요).
const memberLists = new Map();

// 멤버 관리 (/kbo-calendar/{코드}/manage). 1·2등급 전용.
// 화면에서도 권한을 확인하지만, 실제로 막는 건 DB 함수예요.
export default function ManagePage({ code, user, checking, onNeedLogin, onTitle }) {
  const { group, name, status, reload, can } = useGroup(code, user?.id, checking);
  const listKey = `${user?.id ?? ""}:${code}`;
  const [members, setMembers] = useState(() => memberLists.get(listKey) ?? null);
  const [error, setError] = useState("");
  const [renaming, setRenaming] = useState(null); // 별명을 바꾸는 중인 멤버

  useLayoutEffect(() => {
    onTitle(`${name || "그룹"} · 멤버 관리`);
    return () => onTitle(null);
  }, [name, onTitle]);

  const allowed = can("member.approve");

  const loadMembers = useCallback(async () => {
    try {
      const list = await listMembers(code);
      memberLists.set(listKey, list);
      setMembers(list);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [code, listKey]);

  useEffect(() => {
    if (allowed) loadMembers();
  }, [allowed, loadMembers]);

  if (status === "notready") return <MessagePage title="그룹 기능은 준비 중이에요" />;
  if (status === "notfound") return <MessagePage title="없는 그룹이에요" />;
  if (status === "error") {
    return (
      <MessagePage title="그룹을 불러오지 못했어요">
        잠시 뒤에 다시 시도해 주세요. <button className="link-btn" onClick={reload}>다시 시도</button>
      </MessagePage>
    );
  }
  if (status === "loading") return <main><p className="info-line">불러오는 중…</p></main>;
  if (!user) {
    return (
      <MessagePage title="로그인이 필요해요">
        <button className="link-btn" onClick={() => onNeedLogin("멤버 관리는 로그인 후 볼 수 있어요.")}>로그인하기</button>
      </MessagePage>
    );
  }
  if (!allowed) return <MessagePage title="그룹장과 매니저만 볼 수 있어요" />;

  const myLevel = group.me?.level;
  const act = async (fn) => {
    try {
      setError("");
      await fn();
      await Promise.all([loadMembers(), reload()]);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const pending = (members ?? []).filter((m) => m.status === "pending");
  const approved = (members ?? []).filter((m) => m.status === "approved");

  return (
    <main className="manage">
      <p className="info-line">
        <Link to={pathFor({ name: "group", code })}>← 그룹 달력으로</Link>
      </p>
      {error && <p className="info-line warn">{error}</p>}

      <GroupCode code={code} />

      <section className="card">
        <h2 className="card-title">가입 신청 <span>{members && `${pending.length}명`}</span></h2>
        {members === null ? (
          <p className="none">불러오는 중…</p>
        ) : pending.length === 0 ? (
          <p className="none">기다리는 신청이 없어요.</p>
        ) : (
          <ul className="rows">
            {pending.map((m) => (
              <li key={m.user_id}>
                <span className="who">{m.nickname}</span>
                <button className="btn small ghost" onClick={() => act(() => decideJoin(code, m.user_id, false))}>거절</button>
                <button className="btn small primary" onClick={() => act(() => decideJoin(code, m.user_id, true))}>승인</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">멤버 <span>{members && `${approved.length}명`}</span></h2>
        <ul className="rows">
          {approved.map((m) => {
            const isMe = m.user_id === user.id;
            const canChange = can("member.change_level") && !isMe && m.level !== 1;
            const canRename = isMe || can("member.rename");
            const canRemove = can("member.remove") && !isMe && m.level > myLevel;
            return (
              <li key={m.user_id}>
                <span className="who">
                  {m.nickname}
                  {isMe && <em> (나)</em>}
                </span>
                {canRename && (
                  <button
                    className="link-btn small"
                    onClick={() => setRenaming(m)}
                    aria-label={`${m.nickname} 별명 바꾸기`}
                  >
                    별명
                  </button>
                )}
                {canChange ? (
                  <select
                    aria-label={`${m.nickname} 등급`}
                    value={m.level}
                    onChange={(e) => act(() => changeLevel(code, m.user_id, Number(e.target.value)))}
                  >
                    {[2, 3, 4].map((lv) => <option key={lv} value={lv}>{LEVEL_NAMES[lv]}</option>)}
                  </select>
                ) : (
                  <span className="lv">{LEVEL_NAMES[m.level]}</span>
                )}
                {canRemove && (
                  <button
                    className="btn small ghost"
                    onClick={() => confirm(`${m.nickname} 님을 그룹에서 내보낼까요?`) && act(() => removeMember(code, m.user_id))}
                  >
                    내보내기
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {can("group.manage") && <DeleteGroup code={code} onError={setError} />}

      {renaming && (
        <NicknameModal
          code={code}
          userId={renaming.user_id}
          nickname={renaming.nickname}
          isMe={renaming.user_id === user.id}
          onDone={() => {
            setRenaming(null);
            act(async () => {});
          }}
          onClose={() => setRenaming(null)}
        />
      )}
    </main>
  );
}

// 그룹 이름은 만든 뒤에 바꿀 수 없어서 삭제만 있어요.
function DeleteGroup({ code, onError }) {
  const remove = async () => {
    if (!confirm("그룹을 삭제하면 멤버와 직관 모임이 모두 지워지고 되돌릴 수 없어요. 삭제할까요?")) return;
    try {
      await deleteGroup(code);
      navigate(BASE);
    } catch (err) {
      onError(errorMessage(err));
    }
  };

  return (
    <p className="group-delete">
      <button className="btn small ghost danger" onClick={remove}>그룹 삭제</button>
    </p>
  );
}
