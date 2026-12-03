import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import WalletIcon from '../../assets/icons/cost-wallet.svg';
import type { CostBreakdown } from '../../api/trips';
import { colors, fontFamily, typography } from '../../theme/tokens';
import { formatMoney, formatRange } from '../../utils/money';
import { CardHeader, FIGMA, shared } from './shared';

// 희망 예산과 비교 (F4-4). 희망 예산이 없으면(상관없음) 숨긴다. 안내 문장은 1인 기준이다
export default function BudgetCard({
  breakdown,
  guidance,
}: {
  breakdown: CostBreakdown;
  guidance: string | null;
}) {
  const { t } = useTranslation();
  const { budget, amount: needed } = breakdown;
  if (!budget) return null;
  const exceeds = budget.status !== 'WITHIN_BUDGET';
  // 막대: 희망 예산(파랑)과 예상 최대가 예산을 넘는 만큼(빨강)
  const set = budget.amount.amount;
  const max = Math.max(needed.max, set);
  const status =
    budget.status === 'WITHIN_BUDGET'
      ? t('cost.budgetWithin')
      : budget.status === 'OVER_BUDGET' && budget.overBy
      ? t('cost.budgetOver', { amount: formatRange(budget.overBy) })
      : t('cost.budgetMayExceed');

  return (
    <View style={shared.card}>
      <CardHeader
        icon={<WalletIcon width={14.25} height={13.5} />}
        title={t('cost.budgetTitle')}
        right={
          <View style={[styles.statusTag, !exceeds && styles.statusTagWithin]}>
            <View
              style={[styles.statusDot, !exceeds && styles.statusDotWithin]}
            />
            <Text
              style={[
                styles.statusText,
                {
                  color: exceeds ? colors.text.negative : colors.brand.primary,
                },
              ]}
            >
              {status}
            </Text>
          </View>
        }
      />
      <View style={styles.budgetBox}>
        <View style={shared.row}>
          <Text style={[typography.bodyBase, { color: FIGMA.label }]}>
            {t('cost.budgetSet')}
          </Text>
          <Text style={styles.budgetValue}>{formatMoney(budget.amount)}</Text>
        </View>
        <View style={shared.row}>
          <Text style={[typography.bodyBase, { color: FIGMA.label }]}>
            {t('cost.budgetNeeded')}
          </Text>
          <Text
            style={[
              styles.budgetValue,
              shared.bold,
              { color: exceeds ? colors.text.negative : FIGMA.title },
            ]}
          >
            {formatRange(needed)}
          </Text>
        </View>
        <View style={styles.budgetBar}>
          <View
            style={{ flex: set / max, backgroundColor: colors.brand.primary }}
          />
          {needed.max > set && (
            <View
              style={{
                flex: (needed.max - set) / max,
                backgroundColor: colors.text.negative,
              }}
            />
          )}
        </View>
      </View>
      {guidance && (
        <Text style={[typography.bodySubtle, { color: FIGMA.label }]}>
          {guidance}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: colors.surface.negativeSoft,
  },
  statusTagWithin: { backgroundColor: colors.brand.surfaceSubtle },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 9999,
    backgroundColor: colors.text.negative,
  },
  statusDotWithin: { backgroundColor: colors.brand.primary },
  statusText: {
    fontFamily: fontFamily.bold,
    fontSize: 11.5,
    lineHeight: 17.25,
  },
  budgetBox: {
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: FIGMA.inner,
  },
  budgetValue: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    lineHeight: 19.5,
    color: '#333D4B', // Figma 값
  },
  budgetBar: {
    flexDirection: 'row',
    height: 12,
    marginTop: 4,
    overflow: 'hidden',
    borderRadius: 9999,
    backgroundColor: FIGMA.track,
  },
});
