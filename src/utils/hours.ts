// 장소 운영시간: 서버가 요일·계절별로 정리해 준 행(weekly)에서 그날 운영시간을 고른다
// 시각은 "HH:mm" 문자열이라 문자열 비교로 순서를 정한다

export type WeeklyHours = {
  dayOfWeek: string; // MON … SUN
  openTime: string | null;
  closeTime: string | null;
  lastEntryTime: string | null;
  breakStart: string | null;
  breakEnd: string | null;
  seasonFrom: string | null; // MM-DD. 연중이면 null
  seasonTo: string | null; // seasonFrom보다 앞이면 해를 넘긴다 (예: 11-01 ~ 02-28)
};

export type DayHours = {
  open: string;
  close: string;
  lastEntry?: string;
  breakTime?: string; // "12:00~13:00"
};

export const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

const mmdd = (date: Date) =>
  `${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;

const inSeason = (row: WeeklyHours, md: string) => {
  const { seasonFrom: from, seasonTo: to } = row;
  if (!from || !to) return true;
  return from <= to ? from <= md && md <= to : md >= from || md <= to;
};

// 그날 문을 여는 행들을 하나로 합친다 (가장 이른 개장 ~ 가장 늦은 마감). 여는 행이 없으면 null
export function hoursOn(weekly: WeeklyHours[], date: Date): DayHours | null {
  const day = DAYS[date.getDay()];
  const md = mmdd(date);
  const rows = weekly.filter(
    r => r.dayOfWeek === day && r.openTime && r.closeTime && inSeason(r, md),
  );
  if (!rows.length) return null;
  const min = (xs: string[]) => xs.reduce((a, b) => (a < b ? a : b));
  const max = (xs: string[]) => xs.reduce((a, b) => (a > b ? a : b));
  const lastEntries = rows.flatMap(r => r.lastEntryTime ?? []);
  const withBreak = rows.find(r => r.breakStart && r.breakEnd);
  return {
    open: min(rows.map(r => r.openTime!)),
    close: max(rows.map(r => r.closeTime!)),
    lastEntry: lastEntries.length ? max(lastEntries) : undefined,
    breakTime: withBreak
      ? `${withBreak.breakStart}~${withBreak.breakEnd}`
      : undefined,
  };
}
