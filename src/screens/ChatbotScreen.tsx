import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RecommendedPlace } from '../api/chat';
import { categoryLabel, toPhoto } from '../api/trips';
import ImageCredit from '../components/ImageCredit';
import type { MainTabParamList } from '../navigation/MainTabs';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, spacing } from '../theme/tokens';
import BotAnswer from './chatbot/BotAnswer';
import Composer from './chatbot/Composer';
import IntroCard from './chatbot/IntroCard';
import RecommendedPlaceCard from './chatbot/RecommendedPlaceCard';
import SuggestedQuestions from './chatbot/SuggestedQuestions';
import UserBubble from './chatbot/UserBubble';
import { addView, useChat } from './chatbot/useChat';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Chatbot'>,
  NativeStackScreenProps<RootStackParamList>
>;

const END_SLACK = 24; // 이 안쪽이면 목록 끝을 보고 있는 것으로 친다

// Figma 「05 챗봇」. 대화·일정 추가 상태는 chatbot/useChat
export default function ChatbotScreen({ navigation }: Props) {
  const { entries, sending, adds, suggested, send, retry, add } = useChat();
  const waiting = sending.status === 'sending';
  const failedCode = sending.status === 'failed' ? sending.code : undefined;
  const hasPlaces = entries.some(e => e.kind === 'bot' && e.places.length > 0);

  // 새 질문·답변이 오면 목록 끝으로 간다. 내용이 그려져 높이가 바뀐 뒤에 움직인다
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const toEnd = useRef(false);
  useEffect(() => {
    toEnd.current = true;
  }, [entries.length, sending.status]);

  // KeyboardAvoidingView는 자기 위쪽이 화면 맨 위라고 보고 키보드와 겹친 높이를 잰다.
  // 위에 탭 헤더가 있어 그 높이만큼 덜 올라가므로, 화면에서의 실제 위치를 재서 알려 준다
  const root = useRef<React.ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  const measureTop = () => root.current?.measureInWindow((_x, y) => setTop(y));

  // 목록 끝을 보고 있을 때 키보드가 올라와 목록이 줄면 끝을 따라간다 (마지막 말풍선이 가려지지 않게).
  // 줄기 전 높이로 판정해야 해서 스크롤 위치·내용 높이·목록 높이를 따로 기억한다
  const list = useRef({ offset: 0, content: 0, height: 0 });
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    list.current.offset = e.nativeEvent.contentOffset.y;
  };
  const onListLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const { offset, content, height } = list.current;
    const next = nativeEvent.layout.height;
    list.current.height = next;
    if (next < height && offset + height >= content - END_SLACK) {
      // 줄어든 높이가 화면에 반영된 다음 프레임에 움직여야 한다 (바로 부르면 움직이지 않는다)
      requestAnimationFrame(() =>
        scroll.current?.scrollToEnd({ animated: false }),
      );
    }
  };

  const openDetail = ({ place }: RecommendedPlace) =>
    navigation.navigate('PlaceDetail', {
      placeId: String(place.placeId),
      preview: {
        name: place.name,
        category: categoryLabel(place),
        photo: toPhoto(place.image),
      },
    });

  return (
    <View ref={root} style={styles.screen} onLayout={measureTop}>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={top}
        style={styles.screen}
      >
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={onListLayout}
          onContentSizeChange={(_width, height) => {
            list.current.content = height;
            if (toEnd.current) {
              toEnd.current = false;
              scroll.current?.scrollToEnd({ animated: true });
            }
          }}
        >
          <IntroCard />
          {entries.map((entry, index) =>
            entry.kind === 'user' ? (
              <UserBubble
                key={entry.id}
                text={entry.text}
                sentAt={entry.sentAt}
                // 실패한 질문은 항상 마지막 말풍선이다
                failedCode={
                  index === entries.length - 1 ? failedCode : undefined
                }
                onRetry={retry}
              />
            ) : (
              <BotAnswer key={entry.id} answer={entry}>
                {entry.places.map(item => (
                  <RecommendedPlaceCard
                    key={item.place.placeId}
                    item={item}
                    add={addView(item, adds[item.place.placeId])}
                    onDetail={() => openDetail(item)}
                    onAdd={() => add(item)}
                  />
                ))}
              </BotAnswer>
            ),
          )}
          {waiting && <BotAnswer />}
          {/* R-C52 출처 표시 (화면에 한 줄) */}
          {hasPlaces && <ImageCredit align="right" />}
          {suggested.length > 0 && (
            <SuggestedQuestions
              questions={suggested}
              disabled={waiting}
              onPick={send}
            />
          )}
        </ScrollView>
        <Composer locked={waiting} onSend={send} />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface.base },
  content: { gap: spacing.sectionGap, padding: spacing.screenPadding },
});
