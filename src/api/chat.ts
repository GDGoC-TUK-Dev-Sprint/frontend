import { request } from './client';
import type { PlaceSummary } from './trips';

// 05 챗봇 (POST /api/chat/messages). 필드는 backend develop의 DTO 기준

export type ChatMessageRequest = {
  conversationId?: string; // 앞 응답에서 받은 값. 새 대화면 없다
  tripId?: number; // 일정 맥락으로 쓸 내 여행. 없으면 일정 질문에는 답하지 못한다
  message: string; // 1~500자
};

export type RecommendedPlace = {
  place: PlaceSummary;
  summary: string; // 한 줄 설명
  tags: string[];
  // 거리를 잰 기준 위치(다음 일정 항목, 남은 항목이 없으면 숙소). 여행이 없으면 null
  reference: {
    type: 'NEXT_ITEM' | 'STAY';
    label: string;
    distanceM: number;
    walkMinutes: number | null; // 걷기에 멀면 null (거리만 보인다)
  } | null;
  inTrip: { dayNumber: number } | null; // 이미 내 일정에 있으면 그 일자
  // 바로 추가할 일자. 이미 일정에 있거나, 동선을 만들기 전이거나, 넣을 일자가 없으면 null
  addTo: { dayNumber: number } | null;
};

export type ChatMessageResponse = {
  conversationId: string; // 다음 질문에 실어 보내면 대화가 이어진다
  reply: string;
  places: RecommendedPlace[]; // 최대 3곳. 추천할 곳이 없으면 비어 있다
  suggestedQuestions: string[];
  answeredAt: string; // ISO 8601 (+09:00)
};

// LLM 답변은 기본 제한(10초)을 넘길 수 있어 이 호출만 60초까지 기다린다
const CHAT_TIMEOUT_MS = 60000;

// 429 TOO_MANY_REQUESTS(하루 질문 한도), 503 LLM_UNAVAILABLE, 404 TRIP_NOT_FOUND
export function sendChatMessage(body: ChatMessageRequest) {
  return request<ChatMessageResponse>('POST', '/api/chat/messages', {
    body,
    timeoutMs: CHAT_TIMEOUT_MS,
  });
}
