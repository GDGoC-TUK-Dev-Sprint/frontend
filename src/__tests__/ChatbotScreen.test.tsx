import React from 'react';
import { Text, TextInput } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { setSession } from '../api/client';
import i18n from '../i18n';
import { mockTripSample } from '../mocks';
import ChatbotScreen from '../screens/ChatbotScreen';
import { useTrip } from '../trips/TripContext';

jest.mock('../trips/TripContext', () => ({ useTrip: jest.fn() }));

const json = (status: number, body?: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as Response);

const fetchMock = jest.fn();
globalThis.fetch = fetchMock;

const days = [
  { dayNumber: 1, date: '2026-12-20' },
  { dayNumber: 2, date: '2026-12-21' },
];
const trip = { ...mockTripSample, tripId: 7, days };
const setTrip = jest.fn();
const navigate = jest.fn();

const answer = {
  conversationId: 'c-1',
  reply: '덕수궁을 추천해요.',
  places: [
    {
      place: {
        placeId: 1273,
        name: '덕수궁',
        nameKo: '덕수궁',
        category: { code: 'HS', name: '역사관광' },
        classification: { code: 'HS010100', name: '고궁' },
        image: null,
        location: { lat: 37.565, lng: 126.976 },
      },
      summary: '도심 속 고궁',
      tags: ['고즈넉한'],
      reference: {
        type: 'NEXT_ITEM',
        label: '익선동',
        distanceM: 900,
        walkMinutes: 12,
      },
      inTrip: null,
      addTo: { dayNumber: 2 },
    },
  ],
  suggestedQuestions: ['교통비는 얼마야?'],
  answeredAt: '2026-12-20T12:14:00+09:00',
};

let renderer: ReactTestRenderer.ReactTestRenderer;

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
    .pop(); // 가장 안쪽
  await act(async () => target!.props.onPress());
};
const sentBody = (call: number) =>
  JSON.parse(fetchMock.mock.calls[call][1].body);

beforeAll(() => i18n.changeLanguage('ko'));
afterEach(() => act(() => renderer.unmount()));

beforeEach(async () => {
  fetchMock.mockReset();
  setTrip.mockReset();
  navigate.mockReset();
  (useTrip as jest.Mock).mockReturnValue({ trip, setTrip });
  setSession({ accessToken: 'access', refreshToken: 'refresh' });
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <ChatbotScreen navigation={{ navigate } as any} route={{} as any} />,
    );
  });
});

const ask = async (text: string) => {
  await act(async () =>
    renderer.root.findByType(TextInput).props.onChangeText(text),
  );
  await press('보내기');
};

test('대화가 비어 있으면 소개만 보이고 추천 질문은 없다', () => {
  expect(texts()).toContain(
    'KOREADY AI가 방한 관광 공공데이터와 내 여행 일정을 바탕으로 꼭 필요한 정보만 콕 집어 알려드려요.',
  );
  expect(texts()).not.toContain('이런 질문은 어때요?');
});

test('질문 → 답변·카드·추천 질문 → 일정에 추가 → 추천 질문으로 이어 묻기', async () => {
  fetchMock.mockResolvedValueOnce(json(200, answer));
  await ask('점심 먹을 곳 추천해줘');

  expect(sentBody(0)).toEqual({ tripId: 7, message: '점심 먹을 곳 추천해줘' });
  expect(texts()).toEqual(
    expect.arrayContaining([
      '점심 먹을 곳 추천해줘',
      '덕수궁을 추천해요.',
      '덕수궁',
      '익선동에서 도보 12분',
      '2일차 일정에 바로 추가',
      '교통비는 얼마야?',
      '한국관광공사 이미지를 사용하였습니다.',
    ]),
  );

  fetchMock.mockResolvedValueOnce(json(200, { dayNumber: 2 }));
  await press('2일차 일정에 바로 추가');
  expect(fetchMock.mock.calls[1][0]).toMatch(
    /\/api\/trips\/7\/days\/2\/items$/,
  );
  expect(texts()).toContain('2일차에 추가됨');
  expect(texts()).not.toContain('2일차 일정에 바로 추가');
  // 계획 확인·지도 탭이 다시 받도록 일자 목록이 새 배열로 바뀐다
  expect(setTrip.mock.calls[0][0].days).toEqual(days);
  expect(setTrip.mock.calls[0][0].days).not.toBe(days);

  fetchMock.mockResolvedValueOnce(json(200, { ...answer, places: [] }));
  await press('교통비는 얼마야?');
  expect(sentBody(2)).toEqual({
    conversationId: 'c-1',
    tripId: 7,
    message: '교통비는 얼마야?',
  });
});

test('실패하면 오류 문구가 보이고, 다시 보내기는 같은 글을 말풍선을 늘리지 않고 보낸다', async () => {
  fetchMock.mockResolvedValueOnce(json(503, { code: 'LLM_UNAVAILABLE' }));
  await ask('점심 추천');
  expect(texts()).toContain(
    '지금은 답변을 만들 수 없어요. 잠시 후 다시 시도해 주세요.',
  );

  fetchMock.mockResolvedValueOnce(json(200, { ...answer, places: [] }));
  await press('다시 보내기');
  expect(sentBody(1)).toEqual({ tripId: 7, message: '점심 추천' });
  expect(texts().filter(text => text === '점심 추천')).toHaveLength(1);
  expect(texts()).toContain('덕수궁을 추천해요.');
});

test('다른 일자에 이미 있으면 문구만 남고 추가 버튼이 사라진다', async () => {
  fetchMock.mockResolvedValueOnce(json(200, answer));
  await ask('점심 추천');
  fetchMock.mockResolvedValueOnce(json(409, { code: 'PLACE_ALREADY_IN_TRIP' }));
  await press('2일차 일정에 바로 추가');

  expect(texts()).toContain('다른 일자 일정에 이미 있는 장소예요.');
  expect(texts()).not.toContain('2일차 일정에 바로 추가');
  expect(setTrip).not.toHaveBeenCalled();
});

test('상세 보기는 장소 상세로 간다', async () => {
  fetchMock.mockResolvedValueOnce(json(200, answer));
  await ask('점심 추천');
  await press('상세 보기');
  expect(navigate).toHaveBeenCalledWith('PlaceDetail', {
    placeId: '1273',
    preview: { name: '덕수궁', category: '역사관광 · 고궁', photo: undefined },
  });
});
