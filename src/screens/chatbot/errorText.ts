// 오류 문구는 서버 message가 아니라 code로 앱이 정한다. 값은 i18n 키

const SEND_ERRORS = {
  NETWORK: 'chatbot.sendError.network', // 서버에 닿지 못했거나 시간 초과
  LLM_UNAVAILABLE: 'chatbot.sendError.unavailable',
  TOO_MANY_REQUESTS: 'chatbot.sendError.limit', // 하루 질문 한도
} as const;

export const sendErrorKey = (code: string) =>
  SEND_ERRORS[code as keyof typeof SEND_ERRORS] ?? 'chatbot.sendError.unknown';
