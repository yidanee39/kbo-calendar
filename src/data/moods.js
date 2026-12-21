// 경기 일기 감정. DB에는 코드(joy 등)로 저장하고, 화면에서 이모지로 바꿔 보여 줘요.
export const MOODS = [
  { code: "joy", emoji: "😆", name: "신남" },
  { code: "love", emoji: "🥰", name: "행복" },
  { code: "content", emoji: "😌", name: "만족" },
  { code: "meh", emoji: "😐", name: "그냥저냥" },
  { code: "sorry", emoji: "😥", name: "아쉬움" },
  { code: "sad", emoji: "😭", name: "슬픔" },
  { code: "angry", emoji: "😡", name: "분노" },
  { code: "shock", emoji: "🤯", name: "충격" },
];

export const MOOD_BY_CODE = Object.fromEntries(MOODS.map((m) => [m.code, m]));
export const moodEmoji = (code) => MOOD_BY_CODE[code]?.emoji ?? "";
