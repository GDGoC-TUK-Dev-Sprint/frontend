import React from 'react';
import { Modal, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { setSession } from '../api/client';
import i18n from '../i18n';
import { mockTripSample } from '../mocks';
import PlaceSelectScreen from '../screens/PlaceSelectScreen';
import { useTrip } from '../trips/TripContext';

jest.mock('../trips/TripContext', () => ({ useTrip: jest.fn() }));
let mockFocused = true;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useIsFocused: () => mockFocused,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const place = (placeId: number, name: string) => ({
  placeId,
  name,
  nameKo: name,
  category: { code: 'HS', name: '역사관광' },
  classification: { code: 'HS010100', name: '고궁' },
  image: null,
  location: { lat: 37.565, lng: 126.976 },
});
const candidates = {
  guide: { days: 3, recommendedMin: 9, recommendedMax: 15, maxPerDay: 6 },
  items: [
    {
      rank: 1,
      place: place(1, '경복궁'),
      distanceFromStayM: 2100,
      reasons: [],
      inTrip: false,
    },
  ],
  totalCount: 1,
};
const answer = {
  conversationId: 'c-1',
  reply: '덕수궁을 추천해요.',
  places: [
    {
      place: place(1273, '덕수궁'),
      summary: '도심 속 고궁',
      tags: [],
      reference: null,
      inTrip: null,
    },
  ],
  suggestedQuestions: [],
  answeredAt: '2026-12-20T12:14:00+09:00',
};

const fetchMock = jest.fn();
globalThis.fetch = fetchMock;
const navigate = jest.fn();
const trip = { ...mockTripSample, tripId: 7 };
const setTrip = jest.fn();
let renderer: ReactTestRenderer.ReactTestRenderer;

const screen = () => (
  <PlaceSelectScreen navigation={{ navigate } as any} route={{} as any} />
);
const texts = () =>
  renderer.root.findAllByType(Text).map(node => node.props.children);
const press = async (label: string) => {
  const target = renderer.root
    .findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        (node.props.accessibilityLabel === label ||
          node.findAllByType(Text).some(text => text.props.children === label)),
    )
    .pop();
  await act(async () => target!.props.onPress());
};
const openSheets = () =>
  renderer.root.findAllByType(Modal).filter(m => m.props.visible).length;
const sent = (path: string) =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes(path));

beforeAll(() => i18n.changeLanguage('ko'));
beforeEach(async () => {
  jest.useFakeTimers();
  mockFocused = true;
  navigate.mockReset();
  fetchMock.mockReset().mockImplementation(async (url: string) => ({
    ok: true,
    status: 200,
    text: async () =>
      JSON.stringify(
        url.includes('/candidates')
          ? candidates
          : url.includes('/chat/')
          ? answer
          : { trip: {}, days: [], unscheduled: [] },
      ),
  }));
  (useTrip as jest.Mock).mockReturnValue({ trip, setTrip });
  setSession({ accessToken: 'access', refreshToken: 'refresh' });
  await act(async () => {
    renderer = ReactTestRenderer.create(screen());
  });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1);
  });
});
afterEach(() => {
  act(() => renderer.unmount());
  jest.useRealTimers();
});

const askChatbot = async () => {
  await press('챗봇에게 묻기');
  await press('조용한 한옥 카페 있어?');
};

test('챗봇이 추천한 장소를 담으면 목록에서 담은 장소와 함께 동선 요청에 들어간다', async () => {
  await press('담기'); // 경복궁
  await askChatbot();
  expect(JSON.parse(sent('/chat/messages')[0][1].body)).toEqual({
    tripId: 7,
    message: '조용한 한옥 카페 있어?',
  });
  await press('담기'); // 덕수궁
  expect(texts()).toContain('2곳 선택');

  await press('닫기');
  expect(openSheets()).toBe(0);
  await press('2곳으로 동선 만들기');
  expect(JSON.parse(sent('/route')[0][1].body)).toEqual({
    placeIds: [1, 1273],
  });
});

test('챗봇에서 담은 장소는 담은 곳에서 뺄 수 있다', async () => {
  await askChatbot();
  await press('담기');
  await press('닫기');
  await press('담은 곳 보기');
  expect(texts()).toContain('덕수궁');
  await press('빼기');
  expect(texts()).toContain('0곳 선택');
  expect(texts()).toContain('아직 담은 곳이 없어요.');
});

test('상세로 가면 시트가 숨고, 돌아오면 대화가 다시 보인다', async () => {
  await askChatbot();
  await press('상세 보기');
  expect(navigate).toHaveBeenCalledWith(
    'PlaceDetail',
    expect.objectContaining({ placeId: '1273' }),
  );
  mockFocused = false;
  await act(async () => renderer.update(screen()));
  expect(openSheets()).toBe(0);
  mockFocused = true;
  await act(async () => renderer.update(screen()));
  expect(openSheets()).toBe(1);
  expect(texts()).toContain('덕수궁을 추천해요.');
});

test('여행 조건을 바꾸면 담은 장소와 함께 대화도 비운다', async () => {
  await askChatbot();
  await press('담기');
  (useTrip as jest.Mock).mockReturnValue({
    trip: { ...trip, travelers: trip.travelers + 1 },
    setTrip,
  });
  await act(async () => renderer.update(screen()));
  expect(texts()).toContain('0곳 선택');
  expect(texts()).not.toContain('덕수궁을 추천해요.');
});

describe('동선을 만들어 둔 여행', () => {
  let route: Record<string, { placeId: number; origin: string }[]>;
  let dayFails: boolean;
  const routeTrip = {
    ...trip,
    days: [
      { dayNumber: 1, date: '2027-01-10' },
      { dayNumber: 2, date: '2027-01-11' },
    ],
  };
  const refocus = async () => {
    mockFocused = false;
    await act(async () => renderer.update(screen()));
    mockFocused = true;
    await act(async () => renderer.update(screen()));
  };
  const routeRequest = () => JSON.parse(sent('/route').pop()![1].body);

  beforeEach(async () => {
    route = {
      1: [
        { placeId: 1, origin: 'SELECTED' },
        { placeId: 50, origin: 'MEAL' },
      ],
      2: [
        { placeId: 2, origin: 'SELECTED' },
        { placeId: 60, origin: 'AUTO_FILL' },
      ],
    };
    dayFails = false;
    const base = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init) => {
      const day = /\/days\/(\d)$/.exec(url)?.[1];
      if (!day) return base(url, init);
      if (dayFails) throw new Error('network');
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            items: route[day].map(({ placeId, origin }) => ({
              place: place(placeId, `장소${placeId}`),
              origin,
            })),
          }),
      };
    });
    (useTrip as jest.Mock).mockReturnValue({ trip: routeTrip, setTrip });
    await act(async () => renderer.update(screen()));
  });

  test('목록에 없는 장소까지 직접 담은 장소만 모두 담아 둔다', async () => {
    expect(texts()).toContain('2곳 선택');
    await press('2곳으로 동선 만들기');
    expect(routeRequest()).toEqual({ placeIds: [1, 2] });
  });

  test('동선에서 뺀 장소는 빠지고, 여기서 새로 담거나 뺀 것은 남는다', async () => {
    await askChatbot();
    await press('담기'); // 1273을 새로 담는다
    await press('닫기');
    route[2] = [];
    await refocus();
    expect(texts()).toContain('2곳 선택');

    await press('담은 곳 보기');
    await press('빼기'); // 마지막에 담은 1273
    await press('닫기');
    await refocus();
    await press('1곳으로 동선 만들기');
    expect(routeRequest()).toEqual({ placeIds: [1] });
  });

  test('새로 담아 만든 동선에서 그 장소를 빼도 담은 장소에서 빠진다', async () => {
    await askChatbot();
    await press('담기');
    await press('닫기');
    route[2].push({ placeId: 1273, origin: 'SELECTED' });
    mockFocused = false; // 동선 화면으로 넘어가 맞출 틈이 없었다
    const make = press('3곳으로 동선 만들기');
    await make;
    await act(async () => renderer.update(screen()));
    route[2].pop();
    mockFocused = true;
    await act(async () => renderer.update(screen()));
    expect(texts()).toContain('2곳 선택');
  });

  test('동선을 못 받으면 다시 받을 때까지 동선을 만들 수 없다', async () => {
    dayFails = true;
    await refocus();
    expect(texts()).not.toContain('2곳으로 동선 만들기');
    dayFails = false;
    await press('다시 시도');
    expect(texts()).toContain('2곳으로 동선 만들기');
  });
});

test('답을 기다리는 중에 조건을 바꿔도 새 질문을 보내고, 옛 답은 버린다', async () => {
  const replies: ((reply: string) => void)[] = [];
  const base = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation((url: string, init) =>
    url.includes('/chat/')
      ? new Promise(resolve =>
          replies.push(reply =>
            resolve({
              ok: true,
              status: 200,
              text: async () => JSON.stringify({ ...answer, reply }),
            }),
          ),
        )
      : base(url, init),
  );
  await askChatbot();
  (useTrip as jest.Mock).mockReturnValue({
    trip: { ...trip, travelers: trip.travelers + 1 },
    setTrip,
  });
  await act(async () => renderer.update(screen()));
  await press('조용한 한옥 카페 있어?');
  expect(sent('/chat/messages')).toHaveLength(2);

  await act(async () => replies[0]('옛 답'));
  expect(texts()).not.toContain('옛 답');
  await act(async () => replies[1]('새 답'));
  expect(texts()).toContain('새 답');
});
