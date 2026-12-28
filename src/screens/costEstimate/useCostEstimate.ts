import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getCostEstimate, type CostEstimate } from '../../api/trips';
import { useCurrency } from '../../settings/preferences';

// 예상 경비 응답. 예상 경비와 하루 경비 화면이 같은 응답을 쓴다 (F4-9)
export function useCostEstimate(tripId?: number) {
  const { i18n } = useTranslation();
  const [estimate, setEstimate] = useState<CostEstimate>();
  const [failed, setFailed] = useState(false);
  const displayCurrency = useCurrency();

  const load = useCallback(() => {
    if (!tripId) return;
    setFailed(false);
    getCostEstimate(tripId)
      .then(setEstimate)
      .catch(() => setFailed(true));
  }, [tripId]);
  // 표시 통화나 언어를 바꾸면 금액·안내 문구를 다시 받는다
  useEffect(load, [load, displayCurrency, i18n.language]);

  return { estimate, failed, load };
}
