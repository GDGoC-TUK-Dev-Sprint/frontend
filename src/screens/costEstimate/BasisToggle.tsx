import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, typography } from '../../theme/tokens';

export type Basis = 'perPerson' | 'total';

// 1인 기준 / 전체 기준 (F4-3). 두 금액이 한 응답에 있어 다시 요청하지 않는다
export default function BasisToggle({
  value,
  onChange,
}: {
  value: Basis;
  onChange: (next: Basis) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.toggle}>
      {(['perPerson', 'total'] as const).map(option => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={[styles.toggleButton, selected && styles.toggleSelected]}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
          >
            <Text
              style={[
                typography.captionBase,
                {
                  color: selected ? colors.surface.default : colors.text.subtle,
                },
              ]}
            >
              {t(option === 'total' ? 'cost.totalBasis' : 'cost.perPerson')}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    padding: 3,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    borderRadius: 9999,
    backgroundColor: '#F8F9FA', // Figma 값
  },
  toggleButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  toggleSelected: { backgroundColor: colors.brand.primary },
});
