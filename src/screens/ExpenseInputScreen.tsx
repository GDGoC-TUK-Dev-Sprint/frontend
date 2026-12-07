import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Badge from '../components/Badge';
import Button from '../components/Button';
import StateView from '../components/StateView';
import { TripSummaryCard } from '../components/TripHeader';
import EffectIcon from '../assets/icons/effect.svg';
import PlusCircleIcon from '../assets/icons/plus-circle.svg';
import { ApiError } from '../api/client';
import {
  getExpenses,
  saveExpenses,
  type ExpenseInput,
  type ExpenseSheet,
} from '../api/expenses';
import type { CostItemCode } from '../api/trips';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { summaryToTrip } from './tripCondition/useTripCondition';
import ExpenseRow, { type Row } from './expense/ExpenseRow';
import ExpenseSummary from './expense/ExpenseSummary';
import { BasisToggle, FIXED_ITEMS, type Basis } from './expense/shared';
import {
  colors,
  fontFamily,
  shadow,
  spacing,
  typography,
} from '../theme/tokens';
import { decimalsOf, parseAmount, roundTo } from '../utils/money';
import { useCurrency } from '../settings/preferences';

type Props = NativeStackScreenProps<RootStackParamList, 'ExpenseInput'>;

// 저장한 지출이 있으면 1인 기준으로 채운다. 고정 항목 뒤에 기타 항목을 붙인다
function rowsFrom(sheet: ExpenseSheet): Row[] {
  const saved = (item: CostItemCode) =>
    sheet.expenses.find(e => e.item === item);
  return [
    ...FIXED_ITEMS.map(item => ({
      key: item,
      item,
      label: '',
      amount: String(saved(item)?.perPerson.amount ?? ''),
    })),
    ...sheet.expenses
      .filter(e => e.item === 'OTHER')
      .map((e, i) => ({
        key: `other-${i}`,
        item: 'OTHER' as const,
        label: e.label ?? '',
        amount: String(e.perPerson.amount),
      })),
  ];
}

// Figma 「08 지출 입력」 (spec F8, API 28·29). 끝난 확정 여행의 실제 지출을 항목별로 받는다
// 1인/전체 기준을 바꾸면 적은 금액을 인원수로 곱하거나 나눈다. 서버에는 지금 기준과 함께 보낸다
// 항목 카드·합계 카드는 screens/expense/에 있다
export default function ExpenseInputScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<ExpenseSheet>();
  const [error, setError] = useState<string>();
  const [basis, setBasis] = useState<Basis>('perPerson');
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const displayCurrency = useCurrency();

  const load = useCallback(() => {
    setError(undefined);
    getExpenses(tripId)
      .then(res => {
        setSheet(res);
        setRows(rowsFrom(res));
      })
      .catch(e =>
        setError(
          t(
            e instanceof ApiError && e.code === 'TRIP_NOT_COMPLETED'
              ? 'expense.notCompleted'
              : 'auth.networkError',
          ),
        ),
      );
  }, [tripId, t]);
  // 표시 통화를 바꾸면 금액을 새 통화로 다시 받는다 (적던 금액은 저장된 값으로 돌아간다)
  useEffect(load, [load, displayCurrency]);

  if (!sheet) {
    return error ? (
      <StateView type="error" message={error} onRetry={load} />
    ) : (
      <StateView type="loading" />
    );
  }

  const trip = summaryToTrip(t, sheet.trip);
  const party = sheet.trip.partySize;
  const currency = sheet.estimateTotal.perPerson.currency;
  const decimals = decimalsOf(currency);

  const changeBasis = (next: Basis) => {
    if (next === basis) return;
    const factor = next === 'total' ? party : 1 / party;
    setRows(prev =>
      prev.map(r => {
        const n = parseAmount(r.amount);
        return n === null
          ? r
          : { ...r, amount: String(roundTo(n * factor, decimals)) };
      }),
    );
    setBasis(next);
  };
  const update = (key: string, patch: Partial<Row>) =>
    setRows(prev => prev.map(r => (r.key === key ? { ...r, ...patch } : r)));
  const addOther = () =>
    setRows(prev => [
      ...prev,
      { key: `other-${Date.now()}`, item: 'OTHER', label: '', amount: '' },
    ]);
  const removeRow = (key: string) =>
    setRows(prev => prev.filter(r => r.key !== key));

  const entered = rows.filter(r => parseAmount(r.amount) !== null);
  const sum = roundTo(
    entered.reduce((acc, r) => acc + (parseAmount(r.amount) ?? 0), 0),
    decimals,
  );
  // 기타 항목은 이름이 있어야 보낼 수 있다
  const canSave =
    entered.length > 0 &&
    entered.every(r => r.item !== 'OTHER' || r.label.trim());

  const save = async () => {
    setSaving(true);
    setSaveError(undefined);
    const items: ExpenseInput[] = entered.map(r => ({
      item: r.item,
      ...(r.item === 'OTHER' && { label: r.label.trim() }),
      amount: { amount: parseAmount(r.amount)!, currency },
    }));
    try {
      await saveExpenses(
        tripId,
        basis === 'total' ? 'TOTAL' : 'PER_PERSON',
        items,
      );
      navigation.replace('ExpenseReport', { tripId });
    } catch (e) {
      // 항목 수·이름 길이 등 서버 검사에 걸리면 첫 사유를 보여준다
      setSaveError(
        e instanceof ApiError && e.fields[0]
          ? e.fields[0].reason
          : t('auth.networkError'),
      );
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TripSummaryCard
          trip={trip}
          right={<Badge label={t('expense.completed')} tone="muted" />}
        />

        <View style={styles.intro}>
          <Text style={styles.heading}>{t('expense.heading')}</Text>
          <Text style={[typography.bodyBase, { color: colors.text.muted }]}>
            {t('expense.description')}
          </Text>
        </View>

        <BasisToggle value={basis} onChange={changeBasis} partySize={party} />

        <View style={styles.list}>
          {rows.map(row => (
            <ExpenseRow
              key={row.key}
              row={row}
              estimate={sheet.estimates.find(e => e.item === row.item)?.[basis]}
              currency={currency}
              onChange={patch => update(row.key, patch)}
              onRemove={() => removeRow(row.key)}
            />
          ))}

          <Pressable
            onPress={addOther}
            style={styles.addButton}
            accessibilityRole="button"
          >
            <PlusCircleIcon width={15} height={15} color={colors.text.label} />
            <Text style={[typography.bodyBase, styles.addText]}>
              {t('expense.addOther')}
            </Text>
          </Pressable>

          <View style={styles.info}>
            <EffectIcon width={20} height={20} color={colors.brand.primary} />
            <Text
              style={[
                typography.bodySubtle,
                styles.flex,
                { color: colors.text.muted },
              ]}
            >
              {t('expense.tip')}
            </Text>
          </View>
        </View>

        <ExpenseSummary
          sum={sum}
          currency={currency}
          estimate={sheet.estimateTotal[basis]}
          budget={sheet.budget?.[basis]}
        />
        {saveError && (
          <Text
            style={[typography.bodySubtle, { color: colors.text.negative }]}
          >
            {saveError}
          </Text>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          label={t('expense.createReport')}
          onPress={save}
          disabled={!canSave || saving}
          icon={EffectIcon}
          shadow
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface.base },
  content: { gap: 20, padding: spacing.screenPadding },
  flex: { flex: 1 },
  intro: { gap: 5 },
  heading: { ...typography.titleStrong, color: colors.text.base },
  list: { gap: 16 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.surface.subtle,
  },
  addText: { fontFamily: fontFamily.medium, color: colors.text.label },
  info: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.surface.base,
  },
  footer: {
    padding: 16,
    backgroundColor: colors.surface.default,
    ...shadow.bottomBar,
  },
});
