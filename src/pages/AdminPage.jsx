import { useEffect, useMemo, useState } from "react";
import { TEAMS } from "../data/teams.js";
import { CANCEL_REASONS, sanitizeChanges } from "../lib/changes.js";
import { applyChanges, buildGames, formatDate } from "../lib/schedule.js";
import { forgetToken, loadToken, readChangesFile, saveToken, writeChangesFile } from "../lib/github.js";

// 일정 관리 (/kbo-calendar/admin). 화면 어디에도 링크가 없고, 깃허브 토큰이 있어야 저장할 수 있어요.
const HOME_PARK = { LG: "잠실", 두산: "잠실", SSG: "문학", 삼성: "대구", NC: "창원", KT: "수원", 롯데: "사직", KIA: "광주", 한화: "대전", 키움: "고척" };
const md = (key) => `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`;

function describe(c) {
  if (c.status === "cancelled") return `${c.key} · ${c.reason}`;
  if (c.status === "moved") return `${c.key} · ${md(c.d)} ${c.t}로 이동`;
  if (c.status === "time") return `${c.key} · ${c.t}로 시간 변경`;
  return `${c.d} ${c.t} ${c.a} vs ${c.h} (${c.s}) · 추가 편성`;
}

export default function AdminPage() {
  const [token, setToken] = useState(loadToken);
  const [input, setInput] = useState("");
  const [remember, setRemember] = useState(true);
  const [file, setFile] = useState(null); // { saved: [...], sha }
  const [draft, setDraft] = useState([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async (t) => {
    setBusy(true);
    setStatus("불러오는 중…");
    try {
      const { json, sha } = await readChangesFile(t);
      const saved = sanitizeChanges(json);
      setFile({ saved, sha });
      setDraft(saved);
      setStatus("");
      return true;
    } catch (err) {
      setStatus(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (token) load(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (e) => {
    e.preventDefault();
    const t = input.trim();
    if (!t) return;
    if (await load(t)) {
      saveToken(t, remember);
      setToken(t);
      setInput("");
    }
  };

  const logout = () => {
    forgetToken();
    setToken("");
    setFile(null);
    setDraft([]);
  };

  if (!token || !file) {
    return (
      <main className="admin">
        <section className="card admin-card">
          <h2 className="card-title">일정 관리</h2>
          <form className="form pad" onSubmit={login}>
            <label>
              깃허브 토큰
              <input type="password" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" placeholder="github_pat_…" />
            </label>
            <label className="check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              이 기기에 기억하기
            </label>
            {status && <p className="form-error">{status}</p>}
            <div className="modal-actions">
              <button className="btn primary" disabled={busy}>열기</button>
            </div>
          </form>
        </section>
      </main>
    );
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(file.saved);

  const save = async () => {
    setBusy(true);
    setStatus("저장하는 중…");
    try {
      const sha = await writeChangesFile(token, draft, file.sha, `일정 변경 ${draft.length}건 (관리 페이지)`);
      setFile({ saved: draft, sha });
      applyChanges(draft); // 이 기기에는 바로 반영
      setStatus("저장했어요. 다른 기기에는 몇 분 안에 반영돼요.");
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin">
      <section className="card admin-card">
        <h2 className="card-title">
          일정 관리 <button className="link-btn small" onClick={logout}>토큰 지우기</button>
        </h2>
        <div className="admin-save">
          <span>{dirty ? "저장하지 않은 변경이 있어요" : `저장된 변경 ${file.saved.length}건`}</span>
          <button className="btn ghost small" onClick={() => setDraft(file.saved)} disabled={!dirty || busy}>되돌리기</button>
          <button className="btn primary small" onClick={save} disabled={!dirty || busy}>저장</button>
        </div>
        {status && <p className="info-line pad-x">{status}</p>}
      </section>

      <DayEditor draft={draft} setDraft={setDraft} />
      <AddGame draft={draft} setDraft={setDraft} />

      <section className="card admin-card">
        <h2 className="card-title">변경 목록 <span>{draft.length}건</span></h2>
        {draft.length === 0 ? (
          <p className="none">아직 변경이 없어요.</p>
        ) : (
          <ul className="rows">
            {draft.map((c) => (
              <li key={c.key}>
                <span className="who">{describe(c)}</span>
                <button className="btn small ghost" onClick={() => setDraft(draft.filter((x) => x.key !== c.key))}>삭제</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

// 날짜를 골라 그날 경기를 취소·이동·시간 변경
function DayEditor({ draft, setDraft }) {
  const [date, setDate] = useState("2027-03-20");
  const [editing, setEditing] = useState(null); // { key, mode }
  const games = useMemo(() => buildGames(draft).filter((g) => g.d === date), [draft, date]);
  const set = (key, change) => {
    setDraft([...draft.filter((c) => c.key !== key), ...(change ? [{ key, ...change }] : [])]);
    setEditing(null);
  };

  return (
    <section className="card admin-card">
      <h2 className="card-title">경기 수정</h2>
      <div className="form pad">
        <label>
          날짜
          <input type="date" value={date} min="2027-03-01" max="2027-11-30" onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {games.length === 0 ? (
        <p className="none">{formatDate(date).text}에는 경기가 없어요.</p>
      ) : (
        <ul className="rows">
          {games.map((g) => {
            const changed = draft.find((c) => c.key === g.k);
            const isEditing = editing?.key === g.k && !g.ghost;
            return (
              <li key={g.k + (g.ghost ? "-ghost" : "")} className="admin-game">
                <span className="who">
                  {g.t} {g.a} vs {g.h} <em>{g.s}</em>
                  {g.ghost && <em> → {md(g.to)} 이동</em>}
                  {g.status === "cancelled" && <em> · {g.reason}</em>}
                  {g.status === "moved" && !g.ghost && <em> · 원래 {md(g.from)}</em>}
                  {g.status === "time" && <em> · 원래 {g.from}</em>}
                  {g.status === "added" && <em> · 추가 편성</em>}
                </span>
                {changed ? (
                  <button className="btn small ghost" onClick={() => set(g.k, null)}>{g.status === "added" ? "삭제" : "원래대로"}</button>
                ) : (
                  <span className="admin-actions">
                    <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "cancel" })}>취소</button>
                    <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "move" })}>이동</button>
                    <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "time" })}>시간</button>
                  </span>
                )}
                {isEditing && <EditForm game={g} mode={editing.mode} onDone={(c) => set(g.k, c)} onCancel={() => setEditing(null)} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function EditForm({ game, mode, onDone, onCancel }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [d, setD] = useState(game.d);
  const [t, setT] = useState(game.t);
  const submit = (e) => {
    e.preventDefault();
    if (mode === "cancel") onDone({ status: "cancelled", reason });
    else if (mode === "move") onDone({ status: "moved", d, t });
    else onDone({ status: "time", t });
  };
  return (
    <form className="admin-edit" onSubmit={submit}>
      {mode === "cancel" && (
        <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="취소 사유">
          {CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      )}
      {mode === "move" && <input type="date" value={d} min="2027-03-01" max="2027-11-30" onChange={(e) => setD(e.target.value)} aria-label="새 날짜" />}
      {mode !== "cancel" && <input type="time" value={t} onChange={(e) => setT(e.target.value)} aria-label="시간" />}
      <button type="button" className="btn small ghost" onClick={onCancel}>닫기</button>
      <button className="btn small primary">적용</button>
    </form>
  );
}

// 남은 경기 추가 편성
function AddGame({ draft, setDraft }) {
  const [f, setF] = useState({ d: "2027-09-01", t: "18:30", a: TEAMS[0].id, h: TEAMS[1].id, s: HOME_PARK[TEAMS[1].id] });
  const [error, setError] = useState("");
  const set = (patch) => setF((cur) => ({ ...cur, ...patch, ...(patch.h ? { s: HOME_PARK[patch.h] } : {}) }));
  const add = (e) => {
    e.preventDefault();
    const [c] = sanitizeChanges({ changes: [{ status: "added", ...f }] });
    if (!c) return setError("날짜·시간·구단을 확인해 주세요. 원정과 홈은 달라야 해요.");
    if (draft.some((x) => x.key === c.key)) return setError("이미 추가된 경기예요.");
    setDraft([...draft, c]);
    setError("");
  };
  return (
    <section className="card admin-card">
      <h2 className="card-title">경기 추가 편성</h2>
      <form className="form pad admin-add" onSubmit={add}>
        <input type="date" value={f.d} min="2027-03-01" max="2027-11-30" onChange={(e) => set({ d: e.target.value })} aria-label="날짜" />
        <input type="time" value={f.t} onChange={(e) => set({ t: e.target.value })} aria-label="시간" />
        <select value={f.a} onChange={(e) => set({ a: e.target.value })} aria-label="원정">
          {TEAMS.map((t) => <option key={t.id} value={t.id}>{t.id} (원정)</option>)}
        </select>
        <select value={f.h} onChange={(e) => set({ h: e.target.value })} aria-label="홈">
          {TEAMS.map((t) => <option key={t.id} value={t.id}>{t.id} (홈)</option>)}
        </select>
        <input value={f.s} onChange={(e) => set({ s: e.target.value })} maxLength={10} aria-label="구장" placeholder="구장" />
        {error && <p className="form-error">{error}</p>}
        <button className="btn primary small">추가</button>
      </form>
    </section>
  );
}
