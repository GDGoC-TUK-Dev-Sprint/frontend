import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { RecommendedPlace } from '../../api/chat';
import { colors, spacing } from '../../theme/tokens';
import BotAnswer from './BotAnswer';
import Composer from './Composer';
import RecommendedPlaceCard from './RecommendedPlaceCard';
import SuggestedQuestions from './SuggestedQuestions';
import UserBubble from './UserBubble';
import type { Chat } from './useChat';

const END_SLACK = 24; // 이 안쪽이면 목록 끝을 보고 있는 것으로 친다

// 대화 목록과 입력창. 챗봇 탭과 장소 선택의 챗봇 시트가 같이 쓴다
export default function Conversation({
  chat,
  intro,
  starters = [],
  pickOf,
  onDetail,
}: {
  chat: Chat;
  intro: React.ReactNode;
  starters?: string[]; // 첫 질문 전에 보일 추천 질문
  pickOf?: (item: RecommendedPlace) => { added: boolean; onToggle: () => void };
  onDetail: (item: RecommendedPlace) => void;
}) {
  const { entries, sending, suggested, send, retry } = chat;
  const questions = entries.length === 0 ? starters : suggested;
  const waiting = sending.status === 'sending';
  const failedCode = sending.status === 'failed' ? sending.code : undefined;

  // 질문을 보내면 목록 끝으로, 답이 오면 그 답의 시작으로 간다 (끝으로 가면 카드에 밀려 답변 글이 안 보인다).
  // 새 내용의 높이가 화면에 반영된 다음 프레임에 움직인다
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const goTo = useRef<'end' | 'answer' | null>(null);
  const lastKind = entries[entries.length - 1]?.kind;
  // 높이 알림(onLayout)보다 먼저 정해져야 해서 useEffect가 아니라 useLayoutEffect다
  useLayoutEffect(() => {
    goTo.current = lastKind === 'bot' ? 'answer' : 'end';
  }, [entries.length, sending.status, lastKind]);
  const onAnswerLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    if (goTo.current !== 'answer') return;
    goTo.current = null;
    const y = nativeEvent.layout.y - spacing.screenPadding;
    requestAnimationFrame(() => scroll.current?.scrollTo({ y }));
  };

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
            if (goTo.current === 'end') {
              goTo.current = null;
              requestAnimationFrame(() => scroll.current?.scrollToEnd());
            }
          }}
        >
          {intro}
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
              <View
                key={entry.id}
                onLayout={
                  index === entries.length - 1 ? onAnswerLayout : undefined
                }
              >
                <BotAnswer answer={entry}>
                  {entry.places.map(item => (
                    <RecommendedPlaceCard
                      key={item.place.placeId}
                      item={item}
                      pick={pickOf?.(item)}
                      onDetail={() => onDetail(item)}
                    />
                  ))}
                </BotAnswer>
              </View>
            ),
          )}
          {waiting && <BotAnswer />}
          {questions.length > 0 && (
            <SuggestedQuestions
              questions={questions}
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
