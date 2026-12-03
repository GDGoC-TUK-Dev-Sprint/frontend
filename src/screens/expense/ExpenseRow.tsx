import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import CloseIcon from '../../assets/icons/close.svg';
import type { CostItemCode } from '../../api/trips';
import { colors, fontFamily, typography } from '../../theme/tokens';
import {
  currencySymbol,
  decimalsOf,
  formatMoney,
  formatRange,
  parseAmount,
  roundTo,
  type MoneyRange,
} from '../../utils/money';
import { ITEM_STYLE } from './shared';

// 입력 칸 하나. 기타(OTHER)는 이름도 받는다
export type Row = {
  key: string;
  item: CostItemCode;
  label: string;
  amount: string;
};

// 08 지출 입력의 항목 카드: 아이콘·이름(기타는 입력), 예상 범위, 벗어난 금액, 금액 입력
export default function ExpenseRow({
  row,
  estimate,
  currency,
  onChange,
  onRemove,
}: {
  row: Row;
  estimate?: MoneyRange;
  currency: string;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const decimals = decimalsOf(currency);
  const n = parseAmount(row.amount);
  // 예상 범위를 벗어난 만큼만 보여준다 (리포트의 BELOW·ABOVE와 같은 기준)
  const over =
    estimate && n !== null && n > estimate.max ? n - estimate.max : 0;
  const under =
    estimate && n !== null && n < estimate.min ? estimate.min - n : 0;
  const money = (amount: number) =>
    formatMoney({ amount: roundTo(amount, decimals), currency });
  const style = ITEM_STYLE[row.item];
  const Icon = style.icon;
  const other = row.item === 'OTHER';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.title}>
          <View style={[styles.itemIcon, { backgroundColor: style.bg }]}>
            <Icon
              width={style.width}
              height={style.height}
              color={style.color}
            />
          </View>
          {other ? (
            <TextInput
              value={row.label}
              onChangeText={label => onChange({ label })}
              placeholder={t('expense.otherPlaceholder')}
              placeholderTextColor={colors.text.subtle}
              maxLength={50}
              style={[styles.itemName, styles.labelInput]}
            />
          ) : (
            <View style={styles.gap2}>
              <Text style={styles.itemName}>{t(`cost.items.${row.item}`)}</Text>
              {estimate && (
                <Text
                  style={[typography.bodySubtle, { color: colors.text.subtle }]}
                >
                  {t('expense.estimated', { amount: formatRange(estimate) })}
                </Text>
              )}
            </View>
          )}
        </View>
        {over > 0 && (
          <Text style={[typography.bodyBase, { color: colors.text.negative }]}>
            {`+${money(over)}`}
          </Text>
        )}
        {under > 0 && (
          <Text style={[typography.bodyBase, { color: colors.brand.primary }]}>
            {`-${money(under)}`}
          </Text>
        )}
        {other && (
          <Pressable
            onPress={onRemove}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('expense.removeOther')}
          >
            <CloseIcon width={16} height={16} color={colors.text.subtle} />
          </Pressable>
        )}
      </View>
      <View style={styles.inputBox}>
        <Text style={styles.symbol}>{currencySymbol(currency)}</Text>
        <TextInput
          value={row.amount}
          onChangeText={amount => onChange({ amount })}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          placeholder="0"
          placeholderTextColor={colors.text.subtle}
          style={styles.amountInput}
          accessibilityLabel={other ? row.label : t(`cost.items.${row.item}`)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    backgroundColor: colors.surface.default,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  gap2: { gap: 2 },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: { ...typography.bodyStrong, color: colors.text.label },
  labelInput: { flex: 1, padding: 0 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 12,
    borderRadius: 8,
    backgroundColor: colors.brand.surfaceSubtle,
  },
  symbol: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    color: colors.text.muted,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 10,
    textAlign: 'right',
    ...typography.bodyStrong,
    color: colors.text.label,
  },
});
