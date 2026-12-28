import React from 'react';
import { PermissionsAndroid, Platform, Text } from 'react-native';
import {
  NaverMapMarkerOverlay,
  NaverMapView,
  type NaverMapViewRef,
} from '@mj-studio/react-native-naver-map';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import OverlayMapView from '../components/OverlayMapView';
import type { PlaceDetail, TripDay } from '../mocks';
import { mockTripSample } from '../mocks';
import MapScreen from '../screens/MapScreen';
import LocationSection from '../screens/placeDetail/LocationSection';
import '../i18n';

// 지도와 마커를 따로 셀 수 있게 서로 다른 컴포넌트로 바꾼다 (jest.setup.js는 모두 View다)
const mockMapHandle = {
  animateRegionTo: jest.fn(),
  setLocationTrackingMode: jest.fn(),
};
jest.mock('@mj-studio/react-native-naver-map', () => {
  const { useImperativeHandle } = require('react');
  return {
    NaverMapView: ({ ref, children }: any) => {
      useImperativeHandle(ref, () => mockMapHandle);
      return children ?? null;
    },
    NaverMapMarkerOverlay: () => null,
    NaverMapPolylineOverlay: () => null,
  };
});

const mockDay: TripDay = {
  dayNumber: 1,
  date: '2026-12-28',
  lodgingName: '숙소',
  lodgingLat: 37.56,
  lodgingLng: 126.97,
  departAt: '09:00',
  returnAt: '18:00',
  travelMinutes: 30,
  transitFarePerPerson: '',
  stops: [],
};
const mockTrip = mockTripSample;
jest.mock('../trips/TripContext', () => ({
  useTrip: () => ({ trip: mockTrip }),
}));
jest.mock('../trips/useTripDay', () => ({
  useTripDay: () => ({
    days: [],
    dayNumber: 1,
    selectDay: jest.fn(),
    day: mockDay,
    failed: false,
    reload: jest.fn(),
  }),
}));

const render = (element: React.ReactElement) => {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(element);
  });
  return tree;
};
const initialize = (tree: ReactTestRenderer) =>
  act(async () => tree.root.findByType(NaverMapView).props.onInitialized());
const markers = (tree: ReactTestRenderer) =>
  tree.root.findAllByType(NaverMapMarkerOverlay).length;

const os = Platform.OS;
beforeEach(() => {
  Platform.OS = 'android';
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('denied');
});
afterEach(() => {
  Platform.OS = os;
});

// 준비되지 않은 지도에 오버레이를 올리면 뺄 때 Android 앱이 죽는다
test('지도가 준비된 뒤에만 오버레이를 올리고, 지도를 새로 만들면 다시 기다린다', async () => {
  const onInitialized = jest.fn();
  const map = (key: string) => (
    <OverlayMapView key={key} onInitialized={onInitialized}>
      <Text>마커</Text>
    </OverlayMapView>
  );
  const tree = render(map('a'));
  expect(tree.root.findAllByType(Text)).toHaveLength(0);

  await initialize(tree);
  expect(onInitialized).toHaveBeenCalledTimes(1);
  expect(tree.root.findAllByType(Text)).toHaveLength(1);

  act(() => tree.update(map('b')));
  expect(tree.root.findAllByType(Text)).toHaveLength(0);
});

test('iOS는 기다리지 않고 바로 오버레이를 올린다', () => {
  Platform.OS = 'ios';
  const tree = render(
    <OverlayMapView>
      <Text>마커</Text>
    </OverlayMapView>,
  );
  expect(tree.root.findAllByType(Text)).toHaveLength(1);
});

test('ref로 지도를 조작할 수 있다', () => {
  const ref = React.createRef<NaverMapViewRef>();
  render(<OverlayMapView ref={ref} />);
  expect(ref.current).toBe(mockMapHandle);
});

test('지도 화면은 지도가 준비된 뒤에 마커를 올린다', async () => {
  const props = {
    navigation: { navigate: jest.fn() },
    route: { key: 'Map', name: 'Map' },
  } as unknown as React.ComponentProps<typeof MapScreen>;
  const tree = render(<MapScreen {...props} />);
  expect(markers(tree)).toBe(0);
  expect(mockMapHandle.animateRegionTo).toHaveBeenCalled();

  await initialize(tree);
  expect(markers(tree)).toBe(1); // 숙소
});

test('장소 상세의 지도는 지도가 준비된 뒤에 마커를 올린다', async () => {
  const place = { lat: 37.56, lng: 126.97 } as PlaceDetail;
  const tree = render(<LocationSection place={place} onOpenMap={jest.fn()} />);
  expect(markers(tree)).toBe(0);

  await initialize(tree);
  expect(markers(tree)).toBe(1);
});
