// 그룹코드: 헷갈리는 0, O, 1, I, L을 뺀 대문자·숫자 31종으로 6자리 (서버가 만들어요).
// DB는 6~8자리를 받아들이므로 여기서도 6~8자리를 허용해요.
export const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 6;
const CODE_RE = new RegExp(`^[${CODE_CHARS}]{6,8}$`);

export const normalizeCode = (s) => String(s ?? "").trim().toUpperCase();
export const isValidCode = (s) => CODE_RE.test(normalizeCode(s));
