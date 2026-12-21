import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import PlaneIcon from '../../assets/icons/plane.svg';
import { IconButton } from '../../components/Button';
import {
  colors,
  radius,
  shadow,
  spacing,
  typography,
} from '../../theme/tokens';

const MAX_LENGTH = 500; // 서버 제한

// 질문 입력창. locked면 답을 기다리는 중이라 쓰거나 보낼 수 없다
export default function Composer({
  locked,
  onSend,
}: {
  locked: boolean;
  onSend: (text: string) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');

  const submit = () => {
    onSend(draft);
    setDraft('');
  };

  return (
    <View style={styles.bar}>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        editable={!locked}
        multiline
        maxLength={MAX_LENGTH}
        placeholder={t('chatbot.placeholder')}
        placeholderTextColor={colors.text.muted}
        style={styles.input}
      />
      <IconButton
        icon={PlaneIcon}
        accessibilityLabel={t('chatbot.send')}
        onPress={submit}
        disabled={locked || !draft.trim()}
      />
    </View>
  );
}

// 한 줄일 때 시안과 같은 높이다: 막대 78 = 여백 16 + 입력칸 46 + 여백 16
const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    padding: spacing.screenPadding,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    ...shadow.bottomBar,
  },
  input: {
    ...typography.bodyBase,
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.cardSmall,
    textAlignVertical: 'center',
    color: colors.text.strong,
    backgroundColor: colors.surface.base,
  },
});
