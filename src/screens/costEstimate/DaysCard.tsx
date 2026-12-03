import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import CalendarIcon from '../../assets/icons/cost-calendar.svg';
import type { CostBreakdown } from '../../api/trips';
import { colors, typography } from '../../theme/tokens';
import { formatMonthDay, parseDate } from '../../utils/date';
import { formatRange } from '../../utils/money';
import { CardCount, CardHeader, FIGMA, shared } from './shared';

type Day = CostBreakdown['days'][number];

// 일자별 예상 지출. 가장 많이 쓰는 날(highest)은 파랗게 강조한다
export default function DaysCard({ days }: { days: Day[] }) {
  const { t } = useTranslation();
  return (
    <View style={[shared.card, styles.daysCard]}>
      <CardHeader
        icon={<CalendarIcon width={13.5} height={15} />}
        title={t('cost.daysTitle')}
        right={
          <CardCount label={t('cost.daysCount', { count: days.length })} />
        }
      />
      {days.map(d => (
        <DayRow key={d.dayNumber} day={d} />
      ))}
    </View>
  );
}

function DayRow({ day }: { day: Day }) {
  const { t, i18n } = useTranslation();
  const peak = day.highest;
  return (
    <View style={[styles.day, peak && styles.dayPeak]}>
      <View style={shared.row}>
        <View style={shared.titleRow}>
          <View style={[styles.dayNumber, peak && styles.dayNumberPeak]}>
            <Text
              style={[
                typography.captionBase,
                { color: peak ? colors.surface.default : colors.text.base },
              ]}
            >
              {day.dayNumber}
            </Text>
          </View>
          <Text style={[typography.bodyBase, { color: FIGMA.title }]}>
            {t('plan.dayTab', { day: day.dayNumber })}
          </Text>
          {peak ? (
            <View style={styles.peakTag}>
              <Text
                style={[
                  typography.captionBase,
                  { color: colors.text.negative },
                ]}
              >
                {t('cost.peak')}
              </Text>
            </View>
          ) : (
            <Text
              style={[typography.bodySubtle, { color: colors.text.subtle }]}
            >
              {formatMonthDay(parseDate(day.date), i18n.language)}
            </Text>
          )}
        </View>
        <Text
          style={[
            typography.bodyBase,
            { color: peak ? colors.brand.primary : FIGMA.title },
          ]}
        >
          {formatRange(day.amount)}
        </Text>
      </View>
      <View style={[styles.chips, peak && styles.chipsPeak]}>
        {day.items.map(item => (
          <View key={item.item} style={styles.chip}>
            <Text
              style={[
                typography.captionBase,
                { color: peak ? colors.brand.primary : colors.text.muted },
              ]}
            >
              {`${t(`cost.items.${item.item}`)} ${formatRange(item.amount)}`}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  daysCard: { borderColor: FIGMA.dayBorder, borderRadius: 20 },
  day: {
    gap: 10,
    padding: 13,
    borderWidth: 1,
    borderColor: FIGMA.dayBorder,
    borderRadius: 12,
    backgroundColor: FIGMA.inner,
  },
  dayPeak: { borderColor: FIGMA.peakBorder, backgroundColor: FIGMA.peakBg },
  dayNumber: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    borderRadius: 999,
    backgroundColor: colors.surface.default,
  },
  dayNumberPeak: { borderWidth: 0, backgroundColor: colors.brand.primary },
  peakTag: {
    height: 26,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: colors.surface.negativeSoft,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 9,
    borderTopWidth: 1,
    borderColor: colors.surface.subtle,
  },
  chipsPeak: { borderColor: '#D9E6FE' }, // Figma 값
  chip: {
    height: 26,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: colors.surface.default,
  },
});
