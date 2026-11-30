import { hoursOn, type WeeklyHours } from '../hours';

const row = (over: Partial<WeeklyHours>): WeeklyHours => ({
  dayOfWeek: 'TUE',
  openTime: '09:00',
  closeTime: '18:00',
  lastEntryTime: null,
  breakStart: null,
  breakEnd: null,
  seasonFrom: null,
  seasonTo: null,
  ...over,
});

// 2026-12-08은 화요일, 2026-07-07도 화요일
const dec8 = new Date(2026, 11, 8);
const jul7 = new Date(2026, 6, 7);

test('그날 요일의 행을 고른다', () => {
  expect(hoursOn([row({ lastEntryTime: '17:00' })], dec8)).toEqual({
    open: '09:00',
    close: '18:00',
    lastEntry: '17:00',
    breakTime: undefined,
  });
});

test('그날 요일 행이 없으면 null (휴무)', () => {
  expect(hoursOn([row({ dayOfWeek: 'MON' })], dec8)).toBeNull();
});

test('해를 넘기는 계절(11-01 ~ 02-28)을 고른다', () => {
  const weekly = [
    row({ seasonFrom: '03-01', seasonTo: '10-31', closeTime: '18:00' }),
    row({ seasonFrom: '11-01', seasonTo: '02-28', closeTime: '17:00' }),
  ];
  expect(hoursOn(weekly, dec8)?.close).toBe('17:00');
  expect(hoursOn(weekly, jul7)?.close).toBe('18:00');
});

test('같은 날 행이 여럿이면 가장 이른 개장 ~ 가장 늦은 마감, 휴게시간', () => {
  const weekly = [
    row({
      openTime: '11:00',
      closeTime: '15:00',
      breakStart: '15:00',
      breakEnd: '17:00',
    }),
    row({ openTime: '17:00', closeTime: '21:00' }),
  ];
  expect(hoursOn(weekly, dec8)).toMatchObject({
    open: '11:00',
    close: '21:00',
    breakTime: '15:00~17:00',
  });
});
