import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import StateView from '../components/StateView';
import { TripStatusBadge, TripSummaryCard } from '../components/TripHeader';
import ChartIcon from '../assets/icons/cost-chart.svg';
import { ApiError } from '../api/client';
import { confirmTrip, getCostEstimate, type CostEstimate } from '../api/trips';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useTrip } from '../trips/TripContext';
import { useCurrency } from '../settings/preferences';
import {
  colors,
  fontFamily,
  shadow,
  spacing,
  typography,
} from '../theme/tokens';
import { formatRange } from '../utils/money';
import BudgetCard from './costEstimate/BudgetCard';
import DaysCard from './costEstimate/DaysCard';
import ItemsCard from './costEstimate/ItemsCard';
import NotesCard from './costEstimate/NotesCard';
import { CardHeader, FIGMA, shared } from './costEstimate/shared';

type Props = NativeStackScreenProps<RootStackParamList, 'CostEstimate'>;
type Basis = 'perPerson' | 'total';

// Figma 「04 예상 경비」 (spec F4). 모든 수치는 GET /api/trips/{tripId}/cost-estimate 응답 하나에서 나온다 (F4-9)
// 시안은 단일 금액·숙박 항목이 있지만 팀 결정대로 범위로 보여주고 숙박은 넣지 않는다 (spec §0)
// 카드별 구역은 screens/costEstimate/에 있다
export default function CostEstimateScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { trip } = useTrip();
  const [estimate, setEstimate] = useState<CostEstimate>();
  const [failed, setFailed] = useState(false);
  const [basis, setBasis] = useState<Basis>('total');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const tripId = trip?.tripId;
  const displayCurrency = useCurrency();

  const load = useCallback(() => {
    if (!tripId) return;
    setFailed(false);
    getCostEstimate(tripId)
      .then(setEstimate)
      .catch(() => setFailed(true));
  }, [tripId]);
  // 표시 통화나 언어를 바꾸면 금액·안내 문구를 다시 받는다
  useEffect(load, [load, displayCurrency, i18n.language]);

  if (!trip || !tripId) {
    return <StateView type="empty" message={t('placeSelect.noTrip')} />;
  }
  if (!estimate) {
    return failed ? (
      <StateView type="error" onRetry={load} />
    ) : (
      <StateView type="loading" />
    );
  }

  // 확정한 여행을 메인 티켓으로 보여준다 (POST .../confirm)
  // 이미 확정한 여행도 동선을 고쳤으면 다시 확정한다. 서버가 예상 경비를 덮어쓴다
  const confirm = async () => {
    setConfirming(true);
    setConfirmError(null);
    try {
      await confirmTrip(tripId);
      navigation.navigate('Main', { screen: 'Home' });
    } catch (e) {
      const active = e instanceof ApiError && e.code === 'ACTIVE_TRIP_EXISTS';
      setConfirmError(
        t(active ? 'condition.activeTripExists' : 'auth.networkError'),
      );
      setConfirming(false);
    }
  };

  // 끝난 확정 여행은 다시 확정해도 서버가 예상 경비를 바꾸지 않아 막는다 (지출 리포트의 비교 기준)
  const ended =
    !estimate.trip.editable && estimate.trip.progress === 'COMPLETED';
  const view = estimate[basis];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <TripSummaryCard
          trip={{ ...trip, title: estimate.trip.title ?? trip.title }}
          right={<TripStatusBadge trip={trip} />}
        />

        {/* 총 예상 경비 */}
        <View style={[shared.card, styles.hero]}>
          <CardHeader
            icon={
              <View style={styles.chartIcon}>
                <ChartIcon width={11.25} height={11.25} />
              </View>
            }
            title={t('cost.totalTitle')}
            titleColor={FIGMA.accent}
            right={<BasisToggle value={basis} onChange={setBasis} />}
          />
          <Text style={[typography.captionBase, { color: FIGMA.excludes }]}>
            {t('cost.excludes')}
          </Text>
          <Text style={styles.totalAmount}>{formatRange(view.amount)}</Text>
          <View style={[shared.row, styles.heroFooter]}>
            <Text style={[typography.bodyBase, { color: FIGMA.label }]}>
              {basis === 'total'
                ? t('cost.partyBasis', { count: estimate.trip.partySize })
                : t('cost.perPersonBasis')}
            </Text>
            {basis === 'total' && (
              <View style={styles.heroBadge}>
                <Text style={[typography.bodyBase, { color: FIGMA.accent }]}>
                  {t('cost.perPersonRange', {
                    amount: formatRange(estimate.perPerson.amount),
                  })}
                </Text>
              </View>
            )}
          </View>
        </View>

        <BudgetCard breakdown={view} guidance={estimate.guidance} />
        <ItemsCard items={view.items} />
        <DaysCard days={view.days} />
        <NotesCard estimate={estimate} />
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.screenPadding) },
        ]}
      >
        {confirmError && <Text style={styles.error}>{confirmError}</Text>}
        <Button
          label={t('cost.confirm')}
          onPress={confirm}
          disabled={confirming || ended}
          shadow
        />
      </View>
    </View>
  );
}

// 1인 기준 / 전체 기준 (F4-3). 두 금액이 한 응답에 있어 다시 요청하지 않는다
function BasisToggle({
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
  screen: { flex: 1, backgroundColor: colors.surface.base },
  content: { gap: spacing.sectionGap, padding: spacing.screenPadding },
  hero: { gap: 4, padding: 21, borderColor: colors.brand.surfaceSubtle },
  chartIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: 'rgba(47,112,242,0.1)', // Figma 값
  },
  // Figma는 ExtraBold 32. 앱에 ExtraBold 폰트가 없어 Bold로 맞춤. 범위라 글자를 줄였다
  totalAmount: {
    fontFamily: fontFamily.bold,
    fontSize: 26,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: FIGMA.title,
  },
  heroFooter: {
    paddingTop: 9,
    borderTopWidth: 1,
    borderColor: 'rgba(47,112,242,0.15)', // Figma 값
  },
  heroBadge: {
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 9999,
    backgroundColor: FIGMA.accentSoft,
  },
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
  error: {
    ...typography.bodySubtle,
    color: colors.text.negative,
    textAlign: 'center',
    marginBottom: 8,
  },
  footer: {
    padding: spacing.screenPadding,
    backgroundColor: colors.surface.default,
    ...shadow.bottomBar,
  },
});
