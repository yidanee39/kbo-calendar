import { PARK_NAME, TEAM_BY_ID } from "../data/teams.js";
import { focusTeam, gamesOfTeams, pad } from "./schedule.js";

const GAME_LENGTH_MIN = 210; // about 3.5 hours

function endTime(hh, mm) {
  const total = hh * 60 + mm + GAME_LENGTH_MIN;
  return `${pad(Math.floor(total / 60))}${pad(total % 60)}`;
}

export function buildIcs(teams) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//kbo-calendar//2027//KO",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:2027 ${teams.map((t) => TEAM_BY_ID[t].name).join(", ")} 경기 일정`,
    "X-WR-TIMEZONE:Asia/Seoul",
  ];
  for (const g of gamesOfTeams(teams)) {
    const [hh, mm] = g.t.split(":").map(Number);
    const day = g.d.replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${day}-${g.a}-${g.h}@kbo-calendar`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Seoul:${day}T${pad(hh)}${pad(mm)}00`,
      `DTEND;TZID=Asia/Seoul:${day}T${endTime(hh, mm)}00`,
      `SUMMARY:${g.a} vs ${g.h}`,
      `LOCATION:${PARK_NAME[g.s] ?? g.s}`,
      `DESCRIPTION:2027 KBO 정규시즌 (${focusTeam(g, teams)} ${g.h === focusTeam(g, teams) ? "홈" : "원정"})`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(teams) {
  const blob = new Blob([buildIcs(teams)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `kbo-2027-${teams.join("-")}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
