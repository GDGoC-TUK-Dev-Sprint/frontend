import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Chip from '../components/Chip';
import Pagination from '../components/Pagination';
import PlaceCard from '../components/PlaceCard';
import StateView from '../components/StateView';
import TextField from '../components/TextField';
import ImageCredit from '../components/ImageCredit';
import ArrowForwardIcon from '../assets/icons/arrow-forward.svg';
import ChatIcon from '../assets/icons/chat.svg';
import EffectIcon from '../assets/icons/effect.svg';
import WarningIcon from '../assets/icons/warning.svg';
import { ApiError } from '../api/client';
import { addTripItem, createRoute } from '../api/trips';
import type { Candidate } from '../mocks';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useTrip } from '../trips/TripContext';
import { colors, shadow, spacing, typography } from '../theme/tokens';
import { detailParams } from './chatbot/detailParams';
import { useChat } from './chatbot/useChat';
import ChatSheet from './placeSelect/ChatSheet';
import ConditionCard from './placeSelect/ConditionCard';
import PickedSheet from './placeSelect/PickedSheet';
import { PAGE_SIZE, useCandidates } from './placeSelect/useCandidates';

type Props = NativeStackScreenProps<RootStackParamList, 'PlaceSelect'>;

// Figma 「02c 장소 선택」 (spec F2). 후보 목록·검색·담기 상태는 placeSelect/useCandidates
export default function PlaceSelectScreen({ navigation, route }: Props) {
  const addToDay = route.params?.addToDay; // 있으면 만든 동선의 그 일자에 장소만 더한다
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { trip, setTrip } = useTrip();
  const focused = useIsFocused();
  const {
    conditionKey,
    query,
    search,
    themeCode,
    selectTheme,
    page,
    setPage,
    totalPages,
    result,
    items: pageItems,
    loadFailed,
    picked,
    newPicks,
    isPicked,
    togglePick: pick,
    isScheduled,
    routeSync,
    syncRoute,
    routeCreated,
  } = useCandidates(trip, focused);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // 담은 장소를 바꾸면 이전 오류 문구는 더 맞지 않는다
  const togglePick: typeof pick = place => {
    setSubmitError(null);
    pick(place);
  };
  // 시트를 닫아도 대화가 남게 화면이 들고 있는다
  const chat = useChat();
  // 조건이 바뀌면 담은 장소처럼 대화도 비운다. 옛 기간에만 여는 행사를 담지 않게
  const { reset } = chat;
  useEffect(() => reset(), [conditionKey, reset]);
  const [sheet, setSheet] = useState<'chat' | 'picked' | null>(null);
  const tripId = trip?.tripId;

  if (!trip || !tripId) {
    return <StateView type="empty" message={t('placeSelect.noTrip')} />;
  }

  const themes = trip.themes;
  const guide = result?.guide;
  const range = guide
    ? { min: guide.recommendedMin, max: guide.recommendedMax }
    : { min: 0, max: 0 };

  // 추천 이유 코드를 화면 문구로: "쇼핑 테마", "숙소 가까움"
  const reasonLabel = (code: string, place: Candidate) =>
    code === 'NEAR_STAY'
      ? t('placeSelect.reasonNearStay')
      : t('placeSelect.reasonTheme', {
          name: place.category.split(' · ')[0],
        });

  // 담은 장소로 동선을 만들고(POST .../route), 일자 목록·제목을 여행에 넣은 뒤 동선 화면으로 간다
  const makeRoute = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await createRoute(
        tripId,
        picked.map(p => Number(p.placeId)),
      );
      const left = res.unscheduled.map(u => String(u.place.placeId));
      routeCreated(picked.map(p => p.placeId).filter(id => !left.includes(id)));
      setTrip({
        ...trip,
        title: res.trip.title ?? trip.title,
        titleEdited: !res.trip.title && trip.titleEdited,
        days: res.days.map(({ dayNumber, date }) => ({ dayNumber, date })),
        route: {
          thumbnail: picked[0]?.photo?.source,
          thumbnailLabel: picked[0]?.name ?? '',
          stops: picked.map(p => p.name),
        },
      });
      // TODO: 동선에 넣지 못한 장소(unscheduled) 안내는 시안에 없어 이름만 알린다
      if (res.unscheduled.length) {
        setSubmitError(
          t('placeSelect.unscheduled', {
            names: res.unscheduled.map(u => u.place.name).join(', '),
          }),
        );
      }
      setSubmitting(false);
      navigation.navigate('Route');
    } catch (e) {
      setSubmitError(
        t(
          e instanceof ApiError && e.code === 'TOO_MANY_PLACES'
            ? 'placeSelect.tooManyPlaces'
            : 'auth.networkError',
        ),
      );
      setSubmitting(false);
    }
  };

  // 계획 확인의 「장소 추가」: 새로 담은 장소를 그 일자에 하나씩 넣는다 (POST .../days/{n}/items)
  // 동선을 다시 만들지 않으므로 이미 짠 순서와 식사 자리가 그대로 남는다
  const addPlaces = async () => {
    if (!addToDay) return;
    setSubmitting(true);
    setSubmitError(null);
    let failure: unknown;
    // 다른 일자에 이미 있는 장소(409)는 건너뛰고 나머지를 계속 넣는다. 하나가 막아 전부 멈추지 않게 한다
    const skipped: typeof newPicks = [];
    try {
      for (const p of newPicks) {
        try {
          await addTripItem(tripId, addToDay, Number(p.placeId));
        } catch (e) {
          if (e instanceof ApiError && e.code === 'PLACE_ALREADY_IN_TRIP') {
            skipped.push(p);
          } else {
            throw e;
          }
        }
      }
    } catch (e) {
      failure = e;
    }
    // 건너뛴 장소는 담은 장소에서 뺀다. 남겨 두면 버튼을 다시 눌러도 같은 오류만 난다
    skipped.forEach(pick);
    // 일자 목록을 새 배열로 바꿔 계획 확인과 담은 장소가 서버 일정을 다시 받게 한다. 일부만 들어갔어도 맞는다
    setTrip({ ...trip, days: trip.days?.map(d => ({ ...d })) });
    setSubmitting(false);
    if (!failure && !skipped.length) {
      navigation.goBack();
      return;
    }
    if (!failure) {
      setSubmitError(
        t('placeSelect.alreadyInTripNames', {
          names: skipped.map(p => p.name).join(', '),
        }),
      );
      return;
    }
    const code = failure instanceof ApiError ? failure.code : '';
    const known = {
      TRIP_COMPLETED: 'placeSelect.tripCompleted',
      PLACE_ALREADY_IN_TRIP: 'placeSelect.alreadyInTrip',
      DAY_PASSED: 'placeSelect.dayPassed',
      DAY_FULL: 'placeSelect.dayFull',
      PLACE_NOT_SELECTABLE: 'placeSelect.notSelectable',
    } as const;
    setSubmitError(t(known[code as keyof typeof known] ?? 'auth.networkError'));
  };

  return (
    <View style={styles.screen}>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.intro}>
            <Badge
              label={t('placeSelect.badge')}
              tone="highlight"
              icon={EffectIcon}
            />
            <Text style={styles.heading}>{t('placeSelect.title')}</Text>
            <Text style={[typography.bodySubtle, { color: colors.text.muted }]}>
              {t('placeSelect.description')}
            </Text>
          </View>

          {/* 「변경」: 지금 조건으로 채운 조건 입력을 열고 같은 여행을 고친다 (PUT /api/trips/{tripId}) */}
          <ConditionCard
            trip={trip}
            themes={themes}
            onChange={() => navigation.navigate('TripCondition', { tripId })}
          />

          <View style={styles.filters}>
            <TextField
              value={query}
              onChangeText={search}
              placeholder={t('placeSelect.searchPlaceholder')}
              clearLabel={t('common.clear')}
              search
              returnKeyType="search"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
            >
              <Chip
                label={t('placeSelect.all')}
                selected={!themeCode}
                onPress={() => selectTheme(undefined)}
              />
              {themes.map(theme => (
                <Chip
                  key={theme.code}
                  label={theme.name}
                  selected={themeCode === theme.code}
                  onPress={() => selectTheme(theme.code)}
                />
              ))}
            </ScrollView>
          </View>

          <View style={styles.info}>
            <WarningIcon width={20} height={20} color={colors.text.info} />
            <Text style={styles.infoText}>
              {t('placeSelect.recommendInfo', {
                days: guide?.days ?? trip.days?.length ?? 0,
                ...range,
              })}
            </Text>
          </View>

          {/* R-C52 출처 표시 */}
          <ImageCredit align="right" style={styles.credit} />

          <View style={styles.list}>
            {loadFailed && (
              <Text style={styles.empty}>{t('auth.networkError')}</Text>
            )}
            {!loadFailed && result && pageItems.length === 0 && (
              <Text style={styles.empty}>{t('placeSelect.empty')}</Text>
            )}
            {pageItems.map((place, index) => {
              const added = isPicked(place.placeId);
              // 검색 결과는 순위가 없다(rank null). 그때는 목록 순서를 보여준다
              const rank =
                result?.items[index]?.rank ??
                (page - 1) * PAGE_SIZE + index + 1;
              return (
                <PlaceCard
                  key={place.placeId}
                  rank={rank}
                  name={place.name}
                  category={place.category}
                  distance={t('placeSelect.distance', { km: place.distanceKm })}
                  reasons={place.reasons.map(code => reasonLabel(code, place))}
                  image={place.photo?.source}
                  cropImage={place.photo?.copyright === 'Type1'}
                  added={added}
                  addLabel={t('placeSelect.add')}
                  addedLabel={t('placeSelect.added')}
                  onToggleAdd={() => togglePick(place)}
                  inScheduleLabel={
                    addToDay && isScheduled(place.placeId)
                      ? t('placeSelect.inSchedule')
                      : undefined
                  }
                  onPress={() =>
                    navigation.navigate('PlaceDetail', {
                      placeId: place.placeId,
                      preview: place,
                    })
                  }
                />
              );
            })}
          </View>

          {pageItems.length > 0 && (
            <Pagination page={page} total={totalPages} onChange={setPage} />
          )}
        </ScrollView>
        <Button
          label={t('placeSelect.askChatbot')}
          onPress={() => setSheet('chat')}
          size="medium"
          icon={ChatIcon}
          iconPosition="left"
          shadow
          style={styles.chatButton}
        />
      </View>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.screenPadding) },
        ]}
      >
        <Pressable
          onPress={() => setSheet('picked')}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.status}
        >
          <Text style={[typography.bodyBase, { color: colors.text.strong }]}>
            {t('placeSelect.selected', { count: picked.length })}
          </Text>
          <Text style={[typography.bodySubtle, { color: colors.text.muted }]}>
            {t('placeSelect.recommendRange', range)}
          </Text>
          <Text style={[typography.bodySubtle, styles.showPicked]}>
            {t('placeSelect.showPicked')}
          </Text>
        </Pressable>
        <View style={styles.progress}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${
                  range.min ? Math.min(picked.length / range.min, 1) * 100 : 0
                }%`,
              },
            ]}
          />
        </View>
        {submitError && <Text style={styles.error}>{submitError}</Text>}
        {routeSync === 'failed' ? (
          // 만들어 둔 동선을 못 받은 채 다시 만들면 거기 있던 장소가 빠진다
          <>
            <Text style={styles.error}>{t('auth.networkError')}</Text>
            <Button label={t('common.retry')} onPress={() => syncRoute()} />
          </>
        ) : (
          <Button
            label={
              addToDay
                ? t('placeSelect.addToDay', {
                    count: newPicks.length,
                    day: addToDay,
                  })
                : t('placeSelect.makeRoute', { count: picked.length })
            }
            onPress={addToDay ? addPlaces : makeRoute}
            disabled={
              (addToDay ? newPicks.length === 0 : picked.length === 0) ||
              submitting ||
              routeSync === 'loading'
            }
            icon={ArrowForwardIcon}
            iconSize={12}
            shadow={picked.length > 0}
          />
        )}
      </View>

      <ChatSheet
        // 장소 상세로 가면 숨고, 돌아오면 보던 대화가 다시 보인다
        visible={sheet === 'chat' && focused}
        chat={chat}
        pickedCount={picked.length}
        isPicked={isPicked}
        onToggle={togglePick}
        onDetail={item =>
          navigation.navigate('PlaceDetail', detailParams(item))
        }
        onClose={() => setSheet(null)}
      />
      <PickedSheet
        visible={sheet === 'picked'}
        picked={picked}
        onRemove={togglePick}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  credit: { fontSize: 12 }, // Figma: 이 화면만 12px
  screen: { flex: 1, backgroundColor: colors.surface.base },
  body: { flex: 1 },
  content: {
    gap: spacing.sectionGap,
    padding: spacing.screenPadding,
    paddingBottom: 74, // 챗봇 버튼이 페이지 바를 가리지 않게
  },
  chatButton: {
    position: 'absolute',
    right: spacing.screenPadding,
    bottom: 16,
    borderRadius: 9999,
  },
  showPicked: { marginLeft: 'auto', color: colors.brand.primary },
  intro: { gap: 12 },
  heading: {
    ...typography.titleStrong,
    paddingTop: 4,
    color: colors.text.strong,
  },
  filters: { gap: 10 },
  chips: { gap: 6 },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.surface.subtle,
  },
  infoText: { ...typography.bodySubtle, flex: 1, color: colors.text.info },
  list: { gap: 12 },
  empty: {
    ...typography.bodyBase,
    paddingVertical: 40,
    textAlign: 'center',
    color: colors.text.muted,
  },
  error: { ...typography.bodySubtle, color: colors.text.negative },
  footer: {
    gap: 8,
    padding: spacing.screenPadding,
    backgroundColor: colors.surface.default,
    ...shadow.bottomBar,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progress: {
    height: 6,
    borderRadius: 9999,
    overflow: 'hidden',
    backgroundColor: colors.border.divider,
  },
  progressFill: {
    height: '100%',
    borderRadius: 9999,
    backgroundColor: colors.brand.primary,
  },
});
