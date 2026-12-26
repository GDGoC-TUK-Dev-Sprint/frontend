import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getTrip, getTripDay, listTrips, toPhoto } from '../../api/trips';
import { useTrip } from '../../trips/TripContext';
import { summaryToTrip } from '../tripCondition/useTripCondition';

// 앱이 들고 있는 여행이 없으면 서버에 남은 확정 여행을 불러온다 (있으면 새 여행을 만들 수 없다, 409 ACTIVE_TRIP_EXISTS)
// ponytail: 첫 여행 하나만. 여러 개 보여주는 목록 화면(F12-6)이 생기면 바꾼다
// 들고 있는 여행이 있는데 언어를 바꾸면 제목·숙소·장소 이름만 새 언어로 다시 받는다
export function useCurrentTrip() {
  const { t, i18n } = useTranslation();
  const { trip, setTrip } = useTrip();
  const language = i18n.language;
  const loadedLanguage = useRef(language);

  useEffect(() => {
    if (!trip?.tripId || loadedLanguage.current === language) return;
    let stale = false;
    const { tripId, days, route } = trip;
    Promise.all([
      getTrip(tripId),
      route && days?.length ? getTripDay(tripId, days[0].dayNumber) : undefined,
    ])
      .then(([summary, day]) => {
        if (stale) return;
        loadedLanguage.current = language;
        // 담은 식당도 식사 자리에 들어가면 뺀다 (GET /api/trips의 주요 장소와 같은 기준)
        const sights = day?.items
          .filter(item => item.mealType === null)
          .map(item => item.place);
        // days는 그대로 둔다. 새 배열이면 동선을 다시 만든 것으로 보고 일정을 또 받는다
        // 예산도 그대로 둔다. 원으로 입력받는데 서버는 표시 통화로 환산해 준다
        setTrip({
          ...trip,
          ...summaryToTrip(t, summary),
          ...(trip.titleEdited && { title: trip.title }),
          budgetPerPerson: trip.budgetPerPerson,
          route:
            route && sights?.length
              ? {
                  thumbnail: toPhoto(sights[0].image)?.source,
                  thumbnailLabel: sights[0].name,
                  stops: sights.map(place => place.name),
                }
              : route,
        });
      })
      .catch(() => {}); // 못 받으면 이전 언어로 둔다
    return () => {
      stale = true;
    };
  }, [trip, setTrip, t, language]);

  useEffect(() => {
    if (trip) return;
    loadedLanguage.current = language;
    let stale = false;
    listTrips('CURRENT')
      .then(({ items: [item] }) => {
        if (stale || !item) return;
        const first = item.daySummaries[0];
        setTrip({
          ...summaryToTrip(t, item),
          // 동선을 만들기 전이면 비어 온다. 없는 것으로 둬야 일정 보기가 장소 선택으로 간다
          days: first
            ? item.daySummaries.map(({ dayNumber, date }) => ({
                dayNumber,
                date,
              }))
            : undefined,
          route: first && {
            thumbnail: toPhoto(first.image)?.source,
            thumbnailLabel: first.places[0] ?? '',
            stops: first.places,
          },
        });
      })
      .catch(() => {}); // 못 받으면 빈 상태로 둔다
    return () => {
      stale = true;
    };
  }, [trip, setTrip, t, language]);
}
