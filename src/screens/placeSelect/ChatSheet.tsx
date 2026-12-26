import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { RecommendedPlace } from '../../api/chat';
import BottomSheet from '../../components/BottomSheet';
import { colors, typography } from '../../theme/tokens';
import Conversation from '../chatbot/Conversation';
import { detailParams } from '../chatbot/detailParams';
import type { Chat } from '../chatbot/useChat';
import type { PickedPlace } from './useCandidates';

// 장소 선택 위에 여는 챗봇. 추천 장소를 목록과 똑같이 담는다
export default function ChatSheet({
  visible,
  chat,
  pickedCount,
  isPicked,
  onToggle,
  onDetail,
  onClose,
}: {
  visible: boolean;
  chat: Chat;
  pickedCount: number;
  isPicked: (placeId: string) => boolean;
  onToggle: (place: PickedPlace) => void;
  onDetail: (item: RecommendedPlace) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <BottomSheet
      visible={visible}
      title={t('chatbot.botName')}
      onClose={onClose}
      headerRight={
        <Text style={[typography.bodySubtle, styles.count]}>
          {t('placeSelect.selected', { count: pickedCount })}
        </Text>
      }
    >
      <View style={[styles.body, { paddingBottom: insets.bottom }]}>
        <Conversation
          chat={chat}
          intro={
            <Text style={[typography.bodyBase, { color: colors.text.muted }]}>
              {t('placeSelect.chatIntro')}
            </Text>
          }
          starters={[
            t('placeSelect.chatStarter1'),
            t('placeSelect.chatStarter2'),
          ]}
          pickOf={item => {
            const { placeId, preview } = detailParams(item);
            return {
              added: isPicked(placeId),
              onToggle: () => onToggle({ placeId, ...preview }),
            };
          }}
          onDetail={onDetail}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  count: { marginRight: 8, color: colors.brand.primary },
});
