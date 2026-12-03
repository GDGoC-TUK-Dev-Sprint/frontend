import React from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import ImageCredit from '../components/ImageCredit';
import ArrowRightIcon from '../assets/icons/arrow-right.svg';
import ChatIcon from '../assets/icons/chat.svg';
import ChevronSmallIcon from '../assets/icons/chevron-small.svg';
import TicketIcon from '../assets/icons/ticket.svg';
import { ApiError } from '../api/client';
import { deleteTrip } from '../api/trips';
import { mockFeaturedCourse } from '../mocks';
import type { MainTabParamList } from '../navigation/MainTabs';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useTrip } from '../trips/TripContext';
import { colors, fontFamily, spacing, typography } from '../theme/tokens';
import { EmptyTrip, TripTicket } from './home/TripTicket';
import { useCurrentTrip } from './home/useCurrentTrip';

// 탭 화면이지만 조건 입력(루트 스택)으로도 이동한다
type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

// Figma 「01 메인」·「01a 초기 메인」. 여행은 서버에서 받고, 추천 코스 배너는 아직 src/mocks 더미
export default function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { trip, setTrip } = useTrip();
  useCurrentTrip();

  // 확인 창을 띄운 뒤 서버에서 지운다. 서버에 이미 없으면(404) 앱에서도 지운다
  const confirmDelete = () =>
    Alert.alert(t('home.deleteTitle'), t('home.deleteMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('home.deleteConfirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            if (trip?.tripId) await deleteTrip(trip.tripId);
            setTrip(null);
          } catch (e) {
            if (e instanceof ApiError && e.status === 404) setTrip(null);
            else Alert.alert(t('auth.networkError'));
          }
        },
      },
    ]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <View style={styles.introText}>
          <Text style={styles.heading}>{t('home.heading')}</Text>
          <Text style={styles.description} lineBreakStrategyIOS="hangul-word">
            {t('home.description')}
          </Text>
        </View>

        <View style={styles.featured}>
          <View style={styles.banner}>
            <Image
              source={mockFeaturedCourse.image}
              style={styles.bannerImage}
            />
            <View style={styles.bannerGradient} />
          </View>
          <View style={styles.bannerFooter}>
            <View style={styles.flex}>
              <Text style={styles.bannerTitle}>{mockFeaturedCourse.title}</Text>
              <Text style={styles.bannerDescription}>
                {mockFeaturedCourse.description}
              </Text>
            </View>
            {/* TODO: 코스 상세 화면이 없어 「자세히」는 동작 없음 */}
            <Pressable style={styles.more} accessibilityRole="button">
              <Text style={styles.moreText}>{t('home.detail')}</Text>
              <ChevronSmallIcon
                width={4.933}
                height={8}
                color={colors.text.base}
              />
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.chatCard}>
        <View style={styles.chatIcon}>
          <ChatIcon width={24} height={24} color={colors.surface.default} />
        </View>
        <View style={styles.flex}>
          <Text style={[typography.bodySubtle, { color: colors.text.base }]}>
            {t('home.chatTitle')}
          </Text>
          <Text style={[typography.captionBase, { color: colors.text.subtle }]}>
            {t('home.chatSubtitle')}
          </Text>
        </View>
        <Button
          label={t('home.chatStart')}
          onPress={() => navigation.navigate('Chatbot')}
          variant="outline"
          size="small"
          icon={ArrowRightIcon}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.row}>
            <TicketIcon
              width={16.667}
              height={13.333}
              color={colors.brand.primary}
            />
            <Text style={styles.sectionTitle}>{t('home.myTrips')}</Text>
          </View>
          {/* TODO: 이전·예정 여행 목록 화면(F12-6)이 없어 동작 없음 */}
          <Pressable style={styles.viewAll} accessibilityRole="button">
            <Text style={styles.viewAllText}>{t('home.viewAll')}</Text>
            <ChevronSmallIcon
              width={4.625}
              height={7.5}
              color={colors.text.secondary}
            />
          </Pressable>
        </View>

        {trip ? (
          <TripTicket
            trip={trip}
            // 동선을 아직 만들지 않은 여행은 장소 선택으로 이어서 간다
            onViewSchedule={() =>
              navigation.navigate(trip.days ? 'Plan' : 'PlaceSelect')
            }
            onViewMap={() => navigation.navigate('Map')}
            onDelete={confirmDelete}
          />
        ) : (
          <EmptyTrip onStart={() => navigation.navigate('TripCondition')} />
        )}
      </View>

      {/* R-C52 출처 표시 */}
      <ImageCredit align="right" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface.base },
  content: { gap: spacing.sectionGap, padding: spacing.screenPadding },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  intro: { gap: 12, paddingTop: 8 },
  introText: { gap: 6 },
  heading: { ...typography.titleStrong, color: colors.text.strong }, // Figma 값
  description: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },

  featured: { gap: 10 },
  banner: {
    height: 192,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.surface.default,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
  },
  bannerImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  bannerGradient: {
    ...StyleSheet.absoluteFill,
    backgroundImage:
      'linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.2) 50%, rgba(0,0,0,0))',
  },
  bannerFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bannerTitle: { ...typography.titleBase, color: colors.text.base },
  bannerDescription: { ...typography.bodySubtle, color: colors.text.muted },
  // Figma는 배경 블러(2px)가 있지만 RN에 backdrop 블러가 없어 반투명 배경만 둔다
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  moreText: { ...typography.bodySubtle, color: colors.text.base },

  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.surface.subtle,
  },
  chatIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.primary,
  },

  section: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    lineHeight: 27,
    letterSpacing: -0.45,
    color: colors.text.emphasis,
  },
  viewAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  viewAllText: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    lineHeight: 19.5,
    color: colors.text.secondary,
  },
});
