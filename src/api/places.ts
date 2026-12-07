import { request } from './client';
import { toPhoto, type Code, type LatLng, type PlaceSummary } from './trips';
import type { PlaceDetail } from '../mocks';
import { formatMoney, type Money } from '../utils/money';
import type { TFunction } from 'i18next';
import { DAYS, hoursOn, type WeeklyHours } from '../utils/hours';
import { stripHtml } from '../utils/text';

// 장소 상세 (API 명세 12)·찜 (13·14). 로그인하지 않아도 상세는 받는다
export type PlaceDetailResponse = {
  placeId: number;
  name: string;
  nameKo: string;
  category: Code;
  classification: Code;
  location: LatLng;
  summary: string | null; // 한 줄 소개
  images: NonNullable<PlaceSummary['image']>[];
  address: string;
  hours: {
    type: 'STRUCTURED' | 'ALWAYS_OPEN' | 'UNKNOWN';
    now: {
      status: 'OPEN' | 'BREAK' | 'CLOSED' | 'UNKNOWN';
      closesAt: string | null;
      lastEntryAt: string | null;
    };
    weekly: WeeklyHours[]; // 요일·계절별 운영시간 (STRUCTURED일 때)
    closedDays: string[]; // 정기 휴무 요일 MON … SUN (STRUCTURED일 때)
    text: string | null; // 운영시간 원문
    restText: string | null; // 쉬는 날 원문
  };
  fees: {
    type: 'FREE' | 'PAID' | 'VARIES' | 'UNKNOWN';
    items: { audience: string; label: string; amount: Money }[];
    text: string | null; // 요금 원문
  };
  overview: string | null;
  // 이 여행(tripId)에 담긴 장소면 처음 나오는 일정. 로그인하지 않았거나 담기지 않았으면 null
  inTrip: {
    tripId: number;
    dayNumber: number;
    date: string;
    arriveTime: string;
  } | null;
  favorited: boolean;
};

export function getPlaceDetail(placeId: string, tripId?: number) {
  const query = tripId ? `?tripId=${tripId}` : '';
  return request<PlaceDetailResponse>('GET', `/api/places/${placeId}${query}`);
}

// 이미 찜했거나 찜하지 않았어도 204
export function setFavorite(placeId: string, on: boolean) {
  return request<void>(on ? 'PUT' : 'DELETE', `/api/favorites/${placeId}`);
}

// 마이페이지 찜한 장소 (API 명세 13). 최근 찜한 순. totalCount가 찜 개수다
export function listFavorites(size = 3) {
  return request<{
    items: { place: PlaceSummary; favoritedAt: string }[];
    totalCount: number;
  }>('GET', `/api/favorites?page=0&size=${size}`);
}

// 운영시간·휴무를 짧게: 서버가 정리한 요일별 시간이 있으면 방문일(일정에 담긴 장소) 또는 오늘 기준 한 줄로 보여주고
// 원문(R-K09 자유 텍스트)은 「원문 보기」로 접어 둔다. 정리된 값이 없으면 원문만 보여준다
function visitHours(res: PlaceDetailResponse, t: TFunction, locale: string) {
  const { hours } = res;
  const raw = (text: string | null) => (text ? stripHtml(text) : undefined);
  const dayName = (code: string) =>
    t(`placeDetail.days.${code as (typeof DAYS)[number]}`);

  const closed = hours.closedDays.length
    ? {
        value: t('placeDetail.weeklyClosed', {
          days: hours.closedDays.map(dayName).join('·'),
        }),
        detail: raw(hours.restText),
      }
    : hours.type === 'STRUCTURED'
    ? { value: t('placeDetail.noClosedDay'), detail: raw(hours.restText) }
    : raw(hours.restText) && { value: raw(hours.restText)! };

  if (hours.type === 'ALWAYS_OPEN') {
    return { hours: { value: t('placeDetail.alwaysOpen') }, closed };
  }
  if (hours.type !== 'STRUCTURED' || !hours.weekly.length) {
    return { hours: raw(hours.text) && { value: raw(hours.text)! }, closed };
  }
  const date = res.inTrip
    ? new Date(`${res.inTrip.date}T00:00:00`)
    : new Date();
  const label = `${date.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  })}(${dayName(DAYS[date.getDay()])})`;
  const day = hoursOn(hours.weekly, date);
  return {
    hours: {
      value: day ? `${day.open}~${day.close}` : t('placeDetail.closedOnDay'),
      note: [
        day?.lastEntry && t('placeDetail.lastEntry', { time: day.lastEntry }),
        day?.breakTime && t('placeDetail.breakTime', { time: day.breakTime }),
        t(res.inTrip ? 'placeDetail.onVisitDay' : 'placeDetail.onToday', {
          date: label,
        }),
      ]
        .filter(Boolean)
        .join('\n'),
      detail: raw(hours.text),
    },
    closed,
  };
}

// 화면이 쓰는 모양으로. 이용시간·휴무·요금은 원문 그대로 보여준다 (R-K09, 태그는 화면에서 지운다)
// 상세 사진은 원본 url을 쓴다 (목록은 썸네일)
export const toPlaceDetail = (
  res: PlaceDetailResponse,
  t: TFunction,
  locale: string,
): PlaceDetail => {
  const freeLabel = t('placeDetail.free');
  const { hours, closed } = visitHours(res, t, locale);
  return {
    id: String(res.placeId),
    name: res.name,
    category: `${res.category.name} · ${res.classification.name}`,
    tagline: res.summary ?? '',
    photos: res.images.flatMap(
      image => toPhoto({ ...image, thumbnailUrl: image.url }) ?? [],
    ),
    address: res.address,
    // 운영 상태를 모르면(UNKNOWN) 배지를 숨긴다
    operating:
      res.hours.now.status === 'UNKNOWN'
        ? undefined
        : {
            isOpen: res.hours.now.status === 'OPEN',
            lastEntry: res.hours.now.lastEntryAt ?? undefined,
          },
    hours: hours || undefined,
    closedDays: closed || undefined,
    // 대상별 요금이 없으면 원문 한 줄. 무료면 배지
    fees: {
      rows: res.fees.items.length
        ? res.fees.items.map(item => ({
            label: item.label,
            value:
              item.amount.amount === 0 ? freeLabel : formatMoney(item.amount),
          }))
        : res.fees.text
        ? [{ label: '', value: stripHtml(res.fees.text) }]
        : [],
      note: res.fees.type === 'FREE' ? freeLabel : undefined,
    },
    overview: res.overview ? stripHtml(res.overview) : '',
    lat: res.location.lat,
    lng: res.location.lng,
    isFavorite: res.favorited,
    schedule: res.inTrip
      ? {
          day: res.inTrip.dayNumber,
          date: res.inTrip.date,
          time: res.inTrip.arriveTime,
        }
      : undefined,
  };
};
