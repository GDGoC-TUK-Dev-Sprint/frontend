import * as Keychain from 'react-native-keychain';

// 기기 보안 저장소(iOS Keychain, Android Keystore)에 JSON으로 둔다 (spec F11-7)
// 첫 잠금 해제 뒤에만 읽히고, 백업·다른 기기로 옮겨지지 않는다
async function load<T>(service: string): Promise<T | null> {
  const saved = await Keychain.getGenericPassword({ service });
  if (!saved) {
    return null;
  }
  try {
    return JSON.parse(saved.password) as T;
  } catch {
    return null;
  }
}

async function save(service: string, value: unknown) {
  await Keychain.setGenericPassword(service, JSON.stringify(value), {
    service,
    accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

async function clear(service: string) {
  await Keychain.resetGenericPassword({ service });
}

export type Tokens = { accessToken: string; refreshToken: string };
const TOKENS = 'koready.auth';

export const loadTokens = () => load<Tokens>(TOKENS);
export const saveTokens = (tokens: Tokens) => save(TOKENS, tokens);
export const clearTokens = () => clear(TOKENS);

// 마이페이지 프로필: 표시 이름과 로그인 방법. 사용자 정보 API(GET /api/users/me)가 없어 로그인할 때 기기에 남긴다
// TODO: /api/users/me가 생기면 서버에서 받고 이 저장은 지운다
export type Profile = { name: string; method: 'ID' | 'GOOGLE' };
const PROFILE = 'koready.profile';

export const loadProfile = () => load<Profile>(PROFILE);
export const saveProfile = (profile: Profile) => save(PROFILE, profile);
export const clearProfile = () => clear(PROFILE);
