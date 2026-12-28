import React from 'react';
import { Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import * as api from '../api/trips';
import Button from '../components/Button';
import i18n from '../i18n';
import { mockTripSample } from '../mocks';
import DayCostScreen from '../screens/DayCostScreen';
import PlanScreen from '../screens/PlanScreen';
import BasisToggle from '../screens/costEstimate/BasisToggle';
import { formatRange } from '../utils/money';

const mockTrip = {
  ...mockTripSample,
  tripId: 7,
  days: [
    { dayNumber: 1, date: '2026-12-28' },
    { dayNumber: 2, date: '2026-12-29' },
  ],
};
const mockDay = {
  ...mockTrip.days[1],
  departAt: '09:00',
  returnAt: '19:00',
  travelMinutes: 60,
  transitFarePerPerson: '-',
  lodging: { name: '숙소', lat: 37.5, lng: 127 },
  stops: [],
};
jest.mock('../trips/TripContext', () => ({
  useTrip: () => ({ trip: mockTrip, setTrip: jest.fn() }),
}));
jest.mock('../trips/useTripDay', () => ({
  useTripDay: () => ({
    days: mockTrip.days,
    dayNumber: 2,
    selectDay: jest.fn(),
    day: mockDay,
    failed: false,
    reload: jest.fn(),
  }),
}));

const range = (min: number) => ({ min, max: min + 1000, currency: 'KRW' });
const breakdown = (scale: number) => ({
  amount: range(90000 * scale),
  budget: null,
  items: [],
  days: [1, 2].map(n => ({
    dayNumber: n,
    date: mockTrip.days[n - 1].date,
    amount: range(n * 10000 * scale),
    items: [{ item: 'FOOD', amount: range(n * 5000 * scale) }],
    highest: false,
  })),
});

const render = async (element: React.ReactElement) => {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(element);
  });
  return tree;
};
const texts = (tree: ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(n => n.props.children);

test('계획 확인의 하루 경비 버튼은 보고 있는 일자의 경비로 간다', async () => {
  const navigate = jest.fn();
  const props = { navigation: { navigate } } as unknown as React.ComponentProps<
    typeof PlanScreen
  >;
  const tree = await render(<PlanScreen {...props} />);
  const button = tree.root
    .findAllByType(Button)
    .find(b => b.props.label === i18n.t('plan.viewDayCost'));
  act(() => button?.props.onPress());
  expect(navigate).toHaveBeenCalledWith('DayCost', { dayNumber: 2 });
});

test('고른 일자의 금액만 보여주고 1인 기준으로 바꿀 수 있다', async () => {
  jest.spyOn(api, 'getCostEstimate').mockResolvedValue({
    trip: { partySize: 2 },
    perPerson: breakdown(1),
    total: breakdown(2),
    limitations: [],
    sources: [],
  } as unknown as api.CostEstimate);
  const props = {
    route: { params: { dayNumber: 2 } },
  } as unknown as React.ComponentProps<typeof DayCostScreen>;
  const tree = await render(<DayCostScreen {...props} />);

  expect(texts(tree)).toContain(formatRange(range(40000)));
  expect(texts(tree)).toContain(formatRange(range(20000)));
  expect(texts(tree)).not.toContain(formatRange(range(180000)));

  act(() => tree.root.findByType(BasisToggle).props.onChange('perPerson'));
  expect(texts(tree)).toContain(formatRange(range(20000)));
  expect(texts(tree)).toContain(formatRange(range(10000)));
});
