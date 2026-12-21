import { useEffect, useReducer, useRef } from 'react';
import { ApiError } from '../../api/client';
import {
  sendChatMessage,
  type ChatMessageResponse,
  type RecommendedPlace,
} from '../../api/chat';
import { addTripItem } from '../../api/trips';
import { useTrip } from '../../trips/TripContext';

export type ChatEntry =
  | { kind: 'user'; id: string; text: string; sentAt: string }
  | {
      kind: 'bot';
      id: string;
      reply: string;
      places: RecommendedPlace[];
      suggestedQuestions: string[];
      answeredAt: string;
    };

export type Sending =
  | { status: 'idle' }
  | { status: 'sending' } // 답을 기다리는 중: 입력·추천 질문 잠금
  | { status: 'failed'; text: string; code: string }; // 마지막 질문 실패

export type AddState = 'adding' | { added: number } | { failed: string };

export type ChatState = {
  conversationId: string | null;
  entries: ChatEntry[];
  sending: Sending;
  adds: Record<number, AddState>; // placeId별 일정 추가 상태
};

export type ChatAction =
  | { type: 'send'; id: string; text: string; sentAt: string }
  | { type: 'retry' }
  | { type: 'answered'; id: string; response: ChatMessageResponse }
  | { type: 'sendFailed'; code: string }
  | { type: 'addStarted'; placeId: number }
  | { type: 'added'; placeId: number; dayNumber: number }
  | { type: 'addFailed'; placeId: number; code: string };

export const initialChatState: ChatState = {
  conversationId: null,
  entries: [],
  sending: { status: 'idle' },
  adds: {},
};

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'send':
      if (state.sending.status === 'sending') return state;
      return {
        ...state,
        entries: [
          ...state.entries,
          {
            kind: 'user',
            id: action.id,
            text: action.text,
            sentAt: action.sentAt,
          },
        ],
        sending: { status: 'sending' },
      };
    case 'retry':
      // 실패한 질문의 말풍선은 이미 있다. 새로 만들지 않고 다시 기다리기만 한다
      if (state.sending.status !== 'failed') return state;
      return { ...state, sending: { status: 'sending' } };
    case 'answered': {
      if (state.sending.status !== 'sending') return state;
      const { response } = action;
      return {
        ...state,
        conversationId: response.conversationId,
        entries: [
          ...state.entries,
          {
            kind: 'bot',
            id: action.id,
            reply: response.reply,
            places: response.places,
            suggestedQuestions: response.suggestedQuestions,
            answeredAt: response.answeredAt,
          },
        ],
        sending: { status: 'idle' },
      };
    }
    case 'sendFailed': {
      if (state.sending.status !== 'sending') return state;
      const last = state.entries[state.entries.length - 1];
      return {
        ...state,
        sending: {
          status: 'failed',
          text: last?.kind === 'user' ? last.text : '',
          code: action.code,
        },
      };
    }
    case 'addStarted':
      return withAdd(state, action.placeId, 'adding');
    case 'added':
      return withAdd(state, action.placeId, { added: action.dayNumber });
    case 'addFailed':
      return withAdd(state, action.placeId, { failed: action.code });
  }
}

const withAdd = (
  state: ChatState,
  placeId: number,
  add: AddState,
): ChatState => ({ ...state, adds: { ...state.adds, [placeId]: add } });

// 추천 질문은 마지막 답변의 것만 보인다. 질문을 보내 답을 기다리는 동안에는 없다
export function suggestedQuestions(state: ChatState): string[] {
  const last = state.entries[state.entries.length - 1];
  return last?.kind === 'bot' ? last.suggestedQuestions : [];
}

// 다시 눌러도 같은 결과인 오류. 버튼을 없애고 문구만 보인다
const FINAL_ADD_ERRORS = [
  'PLACE_ALREADY_IN_TRIP',
  'TRIP_COMPLETED',
  'DAY_PASSED',
  'DAY_FULL',
  'PLACE_NOT_SELECTABLE',
];

// 추천 장소 카드의 일정 추가 구역이 보일 모양
export type AddView =
  | { kind: 'none' }
  | { kind: 'inTrip'; dayNumber: number } // "N일차 일정에 있음"
  | { kind: 'added'; dayNumber: number } // "N일차에 추가됨"
  | { kind: 'blocked'; code: string } // 문구만
  | { kind: 'button'; dayNumber: number; busy: boolean; errorCode?: string };

export function addView(place: RecommendedPlace, add?: AddState): AddView {
  if (add && add !== 'adding' && 'added' in add) {
    return { kind: 'added', dayNumber: add.added };
  }
  if (place.inTrip) {
    return { kind: 'inTrip', dayNumber: place.inTrip.dayNumber };
  }
  if (!place.addTo) {
    return { kind: 'none' };
  }
  const { dayNumber } = place.addTo;
  if (!add) {
    return { kind: 'button', dayNumber, busy: false };
  }
  if (add === 'adding') {
    return { kind: 'button', dayNumber, busy: true };
  }
  return FINAL_ADD_ERRORS.includes(add.failed)
    ? { kind: 'blocked', code: add.failed }
    : { kind: 'button', dayNumber, busy: false, errorCode: add.failed };
}

// 서버에 닿지 못했거나 시간 초과면 NETWORK, 본문에 code가 없으면 HTTP_상태
const errorCode = (e: unknown) => (e instanceof ApiError ? e.code : 'UNKNOWN');

let lastId = 0;
const nextId = () => String(++lastId);

// Figma 「05 챗봇」의 대화 상태. 대화는 화면에만 있고 앱을 끄면 사라진다
export function useChat() {
  const { trip, setTrip } = useTrip();
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const tripId = trip?.tripId;
  // 화면이 다시 그려지기 전에 두 번 눌러도 질문을 한 번만 보낸다
  const waiting = useRef(false);
  // 추가 응답이 왔을 때의 여행 (요청을 보낼 때의 여행으로 덮어쓰지 않는다)
  const tripRef = useRef(trip);
  useEffect(() => {
    tripRef.current = trip;
  });

  const post = async (text: string) => {
    waiting.current = true;
    try {
      const response = await sendChatMessage({
        conversationId: state.conversationId ?? undefined,
        tripId,
        message: text,
      });
      dispatch({ type: 'answered', id: nextId(), response });
    } catch (e) {
      dispatch({ type: 'sendFailed', code: errorCode(e) });
    } finally {
      waiting.current = false;
    }
  };

  const send = (input: string) => {
    const text = input.trim();
    if (!text || waiting.current) return;
    dispatch({
      type: 'send',
      id: nextId(),
      text,
      sentAt: new Date().toISOString(),
    });
    post(text);
  };

  const retry = () => {
    if (state.sending.status !== 'failed' || waiting.current) return;
    dispatch({ type: 'retry' });
    post(state.sending.text);
  };

  const add = async (place: RecommendedPlace) => {
    const { placeId } = place.place;
    const view = addView(place, state.adds[placeId]);
    if (!tripId || view.kind !== 'button' || view.busy) return;
    dispatch({ type: 'addStarted', placeId });
    try {
      await addTripItem(tripId, view.dayNumber, placeId);
      dispatch({ type: 'added', placeId, dayNumber: view.dayNumber });
      const current = tripRef.current;
      if (current?.tripId === tripId && current.days) {
        // 계획 확인·지도 탭(useTripDay)은 days 배열이 새것이면 그 일자를 다시 받는다
        setTrip({ ...current, days: [...current.days] });
      }
    } catch (e) {
      dispatch({ type: 'addFailed', placeId, code: errorCode(e) });
    }
  };

  return {
    entries: state.entries,
    sending: state.sending,
    adds: state.adds,
    suggested: suggestedQuestions(state),
    send,
    retry,
    add,
  };
}
