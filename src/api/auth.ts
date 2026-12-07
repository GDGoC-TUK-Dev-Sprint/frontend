import { request } from './client';
import type { Tokens } from '../auth/tokenStorage';

// 인증 API (spec §9 1·2·32). 로그인 없이 부른다
export function login(loginId: string, password: string) {
  return request<Tokens>('POST', '/api/auth/login', {
    body: { loginId, password },
    auth: false,
  });
}

// 회원 탈퇴 (API 7). 서버가 그 사용자의 여행·찜·지출·토큰을 모두 지운다 (204). 확인 창은 앱에서 띄운다
export function withdraw() {
  return request<void>('DELETE', '/api/users/me');
}

export function signup(body: {
  name: string;
  loginId: string;
  password: string;
}) {
  return request<void>('POST', '/api/auth/signup', { body, auth: false });
}

export async function isLoginIdAvailable(loginId: string) {
  const res = await request<{ available: boolean }>(
    'GET',
    `/api/auth/login-id/availability?loginId=${encodeURIComponent(loginId)}`,
    { auth: false },
  );
  return res.available;
}

// 이 기기의 리프레시 토큰을 서버에서 폐기한다. 이미 없는 토큰이어도 204
export function logout(refreshToken: string) {
  return request<void>('POST', '/api/auth/logout', {
    body: { refreshToken },
    auth: false,
  });
}

// 소셜 로그인 (API 3). 앱이 받은 Google ID 토큰을 서버가 검증하고 우리 토큰을 준다. 처음이면 가입된다
export function oauthLogin(provider: 'google', idToken: string) {
  return request<Tokens>('POST', `/api/auth/oauth/${provider}`, {
    body: { idToken },
    auth: false,
  });
}
