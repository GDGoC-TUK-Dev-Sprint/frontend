import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { listTrips, toPhoto } from '../../api/trips';
import { useTrip } from '../../trips/TripContext';
import { summaryToTrip } from '../tripCondition/useTripCondition';

// 앱이 들고 있는 여행이 없으면 서버에 남은 확정 여행을 불러온다 (있으면 새 여행을 만들 수 없다, 409 ACTIVE_TRIP_EXISTS)
// ponytail: 첫 여행 하나만. 여러 개 보여주는 목록 화면(F12-6)이 생기면 바꾼다
export function useCurrentTrip() {
  const { t } = useTranslation();
  const { trip, setTrip } = useTrip();

  useEffect(() => {
    if (trip) return;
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
  }, [trip, setTrip, t]);
}
