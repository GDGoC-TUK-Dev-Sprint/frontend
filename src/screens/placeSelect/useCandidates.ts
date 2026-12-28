import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPlaceDetail } from '../../api/places';
import {
  categoryLabel,
  getCandidates,
  getTripDay,
  toCandidate,
  toPhoto,
  type CandidatePage,
} from '../../api/trips';
import type { Candidate, Trip } from '../../mocks';

export const PAGE_SIZE = 5; // spec F2-11, 서버 기본값과 같다
const SEARCH_DELAY_MS = 300;

// 담은 장소. 목록에서도 챗봇 추천에서도 담는다
export type PickedPlace = Pick<
  Candidate,
  'placeId' | 'name' | 'category' | 'photo'
>;

// 02c 장소 선택의 후보 목록(GET /api/trips/{tripId}/candidates)과 담은 장소
// 검색어·카테고리·페이지·언어가 바뀌면 다시 받고, 여행 조건이 바뀌면 담은 장소를 비운다
export function useCandidates(trip: Trip | null, focused: boolean) {
  const [query, setQuery] = useState('');
  const [themeCode, setThemeCode] = useState<string>(); // 없으면 전체
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<CandidatePage>();
  const [loadFailed, setLoadFailed] = useState(false);
  // 담은 장소. 저장 API 없이 동선 만들기 요청에 담아 보낸다 (F2-12)
  const [picked, setPicked] = useState<PickedPlace[]>([]);
  const tripId = trip?.tripId;
  const { i18n } = useTranslation();
  const language = i18n.language;

  // 조건을 바꾸면 후보가 달라지고 서버가 동선을 지운다. 담은 장소를 비우고 첫 페이지부터 다시 받는다
  const conditionKey = trip
    ? [
        trip.stayKey,
        trip.startDate,
        trip.endDate,
        trip.travelers,
        trip.themes.map(c => c.code).join(),
      ].join('|')
    : '';
  const [lastConditionKey, setLastConditionKey] = useState(conditionKey);
  if (conditionKey !== lastConditionKey) {
    setLastConditionKey(conditionKey);
    setPicked([]);
    setPage(1);
  }

  // 검색어는 입력이 멈춘 뒤, 카테고리·페이지는 바로 다시 부른다. 늦게 온 이전 응답은 버린다
  useEffect(() => {
    if (!tripId) return;
    let stale = false;
    const q = query.trim();
    const timer = setTimeout(
      () => {
        setLoadFailed(false);
        getCandidates(tripId, {
          category: q ? undefined : themeCode,
          query: q || undefined,
          page: page - 1,
        })
          .then(res => {
            if (stale) return;
            setResult(res);
          })
          .catch(() => !stale && setLoadFailed(true));
      },
      q ? SEARCH_DELAY_MS : 0,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [tripId, query, themeCode, page, conditionKey, language]);

  // 담은 장소는 담을 때 받은 이름을 들고 있다. 언어를 바꾸면 이름만 새 언어로 바꾼다 (못 받으면 그대로 둔다)
  const pickedLanguage = useRef(language);
  useEffect(() => {
    if (pickedLanguage.current === language) return;
    pickedLanguage.current = language;
    let stale = false;
    Promise.all(picked.map(p => getPlaceDetail(p.placeId)))
      .then(places => {
        if (stale) return;
        setPicked(prev =>
          prev.map(p => {
            const place = places.find(d => String(d.placeId) === p.placeId);
            return place
              ? { ...p, name: place.name, category: categoryLabel(place) }
              : p;
          }),
        );
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
    // 언어를 바꾼 때의 담은 장소만 바꾼다. 그 뒤에 담은 장소는 이미 새 언어다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // 화면에 올 때마다 만들어 둔 동선에서 직접 담은 장소를 받아 담은 장소를 맞춘다. 동선에서 뺀 장소는 빼고,
  // 동선에만 있는 장소는 담는다. 여기서 새로 담거나 뺀 것은 그대로 둔다. 맞추기 전에 동선을 만들면 장소가 빠진다
  const inRoute = useRef<string[]>([]); // 마지막으로 맞춘 동선의 장소
  // 서버가 채워 넣은 추천·식사 장소. 이미 일정에 있어 일자에 더할 수 없다
  const [scheduled, setScheduled] = useState<string[]>([]);
  const [routeSync, setRouteSync] = useState<'loading' | 'done' | 'failed'>(
    'loading',
  );
  const routeDays = trip?.days;
  const syncRoute = useCallback(() => {
    if (!tripId || !focused) return;
    if (!routeDays?.length) {
      inRoute.current = [];
      setScheduled([]);
      setRouteSync('done');
      return;
    }
    let stale = false;
    setRouteSync('loading');
    Promise.all(routeDays.map(d => getTripDay(tripId, d.dayNumber)))
      .then(days => {
        if (stale) return;
        setScheduled(
          days
            .flatMap(day => day.items)
            .filter(item => item.origin !== 'SELECTED')
            .map(({ place }) => String(place.placeId)),
        );
        const now = days
          .flatMap(day => day.items)
          .filter(item => item.origin === 'SELECTED')
          .map(({ place }) => ({
            placeId: String(place.placeId),
            name: place.name,
            category: categoryLabel(place),
            photo: toPhoto(place.image),
          }));
        const before = inRoute.current;
        inRoute.current = now.map(p => p.placeId);
        const has = (list: PickedPlace[], id: string) =>
          list.some(p => p.placeId === id);
        setPicked(prev => [
          ...prev.filter(
            p => !before.includes(p.placeId) || has(now, p.placeId),
          ),
          ...now.filter(
            p => !before.includes(p.placeId) && !has(prev, p.placeId),
          ),
        ]);
        setRouteSync('done');
      })
      .catch(() => !stale && setRouteSync('failed'));
    return () => {
      stale = true;
    };
  }, [tripId, focused, routeDays]);
  useEffect(syncRoute, [syncRoute]);

  const isPicked = (placeId: string) => picked.some(p => p.placeId === placeId);

  return {
    conditionKey,
    query,
    // 검색어·카테고리가 바뀌면 첫 페이지부터
    search: (text: string) => {
      setQuery(text);
      setPage(1);
    },
    themeCode,
    selectTheme: (code?: string) => {
      setThemeCode(code);
      setPage(1);
    },
    page,
    setPage,
    totalPages: Math.max(Math.ceil((result?.totalCount ?? 0) / PAGE_SIZE), 1),
    result,
    items: result?.items.map(toCandidate) ?? [],
    loadFailed,
    picked,
    // 만들어 둔 동선에 없는 장소. 일자에 장소를 추가할 때 이것만 보낸다
    newPicks: picked.filter(p => !inRoute.current.includes(p.placeId)),
    isPicked,
    isScheduled: (placeId: string) => scheduled.includes(placeId),
    routeSync,
    syncRoute,
    // 방금 만든 동선에 들어간 장소. 동선 화면에서 빼고 돌아오면 담은 장소에서도 뺀다
    routeCreated: (placeIds: string[]) => {
      inRoute.current = placeIds;
    },
    togglePick: (place: PickedPlace) => {
      setPicked(prev =>
        prev.some(p => p.placeId === place.placeId)
          ? prev.filter(p => p.placeId !== place.placeId)
          : [...prev, place],
      );
    },
  };
}
