import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import TrendDownIcon from '../../assets/icons/expense-trend-down-small.svg';
import { colors, fontFamily, shadow, typography } from '../../theme/tokens';
import {
  decimalsOf,
  formatMoney,
  formatRange,
  roundTo,
  type Money,
  type MoneyRange,
} from '../../utils/money';
import { ProgressBar } from './shared';

// Figma 값 (디자인 시스템에 없음, 확인 필요)
const PILL_BG = '#D4E0F7';
const PILL_TEXT = '#576377';

// 08 지출 입력 아래 합계 카드: 실제 지출 합계, 예상 경비, 희망 예산 소진율
export default function ExpenseSummary({
  sum,
  currency,
  estimate,
  budget,
}: {
  sum: number;
  currency: string;
  estimate: MoneyRange;
  budget?: Money;
}) {
  const { t } = useTranslation();
  const money = (amount: number) =>
    formatMoney({ amount: roundTo(amount, decimalsOf(currency)), currency });

  return (
    <View style={styles.summary}>
      <View style={styles.top}>
        {/* 금액이 길어도 한 줄에 들어가게 글자를 줄인다. 예상 경비 칸은 밀려나지 않는다 */}
        <View style={styles.flexShrink}>
          <Text style={styles.label}>{t('expense.actualSum')}</Text>
          <Text style={styles.sum} numberOfLines={1} adjustsFontSizeToFit>
            {money(sum)}
          </Text>
        </View>
        <View style={styles.alignEnd}>
          <Text style={[styles.label, { color: colors.text.faint }]}>
            {t('expense.estimate')}
          </Text>
          <Text style={styles.estimate}>{formatRange(estimate)}</Text>
        </View>
      </View>
      {/* 희망 예산이 없으면(상관없음) 소진율을 숨긴다 */}
      {budget && budget.amount > 0 && (
        <View style={styles.gap8}>
          <ProgressBar ratio={sum / budget.amount} />
          <View style={styles.usageRow}>
            <Text style={styles.usage}>
              {t('expense.budgetUsage', {
                pct: ((sum / budget.amount) * 100).toFixed(1),
              })}
            </Text>
            <View style={styles.pill}>
              {sum <= budget.amount && (
                <TrendDownIcon width={11.667} height={7} color={PILL_TEXT} />
              )}
              <Text style={[typography.bodySubtle, { color: PILL_TEXT }]}>
                {sum <= budget.amount
                  ? t('expense.underBudget', {
                      amount: money(budget.amount - sum),
                    })
                  : t('expense.overBudget', {
                      amount: money(sum - budget.amount),
                    })}
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flexShrink: { flexShrink: 1 },
  alignEnd: { alignItems: 'flex-end' },
  gap8: { gap: 8 },
  summary: {
    gap: 16,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    backgroundColor: colors.surface.default,
    ...shadow.card,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
  sum: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 42,
    letterSpacing: -0.7,
    color: colors.text.label,
    paddingTop: 4,
  },
  estimate: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.text.muted,
    paddingTop: 4,
  },
  usageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  usage: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    lineHeight: 19.5,
    color: colors.text.muted,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
    backgroundColor: PILL_BG,
  },
});
