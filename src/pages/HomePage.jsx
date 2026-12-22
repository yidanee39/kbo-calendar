import CalendarView from "../components/CalendarView.jsx";
import Modal from "../components/Modal.jsx";
import { describeSettings } from "../lib/settings.js";

// 개인 모드 (/kbo-calendar/). 설정 저장 흐름은 usePersonalSettings가 맡아요.
export default function HomePage({ personal, onShown }) {
  const { settings, teamsSaved, ready, owner, update, prompt, busy, moveToAccount, startFresh, error } = personal;

  // 로그인한 경우에만 잠깐 보여요. 기기 설정이 먼저 보였다가 바뀌지 않게 하려는 거예요.
  if (!ready) {
    return (
      <main>
        <p className="none" aria-live="polite">내 달력을 불러오는 중…</p>
      </main>
    );
  }

  return (
    <>
      <CalendarView
        key={owner} // 로그인·로그아웃하면 저장하지 않은 선택도 남지 않게 새로 그려요
        settings={settings}
        onChange={update}
        onSaveTeams={(teams) => update({ teams })}
        startCollapsed={teamsSaved}
        firstVisit={!teamsSaved}
        onShown={onShown}
        aboveBar={error && !prompt && <p className="info-line warn">{error}</p>}
      />

      {prompt && (
        <Modal
          title="이 기기의 설정을 옮길까요?"
          actions={
            <>
              {error && <p className="form-error">{error}</p>}
              <button className="btn ghost" onClick={startFresh} disabled={busy}>새로 시작</button>
              <button className="btn primary" onClick={moveToAccount} disabled={busy}>옮기기</button>
            </>
          }
        >
          <p className="modal-text">
            로그인하기 전에 쓰던 설정이 있어요.
            <br />
            <b>{describeSettings(prompt)}</b>
          </p>
          <p className="modal-hint">옮기면 다른 기기에서 로그인해도 같은 화면이 보이고, 이 기기에 저장된 설정은 지워져요.</p>
          <p className="modal-hint">새로 시작하면 초기 화면이 나와요. 쓰던 설정은 로그아웃하면 다시 볼 수 있어요.</p>
        </Modal>
      )}
    </>
  );
}
