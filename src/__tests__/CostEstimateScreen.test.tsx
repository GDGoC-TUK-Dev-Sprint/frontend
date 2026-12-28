import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import * as api from '../api/trips';
import Button from '../components/Button';
import i18n from '../i18n';
import { mockTripSample } from '../mocks';
import CostEstimateScreen from '../screens/CostEstimateScreen';

const mockTrip = { ...mockTripSample, tripId: 7 };
jest.mock('../trips/TripContext', () => ({
  useTrip: () => ({ trip: mockTrip }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const confirmTrip = jest.spyOn(api, 'confirmTrip');
const navigate = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  confirmTrip.mockResolvedValue({} as api.TripSummary);
});

const renderButton = async (trip: Partial<api.TripSummary>) => {
  const breakdown = {
    amount: { min: 71000, max: 133000, currency: 'KRW' },
    budget: null,
    items: [],
    days: [],
  };
  jest.spyOn(api, 'getCostEstimate').mockResolvedValue({
    trip: { title: null, partySize: 1, ...trip },
    perPerson: breakdown,
    total: breakdown,
    guidance: null,
    limitations: [],
    sources: [],
    exchangeRate: null,
  } as unknown as api.CostEstimate);
  const props = { navigation: { navigate } } as unknown as React.ComponentProps<
    typeof CostEstimateScreen
  >;
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(<CostEstimateScreen {...props} />);
  });
  return tree.root.findByType(Button);
};

test('이미 확정한 여행도 동선을 고친 뒤 다시 확정하고 메인으로 간다', async () => {
  const button = await renderButton({ editable: false, progress: 'UPCOMING' });
  expect(button.props.label).toBe(i18n.t('cost.confirm'));
  expect(button.props.disabled).toBe(false);

  await act(async () => button.props.onPress());
  expect(confirmTrip).toHaveBeenCalledWith(7);
  expect(navigate).toHaveBeenCalledWith('Main', { screen: 'Home' });
});

test('끝난 확정 여행은 다시 확정할 수 없다', async () => {
  const button = await renderButton({ editable: false, progress: 'COMPLETED' });
  expect(button.props.disabled).toBe(true);
});
