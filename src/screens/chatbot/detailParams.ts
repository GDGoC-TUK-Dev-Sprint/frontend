import type { RecommendedPlace } from '../../api/chat';
import { categoryLabel, toPhoto } from '../../api/trips';

// 추천 장소 → 장소 상세 화면 파라미터. 장소 선택에서 담을 때도 preview를 쓴다
export const detailParams = ({ place }: RecommendedPlace) => ({
  placeId: String(place.placeId),
  preview: {
    name: place.name,
    category: categoryLabel(place),
    photo: toPhoto(place.image),
  },
});
