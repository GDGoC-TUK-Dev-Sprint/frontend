import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius, typography } from '../../theme/tokens';
import { formatTime } from '../../utils/date';
import { sendErrorKey } from './errorText';

// 내가 보낸 질문. failedCode가 있으면 보내지 못한 질문이라 오류 문구와 「다시 보내기」를 붙인다
export default function UserBubble({
  text,
  sentAt,
  failedCode,
  onRetry,
}: {
  text: string;
  sentAt: string;
  failedCode?: string;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <View style={styles.wrap}>
      <View style={styles.bubble}>
        <Text style={[typography.bodyBase, { color: colors.surface.default }]}>
          {text}
        </Text>
      </View>
      {failedCode ? (
        <View style={styles.failed}>
          <Text style={[typography.bodySubtle, styles.error]}>
            {t(sendErrorKey(failedCode))}
          </Text>
          <Pressable onPress={onRetry} hitSlop={8} accessibilityRole="button">
            <Text style={[typography.bodySubtle, styles.retry]}>
              {t('chatbot.resend')}
            </Text>
          </Pressable>
        </View>
      ) : (
        <Text style={[typography.captionBase, styles.time]}>
          {formatTime(new Date(sentAt), i18n.language)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end', gap: 4 },
  bubble: {
    maxWidth: '90%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.cardLarge,
    backgroundColor: colors.brand.primary,
    boxShadow: '0px 4px 4px rgba(0, 120, 255, 0.15)',
  },
  time: { paddingRight: 4, color: colors.text.faint },
  failed: { alignItems: 'flex-end', gap: 4 },
  error: { color: colors.text.negative, textAlign: 'right' },
  retry: { color: colors.brand.primary },
});
