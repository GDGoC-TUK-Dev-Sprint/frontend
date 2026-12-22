import { useEffect, useState } from 'react';
import {
  getCandidates,
  toCandidate,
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
// 검색어·카테고리·페이지가 바뀌면 다시 받고, 여행 조건이 바뀌면 담은 장소를 비운다
export function useCandidates(trip: Trip | null) {
  const [query, setQuery] = useState('');
  const [themeCode, setThemeCode] = useState<string>(); // 없으면 전체
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<CandidatePage>();
  const [loadFailed, setLoadFailed] = useState(false);
  // 담은 장소. 저장 API 없이 동선 만들기 요청에 담아 보낸다 (F2-12). 동선에 이미 들어간 장소(inTrip)는 처음에 담아 둔다
  const [picked, setPicked] = useState<PickedPlace[]>([]);
  const [seen, setSeen] = useState<string[]>([]); // 담거나 빼 본 장소. 동선에 있어도 다시 담지 않는다
  const tripId = trip?.tripId;

  // 조건을 바꾸면 후보가 달라지고 서버가 동선을 지운다. 담은 장소를 비우고 첫 페이지부터 다시 받는다
  const conditionKey = trip
    ? [
        trip.stayName,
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
    setSeen([]);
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
            const inTrip = res.items
              .filter(item => item.inTrip)
              .map(toCandidate)
              .filter(c => !seen.includes(c.placeId));
            if (inTrip.length) {
              setSeen(prev => [...prev, ...inTrip.map(c => c.placeId)]);
              // 응답을 기다리는 동안 챗봇에서 담은 장소는 겹치지 않게 뺀다
              setPicked(prev => [
                ...prev,
                ...inTrip.filter(c => !prev.some(p => p.placeId === c.placeId)),
              ]);
            }
          })
          .catch(() => !stale && setLoadFailed(true));
      },
      q ? SEARCH_DELAY_MS : 0,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
    // seen은 담기 기록이라 다시 부를 이유가 아니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, query, themeCode, page, conditionKey]);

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
    isPicked,
    togglePick: (place: PickedPlace) => {
      setSeen(prev => [...prev, place.placeId]);
      setPicked(prev =>
        prev.some(p => p.placeId === place.placeId)
          ? prev.filter(p => p.placeId !== place.placeId)
          : [...prev, place],
      );
    },
  };
}
