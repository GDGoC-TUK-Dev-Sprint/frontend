import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import CalendarIcon from '../../assets/icons/calendar.svg';
import CheckIcon from '../../assets/icons/check.svg';
import PinIcon from '../../assets/icons/pin-drop.svg';
import WalkIcon from '../../assets/icons/walk.svg';
import Button from '../../components/Button';
import type { RecommendedPlace } from '../../api/chat';
import { categoryLabel, toPhoto } from '../../api/trips';
import { colors, radius, shadow, typography } from '../../theme/tokens';
import { addErrorKey } from './errorText';
import type { AddView } from './useChat';

const distanceText = (m: number) =>
  m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`;

// Figma 「05 챗봇」 추천 장소 카드. 평점·가격대·예약·대기시간은 출처가 없어 두지 않는다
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
  const photo = toPhoto(place.image);
  const [firstTag, ...moreTags] = item.tags;
  // R-K11: Type3 사진은 자르지 않고 글자도 올리지 않는다. 기준 위치를 사진 아래 첫 줄로 내린다
  const type3 = photo?.copyright === 'Type3';

  const referencePill = reference && (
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
  );

  return (
    <View style={styles.card}>
      <View style={styles.photo}>
        {photo && (
          <Image
            source={photo.source}
            resizeMode={type3 ? 'contain' : 'cover'}
            style={StyleSheet.absoluteFill}
          />
        )}
        {!type3 && <View style={styles.onPhoto}>{referencePill}</View>}
      </View>
      <View style={styles.body}>
        {type3 && reference && (
          <View style={styles.underPhoto}>{referencePill}</View>
        )}
        <View style={styles.top}>
          <View style={styles.titles}>
            <Text style={[typography.bodySubtle, { color: colors.text.muted }]}>
              {categoryLabel(place)}
            </Text>
            <Text style={styles.name}>{place.name}</Text>
          </View>
          {firstTag && <Tag label={firstTag} />}
        </View>
        <Text style={[typography.bodyBase, styles.summary]}>
          {item.summary}
        </Text>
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
              // 시안의 일정 추가 버튼: 높이 42에 글자는 compact와 같은 14 Regular
              size="compact"
              style={styles.add}
              icon={CalendarIcon}
              iconPosition="left"
            />
          )}
          {(add.kind === 'inTrip' || add.kind === 'added') && (
            <View style={styles.done}>
              <CheckIcon width={20} height={20} color={colors.brand.primary} />
              <Text style={[typography.bodyStrong, styles.doneText]}>
                {add.kind === 'inTrip'
                  ? t('chatbot.inTrip', { day: add.dayNumber })
                  : t('chatbot.added', { day: add.dayNumber })}
              </Text>
            </View>
          )}
          {add.kind === 'button' && add.errorCode && (
            <Text style={[typography.bodySubtle, styles.error]}>
              {t(addErrorKey(add.errorCode))}
            </Text>
          )}
          {add.kind === 'blocked' && (
            <Text style={[typography.bodySubtle, styles.error]}>
              {t(addErrorKey(add.code))}
            </Text>
          )}
        </View>
      </View>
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
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    borderRadius: radius.cardLarge,
    backgroundColor: colors.surface.default,
    ...shadow.card,
  },
  photo: { height: 144, backgroundColor: colors.surface.subtle },
  body: { padding: 16 },
  reference: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 9999,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
  },
  onPhoto: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    alignItems: 'flex-start',
  },
  underPhoto: { alignItems: 'flex-start', marginBottom: 10 },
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
  actions: { gap: 10, marginTop: 18 },
  add: { height: 42 },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: radius.cardSmall,
    backgroundColor: colors.brand.surfaceSubtle,
  },
  doneText: { color: colors.brand.primary },
  error: { color: colors.text.negative },
});
