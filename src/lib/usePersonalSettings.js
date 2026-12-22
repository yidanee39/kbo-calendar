import { useCallback, useEffect, useRef, useState } from "react";
import { readLocal, removeLocal, writeLocal } from "./storage.js";
import { DEFAULT_SETTINGS, isDefaultSettings, normalizeSettings } from "./settings.js";
import { fetchUserSettings, saveUserSettings } from "./api.js";

const KEYS = ["teams", "view"];
// 이 기기에 저장된 키만 담은 객체. 저장한 적이 없는 키는 빠져요.
const readDeviceRaw = () =>
  Object.fromEntries(KEYS.map((k) => [k, readLocal(k)]).filter(([, v]) => v !== undefined));
const writeDevice = (patch) => Object.entries(patch).forEach(([k, v]) => writeLocal(k, v));
const clearDevice = () => KEYS.forEach((k) => removeLocal(k));

const fromDevice = (userId) => {
  const raw = readDeviceRaw();
  return { userId, settings: normalizeSettings(raw), teamsSaved: "teams" in raw };
};

const LOAD_TIMEOUT = 8000; // 서버가 멈춰 있어도 달력은 보여 줘요
const withTimeout = (promise) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), LOAD_TIMEOUT))]);

const SAVE_ERROR = "계정에 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

// 개인 모드(/kbo-calendar/)의 구단·보기 설정. docs/DESIGN.md 5장 "개인 설정이 저장되는 곳"
//
// 로그인 중에는 계정(DB user_settings)에만, 로그아웃 중에는 기기(localStorage)에만 저장해요.
// 기기 설정은 로그인할 때 "옮기기"를 고르면 계정으로 옮기고 기기에서는 지워요.
export function usePersonalSettings({ user, checking }) {
  const userId = user?.id ?? null;
  // userId: 이 값이 누구 것인지(null이면 기기). 지금 로그인 상태와 다르면 아직 불러오는 중이에요.
  const [state, setState] = useState(() => fromDevice(null));
  const [prompt, setPrompt] = useState(null); // 옮길지 물어볼 기기 설정, 없으면 null
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (checking) return undefined;
    setError(null);
    setPrompt(null);
    if (!userId) {
      setState(fromDevice(null));
      return undefined;
    }

    let alive = true;
    withTimeout(fetchUserSettings(userId))
      .then((saved) => {
        if (!alive) return;
        // 계정에 설정이 있으면 묻지 않고 그 값을 써요. 비어 있으면 초기 상태에서 시작해요.
        setState({ userId, settings: normalizeSettings(saved), teamsSaved: !!saved && "teams" in saved });
        if (saved) return;
        const device = normalizeSettings(readDeviceRaw());
        if (!isDefaultSettings(device)) setPrompt(device);
      })
      .catch(() => {
        if (!alive) return;
        setState(fromDevice(userId));
        setError("계정 설정을 불러오지 못해서 이 기기의 설정을 보여 주고 있어요.");
      });
    return () => {
      alive = false;
    };
  }, [userId, checking]);

  const viewRef = useRef(state);
  viewRef.current = state;

  // patch: { teams } 또는 { view }. 구단은 [저장]을 누를 때, 보기는 바꿀 때 바로 불려요.
  // 바뀐 키만 저장해요. 보기만 바꿨는데 구단까지 "저장됨"이 되지 않게 하려는 거예요.
  const update = useCallback(
    async (patch) => {
      const next = normalizeSettings({ ...viewRef.current.settings, ...patch });
      const changed = Object.fromEntries(Object.keys(patch).map((k) => [k, next[k]]));
      const apply = () =>
        setState((cur) =>
          cur.userId !== userId
            ? cur // 저장하는 사이에 로그아웃했으면 화면에 남기지 않아요
            : {
                userId,
                settings: { ...cur.settings, ...changed },
                teamsSaved: cur.teamsSaved || "teams" in patch,
              }
        );
      if (!userId) {
        writeDevice(changed);
        apply();
        return;
      }
      const wait = "teams" in patch; // 구단은 저장이 끝나야 칩 줄을 접어요
      if (!wait) apply();
      try {
        await saveUserSettings(userId, changed);
        setError(null);
        if (wait) apply();
      } catch (err) {
        setError(SAVE_ERROR);
        if (wait) throw err;
      }
    },
    [userId]
  );

  // "옮기기": 계정에 저장된 것을 확인한 뒤에만 기기에서 지워요.
  const moveToAccount = useCallback(async () => {
    setBusy(true);
    try {
      const raw = readDeviceRaw();
      const settings = normalizeSettings(raw);
      await saveUserSettings(userId, Object.fromEntries(Object.keys(raw).map((k) => [k, settings[k]])));
      clearDevice();
      setState({ userId, settings, teamsSaved: "teams" in raw });
      setPrompt(null);
      setError(null);
    } catch {
      setError(SAVE_ERROR);
    } finally {
      setBusy(false);
    }
  }, [userId]);

  // "새로 시작": 기기 설정은 그대로 두고(로그아웃하면 다시 보여요) 계정은 초기 상태로 시작해요.
  // 보기 하나를 저장해 두면 계정이 비어 있지 않아서 다음 로그인 때 다시 묻지 않아요.
  const startFresh = useCallback(async () => {
    setBusy(true);
    try {
      await saveUserSettings(userId, { view: DEFAULT_SETTINGS.view });
      setPrompt(null);
      setError(null);
    } catch {
      setError(SAVE_ERROR);
    } finally {
      setBusy(false);
    }
  }, [userId]);

  return {
    settings: state.settings,
    teamsSaved: state.teamsSaved,
    ready: !checking && state.userId === userId,
    owner: state.userId ?? "device",
    update,
    prompt,
    busy,
    moveToAccount,
    startFresh,
    error,
  };
}
