export const TEAMS = [
  { id: "LG", name: "LG 트윈스", color: "#C30452", home: "잠실" },
  { id: "한화", name: "한화 이글스", color: "#F37321", home: "대전" },
  { id: "SSG", name: "SSG 랜더스", color: "#CE0E2D", home: "문학" },
  { id: "삼성", name: "삼성 라이온즈", color: "#074CA1", home: "대구" },
  { id: "NC", name: "NC 다이노스", color: "#315288", home: "창원" },
  { id: "KT", name: "KT 위즈", color: "#2b2b2b", home: "수원" },
  { id: "롯데", name: "롯데 자이언츠", color: "#041E42", home: "사직" },
  { id: "KIA", name: "KIA 타이거즈", color: "#EA0029", home: "광주" },
  { id: "두산", name: "두산 베어스", color: "#131230", home: "잠실" },
  { id: "키움", name: "키움 히어로즈", color: "#820024", home: "고척" },
];

export const TEAM_BY_ID = Object.fromEntries(TEAMS.map((t) => [t.id, t]));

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
