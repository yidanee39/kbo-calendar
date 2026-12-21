import CalendarView from "../components/CalendarView.jsx";
import Modal from "../components/Modal.jsx";
import { describeSettings } from "../lib/settings.js";

// 개인 모드 (/kbo-calendar/). 설정 저장 흐름은 usePersonalSettings가 맡아요.
export default function HomePage({ personal }) {
  const { settings, teamsSaved, update, prompt, banner, saveToAccount, declinePrompt, error } = personal;

  return (
    <>
      <CalendarView
        settings={settings}
        onChange={update}
        onSaveTeams={(teams) => update({ teams })}
        startCollapsed={teamsSaved}
        aboveBar={
          <>
            {banner && (
              <p className="info-line">
                이 설정은 이 기기에만 저장돼요 ·{" "}
                <button className="link-btn" onClick={saveToAccount}>내 계정에 저장</button>
              </p>
            )}
            {error && <p className="info-line warn">{error}</p>}
          </>
        }
      />

      {prompt && (
        <Modal
          title="내 계정에 저장할까요?"
          onClose={declinePrompt}
          actions={
            <>
              <button className="btn ghost" onClick={declinePrompt}>아니요</button>
              <button className="btn primary" onClick={saveToAccount}>예</button>
            </>
          }
        >
          <p className="modal-text">
            이 기기에 저장된 설정({describeSettings(settings)})을 내 계정에 저장하면 다른 기기에서 로그인해도 같은 화면을 볼 수
            있어요.
          </p>
        </Modal>
      )}
    </>
  );
}
