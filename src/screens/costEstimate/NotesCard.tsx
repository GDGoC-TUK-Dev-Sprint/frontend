import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { CostEstimate } from '../../api/trips';
import { typography } from '../../theme/tokens';
import { FIGMA, shared } from './shared';

// 데이터 한계와 근거 출처 (핵심 원칙: 범위와 함께 한계를 보여준다, F4-5·F4-6)
// TODO: 시안의 근거 배지·출처 시트 자리가 정해지지 않아 화면 아래 카드로 둔다 (Figma 확인 필요)
export default function NotesCard({ estimate }: { estimate: CostEstimate }) {
  const { t } = useTranslation();
  const { limitations, sources } = estimate;
  if (!limitations.length && !sources.length) return null;
  return (
    <View style={shared.card}>
      {limitations.length > 0 && (
        <View style={styles.notes}>
          <Text style={[typography.bodyStrong, { color: FIGMA.title }]}>
            {t('cost.limitationsTitle')}
          </Text>
          {limitations.map(l => (
            <Text
              key={l.code}
              style={[typography.bodySubtle, { color: FIGMA.label }]}
            >
              {`· ${l.message}`}
            </Text>
          ))}
        </View>
      )}
      {sources.length > 0 && (
        <View style={styles.notes}>
          <Text style={[typography.bodyStrong, { color: FIGMA.title }]}>
            {t('cost.sourcesTitle')}
          </Text>
          {sources.map(src => (
            <Text
              key={src.name}
              style={[typography.bodySubtle, { color: FIGMA.hint }]}
            >
              {src.detail ? `· ${src.name} (${src.detail})` : `· ${src.name}`}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notes: { gap: 4 },
});
