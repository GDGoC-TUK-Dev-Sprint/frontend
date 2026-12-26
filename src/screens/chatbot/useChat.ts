import { useCallback, useReducer, useRef } from 'react';
import { ApiError } from '../../api/client';
import {
  sendChatMessage,
  type ChatMessageResponse,
  type RecommendedPlace,
} from '../../api/chat';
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

export type ChatState = {
  conversationId: string | null;
  entries: ChatEntry[];
  sending: Sending;
};

export type ChatAction =
  | { type: 'send'; id: string; text: string; sentAt: string }
  | { type: 'retry' }
  | { type: 'answered'; id: string; response: ChatMessageResponse }
  | { type: 'sendFailed'; code: string }
  | { type: 'reset' };

export const initialChatState: ChatState = {
  conversationId: null,
  entries: [],
  sending: { status: 'idle' },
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
    case 'reset':
      return initialChatState;
  }
}

// 추천 질문은 마지막 답변의 것만 보인다. 질문을 보내 답을 기다리는 동안에는 없다
export function suggestedQuestions(state: ChatState): string[] {
  const last = state.entries[state.entries.length - 1];
  return last?.kind === 'bot' ? last.suggestedQuestions : [];
}

// 서버에 닿지 못했거나 시간 초과면 NETWORK, 본문에 code가 없으면 HTTP_상태
const errorCode = (e: unknown) => (e instanceof ApiError ? e.code : 'UNKNOWN');

let lastId = 0;
const nextId = () => String(++lastId);

// 챗봇 대화 상태 (챗봇 탭·장소 선택). 대화는 부른 화면에만 있고 앱을 끄면 사라진다
export function useChat() {
  const { trip } = useTrip();
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const tripId = trip?.tripId;
  // 화면이 다시 그려지기 전에 두 번 눌러도 질문을 한 번만 보낸다
  const waiting = useRef(false);
  // 마지막 요청 번호. 대화를 비운 뒤 늦게 온 답이 새 질문에 붙지 않게 한다
  const latest = useRef(0);
  const post = async (text: string) => {
    const id = ++latest.current;
    const stale = () => id !== latest.current;
    waiting.current = true;
    try {
      const response = await sendChatMessage({
        conversationId: state.conversationId ?? undefined,
        tripId,
        message: text,
      });
      if (!stale()) dispatch({ type: 'answered', id: nextId(), response });
    } catch (e) {
      if (!stale()) dispatch({ type: 'sendFailed', code: errorCode(e) });
    } finally {
      if (!stale()) waiting.current = false;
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

  // 답을 기다리는 중이어도 바로 새 질문을 보낼 수 있다
  const reset = useCallback(() => {
    latest.current++;
    waiting.current = false;
    dispatch({ type: 'reset' });
  }, []);

  return {
    entries: state.entries,
    sending: state.sending,
    suggested: suggestedQuestions(state),
    send,
    retry,
    reset,
  };
}

export type Chat = ReturnType<typeof useChat>;
