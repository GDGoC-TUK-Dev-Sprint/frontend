import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../api/client';
import { listTrips, endTrip, type TripListItem } from '../api/trips';
import { listFavorites, setFavorite } from '../api/places';
import { withdraw } from '../api/auth';
import type { RootStackParamList } from '../navigation/RootNavigator';
import ChevronRightIcon from '../assets/icons/chevron-right.svg';
import { useAuth } from '../auth/AuthContext';
import HeartIcon from '../assets/icons/heart.svg';
import ImageCredit from '../components/ImageCredit';
import LanguageCurrencySheet from '../components/LanguageCurrencySheet';
import { useCurrency } from '../settings/preferences';
import { colors, fontFamily, spacing, typography } from '../theme/tokens';

// Figma 「12 마이페이지」 (spec F12)
// 찜(API 13·15)은 최근 3장 미리보기, 이전 여행(17), 여행 종료하기(33), 로그아웃(5), 회원 탈퇴(7)
// TODO: 찜 "전체보기"는 이동할 화면이 시안에 없어 넣지 않았다. 지출 리포트 카드는 끝나지 않은 확정 여행이 있을 때만 보인다
// 이전 여행(GET /api/trips?period=PAST)을 누르면 지출 입력, 이미 입력했으면 리포트로 간다
export default function MyPageScreen() {
  const { t, i18n } = useTranslation();
  const { profile, signOut } = useAuth();
  const currency = useCurrency();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [pastTrips, setPastTrips] = useState<TripListItem[]>([]);
  const [currentTrip, setCurrentTrip] = useState<TripListItem>();
  const [favorites, setFavorites] = useState<
    Awaited<ReturnType<typeof listFavorites>>
  >({ items: [], totalCount: 0 });

  const load = useCallback(() => {
    // 못 받으면 빈 상태로 둔다
    listTrips('PAST')
      .then(res => setPastTrips(res.items))
      .catch(() => {});
    listTrips('CURRENT')
      .then(res => setCurrentTrip(res.items[0]))
      .catch(() => {});
    listFavorites()
      .then(setFavorites)
      .catch(() => {});
  }, []);

  // 탭을 다시 열 때마다 받는다 (지출을 저장하면 리포트로, 찜을 바꾸면 목록이 바뀐다)
  // 이 화면에서 언어를 바꿔도 이름을 새 언어로 다시 받는다
  const focused = useIsFocused();
  useEffect(() => {
    if (focused) load();
  }, [focused, load, i18n.language]);

  // 하트를 누르면 화면에서 먼저 빼고, 실패하면 다시 받는다 (F12-3)
  const unfavorite = (placeId: number) => {
    setFavorites(prev => ({
      items: prev.items.filter(i => i.place.placeId !== placeId),
      totalCount: prev.totalCount - 1,
    }));
    setFavorite(String(placeId), false).catch(load);
  };

  const confirmEnd = () =>
    currentTrip &&
    Alert.alert(t('myPage.endTripTitle'), t('myPage.endTripMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('myPage.endTripConfirm'),
        onPress: () =>
          endTrip(currentTrip.tripId)
            .then(load)
            .catch(e =>
              // 서버는 진행 중인 확정 여행만 종료한다 (시작 전·시작일 당일이면 400)
              Alert.alert(
                t(
                  e instanceof ApiError && e.code === 'INVALID_REQUEST'
                    ? 'myPage.endTripNotOngoing'
                    : 'auth.networkError',
                ),
              ),
            ),
      },
    ]);

  const confirmWithdraw = () =>
    Alert.alert(t('myPage.withdrawTitle'), t('myPage.withdrawMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('myPage.withdraw'),
        style: 'destructive',
        onPress: () =>
          withdraw()
            .then(signOut)
            .catch(() => Alert.alert(t('auth.networkError'))),
      },
    ]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>{t('tabs.myPage')}</Text>

      <View style={[styles.card, styles.profile]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile?.name ?? '?').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.gap2}>
          <Text style={styles.title}>{profile?.name ?? '-'}</Text>
          <Text style={styles.sub}>
            {t(
              profile?.method === 'GOOGLE'
                ? 'myPage.googleLogin'
                : 'myPage.idLogin',
            )}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.row6}>
            <Text style={styles.title}>{t('myPage.favorites')}</Text>
            <Text style={styles.count}>{favorites.totalCount}</Text>
          </View>
        </View>
        {favorites.items.length === 0 ? (
          <Text style={styles.empty}>{t('myPage.noFavorites')}</Text>
        ) : (
          <>
            <View style={styles.favRow}>
              {favorites.items.map(({ place }) => (
                <Pressable
                  key={place.placeId}
                  style={styles.favItem}
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('PlaceDetail', {
                      placeId: String(place.placeId),
                    })
                  }
                >
                  <View style={styles.favPhoto}>
                    {place.image && (
                      <Image
                        source={{
                          uri: place.image.thumbnailUrl ?? place.image.url,
                        }}
                        // 제1유형+변경금지(TYPE3)는 자르지 않고 원본 비율로 둔다 (R-K11)
                        resizeMode={
                          place.image.license === 'TYPE3' ? 'contain' : 'cover'
                        }
                        style={styles.favImage}
                      />
                    )}
                    <Pressable
                      style={styles.favHeart}
                      hitSlop={8}
                      accessibilityRole="button"
                      onPress={() => unfavorite(place.placeId)}
                    >
                      <HeartIcon
                        width={16}
                        height={16}
                        color={colors.text.negative}
                        fill={colors.text.negative}
                      />
                    </Pressable>
                  </View>
                  <Text style={styles.favName} numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Text style={styles.favCategory} numberOfLines={1}>
                    {place.category.name}
                  </Text>
                </Pressable>
              ))}
            </View>
            <ImageCredit align="right" />
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>{t('myPage.pastTrips')}</Text>
        {pastTrips.length === 0 ? (
          <Text style={styles.empty}>{t('myPage.noPastTrips')}</Text>
        ) : (
          pastTrips.map(trip => (
            <Row
              key={trip.tripId}
              label={trip.title ?? trip.ticketNo}
              value={t(
                trip.expenseSaved
                  ? 'expense.viewReport'
                  : 'expense.writeExpense',
              )}
              onPress={() =>
                navigation.navigate(
                  trip.expenseSaved ? 'ExpenseReport' : 'ExpenseInput',
                  { tripId: trip.tripId },
                )
              }
            />
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>{t('myPage.settings')}</Text>
        <Row
          label={t('myPage.languageCurrency')}
          value={`${t('language.current')} · ${currency}`}
          onPress={() => setSettingsOpen(true)}
        />
      </View>

      {currentTrip && (
        <View style={styles.card}>
          <Text style={styles.title}>{t('myPage.expenseReport')}</Text>
          <Row label={t('myPage.endTrip')} onPress={confirmEnd} />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.title}>{t('myPage.account')}</Text>
        <Row label={t('myPage.logout')} onPress={signOut} />
        <Row label={t('myPage.withdraw')} negative onPress={confirmWithdraw} />
      </View>
      <LanguageCurrencySheet
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </ScrollView>
  );
}

function Row({
  label,
  value,
  negative,
  onPress,
}: {
  label: string;
  value?: string;
  negative?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={styles.row}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
    >
      <Text
        style={[
          typography.bodyBase,
          { color: negative ? colors.text.negative : colors.text.base },
        ]}
      >
        {label}
      </Text>
      <View style={styles.row6}>
        {value && <Text style={styles.value}>{value}</Text>}
        <ChevronRightIcon width={16} height={16} color={colors.text.muted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface.base },
  content: {
    gap: 14,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: 12,
    paddingBottom: 24,
  },
  pageTitle: { ...typography.titleBase, color: colors.text.base },
  card: {
    gap: 4,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    backgroundColor: colors.surface.default,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.surfaceSubtle,
  },
  // Figma는 Noto Sans KR Bold. 앱 폰트(Pretendard)로 맞춤
  avatarText: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.brand.primary,
  },
  gap2: { gap: 2 },
  title: { ...typography.titleBase, color: colors.text.base },
  sub: { ...typography.bodySubtle, color: colors.text.subtle },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.brand.primary,
  },
  empty: {
    ...typography.bodySubtle,
    color: colors.text.subtle,
    paddingVertical: 10,
  },
  favRow: { flexDirection: 'row', gap: 10, paddingTop: 8 },
  favItem: { flex: 1, gap: 2 },
  favPhoto: {
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface.subtle,
  },
  favImage: { width: '100%', height: '100%' },
  favHeart: { position: 'absolute', top: 6, right: 6 },
  favName: {
    ...typography.bodySubtle,
    color: colors.text.base,
    paddingTop: 4,
  },
  favCategory: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.text.caption,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  value: { ...typography.bodySubtle, color: colors.text.muted },
});
