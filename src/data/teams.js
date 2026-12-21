// color: 구단 BI 대표색 (2026-12 대조). NC Dinos Blue, 두산 Navy, 키움 Burgundy, KT Black, SSG Charismatic Red, KIA Live Red
// `reading` is how each name is read aloud in Korean. It is used only for sorting
// (가나다 order) and is never shown on screen.
const TEAM_LIST = [
  { id: "LG", reading: "엘지", name: "LG 트윈스", color: "#C30452", home: "잠실" },
  { id: "한화", reading: "한화", name: "한화 이글스", color: "#F37321", home: "대전" },
  { id: "SSG", reading: "에스에스지", name: "SSG 랜더스", color: "#CE0E2D", home: "문학" },
  { id: "삼성", reading: "삼성", name: "삼성 라이온즈", color: "#074CA1", home: "대구" },
  { id: "NC", reading: "엔씨", name: "NC 다이노스", color: "#1D467D", home: "창원" },
  { id: "KT", reading: "케이티", name: "KT 위즈", color: "#000000", home: "수원" },
  { id: "롯데", reading: "롯데", name: "롯데 자이언츠", color: "#041E42", home: "사직" },
  { id: "KIA", reading: "기아", name: "KIA 타이거즈", color: "#EA0029", home: "광주" },
  { id: "두산", reading: "두산", name: "두산 베어스", color: "#1A1748", home: "잠실" },
  { id: "키움", reading: "키움", name: "키움 히어로즈", color: "#570514", home: "고척" },
];

export const byReading = (a, b) => a.reading.localeCompare(b.reading, "ko");

// KIA, 두산, 롯데, 삼성, SSG, NC, LG, KT, 키움, 한화
export const TEAMS = [...TEAM_LIST].sort(byReading);

// Every team id in 가나다 order. Selecting all of these is "전체".
export const ALL_TEAM_IDS = TEAMS.map((t) => t.id);

export const TEAM_BY_ID = Object.fromEntries(TEAMS.map((t) => [t.id, t]));

// Sort team ids in 가나다 order of their Korean reading.
export const sortTeamIds = (ids) => [...ids].sort((a, b) => byReading(TEAM_BY_ID[a], TEAM_BY_ID[b]));

export const PARK_NAME = {
  잠실: "잠실야구장",
  문학: "인천SSG랜더스필드",
  대구: "대구삼성라이온즈파크",
  창원: "창원NC파크",
  수원: "수원KT위즈파크",
  사직: "사직야구장",
  광주: "광주기아챔피언스필드",
  대전: "대전한화생명볼파크",
  고척: "고척스카이돔",
};

export const DEFAULT_COLOR = "#0f1b3d";
