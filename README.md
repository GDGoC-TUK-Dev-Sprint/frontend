# Koready Frontend

공공데이터로 서울 여행 동선을 짜고, 같은 국적 여행자의 실제 지출 통계로 **범위와 근거가 있는 여행 경비**를 보여주는 방한 외국인 전용 여행 계획 서비스 KOREADY(코레디)의 모바일 클라이언트입니다.

Android·iOS 앱만 만들고 웹 빌드는 하지 않습니다. 개발은 macOS에서 합니다.

## 주요 기능

여행 준비부터 다녀온 뒤까지 아래 순서로 이어집니다. 로그인이 필요하며 게스트 모드는 없습니다.

1. **조건 입력**: 출발 국가(국적), 숙소(검색·지도에서 핀 선택·"아직 못 정함"이면 지역), 여행 날짜, 인원(만 15세 이상), 1인 희망 예산(숙박·항공 제외, "상관없음" 가능), 여행 테마(여러 개)를 입력합니다. 지금은 서울만 지원합니다.
2. **장소 선택**: 서버가 조건에 맞춰 순위를 매긴 추천 장소를 5개씩 보여줍니다. 카드마다 추천 이유(테마, 숙소와 가까움)와 숙소에서의 거리가 붙고, 테마 탭·이름 검색으로 좁힐 수 있습니다. 하루 권장 개수를 안내하고, 담은 장소로 동선을 만듭니다.
3. **장소 상세**: 사진, 이용시간·휴무·요금, 소개, 위치, 내 일정에 들어 있는지를 보여줍니다. 찜할 수 있습니다. 장소 사진이 나오는 화면에는 "한국관광공사 이미지를 사용하였습니다." 문구를 둡니다.
4. **동선**: 일차별로 숙소 출발 → 장소 → 숙소 도착 순서의 타임라인을 보여줍니다. 장소를 끌어서 순서를 바꾸거나 뺄 수 있고, 바꾸면 서버가 도착 시각·이동시간·대중교통 운임을 다시 계산합니다.
5. **지도**: 네이버 지도에 그날 동선을 방문 순서대로 잇고, 현재 위치를 표시합니다.
6. **예상 경비**: 같은 국적 여행자의 실제 지출 통계로 경비를 **범위**로 보여줍니다(숙박·항공 제외). 1인/전체 기준 전환, 희망 예산과 비교, 항목별(식비·교통·쇼핑·관광·기타) 금액과 계산 근거, 일자별 예상 지출, 데이터 한계와 출처를 함께 보여줍니다. 확인한 뒤 여행을 확정합니다.
7. **계획 확인**: 확정한 여행의 일차별 일정과 이 날 대중교통비를 보고 여행 이름을 바꿀 수 있습니다. 메인 화면에는 D-day가 붙은 여행 티켓으로 보입니다.
8. **지출 입력**: 여행이 끝나면 항목별 실제 지출을 1인 또는 전체 기준으로 입력합니다. 기타 항목을 추가할 수 있고, 입력하는 동안 예상 범위를 벗어난 금액과 예산 소진율을 보여줍니다.
9. **지출 리포트**: 예상 경비와 실제 지출을 총액·항목별로 비교하고(예상보다 알뜰/범위 안/초과), 지출 비중을 보여줍니다. 리포트를 이미지로 저장·공유할 수 있습니다.
10. **마이페이지**: 이전 여행 기록(지출 입력·리포트로 이동), 언어(한국어·영어)와 표시 통화(KRW·JPY·USD·EUR) 설정, 로그아웃.

언어 기본값은 기기 언어이고, 지원하지 않는 언어면 영어를 씁니다. 금액은 고른 통화 하나로만 보여주며 환산은 서버가 합니다.

## 기술 스택

| 영역 | 사용 |
|---|---|
| 프레임워크 | React Native 0.87 (bare React Native CLI, Expo 미사용), React 19.2, New Architecture |
| 언어 | TypeScript |
| 화면 이동 | React Navigation 7 (native-stack, bottom-tabs) |
| 스타일 | `StyleSheet` + `src/theme/tokens.ts` (Figma 디자인 시스템 기준), 폰트 Pretendard |
| 아이콘 | `react-native-svg` + `react-native-svg-transformer` (SVG를 컴포넌트로 import) |
| 다국어 | `i18next`, `react-i18next` (한국어·영어) |
| 지도 | 네이버 지도 SDK `@mj-studio/react-native-naver-map` |
| 드래그 정렬 | `react-native-sortables` (`gesture-handler`, `reanimated` 4, `worklets` 위에서 동작) |
| 로그인 | 아이디·비밀번호, Google 로그인 `@react-native-google-signin/google-signin` (Apple 로그인은 넣지 않음) |
| 토큰 저장 | `react-native-keychain` (iOS Keychain, Android Keystore) |
| 이미지 공유 | `react-native-view-shot`, `react-native-share` |
| 테스트·린트 | Jest, ESLint, Prettier |

## 구현 현황

| 기능 | 화면 | 상태 |
|---|---|---|
| 시작 | 온보딩, 로그인, 회원가입 | API 연동 (아이디·Google 로그인, 토큰 자동 재발급) |
| 여행 계획 | 메인, 조건 입력·숙소 검색, 장소 선택, 장소 상세 | API 연동 |
| 동선 | 동선 확인·편집(드래그), 지도, 계획 확인 | API 연동 |
| 경비 | 예상 경비, 지출 입력, 지출 리포트(이미지 공유) | API 연동 |
| 마이페이지 | 프로필, 언어·통화 설정, 이전 여행 | API 연동 (언어·통화는 기기에 저장) |
| 찜한 장소 목록 | 마이페이지 | 자리만 있음 (찜하기는 장소 상세에서 동작, 목록 조회 미연동) |
| 가까운 역 안내 | 장소 상세 | 화면만 있음 (API 응답에 해당 필드 없음) |
| 알림·공지 | 알림 시트, 공지사항 목록·상세 | 더미 데이터 (서버 API 없음) |
| 메인 추천 코스 배너 | 메인 | 더미 데이터 (데이터 출처 미정) |
| 챗봇 | 챗봇 탭 | 빈 화면 (미구현) |
| 여행 종료 | 마이페이지 | 연결 예정 (`POST /api/trips/{tripId}/end`) |

서버는 Spring Boot REST API이며 앱은 `https://api.koready.store`를 부릅니다(`src/api/client.ts`). 외부 API(TourAPI 등)는 앱에서 직접 부르지 않고 모두 서버를 거칩니다.

## 요구 사항

- macOS
- Node.js >= 22.11.0
- [React Native 개발 환경](https://reactnative.dev/docs/set-up-your-environment): Xcode·CocoaPods(iOS), Android Studio·JDK·Android SDK(Android)

## 처음 설정

### 1. 의존성 설치

```bash
npm install

# iOS (최초 1회, 네이티브 모듈이 바뀔 때마다 다시 실행)
bundle install
cd ios && bundle exec pod install && cd ..
```

시스템 Ruby가 오래돼 `bundle exec pod install`이 실패하면 Homebrew로 CocoaPods를 설치하고 `cd ios && pod install`을 실행합니다.

### 2. 키 파일 만들기 (Git에 올리지 않음)

네이버 지도 Client ID를 각자 넣습니다. 없으면 지도만 인증 실패로 회색이 되고 나머지 화면은 동작합니다.

- **Android**: `android/local.properties`에 추가

  ```properties
  NAVER_MAP_CLIENT_ID=발급받은_Client_ID
  ```

- **iOS**: `ios/Koready/Secrets.example.xcconfig`를 같은 폴더에 `Secrets.xcconfig`로 복사하고 값을 넣습니다.

키·시크릿·토큰은 코드, 문서, 커밋, 이슈, 로그에 넣지 않습니다.

## 실행

```bash
npm start          # Metro 개발 서버
npm run ios        # iOS 빌드 및 실행
npm run android    # Android 빌드 및 실행
```

맥에서 띄운 백엔드를 쓰려면 `src/api/client.ts`의 `API_BASE_URL`을 iOS는 `http://localhost:8080`, Android 에뮬레이터는 `http://10.0.2.2:8080`으로 바꿉니다. 이 변경은 커밋하지 않습니다.

## 스크립트

| 명령어 | 설명 |
|---|---|
| `npm start` | Metro 개발 서버 실행 |
| `npm run ios` | iOS 앱 빌드 및 실행 |
| `npm run android` | Android 앱 빌드 및 실행 |
| `npm run lint` | ESLint 검사 |
| `npm test` | Jest 테스트 실행 |
| `npx tsc --noEmit` | 타입 검사 (스크립트 없음) |

## 릴리스 빌드 (Android)

릴리스 서명 키(업로드 키)는 Git에 올리지 않습니다. `android/local.properties`에 아래 값을 넣으면 릴리스 빌드가 그 키로 서명됩니다. 없으면 서명하지 않은 채로 빌드되며, 공개된 debug 키로는 서명하지 않습니다.

```properties
RELEASE_STORE_FILE=koready-upload.keystore   # android/app 기준 또는 절대 경로
RELEASE_STORE_PASSWORD=...
RELEASE_KEY_ALIAS=...
RELEASE_KEY_PASSWORD=...
```

키 파일과 비밀번호는 팀 비밀 저장소에 보관합니다.

## 폴더 구조

```
src/
├── App.tsx
├── api/          서버 API 호출 (client.ts: 공통 헤더, 401 재발급 후 재시도)
├── auth/         로그인 상태(AuthContext), 토큰 보안 저장(tokenStorage)
├── trips/        준비 중인 여행 상태(TripContext), 일자 일정 훅(useTripDay)
├── settings/     언어·통화 설정 (기기에만 저장)
├── navigation/   스택·탭 구성, 하단 탭바, 화면 파라미터 타입
├── screens/      화면 1개 = 파일 1개 (○○Screen.tsx)
│   └── <화면>/   한 화면에서만 쓰는 구역 컴포넌트·상태 훅 (home, costEstimate, expense 등)
├── components/   여러 화면이 같이 쓰는 UI
├── theme/        tokens.ts (색·타이포·간격·그림자)
├── i18n/         ko.json, en.json (화면 문자열은 하드코딩하지 않음)
├── assets/       fonts(Pretendard), icons(SVG), images
├── utils/        화면과 무관한 순수 함수 (날짜, 금액, 지도 영역 등)
├── mocks/        서버 API가 없는 화면의 더미 데이터와 타입
├── config/       앱에 들어가는 공개 설정값 (Google OAuth 클라이언트 ID)
└── __tests__/    Jest 테스트
```

## 협업 규칙

- 브랜치: `develop`에서 `타입/이슈번호-설명`으로 만들고(예: `feat/79-expense-report-share`), PR로 `develop`에 합칩니다. `main`에 직접 푸시하지 않습니다.
- 커밋·PR 제목: Conventional Commits, 한국어 (예: `feat(auth): 로그인 화면 추가`). PR은 Squash and merge.
- 이슈·PR 템플릿은 조직 `GDGoC-TUK-Dev-Sprint/.github`의 것을 씁니다.

## 문서

- [`CLAUDE.md`](CLAUDE.md): 작업 규칙, 확정·미결정 사항, Git 규칙
- [`docs/spec.md`](docs/spec.md): 서비스 명세 (기능, 경비 로직, API, 화면)
- [`docs/api_schema_core.md`](docs/api_schema_core.md), [`docs/api_schema.md`](docs/api_schema.md): 외부 API 필드
- [`docs/recommendation_design.md`](docs/recommendation_design.md): 추천 순위·동선 알고리즘
- [`docs/rule.md`](docs/rule.md): TourAPI 호출·저장·표시 규칙
