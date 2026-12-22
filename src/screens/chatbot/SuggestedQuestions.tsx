import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import ArrowIcon from '../../assets/icons/arrow-up-right.svg';
import BulbIcon from '../../assets/icons/bulb.svg';
import { colors, typography } from '../../theme/tokens';

// 「이런 질문은 어때요?」: 마지막 답변이 준 질문. 누르면 그 질문을 보낸다
export default function SuggestedQuestions({
  questions,
  disabled,
  onPick,
}: {
  questions: string[];
  disabled: boolean;
  onPick: (question: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.wrap}>
      <View style={styles.title}>
        <BulbIcon />
        <Text style={[typography.bodyStrong, { color: colors.text.label }]}>
          {t('chatbot.suggestedTitle')}
        </Text>
      </View>
      <View style={styles.list}>
        {questions.map(question => (
          <Pressable
            key={question}
            onPress={() => onPick(question)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            style={styles.question}
          >
            <Text style={[typography.bodySubtle, styles.questionText]}>
              {question}
            </Text>
            <ArrowIcon />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  list: { alignItems: 'flex-start', gap: 8 },
  question: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 9999,
    backgroundColor: colors.surface.subtle,
    boxShadow: '0px 1px 1px rgba(0, 0, 0, 0.05)',
  },
  // 긴 질문은 줄을 바꾼다 (시안은 한 줄)
  questionText: { flexShrink: 1, color: colors.text.label },
});
