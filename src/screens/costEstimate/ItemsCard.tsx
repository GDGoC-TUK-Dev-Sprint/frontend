import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import PieIcon from '../../assets/icons/cost-pie.svg';
import type { CostBreakdown } from '../../api/trips';
import { colors, fontFamily, typography } from '../../theme/tokens';
import { formatRange } from '../../utils/money';
import { CardCount, CardHeader, FIGMA, shared } from './shared';

// 항목별 막대·글자 색과 아이콘 칸 배경 (Figma 값). 시안의 숙박 색(#4dabf7)은 쇼핑에 쓴다 (숙박은 경비에서 뺀다)
const ITEM_COLORS: Record<string, [string, string]> = {
  FOOD: ['#FF922B', '#FFF4E6'],
  SHOPPING: ['#4DABF7', '#E7F5FF'],
  SIGHTSEEING: ['#20C997', '#E6FCF5'],
  TRANSPORT: ['#339AF0', '#E7F5FF'],
  OTHER: ['#845EF7', '#F3F0FF'],
};
export const itemColor = (code: string) =>
  ITEM_COLORS[code] ?? [colors.text.subtle, colors.surface.subtle];

// 항목별 예상 경비. 설명 자리에는 계산 근거 문장을 보여준다 (F4-5)
// 항목 이름은 서버가 코드만 주므로 앱 문구로 바꾼다 (cost.items.*)
export default function ItemsCard({
  items,
}: {
  items: CostBreakdown['items'];
}) {
  const { t } = useTranslation();
  return (
    <View style={shared.card}>
      <CardHeader
        icon={<PieIcon width={15} height={15} />}
        title={t('cost.itemsTitle')}
        right={
          <CardCount label={t('cost.itemsCount', { count: items.length })} />
        }
      />
      <View style={styles.shareBar}>
        {items.map(i => (
          <View
            key={i.item}
            style={{ flex: i.sharePct, backgroundColor: itemColor(i.item)[0] }}
          />
        ))}
      </View>
      <View>
        {items.map((i, index) => (
          <View
            key={i.item}
            style={[styles.itemRow, index > 0 && styles.itemDivider]}
          >
            <View
              style={[
                styles.itemIcon,
                { backgroundColor: itemColor(i.item)[1] },
              ]}
            />
            <View style={shared.flex}>
              <Text style={[typography.bodyBase, { color: FIGMA.title }]}>
                {t(`cost.items.${i.item}`)}
              </Text>
              <Text style={styles.itemSource}>{i.basis}</Text>
            </View>
            <View style={styles.itemAmount}>
              <Text style={[typography.bodyBase, { color: FIGMA.title }]}>
                {formatRange(i.amount)}
              </Text>
              <Text style={[styles.share, { color: itemColor(i.item)[0] }]}>
                {`${i.sharePct}%`}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shareBar: {
    flexDirection: 'row',
    gap: 2,
    height: 10,
    overflow: 'hidden',
    borderRadius: 9999,
    backgroundColor: FIGMA.track,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  itemDivider: { borderTopWidth: 1, borderColor: FIGMA.rowDivider },
  itemIcon: { width: 32, height: 32, borderRadius: 8 },
  itemSource: {
    fontFamily: fontFamily.regular,
    fontSize: 11.5,
    lineHeight: 17.25,
    color: FIGMA.hint,
  },
  itemAmount: { alignItems: 'flex-end' },
  share: { fontFamily: fontFamily.medium, fontSize: 11, lineHeight: 16.5 },
});
