import { useEffect, useMemo, useState } from "react";
import { TEAMS } from "../data/teams.js";
import { CANCEL_REASONS, DATA_REPO, sanitizeChanges } from "../lib/changes.js";
import { applyChanges, buildGames, formatDate, hasSameMatchup, todayKey } from "../lib/schedule.js";
import { RESULTS_PATH, applyResults, sanitizeResults } from "../lib/results.js";
import { checkRepo, forgetToken, loadToken, readDataFile, saveToken, writeDataFile } from "../lib/github.js";

// 일정 변경과 경기 결과 관리 (/kbo-calendar/admin). 화면 어디에도 링크가 없고, 깃허브 토큰이 있어야 저장할 수 있어요.
const HOME_PARK = { LG: "잠실", 두산: "잠실", SSG: "문학", 삼성: "대구", NC: "창원", KT: "수원", 롯데: "사직", KIA: "광주", 한화: "대전", 키움: "고척" };
const md = (key) => `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`;

function describe(c) {
  if (c.status === "cancelled") return `${c.key} · ${c.reason}`;
  if (c.status === "moved") return `${c.key} · ${md(c.d)} ${c.after ? "1차전 후" : c.t}로 이동${c.g === 2 ? " (DH2)" : ""}`;
  if (c.status === "time") return `${c.key} · ${c.t}로 시간 변경`;
  return `${c.d} ${c.after ? "1차전 후" : c.t} ${c.a} vs ${c.h} (${c.s}) · 추가 편성${c.g === 2 ? " (DH2)" : ""}`;
}

// 점수 입력 칸의 값(글자) → 저장할 값(숫자). 한쪽만 채운 경기는 빠져요.
const toResults = (scores) =>
  sanitizeResults({
    results: Object.fromEntries(
      Object.entries(scores).filter(([, r]) => r.a !== "" && r.h !== "").map(([k, r]) => [k, { a: Number(r.a), h: Number(r.h) }])
    ),
  });
const toScores = (results) => Object.fromEntries(Object.entries(results).map(([k, r]) => [k, { a: String(r.a), h: String(r.h) }]));

export default function AdminPage() {
  const [token, setToken] = useState(loadToken);
  const [input, setInput] = useState("");
  const [remember, setRemember] = useState(true);
  const [file, setFile] = useState(null); // { saved: [...], sha, results: {...}, resultsSha }
  const [draft, setDraft] = useState([]);
  const [scores, setScores] = useState({}); // 점수 입력 칸 { game_key: { a: "3", h: "" } }
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async (t) => {
    setBusy(true);
    setStatus("불러오는 중…");
    try {
      await checkRepo(t);
      const [c, r] = await Promise.all([readDataFile(t, DATA_REPO.path), readDataFile(t, RESULTS_PATH)]);
      const saved = sanitizeChanges(c.json);
      const results = sanitizeResults(r.json);
      setFile({ saved, sha: c.sha, results, resultsSha: r.sha });
      setDraft(saved);
      setScores(toScores(results));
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
    setScores({});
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

  const results = toResults(scores);
  const changesDirty = JSON.stringify(draft) !== JSON.stringify(file.saved);
  const resultsDirty = JSON.stringify(results) !== JSON.stringify(file.results);
  const half = Object.keys(scores).find((k) => (scores[k].a === "") !== (scores[k].h === "")); // 한쪽만 채운 경기
  const dirty = changesDirty || resultsDirty || !!half;

  const save = async () => {
    if (half) return setStatus(`점수를 양쪽 다 입력해 주세요: ${half}`);
    setBusy(true);
    setStatus("저장하는 중…");
    try {
      // 바뀐 파일만 저장해요. 하나를 저장한 뒤 다른 하나가 실패해도 다시 [저장]하면 남은 것만 저장돼요.
      if (changesDirty) {
        const sha = await writeDataFile(token, DATA_REPO.path, { changes: draft }, file.sha, `일정 변경 ${draft.length}건 (관리 페이지)`);
        setFile((f) => ({ ...f, saved: draft, sha }));
        applyChanges(draft); // 이 기기에는 바로 반영
      }
      if (resultsDirty) {
        const sha = await writeDataFile(token, RESULTS_PATH, { results }, file.resultsSha, `경기 결과 ${Object.keys(results).length}경기 (관리 페이지)`);
        setFile((f) => ({ ...f, results, resultsSha: sha }));
        applyResults(results);
      }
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
        <p className="admin-help">
          비로 취소 → 그 경기 [취소] · 재편성 날짜 발표 → 취소한 경기 [재편성] · 남은 경기 발표 → [경기 추가 편성].
          같은 날 같은 대진이 있으면 자동으로 더블헤더 2차전이 돼요.
          <br />경기가 끝나면 날짜를 고르고 <b>점수</b>를 넣은 뒤 [저장]하세요. 두 칸을 모두 비우면 결과가 지워져요.
        </p>
      </section>

      <DayEditor draft={draft} setDraft={setDraft} scores={scores} setScores={setScores} />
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

      {/* 저장 바: 화면 맨 아래에 붙어 있어서 어디까지 스크롤해도 바로 누를 수 있어요 */}
      <div className="admin-save">
        {status && <p className="admin-status">{status}</p>}
        <div className="admin-save-row">
          <button className="btn ghost" onClick={() => { setDraft(file.saved); setScores(toScores(file.results)); setStatus(""); }} disabled={!dirty || busy}>되돌리기</button>
          <button className="btn primary admin-save-btn" onClick={save} disabled={!dirty || busy}>
            {busy ? "저장하는 중…" : dirty ? "저장" : "저장됨"}
          </button>
        </div>
      </div>
    </main>
  );
}

// 날짜를 골라 그날 경기를 취소·이동·시간 변경하고 점수를 입력
function DayEditor({ draft, setDraft, scores, setScores }) {
  const [date, setDate] = useState(() => (todayKey() > "2027-03-20" && todayKey() <= "2027-11-30" ? todayKey() : "2027-03-20"));
  const [editing, setEditing] = useState(null); // { key, mode }
  const games = useMemo(() => buildGames(draft).filter((g) => g.d === date), [draft, date]);
  const set = (key, change) => {
    setDraft([...draft.filter((c) => c.key !== key), ...(change ? [{ key, ...change }] : [])]);
    setEditing(null);
  };
  const setScore = (key, side, value) => {
    const next = { a: "", h: "", ...scores[key], [side]: value.replace(/\D/g, "") };
    const { [key]: _old, ...rest } = scores;
    setScores(next.a === "" && next.h === "" ? rest : { ...rest, [key]: next });
  };

  return (
    <section className="card admin-card">
      <h2 className="card-title">경기 결과와 일정 수정</h2>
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
                  <span className="admin-actions">
                    {g.status === "cancelled" && (
                      <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "move" })}>재편성</button>
                    )}
                    <button className="btn small ghost" onClick={() => set(g.k, null)}>{g.status === "added" ? "삭제" : "원래대로"}</button>
                  </span>
                ) : (
                  <span className="admin-actions">
                    <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "cancel" })}>취소</button>
                    <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "move" })}>이동</button>
                    <button className="btn small ghost" onClick={() => setEditing({ key: g.k, mode: "time" })}>시간</button>
                  </span>
                )}
                {!g.ghost && g.status !== "cancelled" && (
                  <span className="admin-score">
                    점수
                    {[["a", g.a], ["h", g.h]].map(([side, team]) => (
                      <label key={side}>
                        {team}
                        <input inputMode="numeric" maxLength={2} autoComplete="off" aria-label={`${g.a} vs ${g.h} ${team} 점수`} value={scores[g.k]?.[side] ?? ""} onChange={(e) => setScore(g.k, side, e.target.value)} />
                      </label>
                    ))}
                  </span>
                )}
                {isEditing && (
                  <EditForm
                    game={g}
                    mode={editing.mode}
                    others={buildGames(draft.filter((c) => c.key !== g.k))}
                    onDone={(c) => set(g.k, c)}
                    onCancel={() => setEditing(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// others: 이 경기의 변경을 뺀 일정(같은 날 같은 대진이 있는지 보려고)
function EditForm({ game, mode, others, onDone, onCancel }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [d, setD] = useState(game.status === "cancelled" ? "" : game.d);
  const [t, setT] = useState(game.t);
  const [after, setAfter] = useState(false);
  const dh2 = mode === "move" && d && hasSameMatchup(others, d, game.a, game.h, game.k);
  const submit = (e) => {
    e.preventDefault();
    if (mode === "cancel") onDone({ status: "cancelled", reason });
    else if (mode === "move") {
      if (!d) return;
      onDone({ status: "moved", d, t, ...(dh2 && { g: 2 }), ...(dh2 && after && { after: true }) });
    } else onDone({ status: "time", t });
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
      {dh2 && (
        <>
          <p className="admin-note">이 날 같은 대진이 있어서 더블헤더 2차전으로 편성돼요.</p>
          <label className="check">
            <input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} />
            시간 대신 "1차전 후"로 표시
          </label>
        </>
      )}
      <button type="button" className="btn small ghost" onClick={onCancel}>닫기</button>
      <button className="btn small primary">적용</button>
    </form>
  );
}

// 남은 경기 추가 편성
function AddGame({ draft, setDraft }) {
  const [f, setF] = useState({ d: "2027-09-01", t: "18:30", a: TEAMS[0].id, h: TEAMS[1].id, s: HOME_PARK[TEAMS[1].id] });
  const [after, setAfter] = useState(false);
  const [error, setError] = useState("");
  const dh2 = hasSameMatchup(buildGames(draft), f.d, f.a, f.h);
  const set = (patch) => setF((cur) => ({ ...cur, ...patch, ...(patch.h ? { s: HOME_PARK[patch.h] } : {}) }));
  const add = (e) => {
    e.preventDefault();
    const [c] = sanitizeChanges({ changes: [{ status: "added", ...f, ...(dh2 && { g: 2 }), ...(dh2 && after && { after: true }) }] });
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
        {dh2 && (
          <>
            <p className="admin-note">이 날 같은 대진이 있어서 더블헤더 2차전으로 추가돼요.</p>
            <label className="check">
              <input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} />
              시간 대신 "1차전 후"로 표시
            </label>
          </>
        )}
        {error && <p className="form-error">{error}</p>}
        <button className="btn primary small">추가</button>
      </form>
    </section>
  );
}
