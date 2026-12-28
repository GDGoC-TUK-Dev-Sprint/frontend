import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import i18n from '../i18n';
import { listFavorites, setFavorite } from '../api/places';
import { getTripDay } from '../api/trips';
import VisitedPlaces from '../screens/expense/VisitedPlaces';

jest.mock('../api/trips', () => ({ getTripDay: jest.fn() }));
jest.mock('../api/places', () => ({
  listFavorites: jest.fn(),
  setFavorite: jest.fn(),
}));

const place = (placeId: number, name: string) => ({
  placeId,
  name,
  nameKo: name,
  category: { code: 'HS', name: '역사관광' },
  classification: { code: 'HS010100', name: '고궁' },
  image: null,
  location: { lat: 37.5, lng: 127 },
});
const item = (placeId: number, name: string) => ({
  itemId: placeId,
  seq: 1,
  place: place(placeId, name),
  origin: 'SELECTED',
  mealType: null,
});

const flush = () => act(async () => {});
// 장소 이름(접근성 라벨)으로 하트 버튼을 찾는다
const heart = (name: string) =>
  renderer.root.findAll(
    n =>
      n.props.accessibilityLabel === name &&
      typeof n.props.onPress === 'function',
  )[0];
const selected = (name: string) =>
  heart(name).props.accessibilityState.selected;
const press = (name: string) =>
  act(async () => {
    heart(name).props.onPress();
  });

let renderer: ReactTestRenderer.ReactTestRenderer;

beforeEach(() => {
  jest.clearAllMocks();
  // 1일차: 경복궁·덕수궁, 2일차: 덕수궁(중복)·광장시장
  (getTripDay as jest.Mock).mockImplementation(async (_id, day) => ({
    items:
      day === 1
        ? [item(1, '경복궁'), item(2, '덕수궁')]
        : [item(2, '덕수궁'), item(3, '광장시장')],
  }));
  // 경복궁은 이미 찜한 장소
  (listFavorites as jest.Mock).mockResolvedValue({
    items: [{ place: place(1, '경복궁') }],
    totalCount: 1,
  });
  (setFavorite as jest.Mock).mockResolvedValue(undefined);
});

const mount = async () => {
  await act(async () => {
    renderer = ReactTestRenderer.create(<VisitedPlaces tripId={7} days={2} />);
  });
  await flush();
};

it('일자별 장소를 한 번씩만 보여주고 이미 찜한 장소는 채워진 하트로 둔다', async () => {
  await mount();

  expect(getTripDay).toHaveBeenCalledWith(7, 1);
  expect(getTripDay).toHaveBeenCalledWith(7, 2);
  expect(selected('경복궁')).toBe(true);
  expect(selected('덕수궁')).toBe(false);
  expect(selected('광장시장')).toBe(false);
  // 덕수궁은 두 일차에 나오지만 한 번만 보여준다
  expect(
    renderer.root.findAll(
      n => n.props.accessibilityLabel === '덕수궁' && n.props.onPress,
    ),
  ).toHaveLength(1);
});

it('하트를 누르면 먼저 바꾸고 찜 요청을 보낸다', async () => {
  await mount();

  await press('덕수궁');

  expect(setFavorite).toHaveBeenCalledWith('2', true);
  expect(selected('덕수궁')).toBe(true);
});

it('이미 찜한 장소의 하트를 누르면 찜을 푼다', async () => {
  await mount();

  await press('경복궁');

  expect(setFavorite).toHaveBeenCalledWith('1', false);
  expect(selected('경복궁')).toBe(false);
});

it('요청이 실패하면 하트를 되돌린다', async () => {
  (setFavorite as jest.Mock).mockRejectedValue(new Error('network'));
  await mount();

  await press('덕수궁');
  await flush();

  expect(selected('덕수궁')).toBe(false);
});

it('장소를 받지 못하면 오류 문구와 다시 시도를 보여준다', async () => {
  (getTripDay as jest.Mock).mockRejectedValue(new Error('network'));
  await mount();

  const text = JSON.stringify(renderer.toJSON());
  expect(text).toContain(i18n.t('common.retry'));
  expect(text).toContain(i18n.t('auth.networkError'));
});
