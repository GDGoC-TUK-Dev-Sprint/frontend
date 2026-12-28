import React from 'react';
import { Text } from 'react-native';
import { NaverMapView } from '@mj-studio/react-native-naver-map';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import OverlayMapView from '../components/OverlayMapView';

// 준비되지 않은 지도에 오버레이를 올리면 뺄 때 Android 앱이 죽는다
test('지도가 준비된 뒤에만 오버레이를 올리고, 지도를 새로 만들면 다시 기다린다', () => {
  const onInitialized = jest.fn();
  const map = (key: string) => (
    <OverlayMapView key={key} onInitialized={onInitialized}>
      <Text>마커</Text>
    </OverlayMapView>
  );
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(map('a'));
  });
  expect(tree.root.findAllByType(Text)).toHaveLength(0);

  act(() => tree.root.findByType(NaverMapView).props.onInitialized());
  expect(onInitialized).toHaveBeenCalledTimes(1);
  expect(tree.root.findAllByType(Text)).toHaveLength(1);

  act(() => tree.update(map('b')));
  expect(tree.root.findAllByType(Text)).toHaveLength(0);
});
