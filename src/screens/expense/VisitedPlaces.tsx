import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import HeartIcon from '../../assets/icons/heart.svg';
import ImageCredit from '../../components/ImageCredit';
import { listFavorites, setFavorite } from '../../api/places';
import { getTripDay, type PlaceSummary } from '../../api/trips';
import { colors, fontFamily, typography } from '../../theme/tokens';

// 지출 리포트 아래 「다녀온 장소」: 여행한 장소 중 좋았던 곳에 하트를 눌러 찜한다 (API 22 일자 일정, 13·14·15 찜)
// 찜 여부는 일자 응답에 없어 찜 목록(API 13)과 장소 ID로 맞춘다
// ponytail: 찜 목록은 한 번에 50개(서버 최대)만 받는다. 찜이 50개를 넘으면 오래된 찜이 빈 하트로 보인다. 일자 응답에 찜 여부가 생기면 그것으로 바꾼다
const FAVORITE_PAGE_SIZE = 50;

async function loadVisited(tripId: number, days: number) {
  const [dayList, favorites] = await Promise.all([
    Promise.all(
      Array.from({ length: days }, (_, i) => getTripDay(tripId, i + 1)),
    ),
    listFavorites(FAVORITE_PAGE_SIZE),
  ]);
  // 같은 장소가 여러 번 나와도 한 번만 보여준다. 일자·방문 순서를 그대로 둔다
  const seen = new Set<number>();
  const places: PlaceSummary[] = [];
  for (const day of dayList) {
    for (const item of day.items) {
      if (!seen.has(item.place.placeId)) {
        seen.add(item.place.placeId);
        places.push(item.place);
      }
    }
  }
  const liked = new Set(favorites.items.map(f => f.place.placeId));
  return { places, liked };
}

export default function VisitedPlaces({
  tripId,
  days,
}: {
  tripId: number;
  days: number;
}) {
  const { t } = useTranslation();
  const [places, setPlaces] = useState<PlaceSummary[]>();
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    loadVisited(tripId, days)
      .then(res => {
        setPlaces(res.places);
        setLiked(res.liked);
      })
      .catch(() => setFailed(true));
  }, [tripId, days]);
  useEffect(load, [load]);

  // 화면에서 먼저 바꾸고, 실패하면 되돌린다 (마이페이지 찜과 같은 방식)
  const toggle = (placeId: number) => {
    const next = !liked.has(placeId);
    const apply = (on: boolean) =>
      setLiked(prev => {
        const copy = new Set(prev);
        if (on) copy.add(placeId);
        else copy.delete(placeId);
        return copy;
      });
    apply(next);
    setFavorite(String(placeId), next).catch(() => apply(!next));
  };

  if (failed) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>{t('expense.visitedPlaces')}</Text>
        <Text style={styles.hint}>{t('auth.networkError')}</Text>
        <Pressable
          onPress={load}
          accessibilityRole="button"
          style={styles.retry}
        >
          <Text style={styles.retryText}>{t('common.retry')}</Text>
        </Pressable>
      </View>
    );
  }
  // 받는 동안과 장소가 없을 때는 구역을 그리지 않는다
  if (!places || places.length === 0) {
    return null;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('expense.visitedPlaces')}</Text>
      <Text style={styles.hint}>{t('expense.visitedPlacesHint')}</Text>
      <View>
        {places.map(place => {
          const on = liked.has(place.placeId);
          const uri = place.image?.thumbnailUrl ?? place.image?.url;
          return (
            <View key={place.placeId} style={styles.row}>
              <View style={styles.photo}>
                {uri && (
                  <Image
                    source={{ uri }}
                    // 제1유형+변경금지(TYPE3)는 자르지 않고 원본 비율로 둔다 (R-K11)
                    resizeMode={
                      place.image?.license === 'TYPE3' ? 'contain' : 'cover'
                    }
                    style={styles.image}
                  />
                )}
              </View>
              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                  {place.name}
                </Text>
                <Text style={styles.category} numberOfLines={1}>
                  {place.category.name}
                </Text>
              </View>
              <Pressable
                onPress={() => toggle(place.placeId)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={place.name}
                style={styles.heart}
              >
                <HeartIcon
                  width={24}
                  height={24}
                  color={on ? colors.text.negative : colors.text.muted}
                  fill={on ? colors.text.negative : 'none'}
                />
              </Pressable>
            </View>
          );
        })}
      </View>
      {places.some(p => p.image) && <ImageCredit align="right" />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 4,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    backgroundColor: colors.surface.default,
  },
  title: { ...typography.titleBase, color: colors.text.base },
  hint: { ...typography.bodySubtle, color: colors.text.subtle },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
  },
  photo: {
    width: 56,
    height: 56,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface.subtle,
  },
  image: { width: '100%', height: '100%' },
  info: { flex: 1, gap: 2 },
  name: { ...typography.bodyStrong, color: colors.text.base },
  category: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.text.caption,
  },
  heart: { padding: 4 },
  retry: { alignSelf: 'flex-start', paddingVertical: 8 },
  retryText: { ...typography.bodySubtle, color: colors.brand.primary },
});
