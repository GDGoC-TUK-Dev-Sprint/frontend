import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import BotIcon from '../../assets/icons/travel-explore.svg';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import { formatTime } from '../../utils/date';

// 봇 이름 줄 + 답변 글. 추천 장소 카드는 children으로 받는다
// answer가 없으면 답을 기다리는 중이다
export default function BotAnswer({
  answer,
  children,
}: {
  answer?: { reply: string; answeredAt: string };
  children?: React.ReactNode;
}) {
  const { t, i18n } = useTranslation();
  return (
    <View style={styles.wrap}>
      <View style={styles.message}>
        <View style={styles.name}>
          <View style={styles.avatar}>
            <BotIcon />
          </View>
          <Text style={styles.nameText}>{t('chatbot.botName')}</Text>
          {answer && (
            <Text style={[typography.captionBase, { color: colors.text.faint }]}>
              {formatTime(new Date(answer.answeredAt), i18n.language)}
            </Text>
          )}
        </View>
        {answer ? (
          <View style={styles.reply}>
            <Text style={[typography.bodyBase, { color: colors.text.label }]}>
              {answer.reply}
            </Text>
          </View>
        ) : (
          <View style={[styles.reply, styles.typing]}>
            <ActivityIndicator size="small" color={colors.brand.primary} />
            <Text style={[typography.bodyBase, { color: colors.text.muted }]}>
              {t('chatbot.typing')}
            </Text>
          </View>
        )}
      </View>
      {children}
    </View>
  );
}

const SOFT_SHADOW = '0px 1px 1px rgba(0, 0, 0, 0.05)';

const styles = StyleSheet.create({
  wrap: { gap: spacing.sectionGap },
  message: { gap: 4 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.primary,
    boxShadow: SOFT_SHADOW,
  },
  nameText: {
    ...typography.bodyStrong,
    lineHeight: 20,
    color: colors.text.label,
  },
  reply: {
    padding: 16,
    borderRadius: radius.cardLarge,
    backgroundColor: colors.surface.reply,
    boxShadow: SOFT_SHADOW,
  },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
