import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { setSession } from '../api/client';
import i18n from '../i18n';
import { useCurrentTrip } from '../screens/home/useCurrentTrip';
import { useCandidates } from '../screens/placeSelect/useCandidates';
import { TripProvider, useTrip } from '../trips/TripContext';
import { useTripDay } from '../trips/useTripDay';

// 언어를 바꾸면 이미 받은 서버 데이터를 새 언어로 다시 받는지 본다. 서버는 Accept-Language로 이름을 고른다
type Lang = 'ko' | 'en';
const place = (lang: Lang) => ({
  placeId: 1,
  name: lang === 'ko' ? '덕수궁' : 'Deoksugung Palace',
  nameKo: '덕수궁',
  category: { code: 'HS', name: lang === 'ko' ? '역사관광' : 'History' },
  classification: { code: 'HS01', name: lang === 'ko' ? '고궁' : 'Palace' },
  image: null,
  location: { lat: 37.565, lng: 126.976 },
});
const summary = (lang: Lang) => ({
  tripId: 7,
  ticketNo: 'TK-0007',
  title: lang === 'ko' ? '서울 여행' : 'Seoul Trip',
  startDate: '2027-01-10',
  endDate: '2027-01-11',
  nights: 1,
  days: 2,
  partySize: 2,
  budgetPerPerson: { amount: 340, currency: 'USD' }, // 표시 통화로 환산한 값
  categories: [place(lang).category],
  stay: {
    type: 'PLACE',
    placeId: 9,
    areaCode: null,
    name: lang === 'ko' ? '서울신라호텔' : 'The Shilla Seoul',
    nameKo: '서울신라호텔',
    address: null,
    location: { lat: 37.55, lng: 127.0 },
  },
});
const respond = (url: string, lang: Lang) => {
  if (url.includes('/days/')) {
    return {
      dayNumber: 1,
      date: '2027-01-10',
      departTime: '09:00',
      returnTime: '18:00',
      summary: { itemCount: 1, totalTravelMinutes: 10, farePerPerson: null },
      stay: summary(lang).stay,
      items: [
        // 담은 식당이 식사 자리에 들어가면 origin은 SELECTED이고 mealType이 있다
        {
          itemId: 2,
          seq: 1,
          place: { ...place(lang), placeId: 2, name: 'Restaurant' },
          origin: 'SELECTED',
          mealType: 'LUNCH',
          arriveTime: '09:00',
          departTime: '09:10',
          stayMinutes: 10,
          warnings: [],
        },
        {
          itemId: 1,
          seq: 2,
          place: {
            ...place(lang),
            image: {
              url: 'https://img/deoksugung.jpg',
              thumbnailUrl: 'https://img/deoksugung-s.jpg',
              license: 'Type1',
            },
          },
          origin: 'SELECTED',
          mealType: null,
          arriveTime: '09:20',
          departTime: '10:20',
          stayMinutes: 60,
          warnings: [],
        },
      ],
      legs: [],
    };
  }
  if (url.includes('/candidates')) {
    return {
      guide: { days: 2, recommendedMin: 1, recommendedMax: 9, maxPerDay: 6 },
      items: [
        {
          rank: 1,
          place: place(lang),
          distanceFromStayM: 100,
          reasons: [],
          inTrip: false,
        },
      ],
      totalCount: 1,
    };
  }
  if (url.includes('/api/places/')) return place(lang);
  if (url.includes('/api/trips?')) {
    const day = {
      dayNumber: 1,
      date: '2027-01-10',
      areaNames: [],
      image: null,
    };
    return {
      items: [
        {
          ...summary(lang),
          daySummaries: [{ ...day, places: [place(lang).name] }],
        },
      ],
      totalCount: 1,
    };
  }
  return summary(lang);
};

const fetchMock = jest.fn();
globalThis.fetch = fetchMock;
let state: ReturnType<typeof useTrip> & {
  plan: ReturnType<typeof useTripDay>;
  select: ReturnType<typeof useCandidates>;
};
function Screens() {
  const trip = useTrip();
  useCurrentTrip();
  const plan = useTripDay(trip.trip);
  const select = useCandidates(trip.trip, true);
  state = { ...trip, plan, select };
  return null;
}
const settle = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(10);
  });
const change = async (lang: Lang) => {
  await act(async () => {
    await i18n.changeLanguage(lang);
  });
  await settle();
};
let renderer: ReactTestRenderer.ReactTestRenderer;

beforeEach(async () => {
  jest.useFakeTimers();
  await i18n.changeLanguage('ko');
  fetchMock.mockReset().mockImplementation(async (url: string, init) => ({
    ok: true,
    status: 200,
    text: async () =>
      JSON.stringify(respond(url, init.headers['Accept-Language'])),
  }));
  setSession({ accessToken: 'access', refreshToken: 'refresh' });
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <TripProvider>
        <Screens />
      </TripProvider>,
    );
  });
  await settle();
});
afterEach(async () => {
  act(() => renderer.unmount());
  jest.useRealTimers();
});

test('계획 확인: 일정의 장소 이름을 새 언어로 다시 받는다', async () => {
  expect(state.plan.day?.stops[1].name).toBe('덕수궁');
  await change('en');
  expect(state.plan.day?.stops[1].name).toBe('Deoksugung Palace');
});

test('메인 티켓: 들고 있는 여행의 제목·장소를 새 언어로 바꾸고 일자는 그대로 둔다', async () => {
  const days = state.trip?.days;
  expect(state.trip?.title).toBe('서울 여행');
  await change('en');
  expect(state.trip).toMatchObject({
    tripId: 7,
    title: 'Seoul Trip',
    stayName: 'The Shilla Seoul',
    route: { stops: ['Deoksugung Palace'] },
  });
  // 새 배열이면 동선을 다시 만든 것으로 보고 일정을 한 번 더 받는다
  expect(state.trip?.days).toBe(days);
});

test('메인 티켓: 사진도 이름과 같은 장소로 바꾸고, 식사 자리의 식당은 뺀다', async () => {
  await change('en');
  expect(state.trip?.route).toEqual({
    thumbnail: { uri: 'https://img/deoksugung-s.jpg' },
    thumbnailLabel: 'Deoksugung Palace',
    stops: ['Deoksugung Palace'],
  });
});

test('원으로 입력한 예산을 표시 통화로 환산한 값으로 덮어쓰지 않는다', async () => {
  await act(async () =>
    state.setTrip({ ...state.trip!, budgetPerPerson: 500000 }),
  );
  await change('en');
  expect(state.trip).toMatchObject({
    title: 'Seoul Trip',
    budgetPerPerson: 500000,
  });
});

test('사용자가 고친 여행 제목은 언어를 바꿔도 남는다', async () => {
  await act(async () =>
    state.setTrip({ ...state.trip!, title: '엄마 생신', titleEdited: true }),
  );
  await change('en');
  expect(state.trip).toMatchObject({
    title: '엄마 생신',
    stayName: 'The Shilla Seoul',
  });
});

test('동선을 만들기 전 여행도 지우지 않고 새 언어로 바꾼다', async () => {
  await act(async () =>
    state.setTrip({ ...state.trip!, days: undefined, route: undefined }),
  );
  await settle();
  await change('en');
  expect(state.trip).toMatchObject({ tripId: 7, title: 'Seoul Trip' });
  expect(state.trip?.route).toBeUndefined();
});

test('장소 선택: 담은 장소를 비우지 않고 목록과 함께 새 언어로 바꾼다', async () => {
  expect(state.select.picked.map(p => p.name)).toContain('덕수궁');
  await change('en');
  expect(state.select.items[0].name).toBe('Deoksugung Palace');
  expect(state.select.picked).toHaveLength(2);
  expect(state.select.picked).toContainEqual(
    expect.objectContaining({
      placeId: '1',
      name: 'Deoksugung Palace',
      category: 'History · Palace',
    }),
  );
});
