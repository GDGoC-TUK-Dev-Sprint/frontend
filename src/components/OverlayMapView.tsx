import React, { useState } from 'react';
import { NaverMapView } from '@mj-studio/react-native-naver-map';

// 마커·선이 바뀌는 지도. 지도가 준비된 뒤에만 children(오버레이)을 올린다
// Android 라이브러리는 지도가 준비돼야 오버레이를 목록에 넣는다. 숨은 탭처럼 화면에 붙은 적 없는 지도에서
// 오버레이를 빼면 목록이 비어 있어 앱이 죽는다 (IndexOutOfBoundsException, 2.11.1까지 같다)
// 준비 상태는 지도와 함께 사라져야 해서 화면이 아니라 여기에 둔다
export default function OverlayMapView({
  children,
  onInitialized,
  ...props
}: React.ComponentProps<typeof NaverMapView>) {
  const [ready, setReady] = useState(false);
  return (
    <NaverMapView
      {...props}
      onInitialized={() => {
        setReady(true);
        onInitialized?.();
      }}
    >
      {ready && children}
    </NaverMapView>
  );
}
