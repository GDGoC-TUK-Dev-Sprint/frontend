import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import CalendarIcon from '../../assets/icons/calendar.svg';
import CheckIcon from '../../assets/icons/check.svg';
import PinIcon from '../../assets/icons/pin-drop.svg';
import WalkIcon from '../../assets/icons/walk.svg';
import Button from '../../components/Button';
import type { RecommendedPlace } from '../../api/chat';
import { categoryLabel } from '../../api/trips';
import { colors, radius, shadow, typography } from '../../theme/tokens';
import { addErrorKey } from './errorText';
import type { AddView } from './useChat';

const distanceText = (m: number) =>
  m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`;

// Figma 「05 챗봇」 추천 장소 카드(이미지 없는 버전). 평점·가격대·예약·대기시간은 출처가 없어 두지 않는다
export default function RecommendedPlaceCard({
  item,
  add,
  onDetail,
  onAdd,
}: {
  item: RecommendedPlace;
  add: AddView;
  onDetail: () => void;
  onAdd: () => void;
}) {
  const { t } = useTranslation();
  const { place, reference } = item;
  const [firstTag, ...moreTags] = item.tags;

  const errorCode =
    add.kind === 'button'
      ? add.errorCode
      : add.kind === 'blocked'
      ? add.code
      : undefined;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.titles}>
          <Text style={[typography.bodySubtle, { color: colors.text.muted }]}>
            {categoryLabel(place)}
          </Text>
          <Text style={styles.name}>{place.name}</Text>
        </View>
        {firstTag && <Tag label={firstTag} />}
      </View>
      {reference && (
        <View style={styles.reference}>
          {reference.walkMinutes !== null ? <WalkIcon /> : <PinIcon />}
          <Text style={[typography.captionBase, styles.referenceText]}>
            {reference.walkMinutes !== null
              ? t('chatbot.walkFrom', {
                  label: reference.label,
                  minutes: reference.walkMinutes,
                })
              : t('chatbot.distanceFrom', {
                  label: reference.label,
                  distance: distanceText(reference.distanceM),
                })}
          </Text>
        </View>
      )}
      <Text style={[typography.bodyBase, styles.summary]}>{item.summary}</Text>
      {moreTags.length > 0 && (
        <View style={styles.tags}>
          {moreTags.map(tag => (
            <Tag key={tag} label={tag} />
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <Button
          label={t('chatbot.detail')}
          onPress={onDetail}
          variant="secondary"
          size="compact"
          style={styles.detail}
        />
        {add.kind === 'button' && (
          <Button
            label={
              add.busy
                ? t('chatbot.adding')
                : t('chatbot.addToDay', { day: add.dayNumber })
            }
            onPress={onAdd}
            disabled={add.busy}
            size="compact"
            style={styles.add}
            icon={CalendarIcon}
            iconPosition="left"
          />
        )}
        {(add.kind === 'inTrip' || add.kind === 'added') && (
          <View style={[styles.add, styles.done]}>
            <CheckIcon width={20} height={20} color={colors.brand.primary} />
            <Text style={[typography.bodyStrong, styles.doneText]}>
              {add.kind === 'inTrip'
                ? t('chatbot.inTrip', { day: add.dayNumber })
                : t('chatbot.added', { day: add.dayNumber })}
            </Text>
          </View>
        )}
      </View>
      {errorCode && (
        <Text style={[typography.bodySubtle, styles.error]}>
          {t(addErrorKey(errorCode))}
        </Text>
      )}
    </View>
  );
}

// Figma 「Tag」: 장소 추천 이유 한 마디
function Tag({ label }: { label: string }) {
  return (
    <View style={styles.tag}>
      <Text style={[typography.captionBase, { color: colors.text.muted }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    borderRadius: radius.cardLarge,
    backgroundColor: colors.surface.default,
    ...shadow.card,
  },
  reference: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  referenceText: { flexShrink: 1, color: colors.text.label },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  titles: { flex: 1, gap: 5.5, paddingTop: 2.5 },
  name: { ...typography.titleBase, lineHeight: 24, color: colors.text.label },
  tag: {
    justifyContent: 'center',
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: colors.surface.subtle,
  },
  summary: { marginTop: 10, color: colors.text.muted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 18 },
  detail: { flex: 1 },
  // 시안(폭 390)에서는 반반이다. 좁은 화면에서 글자가 줄바꿈되지 않게 내용만큼 넓어진다
  add: { minWidth: '49%', maxWidth: '70%' },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radius.cardSmall,
    backgroundColor: colors.brand.surfaceSubtle,
  },
  doneText: { flexShrink: 1, color: colors.brand.primary },
  error: { marginTop: 10, color: colors.text.negative },
});
