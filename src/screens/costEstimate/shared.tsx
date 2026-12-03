import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontFamily, shadow, typography } from '../../theme/tokens';

// 04 예상 경비 화면의 카드들이 같이 쓰는 색·스타일·카드 머리글

// 이 화면에서만 쓰는 Figma 값 (디자인 시스템에 없음, 확인 필요)
export const FIGMA = {
  title: '#191F28',
  label: '#6B7684',
  hint: '#8B95A1',
  accent: '#2F70F2',
  accentSoft: '#EDF3FF',
  excludes: '#576071',
  track: '#E5E8EB',
  inner: '#F8F9FB',
  dayBorder: '#EDF0F5',
  peakBg: '#F0F6FF',
  peakBorder: '#D3E3FD',
  rowDivider: '#F2F4F7',
};

// 카드 머리글: 왼쪽 아이콘·제목, 오른쪽 개수·상태 등
export function CardHeader({
  icon,
  title,
  titleColor = FIGMA.title,
  right,
}: {
  icon: React.ReactNode;
  title: string;
  titleColor?: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={shared.headerRow}>
      <View style={shared.titleRow}>
        {icon}
        <Text style={[typography.bodyStrong, { color: titleColor }]}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

// 머리글 오른쪽의 개수 문구
export function CardCount({ label }: { label: string }) {
  return (
    <Text style={[typography.bodySubtle, { color: FIGMA.hint }]}>{label}</Text>
  );
}

export const shared = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bold: { fontFamily: fontFamily.bold },
  card: {
    gap: 12,
    padding: 17,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    borderRadius: 16,
    backgroundColor: colors.surface.default,
    ...shadow.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
