import { sendChatMessage, type RecommendedPlace } from '../api/chat';
import { ApiError, setSession } from '../api/client';
import { addTripItem } from '../api/trips';
import {
  addView,
  chatReducer,
  initialChatState,
  suggestedQuestions,
  type ChatAction,
  type ChatState,
} from '../screens/chatbot/useChat';

const json = (status: number, body?: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  } as Response);

const fetchMock = jest.fn();
globalThis.fetch = fetchMock;

beforeEach(() => {
  fetchMock.mockReset();
  setSession({ accessToken: 'access', refreshToken: 'refresh' });
});

const recommended = (
  over: Partial<RecommendedPlace> = {},
): RecommendedPlace => ({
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
  reference: null,
  inTrip: null,
  addTo: { dayNumber: 2 },
  ...over,
});

const answer = (questions: string[], places: RecommendedPlace[] = []) => ({
  conversationId: 'c-1',
  reply: '답변',
  places,
  suggestedQuestions: questions,
  answeredAt: '2026-12-20T12:14:00+09:00',
});

const run = (actions: ChatAction[], from: ChatState = initialChatState) =>
  actions.reduce(chatReducer, from);

const ask = (id: string, text: string): ChatAction => ({
  type: 'send',
  id,
  text,
  sentAt: '2026-12-20T03:14:00.000Z',
});

describe('질문 보내기', () => {
  test('보내면 말풍선이 생기고 답을 기다린다. 답이 오면 대화 ID와 추천 질문이 생긴다', () => {
    const waiting = run([ask('1', '점심 어디서 먹지?')]);
    expect(waiting.entries).toEqual([
      expect.objectContaining({ kind: 'user', text: '점심 어디서 먹지?' }),
    ]);
    expect(waiting.sending).toEqual({ status: 'sending' });
    expect(suggestedQuestions(waiting)).toEqual([]);

    const answered = run(
      [{ type: 'answered', id: '2', response: answer(['교통비는?']) }],
      waiting,
    );
    expect(answered.conversationId).toBe('c-1');
    expect(answered.sending).toEqual({ status: 'idle' });
    expect(answered.entries.map(e => e.kind)).toEqual(['user', 'bot']);
    expect(suggestedQuestions(answered)).toEqual(['교통비는?']);
  });

  test('답을 기다리는 동안 보낸 질문은 받지 않는다', () => {
    const state = run([ask('1', '첫 질문'), ask('2', '둘째 질문')]);
    expect(state.entries).toHaveLength(1);
  });

  test('실패하면 말풍선은 남고, 다시 보내도 말풍선이 늘지 않는다', () => {
    const failed = run([
      ask('1', '점심 어디서 먹지?'),
      { type: 'sendFailed', code: 'LLM_UNAVAILABLE' },
    ]);
    expect(failed.sending).toEqual({
      status: 'failed',
      text: '점심 어디서 먹지?',
      code: 'LLM_UNAVAILABLE',
    });
    expect(failed.entries).toHaveLength(1);

    const retrying = run([{ type: 'retry' }], failed);
    expect(retrying.sending).toEqual({ status: 'sending' });
    expect(retrying.entries).toHaveLength(1);

    const answered = run(
      [{ type: 'answered', id: '2', response: answer([]) }],
      retrying,
    );
    expect(answered.entries.map(e => e.kind)).toEqual(['user', 'bot']);
  });

  test('대화 ID는 실패한 질문 뒤에도 남고, 추천 질문은 마지막 답변의 것만 보인다', () => {
    const state = run([
      ask('1', '첫 질문'),
      { type: 'answered', id: '2', response: answer(['이전 추천']) },
      ask('3', '둘째 질문'),
      { type: 'sendFailed', code: 'NETWORK' },
    ]);
    expect(state.conversationId).toBe('c-1');
    expect(suggestedQuestions(state)).toEqual([]);

    const next = run(
      [
        { type: 'retry' },
        { type: 'answered', id: '4', response: answer(['새 추천']) },
      ],
      state,
    );
    expect(suggestedQuestions(next)).toEqual(['새 추천']);
  });
});

describe('일정에 추가', () => {
  const place = recommended();
  const adds = (actions: ChatAction[]) => run(actions).adds[1273];

  test('넣을 일자가 없으면 버튼이 없고, 이미 일정에 있으면 그 일자를 보인다', () => {
    expect(addView(recommended({ addTo: null }))).toEqual({ kind: 'none' });
    expect(
      addView(recommended({ addTo: null, inTrip: { dayNumber: 1 } })),
    ).toEqual({ kind: 'inTrip', dayNumber: 1 });
  });

  test('누르면 잠기고, 성공하면 추가됨으로 바뀌어 다시 누를 수 없다', () => {
    expect(addView(place)).toEqual({
      kind: 'button',
      dayNumber: 2,
      busy: false,
    });
    const adding = adds([{ type: 'addStarted', placeId: 1273 }]);
    expect(addView(place, adding)).toMatchObject({
      kind: 'button',
      busy: true,
    });

    const added = adds([
      { type: 'addStarted', placeId: 1273 },
      { type: 'added', placeId: 1273, dayNumber: 2 },
    ]);
    expect(addView(place, added)).toEqual({ kind: 'added', dayNumber: 2 });
  });

  test('통신 오류는 문구와 함께 다시 누를 수 있다', () => {
    const failed = adds([
      { type: 'addStarted', placeId: 1273 },
      { type: 'addFailed', placeId: 1273, code: 'NETWORK' },
    ]);
    expect(addView(place, failed)).toEqual({
      kind: 'button',
      dayNumber: 2,
      busy: false,
      errorCode: 'NETWORK',
    });
  });

  test.each([
    'PLACE_ALREADY_IN_TRIP',
    'TRIP_COMPLETED',
    'DAY_PASSED',
    'DAY_FULL',
  ])('%s는 다시 눌러도 같아 버튼 없이 문구만 보인다', code => {
    const failed = adds([{ type: 'addFailed', placeId: 1273, code }]);
    expect(addView(place, failed)).toEqual({ kind: 'blocked', code });
  });
});

describe('요청 모양', () => {
  const lastCall = () => {
    const [url, init] = fetchMock.mock.calls[0];
    return { url, method: init.method, body: JSON.parse(init.body) };
  };

  test('첫 질문은 대화 ID 없이, 다음 질문은 받은 대화 ID와 여행 ID를 싣는다', async () => {
    fetchMock.mockResolvedValue(json(200, answer([])));

    await sendChatMessage({ message: '안녕' });
    expect(lastCall()).toEqual({
      url: expect.stringMatching(/\/api\/chat\/messages$/),
      method: 'POST',
      body: { message: '안녕' },
    });

    fetchMock.mockClear();
    await sendChatMessage({ conversationId: 'c-1', tripId: 7, message: '또' });
    expect(lastCall().body).toEqual({
      conversationId: 'c-1',
      tripId: 7,
      message: '또',
    });
  });

  test('챗봇 답변은 10초를 넘겨도 기다리고, 60초에 통신 오류로 끊는다', async () => {
    jest.useFakeTimers();
    try {
      fetchMock.mockImplementation(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new Error('aborted')),
            );
          }),
      );
      let error: unknown;
      sendChatMessage({ message: '안녕' }).catch(e => {
        error = e;
      });

      await jest.advanceTimersByTimeAsync(59000);
      expect(error).toBeUndefined();
      await jest.advanceTimersByTimeAsync(1000);
      expect(error).toEqual(new ApiError(0, 'NETWORK'));
    } finally {
      jest.useRealTimers();
    }
  });

  test('하루 한도·LLM 실패는 서버 code로 온다', async () => {
    fetchMock.mockResolvedValueOnce(json(429, { code: 'TOO_MANY_REQUESTS' }));
    await expect(sendChatMessage({ message: '안녕' })).rejects.toMatchObject({
      status: 429,
      code: 'TOO_MANY_REQUESTS',
    });
    fetchMock.mockResolvedValueOnce(json(503, { code: 'LLM_UNAVAILABLE' }));
    await expect(sendChatMessage({ message: '안녕' })).rejects.toMatchObject({
      code: 'LLM_UNAVAILABLE',
    });
  });

  test('일정에 추가: 그 일자에 장소 ID만 보낸다', async () => {
    fetchMock.mockResolvedValue(json(200, { dayNumber: 2 }));
    await addTripItem(7, 2, 1273);
    expect(lastCall()).toEqual({
      url: expect.stringMatching(/\/api\/trips\/7\/days\/2\/items$/),
      method: 'POST',
      body: { placeId: 1273 },
    });
  });
});
