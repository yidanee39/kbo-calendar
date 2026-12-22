import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import CalendarView from "../components/CalendarView.jsx";
import NicknameModal from "../components/NicknameModal.jsx";
import EventModal from "../components/EventModal.jsx";
import Modal from "../components/Modal.jsx";
import MessagePage from "./MessagePage.jsx";
import { EventContext } from "../lib/events.jsx";
import { gameKeyOf } from "../lib/schedule.js";
import { useGroup } from "../lib/useGroup.js";
import { errorMessage, requestJoin, setGroupState } from "../lib/api.js";
import { normalizeSettings } from "../lib/settings.js";
import { Link, pathFor } from "../lib/router.jsx";

export const LEVEL_NAMES = { 1: "그룹장", 2: "매니저", 3: "정회원", 4: "준회원" };

// 그룹 화면 (/kbo-calendar/{코드})
// - 개인 설정 키(kbo-calendar:teams, view)는 읽지도 쓰지도 않아요.
// - group.state 권한(1·2등급)이 있으면 [저장]으로 구단을, 보기 버튼으로 보기를 그룹에 저장해요.
// - 없으면 저장 버튼 없이 화면에서만 잠깐 바뀌고(보기 전용), 새로고침하면 그룹 설정으로 돌아가요.
// - 직관 모임은 EventContext로 달력과 경기 줄에 넘겨요. 멤버가 아니면 인원수만 있어요.
export default function GroupPage({ code, user, checking, onNeedLogin, onTitle, onShown }) {
  const { group, name, status, reload, state, cached, can } = useGroup(code, user?.id, checking);
  const [localView, setLocalView] = useState(null); // 보기 전용일 때 화면에서만 바꾼 보기
  const [joining, setJoining] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [error, setError] = useState("");
  const [eventGame, setEventGame] = useState(null); // 직관 모임 창을 연 경기
  const closeEvent = useCallback(() => setEventGame(null), []);
  const isMember = group?.me?.status === "approved";
  const canWriteEvent = can("event.write");
  const events = useMemo(
    () => ({
      byGame: Object.fromEntries((group?.events ?? []).map((e) => [e.game_key, e])),
      isMember,
      canWrite: canWriteEvent,
      openForGame: setEventGame,
    }),
    [group, isMember, canWriteEvent]
  );

  // 화면이 그려지기 전에 제목도 함께 바꿔요(useEffect로 하면 한 박자 늦게 바뀌어 보여요).
  useLayoutEffect(() => {
    onTitle(`${name || "그룹"} · ${code}`);
    return () => onTitle(null);
  }, [name, code, onTitle]);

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

  // 처음 들어온 그룹은 공유 구단도 내 등급도 몰라서, 틀린 달력을 먼저 보여 주지 않고 기다려요.
  if (!group && !cached) {
    return (
      <main>
        <p className="none" aria-live="polite">그룹 달력을 불러오는 중…</p>
      </main>
    );
  }

  // 아직 받는 중이면 지난번 권한으로 그려서 칩 줄이 펼쳐졌다 접히지 않게 해요. 실제 권한은 서버가 확인해요.
  const canEdit = group ? can("group.state") : !!cached.edit && (checking || !!user);
  const settings = canEdit ? state : { ...state, view: localView ?? state.view };
  const me = group?.me;

  // 그룹 설정 저장. 실패하면 오류를 보여 주고 다시 던져서 칩 줄이 펼쳐진 채로 남게 해요.
  const saveState = async (patch) => {
    const next = normalizeSettings({ ...settings, ...patch });
    try {
      for (const key of Object.keys(patch)) await setGroupState(code, key, next[key]);
      await reload();
      setError("");
    } catch (err) {
      setError(errorMessage(err));
      throw err;
    }
  };

  const onChange = (patch) => (canEdit ? saveState(patch).catch(() => {}) : setLocalView(patch.view));

  const startJoin = () => (user ? setJoining(true) : onNeedLogin("가입 신청을 하려면 로그인이 필요해요."));

  const statusLine = !group ? (
    <p className="info-line">불러오는 중…</p>
  ) : me?.status === "approved" ? (
    <p className="info-line">
      {me.nickname} · {LEVEL_NAMES[me.level]} · <button className="link-btn" onClick={() => setRenaming(true)}>별명 바꾸기</button>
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
      보기 전용이에요 · 구단을 바꿔 봐도 저장되지 않아요 ·{" "}
      <button className="link-btn" onClick={startJoin}>가입 신청</button>
    </p>
  );

  return (
    <EventContext.Provider value={events}>
      <CalendarView
        settings={settings}
        onChange={onChange}
        onSaveTeams={canEdit ? (teams) => saveState({ teams }) : undefined}
        startCollapsed={canEdit}
        onShown={onShown}
        aboveBar={
          <>
            {statusLine}
            {error && <p className="info-line warn">{error}</p>}
          </>
        }
      />
      {renaming && me && (
        <NicknameModal
          code={code}
          userId={user.id}
          nickname={me.nickname}
          isMe
          onDone={() => {
            setRenaming(false);
            reload();
          }}
          onClose={() => setRenaming(false)}
        />
      )}
      {eventGame && (
        <EventModal
          key={gameKeyOf(eventGame)}
          code={code}
          game={eventGame}
          event={events.byGame[gameKeyOf(eventGame)] ?? null}
          isMember={isMember}
          isPending={me?.status === "pending"}
          canWrite={canWriteEvent}
          onJoinGroup={() => {
            closeEvent();
            startJoin();
          }}
          onChanged={reload}
          onClose={closeEvent}
        />
      )}
      {joining && <JoinModal code={code} onDone={() => { setJoining(false); reload(); }} onClose={() => setJoining(false)} />}
    </EventContext.Provider>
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
