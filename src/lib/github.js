// 관리 페이지가 깃허브 API로 kbo-calendar-data 저장소의 changes.json(일정 변경)과 results.json(경기 결과)을 읽고 쓰는 부분.
// 토큰은 이 저장소 하나에 "Contents: Read and write"만 준 fine-grained token이어야 해요.
import { DATA_REPO } from "./changes.js";
import { STORAGE_PREFIX } from "./storage.js";

const API = "https://api.github.com";
const TOKEN_KEY = STORAGE_PREFIX + "admin-token";

// 토큰: "이 기기에 기억하기"를 켜면 localStorage, 아니면 sessionStorage(탭을 닫으면 지워짐)
export function loadToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}
export function saveToken(token, remember) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    /* blocked */
  }
}
export const forgetToken = () => saveToken("", false);

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function gh(token, path, init = {}) {
  const res = await fetch(API + path, {
    cache: "no-store", // 브라우저가 예전 응답(옛 파일 내용)을 다시 쓰지 않게
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    const msg =
      res.status === 401 ? "토큰이 올바르지 않거나 만료됐어요." :
      res.status === 403 ? "이 토큰에는 쓰기 권한이 없어요." :
      res.status === 404 ? "데이터 저장소를 찾을 수 없어요. 토큰의 저장소 권한을 확인해 주세요." :
      res.status === 409 || res.status === 422 ? "다른 곳에서 먼저 저장했어요. 새로 불러온 뒤 다시 저장해 주세요." :
      `깃허브 오류 (${res.status})`;
    throw new GitHubError(res.status, msg);
  }
  return res.status === 204 ? null : res.json();
}

const contentsPath = (path) => `/repos/${DATA_REPO.owner}/${DATA_REPO.repo}/contents/${path}`;

const decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
const encode = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};

// 토큰으로 데이터 저장소를 열 수 있는지 확인
export const checkRepo = (token) => gh(token, `/repos/${DATA_REPO.owner}/${DATA_REPO.repo}`);

// JSON 파일 읽기. 파일이 아직 없으면 json과 sha가 null
export async function readDataFile(token, path) {
  try {
    const file = await gh(token, `${contentsPath(path)}?ref=${DATA_REPO.branch}`);
    return { json: JSON.parse(decode(file.content)), sha: file.sha };
  } catch (err) {
    if (err instanceof GitHubError && err.status === 404) return { json: null, sha: null };
    throw err;
  }
}

// JSON 파일 저장(커밋). data는 { changes } 또는 { results }. 새 sha를 돌려줘요.
export async function writeDataFile(token, path, data, sha, message) {
  const body = { version: 1, updated: new Date().toISOString(), ...data };
  const res = await gh(token, contentsPath(path), {
    method: "PUT",
    body: JSON.stringify({
      message,
      content: encode(JSON.stringify(body, null, 2) + "\n"),
      branch: DATA_REPO.branch,
      ...(sha ? { sha } : {}),
    }),
  });
  return res.content.sha;
}
