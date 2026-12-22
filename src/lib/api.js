// 서버(Supabase) 호출을 모아 둔 곳. 함수 이름은 supabase/migrations/001_init.sql의 DB 함수와 같아요.
// 서버가 꺼져 있으면(BACKEND_READY = false) 모든 호출이 NotReadyError를 던져요.
import { getSupabase } from "./supabase.js";

export class NotReadyError extends Error {
  constructor() {
    super("서버 연결이 아직 준비되지 않았어요.");
    this.name = "NotReadyError";
  }
}

// DB 함수가 보내는 오류 코드 → 화면에 보여 줄 문장
const MESSAGES = {
  login_required: "로그인이 필요해요.",
  forbidden: "권한이 없어요.",
  group_not_found: "없는 그룹이에요.",
  group_limit: "그룹은 한 사람당 5개까지 만들 수 있어요. 지금 그룹장인 그룹이 5개예요.",
  code_generation_failed: "그룹코드를 만들지 못했어요. 다시 시도해 주세요.",
  already_member: "이미 이 그룹의 멤버예요.",
  already_requested: "이미 가입 신청을 했어요. 승인을 기다려 주세요.",
  request_not_found: "처리할 가입 신청이 없어요.",
  member_not_found: "멤버를 찾지 못했어요.",
  invalid_value: "값이 올바르지 않아요.",
  event_not_found: "직관 모임을 찾지 못했어요. 그사이 지워졌을 수 있어요.",
  event_full: "정원이 다 찼어요.",
  capacity_below_participants: "정원을 지금 참여 인원보다 적게 할 수 없어요.",
};

export function errorMessage(err) {
  if (err instanceof NotReadyError) return err.message;
  const code = Object.keys(MESSAGES).find((k) => String(err?.message ?? "").includes(k));
  return code ? MESSAGES[code] : "문제가 생겼어요. 잠시 뒤에 다시 시도해 주세요.";
}

async function client() {
  const sb = await getSupabase();
  if (!sb) throw new NotReadyError();
  return sb;
}

async function rpc(name, params) {
  const sb = await client();
  const { data, error } = await sb.rpc(name, params);
  if (error) throw error;
  return data;
}

// ── 개인 설정 (user_settings) ──────────────────────────────────
// 저장된 키만 담은 객체. 저장된 값이 하나도 없으면 null
export async function fetchUserSettings(userId) {
  const sb = await client();
  const { data, error } = await sb.from("user_settings").select("key, value").eq("user_id", userId);
  if (error) throw error;
  if (!data?.length) return null;
  return Object.fromEntries(data.map((r) => [r.key, r.value]));
}

export async function saveUserSettings(userId, settings) {
  const sb = await client();
  const rows = Object.entries(settings).map(([key, value]) => ({ user_id: userId, key, value }));
  const { error } = await sb.from("user_settings").upsert(rows, { onConflict: "user_id,key" });
  if (error) throw error;
}

// ── 경기 일기 (game_diaries) ───────────────────────────────────
// 내 일기 전부. 경기당 하나라 많아야 수백 개예요.
export async function fetchDiaries(userId) {
  const sb = await client();
  const { data, error } = await sb
    .from("game_diaries")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}

// 그 경기 일기가 있으면 고치고, 없으면 새로 써요 (경기당 하나: user_id + game_key)
export async function saveDiary(userId, diary) {
  const sb = await client();
  const row = { user_id: userId, ...diary };
  const { error } = await sb.from("game_diaries").upsert(row, { onConflict: "user_id,game_key" });
  if (error) throw error;
  return row;
}

export async function deleteDiary(userId, gameKey) {
  const sb = await client();
  const { error } = await sb.from("game_diaries").delete().eq("user_id", userId).eq("game_key", gameKey);
  if (error) throw error;
}

// ── 내 계정 (005_account.sql) ──────────────────────────────────
// 내가 들어간 그룹: [{ code, name, status: "approved" | "pending", level }]
export const myGroups = async () => (await rpc("my_groups")) ?? [];
// 회원 탈퇴. 로그인한 본인만 지울 수 있어요.
// 카카오 연결까지 끊었으면 true. 끊지 못했어도 탈퇴는 끝난 거예요(006_kakao_unlink.sql).
export const deleteMyAccount = async () => (await rpc("delete_my_account"))?.kakao_unlinked === true;

// 한 사람이 그룹장일 수 있는 그룹 수. DB의 create_group()과 같은 값이에요.
export const MAX_GROUPS = 5;

// ── 그룹 ──────────────────────────────────────────────────────
// 없는 그룹이면 null
export const getGroup = (code) => rpc("get_group", { p_code: code });
export const createGroup = ({ name, nickname, state }) =>
  rpc("create_group", { p_name: name, p_nickname: nickname, p_state: state });
export const deleteGroup = (code) => rpc("delete_group", { p_code: code });
export const setGroupState = (code, key, value) => rpc("set_state", { p_code: code, p_key: key, p_value: value });

// ── 가입과 멤버 ────────────────────────────────────────────────
export const requestJoin = (code, nickname) => rpc("request_join", { p_code: code, p_nickname: nickname });
export const listMembers = (code) => rpc("list_members", { p_code: code });
export const decideJoin = (code, userId, approve) =>
  rpc("decide_join", { p_code: code, p_user: userId, p_approve: approve });
export const changeLevel = (code, userId, level) =>
  rpc("change_level", { p_code: code, p_user: userId, p_level: level });
// 별명 바꾸기: 본인은 누구나, 다른 멤버는 그룹장만 (007_nickname.sql)
export const renameMember = (code, userId, nickname) =>
  rpc("rename_member", { p_code: code, p_user: userId, p_nickname: nickname });
export const removeMember = (code, userId) => rpc("remove_member", { p_code: code, p_user: userId });

// ── 직관 모임 (group_events) ──────────────────────────────────
export const upsertEvent = (code, { gameKey, capacity, meetAt = null, meetPlace = null, memo = null }) =>
  rpc("upsert_event", {
    p_code: code, p_game_key: gameKey, p_capacity: capacity,
    p_meet_at: meetAt, p_meet_place: meetPlace, p_memo: memo,
  });
export const deleteEvent = (eventId) => rpc("delete_event", { p_event_id: eventId });
export const joinEvent = (eventId) => rpc("join_event", { p_event_id: eventId });
// 참여 취소는 본인만 할 수 있어요(008_events.sql).
export const leaveEvent = (eventId) => rpc("leave_event", { p_event_id: eventId });
