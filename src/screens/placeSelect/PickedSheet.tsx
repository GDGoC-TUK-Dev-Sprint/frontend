import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import BottomSheet from '../../components/BottomSheet';
import Button from '../../components/Button';
import { colors, spacing, typography } from '../../theme/tokens';
import type { PickedPlace } from './useCandidates';

// 담은 장소 모아 보기. 챗봇에서 담은 장소는 지금 보는 목록에 없을 수 있어 여기서 확인하고 뺀다
export default function PickedSheet({
  visible,
  picked,
  onRemove,
  onClose,
}: {
  visible: boolean;
  picked: PickedPlace[];
  onRemove: (place: PickedPlace) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <BottomSheet
      visible={visible}
      title={t('placeSelect.pickedTitle')}
      onClose={onClose}
      height="60%"
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.screenPadding },
        ]}
      >
        {picked.length === 0 && (
          <Text style={[typography.bodyBase, { color: colors.text.muted }]}>
            {t('placeSelect.pickedEmpty')}
          </Text>
        )}
        {picked.map(place => (
          <View key={place.placeId} style={styles.row}>
            <View style={styles.texts}>
              <Text
                style={[typography.bodyStrong, { color: colors.text.label }]}
              >
                {place.name}
              </Text>
              <Text
                style={[typography.captionBase, { color: colors.text.muted }]}
              >
                {place.category}
              </Text>
            </View>
            <Button
              label={t('placeSelect.remove')}
              onPress={() => onRemove(place)}
              variant="secondary"
              size="small"
            />
          </View>
        ))}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingHorizontal: spacing.screenPadding },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 2 },
});
