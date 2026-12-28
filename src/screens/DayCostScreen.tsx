import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import StateView from '../components/StateView';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { colors, fontFamily, spacing, typography } from '../theme/tokens';
import { useTrip } from '../trips/TripContext';
import { formatMonthDay, parseDate } from '../utils/date';
import { formatRange } from '../utils/money';
import BasisToggle, { type Basis } from './costEstimate/BasisToggle';
import { itemColor } from './costEstimate/ItemsCard';
import NotesCard from './costEstimate/NotesCard';
import { CardHeader, FIGMA, shared } from './costEstimate/shared';
import { useCostEstimate } from './costEstimate/useCostEstimate';

type Props = NativeStackScreenProps<RootStackParamList, 'DayCost'>;

// 계획 확인에서 고른 일자의 예상 경비. 시안에 없어 「04 예상 경비」의 카드 모양을 따른다
export default function DayCostScreen({ route }: Props) {
  const { t, i18n } = useTranslation();
  const { trip } = useTrip();
  const [basis, setBasis] = useState<Basis>('total');
  const { estimate, failed, load } = useCostEstimate(trip?.tripId);

  if (!trip?.tripId) {
    return <StateView type="empty" message={t('placeSelect.noTrip')} />;
  }
  if (!estimate) {
    return failed ? (
      <StateView type="error" onRetry={load} />
    ) : (
      <StateView type="loading" />
    );
  }
  const day = estimate[basis].days.find(
    d => d.dayNumber === route.params.dayNumber,
  );
  if (!day) return <StateView type="error" onRetry={load} />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={shared.card}>
        <CardHeader
          icon={null}
          title={`${t('plan.dayTab', {
            day: day.dayNumber,
          })} · ${formatMonthDay(parseDate(day.date), i18n.language)}`}
          right={<BasisToggle value={basis} onChange={setBasis} />}
        />
        <Text style={[typography.captionBase, { color: FIGMA.excludes }]}>
          {t('cost.excludes')}
        </Text>
        <Text style={styles.amount}>{formatRange(day.amount)}</Text>
        <Text style={[typography.bodyBase, { color: FIGMA.label }]}>
          {basis === 'total'
            ? t('cost.partyBasis', { count: estimate.trip.partySize })
            : t('cost.perPersonBasis')}
        </Text>
      </View>

      <View style={shared.card}>
        <CardHeader icon={null} title={t('cost.itemsTitle')} />
        {day.items.map(i => (
          <View key={i.item} style={shared.row}>
            <View style={shared.titleRow}>
              <View
                style={[styles.dot, { backgroundColor: itemColor(i.item)[0] }]}
              />
              <Text style={[typography.bodyBase, { color: FIGMA.title }]}>
                {t(`cost.items.${i.item}`)}
              </Text>
            </View>
            <Text style={[typography.bodyBase, { color: FIGMA.title }]}>
              {formatRange(i.amount)}
            </Text>
          </View>
        ))}
      </View>

      <NotesCard estimate={estimate} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface.base },
  content: { gap: spacing.sectionGap, padding: spacing.screenPadding },
  // 예상 경비 화면의 총액과 같은 크기
  amount: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: FIGMA.title,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
