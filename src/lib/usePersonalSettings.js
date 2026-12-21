import { useCallback, useEffect, useRef, useState } from "react";
import { readLocal, writeLocal } from "./storage.js";
import { isDefaultSettings, normalizeSettings } from "./settings.js";
import { fetchUserSettings, saveUserSettings } from "./api.js";

const readDevice = () => normalizeSettings({ teams: readLocal("teams"), view: readLocal("view") });

// 바뀐 키만 써요. 보기만 바꿨는데 구단까지 "저장됨"이 되지 않게 하려는 거예요.
const writeDevice = (patch) => Object.entries(patch).forEach(([k, v]) => writeLocal(k, v));
const deviceHasTeams = () => readLocal("teams") !== undefined;

const dismissKey = (userId) => `sync-dismissed:${userId}`;

// 개인 모드(/kbo-calendar/)의 구단·보기 설정. docs/DESIGN.md 5장 "개인 모드 첫 접속 흐름"
//
// source
//   "device"  : 기기(localStorage)에 저장. 비로그인이거나, 로그인했지만 계정에 저장하지 않은 경우
//   "account" : 계정(DB user_settings)에 저장. 이때는 localStorage에 쓰지 않아요
// prompt : "내 계정에 저장할까요?" 알럿을 띄울지
// banner : 아니요를 누른 뒤 칩 아래 안내 줄을 보여 줄지
export function usePersonalSettings({ user, checking }) {
  const [settings, setSettings] = useState(readDevice);
  const [source, setSource] = useState("device");
  const [prompt, setPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState(null);
  // 구단 선택을 [저장]한 적이 있는지. 있으면 칩 줄을 접은 채로 시작해요.
  const [teamsSaved, setTeamsSaved] = useState(deviceHasTeams);
  const userId = user?.id ?? null;
  const sourceRef = useRef(source);
  sourceRef.current = source;

  // 로그인 상태가 정해지면 어디서 값을 가져올지 정해요.
  useEffect(() => {
    if (checking) return undefined;
    setError(null);

    // 로그인 안 됨 (또는 로그아웃): 기기 값으로
    if (!userId) {
      setSource("device");
      setPrompt(false);
      setSettings(readDevice());
      setTeamsSaved(deviceHasTeams());
      return undefined;
    }

    let alive = true;
    const device = readDevice();
    fetchUserSettings(userId)
      .then((saved) => {
        if (!alive) return;
        if (saved) {
          // DB에 값 있음 → DB 값으로 표시
          setSource("account");
          setSettings(saved);
          setTeamsSaved(true);
          setPrompt(false);
          return;
        }
        // DB에 값 없음 → 기기 값
        setSource("device");
        setSettings(device);
        const wasDismissed = readLocal(dismissKey(userId)) === true;
        setDismissed(wasDismissed);
        setPrompt(!isDefaultSettings(device) && !wasDismissed);
      })
      .catch(() => {
        // 서버가 멈췄거나 응답이 없으면 기기 값으로 계속 써요.
        if (!alive) return;
        setSource("device");
        setSettings(device);
        setPrompt(false);
      });
    return () => {
      alive = false;
    };
  }, [userId, checking]);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // patch: { teams } 또는 { view }. 구단은 [저장]을 누를 때, 보기는 바꿀 때 바로 불려요.
  const update = useCallback(
    (patch) => {
      const next = normalizeSettings({ ...settingsRef.current, ...patch });
      const changed = Object.fromEntries(Object.keys(patch).map((k) => [k, next[k]]));
      settingsRef.current = next;
      setSettings(next);
      if ("teams" in patch) setTeamsSaved(true);
      if (sourceRef.current === "account" && userId) {
        saveUserSettings(userId, changed).catch(() => setError("계정에 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요."));
      } else {
        writeDevice(changed);
      }
    },
    [userId]
  );

  // 알럿의 "예" 또는 안내 줄의 [내 계정에 저장]
  const saveToAccount = useCallback(async () => {
    if (!userId) return;
    try {
      await saveUserSettings(userId, settings);
      setSource("account");
      setPrompt(false);
      setError(null);
    } catch {
      setError("계정에 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
    }
  }, [userId, settings]);

  // 알럿의 "아니요": 다시 묻지 않고 안내 줄만 남겨요.
  const declinePrompt = useCallback(() => {
    if (userId) writeLocal(dismissKey(userId), true);
    setDismissed(true);
    setPrompt(false);
  }, [userId]);

  return {
    settings,
    teamsSaved,
    ready: !checking,
    source,
    update,
    prompt,
    banner: !!userId && source === "device" && !prompt && dismissed && !isDefaultSettings(settings),
    saveToAccount,
    declinePrompt,
    error,
  };
}
